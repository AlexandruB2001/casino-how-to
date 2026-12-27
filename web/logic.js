/* Pure game rules and maths. No page code here, so it can be tested on its own.
   A card is 0-51: rank = c % 13 (0 is a 2 ... 8 is a 10, 9 J, 10 Q, 11 K, 12 A), suit = floor(c / 13). */
const L = {};
{
  L.RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  L.rank = c => c % 13;
  L.suit = c => (c / 13) | 0;
  L.rnd = n => {
    // Unbiased whole number from 0 to n-1
    const lim = Math.floor(4294967296 / n) * n, b = new Uint32Array(1);
    do crypto.getRandomValues(b); while (b[0] >= lim);
    return b[0] % n;
  };
  L.shoe = (decks = 1) => {
    const s = [];
    for (let d = 0; d < decks; d++) for (let c = 0; c < 52; c++) s.push(c);
    for (let i = s.length - 1; i > 0; i--) { const j = L.rnd(i + 1); [s[i], s[j]] = [s[j], s[i]]; }
    return s;
  };

  /* ---------- Blackjack ---------- */
  L.bjVal = r => r < 8 ? r + 2 : r < 12 ? 10 : 11;
  L.bjTotal = cards => {
    let t = 0, a = 0;
    for (const c of cards) { const v = L.bjVal(c % 13); t += v; if (v === 11) a++; }
    while (t > 21 && a) { t -= 10; a--; }
    return { t, soft: a > 0 };
  };
  L.isBJ = cards => cards.length === 2 && L.bjTotal(cards).t === 21;
  L.hilo = c => { const r = c % 13; return r <= 4 ? 1 : r <= 7 ? 0 : -1; };
  L.running = cards => cards.reduce((n, c) => n + L.hilo(c), 0);
  /* Chart letters, dealer 2 3 4 5 6 7 8 9 10 A.
     H hit, S stand, D double else hit, d double else stand, P split,
     R surrender else hit, r surrender else stand, q surrender else split */
  const HARD = { 8: 'HHHHHHHHHH', 9: 'HDDDDHHHHH', 10: 'DDDDDDDDHH', 11: 'DDDDDDDDDH', 12: 'HHSSSHHHHH', 13: 'SSSSSHHHHH', 14: 'SSSSSHHHHH', 15: 'SSSSSHHHRH', 16: 'SSSSSHHRRR', 17: 'SSSSSSSSSS' };
  const SOFT = { 13: 'HHHDDHHHHH', 14: 'HHHDDHHHHH', 15: 'HHDDDHHHHH', 16: 'HHDDDHHHHH', 17: 'HDDDDHHHHH', 18: 'SddddSSHHH', 19: 'SSSSSSSSSS', 20: 'SSSSSSSSSS' };
  const PAIR = { 2: 'PPPPPPHHHH', 3: 'PPPPPPHHHH', 4: 'HHHPPHHHHH', 5: 'DDDDDDDDHH', 6: 'PPPPPHHHHH', 7: 'PPPPPPHHHH', 8: 'PPPPPPPPPP', 9: 'PPPPPSPPSS', 10: 'SSSSSSSSSS', 11: 'PPPPPPPPPP' };
  const H17 = { hard: { 11: 'DDDDDDDDDD', 15: 'SSSSSHHHRR', 17: 'SSSSSSSSSr' }, soft: { 18: 'dddddSSHHH', 19: 'SSSSdSSSSS' }, pair: { 8: 'PPPPPPPPPq' } };
  L.chart = h17 => h17 ? { hard: { ...HARD, ...H17.hard }, soft: { ...SOFT, ...H17.soft }, pair: { ...PAIR, ...H17.pair } } : { hard: HARD, soft: SOFT, pair: PAIR };
  const CH = [L.chart(false), L.chart(true)];
  L.basic = (cards, up, { h17 = true, dbl = true, split = true, surr = true } = {}) => {
    const u = L.bjVal(up % 13) - 2, ch = CH[h17 ? 1 : 0], { t, soft } = L.bjTotal(cards);
    const act = k => k === 'D' ? (dbl ? 'D' : 'H') : k === 'd' ? (dbl ? 'D' : 'S') : k === 'R' ? (surr ? 'R' : 'H') : k === 'r' ? (surr ? 'R' : 'S') : k === 'q' ? (surr ? 'R' : 'P') : k;
    if (t >= 21) return 'S';
    if (split && cards.length === 2 && L.bjVal(cards[0] % 13) === L.bjVal(cards[1] % 13)) {
      const a = act(ch.pair[L.bjVal(cards[0] % 13)][u]);
      if (a !== 'H') return a;
    }
    if (soft) return t < 13 ? 'H' : act(ch.soft[Math.min(t, 20)][u]);
    return t > 17 ? 'S' : act(ch.hard[Math.max(8, t)][u]);
  };
  /* Chance the dealer busts from each up card, once a dealer blackjack is ruled out (endless-deck model) */
  const bustMemo = {};
  L.dealerBust = (v, h17) => {
    const key = v + (h17 ? 'h' : 's');
    if (key in bustMemo) return bustMemo[key];
    const go = (t, aces, first) => {
      while (t > 21 && aces) { t -= 10; aces--; }
      if (t > 21) return 1;
      if (t > 17 || (t === 17 && !(h17 && aces))) return 0;
      let p = 0, w = 0;
      for (let k = 2; k <= 11; k++) {
        const pr = k === 10 ? 4 / 13 : 1 / 13;
        if (first && ((v === 11 && k === 10) || (v === 10 && k === 11))) continue;
        w += pr; p += pr * go(t + k, aces + (k === 11 ? 1 : 0), false);
      }
      return p / w;
    };
    return bustMemo[key] = go(v, v === 11 ? 1 : 0, true);
  };

  /* ---------- Poker hands, 5 to 7 cards ---------- */
  const topStraight = m => { const x = (m << 1) | ((m >> 12) & 1); for (let i = 12; i >= 3; i--) if (((x >> (i - 3)) & 31) === 31) return i; return -1; };
  const highs = (m, n, skip = 0) => { const o = []; for (let i = 12; i >= 0 && o.length < n; i--) if ((m >> i) & 1 && !((skip >> i) & 1)) o.push(i); return o; };
  const score = (cat, ks) => { let s = cat; for (let i = 0; i < 5; i++) s = s * 16 + (ks[i] ?? 0); return s; };
  L.CATS = ['high card', 'a pair', 'two pair', 'three of a kind', 'a straight', 'a flush', 'a full house', 'four of a kind', 'a straight flush'];
  L.eval = cards => {
    const n = new Array(13).fill(0), sm = [0, 0, 0, 0], sn = [0, 0, 0, 0]; let m = 0;
    for (const c of cards) { const r = c % 13, s = (c / 13) | 0; n[r]++; sm[s] |= 1 << r; sn[s]++; m |= 1 << r; }
    const f = sn.findIndex(x => x >= 5);
    if (f >= 0) { const t = topStraight(sm[f]); if (t >= 0) return score(8, [t]); }
    let q = -1; const tr = [], pr = [];
    for (let i = 12; i >= 0; i--) { if (n[i] === 4 && q < 0) q = i; else if (n[i] === 3) tr.push(i); else if (n[i] === 2) pr.push(i); }
    if (q >= 0) return score(7, [q, ...highs(m, 1, 1 << q)]);
    if (tr.length > 1 || (tr.length && pr.length)) return score(6, [tr[0], Math.max(tr[1] ?? -1, pr[0] ?? -1)]);
    if (f >= 0) return score(5, highs(sm[f], 5));
    const st = topStraight(m); if (st >= 0) return score(4, [st]);
    if (tr.length) return score(3, [tr[0], ...highs(m, 2, 1 << tr[0])]);
    if (pr.length > 1) return score(2, [pr[0], pr[1], ...highs(m, 1, (1 << pr[0]) | (1 << pr[1]))]);
    if (pr.length) return score(1, [pr[0], ...highs(m, 3, 1 << pr[0])]);
    return score(0, highs(m, 5));
  };
  L.cat = s => Math.floor(s / 1048576);
  L.isRoyal = s => s === score(8, [12]);
  L.handName = s => L.isRoyal(s) ? 'a royal flush' : L.cat(s) === 0 ? L.RANKS[Math.floor(s / 65536) % 16] + ' high' : L.cat(s) === 1 ? 'a pair of ' + (['jacks', 'queens', 'kings', 'aces'][Math.floor(s / 65536) % 16 - 9] || L.RANKS[Math.floor(s / 65536) % 16] + 's') : L.CATS[L.cat(s)];

  /* ---------- Three Card Poker ---------- */
  L.CATS3 = ['high card', 'a pair', 'a flush', 'a straight', 'three of a kind', 'a straight flush'];
  L.eval3 = cards => {
    const r = cards.map(c => c % 13).sort((a, b) => b - a), fl = cards.every(c => ((c / 13) | 0) === ((cards[0] / 13) | 0));
    let st = r[0] - r[1] === 1 && r[1] - r[2] === 1 ? r[0] : r[0] === 12 && r[1] === 1 && r[2] === 0 ? 1 : -1;
    if (st >= 0) return score(fl ? 5 : 3, [st]);
    if (r[0] === r[2]) return score(4, [r[0]]);
    if (fl) return score(2, r);
    if (r[0] === r[1]) return score(1, [r[0], r[2]]);
    if (r[1] === r[2]) return score(1, [r[1], r[0]]);
    return score(0, r);
  };
  L.Q64 = score(0, [10, 4, 2]);
  L.Q_HIGH = score(0, [10, 0, 0]);
  L.hand3 = s => L.cat(s) === 0 ? [65536, 4096, 256].map(k => L.RANKS[Math.floor(s / k) % 16]).join('-') + ' high' : L.CATS3[L.cat(s)];
  L.PP = { 1: 1, 2: 3, 3: 6, 4: 30, 5: 40 };
  L.ANTEB = { 3: 1, 4: 4, 5: 5 };

  /* ---------- Ultimate Texas Hold'em ---------- */
  L.blindPay = s => L.isRoyal(s) ? 500 : [0, 0, 0, 0, 1, 1.5, 3, 10, 50][L.cat(s)];
  L.tripsPay = s => L.isRoyal(s) ? 50 : [0, 0, 0, 3, 4, 7, 8, 30, 40][L.cat(s)];
  L.uthPre = h => {
    const [a, b] = h.map(c => c % 13).sort((x, y) => y - x), su = ((h[0] / 13) | 0) === ((h[1] / 13) | 0);
    if (a === b) return a >= 1;
    if (a === 12) return true;
    if (a === 11) return su || b >= 3;
    if (a === 10) return b >= (su ? 4 : 6);
    if (a === 9) return b >= (su ? 6 : 8);
    return false;
  };
  L.uthFlop = (h, bd) => {
    const s = L.eval([...h, ...bd]), k = L.cat(s), br = bd.map(c => c % 13), hr = h.map(c => c % 13);
    if (k >= 2 && k > L.cat3board(bd)) return true;
    if (hr[0] === hr[1] ? hr[0] >= 1 : hr.some(r => br.includes(r))) return true;
    for (let su = 0; su < 4; su++) {
      const all = [...h, ...bd].filter(c => ((c / 13) | 0) === su), mine = h.filter(c => ((c / 13) | 0) === su);
      if (all.length === 4 && mine.some(c => c % 13 >= 8)) return true;
    }
    return false;
  };
  L.cat3board = bd => { const r = bd.map(c => c % 13), u = new Set(r).size; return u === 1 ? 3 : u === 2 ? 1 : 0; };
  /* Exact value of a 1x raise on the river, in antes, against all 990 dealer hands (fold is worth -2) */
  L.uthRiver = (h, bd) => {
    const mine = L.eval([...h, ...bd]), left = [];
    for (let c = 0; c < 52; c++) if (!h.includes(c) && !bd.includes(c)) left.push(c);
    let ev = 0, n = 0, lose = 0;
    for (let i = 0; i < 45; i++) for (let j = i + 1; j < 45; j++) {
      const d = L.eval([left[i], left[j], ...bd]), q = L.cat(d) >= 1; n++;
      if (mine > d) ev += 1 + (q ? 1 : 0) + L.blindPay(mine);
      else if (mine < d) { ev -= 2 + (q ? 1 : 0); lose++; }
    }
    return { ev: ev / n, lose: lose / n };
  };

  /* ---------- Baccarat ---------- */
  L.bacVal = c => { const r = c % 13; return r === 12 ? 1 : r < 8 ? r + 2 : 0; };
  L.bacTotal = cs => cs.reduce((n, c) => n + L.bacVal(c), 0) % 10;
  L.bankerDraws = (b, p3) => p3 == null ? b <= 5 : b <= 2 || (b === 3 && p3 !== 8) || (b === 4 && p3 >= 2 && p3 <= 7) || (b === 5 && p3 >= 4 && p3 <= 7) || (b === 6 && (p3 === 6 || p3 === 7));
  L.baccarat = draw => {
    const p = [draw()], b = [draw()]; p.push(draw()); b.push(draw());
    const notes = [], pt = L.bacTotal(p), bt = L.bacTotal(b);
    if (pt >= 8 || bt >= 8) notes.push('An 8 or 9 on the first two cards is a natural. Nobody draws.');
    else {
      let p3 = null;
      if (pt <= 5) { const c = draw(); p.push(c); p3 = L.bacVal(c); notes.push(`Player had ${pt}. On 0 to 5 Player always draws.`); }
      else notes.push(`Player had ${pt}. On 6 or 7 Player stands.`);
      const d = L.bankerDraws(bt, p3);
      if (d) b.push(draw());
      notes.push(p3 == null ? `Player stood, so Banker uses the simple rule: with ${bt} it ${d ? 'draws' : 'stands'}.` : `Banker had ${bt} and Player's third card counts ${p3}, so Banker ${d ? 'draws' : 'stands'}.`);
    }
    const P = L.bacTotal(p), B = L.bacTotal(b);
    return { p, b, P, B, win: P > B ? 'player' : B > P ? 'banker' : 'tie', notes };
  };

  /* ---------- Roulette ---------- */
  L.RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  L.WHEEL1 = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  L.WHEEL2 = [0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, 37, 27, 10, 25, 29, 12, 8, 19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2]; // 37 stands for 00
  L.rNums = k => {
    const all = Array.from({ length: 36 }, (_, i) => i + 1);
    if (k.startsWith('n:')) return k.slice(2).split('-').map(Number);
    return { red: all.filter(n => L.RED.has(n)), black: all.filter(n => !L.RED.has(n)), odd: all.filter(n => n % 2), even: all.filter(n => n % 2 === 0), low: all.slice(0, 18), high: all.slice(18), d1: all.slice(0, 12), d2: all.slice(12, 24), d3: all.slice(24), c1: all.filter(n => n % 3 === 1), c2: all.filter(n => n % 3 === 2), c3: all.filter(n => n % 3 === 0) }[k];
  };
  L.rPays = k => 36 / L.rNums(k).length - 1;
  /* x and y say where in the number's box the tap landed, 0 to 1. A chip goes on the nearest line or corner, as on a real table. */
  L.rGroup = (mode, n, x = .9, y = .9) => {
    if (n === 0 || n === 37 || mode === 1) return [n];
    const row = Math.floor((n - 1) / 3), col = (n - 1) % 3, left = x < .5, up = y < .5;
    const r = Math.max(0, Math.min(up ? row - 1 : row, 10)), c = Math.max(0, Math.min(left ? col - 1 : col, 1));
    if (mode === 2) return Math.abs(x - .5) >= Math.abs(y - .5) ? [row * 3 + c + 1, row * 3 + c + 2] : [r * 3 + col + 1, r * 3 + col + 4];
    if (mode === 3) return [1, 2, 3].map(i => row * 3 + i);
    if (mode === 4) return [r * 3 + c + 1, r * 3 + c + 2, r * 3 + c + 4, r * 3 + c + 5];
    return [1, 2, 3, 4, 5, 6].map(i => r * 3 + i);
  };

  /* ---------- Craps ---------- */
  L.PLACE = { 4: 9 / 5, 5: 7 / 5, 6: 7 / 6, 8: 7 / 6, 9: 7 / 5, 10: 9 / 5 };
  L.ODDS = { 4: 2, 5: 1.5, 6: 1.2, 8: 1.2, 9: 1.5, 10: 2 };
  L.MAXODDS = { 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3 };
  /* bets: {pass, dp, odds, lay, come, place4.., come4.., field, any7, anyc, hard4..}. Changes bets, returns what happened. */
  L.craps = (bets, point, d1, d2) => {
    const n = d1 + d2, ev = []; let back = 0, lost = 0;
    const win = (k, name, x) => { const b = bets[k]; if (!b) return; delete bets[k]; const w = b * x; back += b + w; ev.push({ k, name, w }); };
    const stay = (k, name, x) => { const b = bets[k]; if (!b) return; back += b * x; ev.push({ k, name, w: b * x, up: 1 }); };
    const lose = (k, name) => { const b = bets[k]; if (!b) return; delete bets[k]; lost += b; ev.push({ k, name, w: -b }); };
    const push = (k, name) => { const b = bets[k]; if (!b) return; delete bets[k]; back += b; ev.push({ k, name, w: 0 }); };
    // One-roll bets
    if (n === 2) win('field', 'Field', 2); else if (n === 12) win('field', 'Field', 3); else if ([3, 4, 9, 10, 11].includes(n)) win('field', 'Field', 1); else lose('field', 'Field');
    n === 7 ? win('any7', 'Any seven', 4) : lose('any7', 'Any seven');
    [2, 3, 12].includes(n) ? win('anyc', 'Any craps', 7) : lose('anyc', 'Any craps');
    // Come bets already on a number (always working)
    for (const p of [4, 5, 6, 8, 9, 10]) { if (n === 7) lose('come' + p, 'Come on ' + p); else if (n === p) win('come' + p, 'Come on ' + p, 1); }
    // Place bets and hardways rest on the come-out roll
    if (point) {
      for (const p of [4, 5, 6, 8, 9, 10]) { if (n === 7) lose('place' + p, 'Place ' + p); else if (n === p) stay('place' + p, 'Place ' + p, L.PLACE[p]); }
      for (const p of [4, 6, 8, 10]) { if (n === p && d1 === d2) stay('hard' + p, 'Hard ' + p, p === 6 || p === 8 ? 9 : 7); else if (n === 7 || n === p) lose('hard' + p, 'Hard ' + p); }
    }
    // A fresh come bet behaves like a pass bet on its own come-out
    if (bets.come) {
      if (n === 7 || n === 11) win('come', 'Come', 1); else if ([2, 3, 12].includes(n)) lose('come', 'Come');
      else { bets['come' + n] = (bets['come' + n] || 0) + bets.come; ev.push({ k: 'come', name: `Come bet moves to ${n}`, w: 0, move: 1 }); delete bets.come; }
    }
    let np = point, note;
    if (!point) {
      if (n === 7 || n === 11) { win('pass', 'Pass line', 1); lose('dp', "Don't pass"); note = `${n} on the come-out. Pass line wins right away.`; }
      else if (n === 12) { lose('pass', 'Pass line'); push('dp', "Don't pass"); note = "12 is craps. Pass loses, and don't pass only pushes."; }
      else if (n === 2 || n === 3) { lose('pass', 'Pass line'); win('dp', "Don't pass", 1); note = `${n} is craps. Pass loses.`; }
      else { np = n; note = `The point is ${n}. Now pass needs another ${n} before a 7.`; }
    } else if (n === point) {
      win('odds', 'Odds', L.ODDS[point]); win('pass', 'Pass line', 1); lose('lay', 'Lay odds'); lose('dp', "Don't pass"); np = 0; note = `${n}, the point is made. Pass wins and a new come-out starts.`;
    } else if (n === 7) {
      lose('odds', 'Odds'); lose('pass', 'Pass line'); win('lay', 'Lay odds', 1 / L.ODDS[point]); win('dp', "Don't pass", 1); np = 0; note = 'Seven out. Pass loses and the dice move to the next shooter.';
    } else note = `${n}. Not the point (${point}) and not a 7, so line bets wait.`;
    return { n, point: np, back, lost, ev, note };
  };

  /* ---------- Video poker, 9/6 Jacks or Better, pay per 1 staked at max coins ---------- */
  const pop = new Uint8Array(8192); for (let i = 1; i < 8192; i++) pop[i] = pop[i >> 1] + (i & 1);
  const strt = new Uint8Array(8192); for (let i = 0; i < 8192; i++) if (pop[i] === 5 && topStraight(i) >= 0) strt[i] = 1;
  L.vp = (a, b, c, d, e) => {
    const ra = a % 13, A = 1 << ra, B = 1 << (b % 13), C = 1 << (c % 13), D = 1 << (d % 13), E = 1 << (e % 13), m = A | B | C | D | E, k = pop[m];
    if (k === 5) {
      const s = (a / 13) | 0, f = s === ((b / 13) | 0) && s === ((c / 13) | 0) && s === ((d / 13) | 0) && s === ((e / 13) | 0);
      if (strt[m]) return f ? (m === 7936 ? 800 : 50) : 4;
      return f ? 6 : 0;
    }
    const x = A ^ B ^ C ^ D ^ E;
    if (k === 4) return (m ^ x) >= 512 ? 1 : 0;
    if (k === 3) return pop[x] === 3 ? 3 : 2;
    const same = (A === B) + (A === C) + (A === D) + (A === E);
    return same === 0 || same === 3 ? 25 : 9;
  };
  L.VPN = { 800: 'Royal flush', 50: 'Straight flush', 25: 'Four of a kind', 9: 'Full house', 6: 'Flush', 4: 'Straight', 3: 'Three of a kind', 2: 'Two pair', 1: 'Jacks or better', 0: 'No win' };
  /* Exact average return of keeping the cards in mask (bit i keeps card i) */
  L.vpEV = (hand, mask) => {
    const keep = hand.filter((_, i) => (mask >> i) & 1), left = []; for (let c = 0; c < 52; c++) if (!hand.includes(c)) left.push(c);
    const n = 5 - keep.length, h = keep.concat([0, 0, 0, 0, 0]), o = keep.length; let sum = 0, cnt = 0;
    const go = (at, i) => {
      if (at === 5) { sum += L.vp(h[0], h[1], h[2], h[3], h[4]); cnt++; return; }
      for (let j = i; j <= 47 - (5 - at); j++) { h[at] = left[j]; go(at + 1, j + 1); }
    };
    if (n === 0) return L.vp(...hand);
    go(o, 0); return sum / cnt;
  };

  /* ---------- Index plays (Hi-Lo, 4-8 decks, Don Schlesinger's "Illustrious 18") ---------- */
  L.I18 = [
    ['Insurance', 'A', 3, 'Take it', 'Skip it'], ['16', '10', 0, 'Stand', 'Hit'], ['15', '10', 4, 'Stand', 'Hit'], ['10,10', '5', 5, 'Split', 'Stand'], ['10,10', '6', 4, 'Split', 'Stand'],
    ['10', '10', 4, 'Double', 'Hit'], ['12', '3', 2, 'Stand', 'Hit'], ['12', '2', 3, 'Stand', 'Hit'], ['11', 'A', 1, 'Double', 'Hit'], ['9', '2', 1, 'Double', 'Hit'], ['10', 'A', 4, 'Double', 'Hit'],
    ['9', '7', 3, 'Double', 'Hit'], ['16', '9', 5, 'Stand', 'Hit'], ['13', '2', -1, 'Stand', 'Hit'], ['12', '4', 0, 'Stand', 'Hit'], ['12', '5', -2, 'Stand', 'Hit'], ['12', '6', -1, 'Stand', 'Hit'], ['13', '3', -2, 'Stand', 'Hit']
  ];
  L.units = tc => tc < 2 ? 1 : tc < 3 ? 2 : tc < 4 ? 3 : 5;
}
if (typeof module !== 'undefined') module.exports = L;
