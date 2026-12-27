/* Screens, tables and drills. Rules live in logic.js and teaching text in content.js. */
{
  const $ = s => document.querySelector(s), view = $('#view'), sheet = $('#sheet');
  const ORDER = ['blackjack', 'craps', 'roulette', 'baccarat', 'threecard', 'uth', 'poker'];
  const KEY = 'casino-how-to-v1';
  const S = { stacks: {}, coach: true, guess: false, chip: 25, buy: 1000, done: {}, h17: true, dz: false, acc: { ok: 0, n: 0 }, cnt: { ok: 0, n: 0 }, cfg: { decks: 6, bots: 1, every: 2 } };
  const T = {}; // live tables, by game
  let V = { g: null, tab: null, sub: null }, tutAt = {}, D = null, shown = new Set(), toast = '', asking = null;

  /* ---------- Saving: chips on the table count as yours ---------- */
  const pack = () => { const o = structuredClone(S); for (const k in o.stacks) o.stacks[k].s += T[k]?.out || 0; return o; };
  const save = () => {
    const d = JSON.stringify(pack());
    try { localStorage.setItem(KEY, d); } catch { }
    try { webkit.messageHandlers.save.postMessage(d); } catch { } // iPhone app: GameView.swift keeps a second copy
  };
  const load = d => { if (d && d.stacks) for (const k in S) if (k in d) S[k] = d[k]; };
  try { load(JSON.parse(localStorage.getItem(KEY))); } catch { }

  /* ---------- Small pieces ---------- */
  const money = n => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-CA', { minimumFractionDigits: Math.abs(n % 1) > .004 ? 2 : 0, maximumFractionDigits: 2 });
  const sign = n => n > 0 ? '+' + n : n < 0 ? '\u2212' + -n : '0';
  const net = n => n > 0 ? `<span class="good">You are up ${money(n)}</span>` : n < 0 ? `<span class="bad">You lost ${money(-n)}</span>` : 'You broke even';
  const pct = n => (n * 100).toFixed(0) + '%';
  const btn = (label, act, o = {}) => `<button class="btn ${o.c || ''}" data-act="${act}" ${o.d ? Object.entries(o.d).map(([k, v]) => `data-${k}="${v}"`).join(' ') : ''} ${o.off ? 'disabled' : ''}>${label}</button>`;
  const seg = (act, now, opts, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, t]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${String(v) === String(now)}">${t}</button>`).join('')}</div>`;
  const SU = ['\u2663\uFE0E', '\u2666\uFE0E', '\u2665\uFE0E', '\u2660\uFE0E'], SN = ['clubs', 'diamonds', 'hearts', 'spades'];
  const cardTxt = c => L.RANKS[c % 13] + SU[(c / 13) | 0];
  const card = (c, key, cls = '') => {
    let nw = ''; if (key) { key += c; if (!shown.has(key)) { shown.add(key); nw = ' new'; } }
    if (c == null || c < 0) return `<span class="card x ${cls}${nw}" role="img" aria-label="face-down card"></span>`;
    const s = (c / 13) | 0; return `<span class="card ${s === 1 || s === 2 ? 'r' : ''} ${cls}${nw}" role="img" aria-label="${L.RANKS[c % 13]} of ${SN[s]}"><b>${L.RANKS[c % 13]}</b><i>${SU[s]}</i></span>`;
  };
  const cards = (cs, key, cls) => `<div class="cards">${cs.map((c, i) => card(c, key && key + i + ':', cls)).join('')}</div>`;
  const PIP = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  const die = (n, roll) => `<span class="die ${roll ? 'roll' : ''}" role="img" aria-label="${n}">${PIP[n].map(p => `<i style="grid-area:${(p / 3 | 0) + 1}/${p % 3 + 1}"></i>`).join('')}</span>`;
  const score = (text, what) => `<div class="score"><p class="lab">${text}</p><button data-act="rescore" data-v="${what}">Reset score</button></div>`;
  const coach = (h, t) => S.coach ? `<div class="coach"><b>${h}</b>${t}</div>` : '';
  const bars = (rows, max, unit = '%') => `<div class="bars">${rows.map(([n, v, w, t]) => `<div class="b"><span>${n}</span><b>${t ?? v + unit}</b><i class="${w ? 'w' : ''}" style="width:${Math.max(.6, v / max * 100)}%"></i></div>`).join('')}</div>`;

  /* ---------- Chips ---------- */
  const st = k => S.stacks[k];
  const take = (k, a) => { if (a > st(k).s + 1e-9) { toast = 'Not enough chips for that.'; return false; } st(k).s -= a; T[k].out += a; return true; };
  const settle = (k, back, cleared) => { st(k).s = Math.round((st(k).s + back) * 100) / 100; T[k].out = Math.max(0, Math.round((T[k].out - cleared) * 100) / 100); };
  const chipRow = () => `<div class="chips" role="group" aria-label="Chip size">${[5, 25, 100, 500].map(v => `<button class="chip c${v}" data-act="chip" data-v="${v}" aria-pressed="${S.chip === v}" aria-label="$${v} chip">${v}</button>`).join('')}</div>`;
  // Resetting: offered at the top when the chips run out, and at the foot of the table at any time between bets
  const BUYS = [[200, '$200'], [500, '$500'], [1000, '$1,000'], [5000, '$5,000']];
  const low = k => st(k).s < (k === 'uth' ? 10 : 5) && !T[k]?.out;
  const resetPanel = (k, title) => `<div class="reset"><b>${title}</b>Pick how many demo chips to start again with.<div style="margin:10px 0">${seg('buy', S.buy, BUYS, 'New chips')}</div><div class="row fill">${btn(`Reset to ${money(S.buy)}`, 'rebuy', { c: 'go', d: { k } })}${low(k) ? '' : btn('Keep my chips', 'keep', { c: 'line' })}</div></div>`;
  const resetFoot = k => !st(k) || low(k) ? '' : `<section class="tablew" style="padding-top:0">${asking === k && !T[k]?.out ? resetPanel(k, 'Reset your chips?') : `<div class="row">${btn('Reset chips', 'askreset', { c: 'line', d: { k }, off: !!T[k]?.out })}${T[k]?.out ? '<span class="small">Finish or clear your bets first.</span>' : ''}</div>`}</section>`;
  const bar = k => { const x = st(k), n = x.s + (T[k]?.out || 0) - x.start; return `<div class="bar"><div><span class="lab">Demo chips</span><br><b>${money(x.s)}</b></div><div><span class="lab">This visit</span><br><b class="${n > 0 ? 'good' : n < 0 ? 'bad' : ''}">${n > 0 ? '+' : ''}${money(n)}</b></div><button class="btn line sp" data-act="coach" aria-pressed="${S.coach}">Coach ${S.coach ? 'on' : 'off'}</button></div>${low(k) ? resetPanel(k, 'You are out of chips') : ''}${toast ? `<p class="bad" role="status">${toast}</p>` : ''}`; };
  const spot = (k, label, sub, amt, o = {}) => `<button class="spot" data-act="${o.act || 'spot'}" data-k="${k}" ${o.off ? 'disabled' : ''}>${label}${sub ? `<small>${sub}</small>` : ''}${amt ? `<span class="amt">${money(amt)}</span>` : ''}</button>`;

  const sit = k => {
    const n = k === 'count' ? 'the counting table' : GAMES[k].name, broke = st(k);
    return `<section class="tablew" style="padding-block:26px"><h2>${broke ? 'Out of chips. Buy in again?' : `Play ${n} with ${money(S.buy)} of demo chips?`}</h2><p>${broke ? 'On a real night, this is where you go home. Here it costs nothing.' : 'The chips are pretend and have no value.'}</p>
      ${seg('buy', S.buy, BUYS, 'Buy-in')}
      <div class="row fill">${btn('Yes, coach me as I play', 'sit', { c: 'go', d: { k, c: 1 } })}${btn('Yes, just deal', 'sit', { d: { k, c: 0 } })}</div>${k === 'count' ? '' : btn('Show me the tutorial first', 'tab', { c: 'line', d: { v: 'learn' } })}</section>`;
  };
  const fresh = {
    blackjack: () => ({ phase: 'bet', shoe: [], bet: 25, hands: [], dealer: [], bots: [], seen: [], out: 0, id: 0 }),
    count: () => ({ phase: 'bet', shoe: [], bet: 25, hands: [], dealer: [], bots: [], seen: [], out: 0, id: 0, since: 0, mark: 0, played: 0 }),
    craps: () => ({ point: 0, bets: {}, dice: [3, 4], undo: [], out: 0, rolls: [] }),
    roulette: () => ({ bets: {}, mode: 1, undo: [], hist: [], ang: 0, out: 0 }),
    baccarat: () => ({ bets: {}, undo: [], shoe: [], hist: [], out: 0, id: 0 }),
    threecard: () => ({ phase: 'bet', ante: 25, pp: 0, out: 0, id: 0 }),
    uth: () => ({ phase: 'bet', ante: 25, trips: 0, out: 0, id: 0 }),
    poker: () => ({ phase: 'bet', bet: 25, out: 0, id: 0 }),
  };
  const table = k => T[k] || (T[k] = fresh[k]());

  /* ---------- Blackjack (also the counting table) ---------- */
  const decksOf = k => k === 'count' ? S.cfg.decks : 6, botsOf = k => k === 'count' ? +S.cfg.bots : 0;
  const drawC = (t, k, seen = true) => { if (!t.shoe.length) t.shoe = L.shoe(decksOf(k)); const c = t.shoe.pop(); if (seen) t.seen.push(c); return c; };
  const trueNow = t => L.running(t.seen) / Math.max(.5, t.shoe.length / 52);
  const bj = {
    deal(k) {
      const t = table(k), d = decksOf(k), nb = botsOf(k); if (t.bet < 5) { toast = 'The minimum bet is $5.'; return; }
      if (!take(k, t.bet)) return;
      t.shuffled = false;
      if (t.shoe.length < Math.max(d * 13, nb * 5 + 12)) { t.shoe = L.shoe(d); t.seen = []; t.mark = 0; t.shuffled = true; }
      t.id++; t.fb = ''; t.hint = false; t.ins = 0; t.insMsg = ''; t.staked = t.bet; t.msg = ''; t.hole = true; t.cur = 0;
      const h = { cards: [], bet: t.bet }; t.hands = [h]; t.bots = Array.from({ length: nb }, () => ({ cards: [] })); t.dealer = [];
      for (let i = 0; i < 2; i++) { t.bots.forEach(b => b.cards.push(drawC(t, k))); h.cards.push(drawC(t, k)); t.dealer.push(drawC(t, k, i === 0)); }
      if (t.dealer[0] % 13 === 12) t.phase = 'ins'; else bj.peek(k);
    },
    insure(k, yes) {
      const t = table(k), good = k === 'count' && trueNow(t) >= 3;
      if (yes) { const a = t.bet / 2; if (!take(k, a)) return; t.ins = a; t.staked += a; }
      t.fb = yes === good ? ['Right call', good ? 'At a true count of +3 or more, insurance finally pays for itself.' : 'Insurance wins about 31% of the time and needs 33% to break even.'] : ['Not this time', good ? 'The true count is +3 or more. This is the one time counters take it.' : 'Insurance is a separate bet with a house edge of roughly 7%. Skip it, even with a 20.'];
      bj.peek(k);
    },
    peek(k) {
      const t = table(k), db = L.isBJ(t.dealer), pb = L.isBJ(t.hands[0].cards);
      if (db) { bj.flip(t); if (t.ins) { settle(k, t.ins * 3, t.ins); t.insBack = t.ins * 3; } return bj.finish(k); }
      if (t.ins) { settle(k, 0, t.ins); }
      t.insBack = 0;
      for (const b of t.bots) for (; ;) { const a = L.basic(b.cards, t.dealer[0], { h17: S.h17, dbl: false, split: false, surr: false }); if (a !== 'H') break; b.cards.push(drawC(t, k)); }
      if (pb) { t.hands[0].done = true; return bj.dealer(k); }
      t.phase = 'play';
    },
    flip(t) { if (t.hole) { t.hole = false; t.seen.push(t.dealer[1]); } },
    opts(k) { const t = table(k), h = t.hands[t.cur], two = h.cards.length === 2, rich = st(k).s >= h.bet; return { h17: S.h17, dbl: two && rich && !h.ace, split: two && rich && t.hands.length < 4 && !h.ace && L.bjVal(h.cards[0] % 13) === L.bjVal(h.cards[1] % 13), surr: two && t.hands.length === 1 }; },
    act(k, a) {
      const t = table(k), h = t.hands[t.cur], o = bj.opts(k), best = L.basic(h.cards, t.dealer[0], o), ok = a === best; t.hint = false;
      S.acc.n++; if (ok) S.acc.ok++;
      t.fb = [ok ? `${NAME[a]}. That is the chart play` : `The chart says ${NAME[best].toLowerCase()} here`, whyBJ(h.cards, t.dealer[0], best)];
      if (a === 'R') { h.done = h.surr = true; settle(k, h.bet / 2, h.bet); h.back = h.bet / 2; }
      if (a === 'S') h.done = true;
      if (a === 'D') { if (!take(k, h.bet)) return; t.staked += h.bet; h.bet *= 2; h.dbl = h.done = true; h.cards.push(drawC(t, k)); }
      if (a === 'H') h.cards.push(drawC(t, k));
      if (a === 'P') {
        if (!take(k, h.bet)) return; t.staked += h.bet; const ace = h.cards[0] % 13 === 12, n = { cards: [h.cards.pop()], bet: h.bet, split: true, ace };
        h.split = true; h.ace = ace; h.cards.push(drawC(t, k)); n.cards.push(drawC(t, k)); t.hands.splice(t.cur + 1, 0, n); if (ace) h.done = n.done = true;
      }
      for (const x of t.hands) if (L.bjTotal(x.cards).t >= 21) x.done = true;
      while (t.cur < t.hands.length && t.hands[t.cur].done) t.cur++;
      if (t.cur >= t.hands.length) bj.dealer(k);
    },
    dealer(k) { const t = table(k); t.phase = 'dealer'; t.paused = false; bj.flip(t); bj.later(k); },
    /* The counting table goes slower, so there is time to count or to pause. */
    later(k) { const t = T[k], id = t.id; clearTimeout(t.timer); t.timer = setTimeout(() => { if (T[k] !== t || t.id !== id || t.phase !== 'dealer' || t.paused) return; bj.step(k); if (t.phase === 'dealer') bj.later(k); render(); save(); }, k === 'count' ? 1200 : 650); },
    step(k) {
      const t = T[k], { t: n, soft } = L.bjTotal(t.dealer), live = t.hands.some(h => !h.surr && L.bjTotal(h.cards).t <= 21 && !(L.isBJ(h.cards) && !h.split)) || t.bots.some(b => L.bjTotal(b.cards).t <= 21);
      if (live && (n < 17 || (n === 17 && soft && S.h17))) t.dealer.push(drawC(t, k)); else bj.finish(k);
    },
    pause(on) { const t = T.count; if (!t || t.phase !== 'dealer' || !!t.paused === on) return; t.paused = on; if (on) clearTimeout(t.timer); else bj.later('count'); },
    finish(k) {
      const t = table(k), db = L.isBJ(t.dealer), dt = L.bjTotal(t.dealer).t; let back = t.insBack || 0; t.phase = 'done'; t.paused = false; t.cur = -1;
      for (const h of t.hands) {
        if (h.surr) { back += h.back; h.res = 'Surrendered'; continue; }
        const n = L.bjTotal(h.cards).t, nat = L.isBJ(h.cards) && !h.split; let r;
        if (n > 21) [r, h.res] = [0, 'Bust']; else if (nat && !db) [r, h.res] = [2.5, 'Blackjack, pays 3 to 2']; else if (db && !nat) [r, h.res] = [0, 'Dealer has blackjack'];
        else if (dt > 21) [r, h.res] = [2, 'Dealer busts, you win']; else [r, h.res] = n > dt ? [2, 'Win'] : n < dt ? [0, 'Lose'] : [1, 'Push'];
        settle(k, h.bet * r, h.bet); back += h.bet * r;
      }
      t.insBack = 0; t.net = back - t.staked; t.msg = net(t.net);
      if (k === 'count') { t.since++; t.played++; t.due = t.since >= S.cfg.every; }
    },
  };
  const NAME = { H: 'Hit', S: 'Stand', D: 'Double', P: 'Split', R: 'Surrender' };
  const whyBJ = (cs, up, a) => {
    const { t, soft } = L.bjTotal(cs), v = L.bjVal(up % 13), u = v === 11 ? 'an ace' : v === 8 ? 'an 8' : 'a ' + v, b = pct(L.dealerBust(v, S.h17)), p = L.bjVal(cs[0] % 13);
    if (a === 'R') return `${t} against ${u} wins so rarely that giving up half your bet loses less than playing on.`;
    if (a === 'P') return p === 11 ? 'Two aces are a clumsy 12. Split, each one starts from 11.' : p === 8 ? 'Together the 8s make 16, the worst total. Apart, each has a fair chance at 18.' : p === 9 ? `18 is decent, but against ${u} two hands starting from 9 earn more.` : `The dealer shows ${u}. Two hands starting from ${p} do better than one hand of ${t}.`;
    if (a === 'D') return v <= 6 ? `The dealer busts ${b} of the time with ${u} up. You are ahead, so get more money out.` : `You are the favourite with ${t} against ${u}. One card is often enough.`;
    if (a === 'S') return t >= 19 ? `${t} is already strong. Another card can only hurt.` : t >= 17 ? `${soft ? 'Soft ' : ''}${t} holds up better than drawing here.` : `Stand and let the dealer risk it. With ${u} up they bust ${b} of the time.`;
    if (soft) return `The ace can drop to 1, so one card cannot bust you, and ${t} rarely wins against ${u}.`;
    if (t <= 11) return `No single card can bust ${t}, so take one.`;
    return v <= 3 ? `The dealer is not weak enough with ${u}, and only a ten-value card busts your 12.` : `With ${u} up the dealer busts only ${b} of the time. Standing on ${t} waits for a miracle.`;
  };
  const tot = cs => { const { t, soft } = L.bjTotal(cs); return L.isBJ(cs) ? 'Blackjack' : t > 21 ? `Bust, ${t}` : (soft && t < 21 ? 'Soft ' : '') + t; };
  const bjView = k => {
    if (!st(k) || (st(k).s < 5 && !table(k).out && table(k).phase !== 'done')) return sit(k);
    const t = table(k), cnt = k === 'count'; if (cnt && t.check) return checkView(t);
    const o = t.phase === 'play' ? bj.opts(k) : null, id = k + t.id;
    let ctl = '';
    if (t.phase === 'bet' || t.phase === 'done') {
      const due = cnt && t.due && t.phase === 'done';
      ctl = due ? btn('Count check: what is the count?', 'check', { c: 'go' }) : `${chipRow()}<div class="row fill">${btn(t.phase === 'done' ? `Next hand, ${money(t.bet)}` : `Deal, ${money(t.bet)}`, 'bjdeal', { c: 'go', d: { k }, off: t.bet < 5 })}${btn('Clear bet', 'bjclear', { d: { k } })}</div><p class="lab">Tap chips to add to your bet of ${money(t.bet)}.</p>`;
    } else if (t.phase === 'ins') ctl = `<p class="msg">Dealer shows an ace. Insurance for ${money(t.bet / 2)}?</p><div class="row fill">${btn('No insurance', 'ins', { c: 'go', d: { k, v: 0 } })}${btn('Take it', 'ins', { d: { k, v: 1 } })}</div>`;
    else if (t.phase === 'play') ctl = `<div class="row fill">${['H', 'S'].map(a => btn(NAME[a], 'bj', { c: 'go', d: { k, v: a } })).join('')}</div><div class="row fill">${[['D', o.dbl], ['P', o.split], ['R', o.surr]].map(([a, on]) => btn(NAME[a], 'bj', { d: { k, v: a }, off: !on })).join('')}</div>${btn('Hint', 'hint', { c: 'line', d: { k } })}`;
    else ctl = !cnt ? '<p class="msg">Dealer plays...</p>' : `<p class="msg" role="status">${t.paused ? 'Paused. Catch up on your count.' : 'Dealer plays...'}</p><div class="row fill">${btn(t.paused ? 'Continue' : 'Pause', 'bjpause', { c: 'go' })}${t.paused ? btn('One step', 'bjstep') : ''}</div>`;
    let co = '';
    if (t.hint && o) { const a = L.basic(t.hands[t.cur].cards, t.dealer[0], o); co = `<div class="coach"><b>${NAME[a]}</b>${whyBJ(t.hands[t.cur].cards, t.dealer[0], a)}</div>`; }
    else if (t.fb) co = coach(...t.fb); else if (t.phase === 'bet') co = coach('How a hand goes', cnt ? `Play normally and count every card you see, everyone's cards included. I ask for the count after every ${S.cfg.every === 1 ? 'hand' : S.cfg.every + ' hands'}.` : 'Set your bet and deal. After each choice I tell you what the chart says and why. Tap Hint if you want the answer first.');
    return `<section class="tablew">${bar(k)}
      ${t.shuffled ? `<p class="lab">New shoe. ${cnt ? 'The count starts again at 0.' : ''}</p>` : ''}
      ${t.dealer.length ? `<div><span class="lab">Dealer ${t.hole ? 'shows ' + (L.bjVal(t.dealer[0] % 13) === 11 ? 'an ace' : L.bjVal(t.dealer[0] % 13)) : tot(t.dealer)}</span>${cards(t.dealer.map((c, i) => i === 1 && t.hole ? -1 : c), id + 'd')}</div>` : `<div><span class="lab">Dealer ${S.h17 ? 'hits' : 'stands on'} soft 17. Blackjack pays 3 to 2. ${decksOf(k)} deck${decksOf(k) > 1 ? 's' : ''}.</span></div>`}
      ${t.bots.length && t.dealer.length ? `<div class="bots">${t.bots.map((b, i) => `<div><span class="lab">Seat ${i + 1}: ${tot(b.cards)}</span>${cards(b.cards, id + 'b' + i, 'sm')}</div>`).join('')}</div>` : ''}
      ${t.hands.length && t.dealer.length ? `<div class="hands">${t.hands.map((h, i) => `<div class="hand ${i === t.cur && t.phase === 'play' ? 'on' : ''}"><span class="lab">You: ${tot(h.cards)}. ${money(h.bet)}${h.res ? '. ' + h.res : ''}</span>${cards(h.cards, id + 'h' + i + '-')}</div>`).join('')}</div>` : ''}
      ${t.phase === 'done' ? `<p class="msg" role="status">${t.msg}</p>` : ''}${ctl}${co}
      ${S.acc.n ? score(`Chart accuracy: ${S.acc.ok} of ${S.acc.n} decisions (${pct(S.acc.ok / S.acc.n)})`, 'acc') : ''}</section>`;
  };

  /* ---------- Counting: check-in ---------- */
  const stepper = v => `<div class="step"><button class="btn" data-act="step" data-v="-1" aria-label="One less">\u2212</button><output aria-live="polite">${sign(v)}</output><button class="btn" data-act="step" data-v="1" aria-label="One more">+</button></div>`;
  const seq = (cs, from) => { let n = from; return `<div class="seq">${cs.map(c => { n += L.hilo(c); return `<div>${card(c, null, 'sm')}<br>${sign(L.hilo(c))}<br><span class="small">${sign(n)}</span></div>`; }).join('')}</div>`; };
  const checkView = t => {
    const q = t.check, rc = L.running(t.seen), left = t.shoe.length / 52, total = S.cfg.decks, tc = rc / Math.max(.5, left), from = L.running(t.seen.slice(0, t.mark));
    const tray = `<div><span class="lab">Discard tray: ${t.seen.length} of ${total * 52} cards are out</span><div class="tray"><i style="width:${t.seen.length / total / 52 * 100}%"></i></div></div>`;
    let h = `<section class="tablew"><h2>Count check</h2>`;
    if (q.at === 1) h += `<p>What is the running count since the shoe was shuffled?</p>${stepper(q.v)}<div class="row fill">${btn('Check it', 'answer', { c: 'go' })}</div>`;
    else {
      const ok = q.rc === rc;
      h += `<p class="msg ${ok ? 'good' : 'bad'}" role="status">${ok ? `Correct. The running count is ${sign(rc)}.` : `You said ${sign(q.rc)}. The running count is ${sign(rc)}.`}</p>`;
      if (q.at === 2) h += `${ok ? '' : `<p>Walk through it. Under each card: its value, then the running count.${t.mark ? ` You started this stretch at ${sign(from)}.` : ''}</p>${seq(t.seen.slice(t.mark), from)}`}
        ${total > 1 ? `${tray}<p>Now the true count. Estimate how many decks are left, then divide.</p>${stepper(q.v)}<div class="row fill">${btn('Check it', 'answer', { c: 'go' })}</div>` : endCheck(rc, tc, left)}`;
      if (q.at === 3) h += `${tray}<p class="msg ${q.tok ? 'good' : 'bad'}" role="status">${q.tok ? 'Good.' : `You said ${sign(q.tc)}.`} ${sign(rc)} divided by about ${left.toFixed(1)} decks is ${tc < 0 ? '\u2212' : ''}${Math.abs(tc).toFixed(1)}.</p>${endCheck(rc, tc, left)}${ok ? `<details><summary style="min-height:44px;padding:10px 0;cursor:pointer;font-weight:700">See every card since the last check</summary>${seq(t.seen.slice(t.mark), from)}</details>` : ''}`;
    }
    return h + (S.cnt.n ? score(`Running counts right: ${S.cnt.ok} of ${S.cnt.n}`, 'cnt') : '') + '</section>';
  };
  const endCheck = (rc, tc) => { const u = L.units(tc), e = -.5 + .5 * tc; return `<div class="coach"><b>Next bet: ${u} unit${u > 1 ? 's' : ''}</b>${tc >= 2 ? `High cards are due. Your edge is roughly ${e.toFixed(1)}%, so this is when a counter bets more.` : tc >= 1 ? 'About even with the house. Stay at your minimum.' : 'The house is ahead. Bet the minimum, or sit out.'}</div>${btn('Back to the table', 'endcheck', { c: 'go' })}`; };

  /* ---------- Craps ---------- */
  const UNIT68 = { 5: 6, 25: 30, 100: 120, 500: 600 };
  const EDGE = { pass: 'Pass line: 1.41% edge. The standard starting bet.', dp: "Don't pass: 1.36%. Slightly better, but you win when the shooter loses.", odds: 'Odds: no house edge at all. The best bet in the building.', lay: 'Lay odds: no house edge. You risk more to win less.', come: 'Come: 1.41%, the same as pass.', place6: 'Place 6: 1.52%. Good value.', place8: 'Place 8: 1.52%. Good value.', place5: 'Place 5: 4%. The 6 or 8 is cheaper.', place9: 'Place 9: 4%. The 6 or 8 is cheaper.', place4: 'Place 4: 6.67%. Expensive.', place10: 'Place 10: 6.67%. Expensive.', field: 'Field: 2.78% here, because 12 pays 3 to 1. If it pays 2 to 1, the edge is 5.56%.', any7: 'Any seven: 16.67%. The worst bet on the table.', anyc: 'Any craps: 11.11%. Skip it.', hard4: 'Hard 4: 11.11%. Skip it.', hard10: 'Hard 10: 11.11%. Skip it.', hard6: 'Hard 6: 9.09%. Place 6 instead.', hard8: 'Hard 8: 9.09%. Place 8 instead.' };
  const crapsTap = b => {
    const t = table('craps'), B = t.bets; let a = b === 'place6' || b === 'place8' ? UNIT68[S.chip] : S.chip;
    if (b === 'odds') a = Math.min(a, L.MAXODDS[t.point] * B.pass - (B.odds || 0)); if (b === 'lay') a = Math.min(a, 6 * B.dp - (B.lay || 0));
    if (a <= 0) { toast = b === 'odds' ? `You are at the limit: ${L.MAXODDS[t.point]}x odds on a ${t.point}.` : 'You are at the limit of 6x.'; return; }
    if (!take('craps', a)) return; B[b] = (B[b] || 0) + a; t.undo.push([b, a]); t.tip = EDGE[b];
  };
  const crapsView = () => {
    const k = 'craps'; if (!st(k) || (st(k).s < 5 && !table(k).out && !table(k).rolls.length)) return sit(k); const t = table(k), B = t.bets, p = t.point;
    const tip = t.tip || (p ? B.pass && !B.odds ? `The point is ${p}. Add odds behind your pass line, up to ${L.MAXODDS[p]}x. It is the only bet with no house edge.` : 'Roll until the point or a 7. Want another number working? Try a come bet, or place the 6 or 8.' : B.pass || B.dp ? 'Your line bet is down. Roll the come-out: 7 or 11 wins for pass, 2, 3 or 12 loses.' : 'Pick a chip and tap Pass line, then roll. That is all you need to begin.');
    const chose = t.tip ? 'About that bet' : 'What to do now';
    return `<section class="tablew">${bar(k)}
      <div class="row"><span class="puck ${p ? 'on' : ''}">${p ? 'ON' : 'OFF'}</span><b>${p ? `Point is ${p}` : 'Come-out roll'}</b><span class="row" style="margin-left:auto">${die(t.dice[0], t.anim)}${die(t.dice[1], t.anim)}</span></div>
      <p class="msg" role="status">${t.note || 'Place a bet, then roll.'}${t.last != null && t.last !== 0 ? ` <span class="${t.last > 0 ? 'good' : 'bad'}">${t.last > 0 ? '+' : ''}${money(t.last)}</span>` : ''}</p>
      ${t.ev?.length ? `<div class="log">${t.ev.map(e => `<div><span>${e.name}</span><b class="${e.w > 0 ? 'good' : e.w < 0 ? 'bad' : ''}">${e.move ? '' : e.w ? (e.w > 0 ? '+' : '') + money(e.w) : 'push'}</b></div>`).join('')}</div>` : ''}
      <div class="row fill">${btn('Roll the dice', 'roll', { c: 'go', off: !t.out })}${btn('Undo', 'cundo', { off: !t.undo.length })}${btn('Take down', 'cdown', { off: !Object.keys(B).some(x => /place|hard|odds|lay/.test(x)) })}</div>
      ${coach(chose, tip)}${chipRow()}
      <div class="spots g6">${[4, 5, 6, 8, 9, 10].map(n => spot('place' + n, n === 6 ? 'Six' : n === 9 ? 'Nine' : n, { 4: '9:5', 5: '7:5', 6: '7:6', 8: '7:6', 9: '7:5', 10: '9:5' }[n], (B['place' + n] || 0) + (B['come' + n] || 0), {})).join('')}</div>
      <p class="lab">Place bets on numbers. They rest while the puck is off.${[4, 5, 6, 8, 9, 10].filter(n => B['come' + n]).map(n => ` Come bet on ${n}: ${money(B['come' + n])}.`).join('')}</p>
      <div class="spots g2">${spot('pass', 'Pass line', '1 to 1', B.pass, { off: !!p })}${spot('odds', 'Odds', 'true odds', B.odds, { off: !p || !B.pass })}${spot('dp', "Don't pass", '1 to 1, 12 pushes', B.dp, { off: !!p })}${spot('lay', 'Lay odds', 'true odds', B.lay, { off: !p || !B.dp })}${spot('come', 'Come', 'once a point is on', B.come, { off: !p })}${spot('field', 'Field', '2, 3, 4, 9, 10, 11, 12', B.field)}</div>
      <p class="lab">Centre bets: poor value, here so you can see why.</p>
      <div class="spots g3">${spot('hard6', 'Hard 6', '9 to 1', B.hard6)}${spot('hard8', 'Hard 8', '9 to 1', B.hard8)}${spot('any7', 'Any seven', '4 to 1', B.any7)}${spot('hard4', 'Hard 4', '7 to 1', B.hard4)}${spot('hard10', 'Hard 10', '7 to 1', B.hard10)}${spot('anyc', 'Any craps', '7 to 1', B.anyc)}</div>
      ${t.rolls.length ? `<p class="lab">Last rolls: ${t.rolls.slice(-12).join(', ')}</p>` : ''}</section>`;
  };

  /* ---------- Roulette ---------- */
  const rn = n => n === 37 ? '00' : n, rc = n => n === 0 || n === 37 ? 'G' : L.RED.has(n) ? 'R' : 'B';
  const RN = { red: 'Red', black: 'Black', odd: 'Odd', even: 'Even', low: '1 to 18', high: '19 to 36', d1: '1st dozen', d2: '2nd dozen', d3: '3rd dozen', c1: 'Column 1', c2: 'Column 2', c3: 'Column 3' };
  const rName = k => RN[k] || k.slice(2).split('-').map(n => rn(+n)).join(', ');
  const RHINT = { 1: 'Tap a number.', 2: 'Tap near the edge between two numbers.', 3: 'Tap any number in the row.', 4: 'Tap near the point where four numbers meet. For 1, 2, 4 and 5, tap the lower right of the 1.', 6: 'Tap near the line between two rows.' }, RSIZE = { 1: 'One number', 2: 'Two numbers', 3: 'Three numbers', 4: 'Four numbers', 6: 'Six numbers' };
  /* Where a chip sits on the layout, in percent. Rows of three and six go on the left edge, as at a table. */
  const rChip = (b, a) => { const ns = L.rNums(b), z = ns[0] === 0 || ns[0] === 37, avg = f => ns.reduce((s, n) => s + f(n), 0) / ns.length, side = ns.length === 3 || ns.length === 6; const x = z ? (S.dz ? (ns[0] ? 95 : 45) : 95) : side ? 1.5 : (avg(n => (n - 1) % 3) + (ns.length === 1 ? .82 : .5)) / 3 * 100, y = z ? .5 : avg(n => Math.floor((n - 1) / 3)) + 1.5; return `<i class="rc" aria-hidden="true" style="left:${x.toFixed(1)}%;top:${(y / 13 * 100).toFixed(1)}%">${a >= 1000 ? +(a / 1000).toFixed(1) + 'k' : +a.toFixed(1)}</i>`; };
  const wheelSvg = (dz, ang) => { const w = dz ? L.WHEEL2 : L.WHEEL1, a = 360 / w.length, P = (r, d) => { const x = (d - 90) * Math.PI / 180; return `${(100 + r * Math.cos(x)).toFixed(1)} ${(100 + r * Math.sin(x)).toFixed(1)}`; }; return `<svg class="wheel" viewBox="0 0 200 200" role="img" aria-label="Roulette wheel"><circle cx="100" cy="100" r="99" fill="#7c4226"/><g id="rw" style="transform:rotate(${ang}deg)">${w.map((n, i) => `<path d="M${P(90, (i - .5) * a)}A90 90 0 0 1 ${P(90, (i + .5) * a)}L${P(58, (i + .5) * a)}A58 58 0 0 0 ${P(58, (i - .5) * a)}Z" fill="${{ R: '#c8102e', B: '#24060f', G: '#177a45' }[rc(n)]}" stroke="#e6b48d" stroke-width=".7"/><text x="100" y="24" transform="rotate(${i * a} 100 100)" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${rn(n)}</text>`).join('')}<circle cx="100" cy="100" r="57" fill="#b8744a"/><path d="M100 60V140M60 100H140" stroke="#fbe3cf" stroke-width="6"/><circle cx="100" cy="100" r="14" fill="#fbe3cf"/></g><path d="M92 0h16l-8 15z" fill="#ebca82"/></svg>`; };
  const rlView = () => {
    const k = 'roulette'; if (!st(k) || (st(k).s < 5 && !table(k).out && !table(k).hist.length)) return sit(k); const t = table(k), B = t.bets, cov = {}; for (const b in B) if (b.startsWith('n:')) L.rNums(b).forEach(n => cov[n] = 1);
    const cell = n => `<button class="${rc(n)} ${cov[n] ? 'sel' : ''} ${t.last === n ? 'hit' : ''}" data-act="rnum" data-v="${n}">${rn(n)}</button>`, sp = x => spot(x, RN[x], '', B[x], { act: 'rout' });
    return `<section class="tablew">${bar(k)}<div class="row" style="justify-content:space-between">${wheelSvg(S.dz, t.ang)}<div style="flex:1 1 150px">${seg('dz', S.dz, [[false, 'Single zero'], [true, 'Double zero']], 'Wheel')}<p class="lab" style="margin-top:8px">House edge ${S.dz ? '5.26%' : '2.70%'}</p></div></div>
      <p class="msg" role="status">${t.spin ? 'No more bets...' : t.msg || 'Pick a chip, then tap the layout.'}</p>
      <div class="row fill">${btn('Spin', 'spin', { c: 'go', off: !t.out || t.spin })}${btn('Undo', 'rundo', { off: !t.undo.length || t.spin })}${btn('Same again', 'rebet', { off: t.out || !t.prev || t.spin })}</div>
      ${coach(t.cT || 'Start simple', t.cM || 'Tap Red, then Spin. Then try a number. Both cost you the same on average, but numbers swing far more.')}${chipRow()}
      <div>${seg('rmode', t.mode, [[1, 'Single'], [2, 'Split'], [3, 'Street'], [4, 'Corner'], [6, 'Six line']], 'Number bet')}<p class="small" id="rhint" style="margin-top:6px"><b>${RSIZE[t.mode]}, pays ${36 / t.mode - 1} to 1.</b> ${RHINT[t.mode]}</p></div>
      <div class="two" style="gap:12px"><div class="rl">${S.dz ? `<div style="grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:3px">${cell(0)}${cell(37)}</div>` : `<div style="grid-column:1/-1;display:grid">${cell(0)}</div>`}${Array.from({ length: 36 }, (_, i) => cell(i + 1)).join('')}${Object.entries(B).filter(([b]) => b.startsWith('n:')).map(([b, a]) => rChip(b, a)).join('')}</div>
      <div class="spots" style="align-content:start"><div class="spots g2">${['red', 'black', 'odd', 'even', 'low', 'high'].map(sp).join('')}</div><div class="spots g3">${['d1', 'd2', 'd3', 'c1', 'c2', 'c3'].map(sp).join('')}</div>
      ${t.out ? `<div class="log">${Object.entries(B).map(([b, a]) => `<div><span>${rName(b)}</span><b>${money(a)}, pays ${L.rPays(b)} to 1</b></div>`).join('')}</div>` : ''}</div></div>
      ${t.hist.length ? `<div><p class="lab">Past spins. They tell you nothing about the next one.</p><div class="beads">${t.hist.slice(-14).map(n => `<i style="background:${{ R: '#c8102e', B: '#24060f', G: '#177a45' }[rc(n)]}">${rn(n)}</i>`).join('')}</div></div>` : ''}</section>`;
  };
  const spin = () => {
    const k = 'roulette', t = table(k), w = S.dz ? L.WHEEL2 : L.WHEEL1, i = L.rnd(w.length), n = w[i]; t.spin = true; t.last = null; render();
    const target = -i * 360 / w.length, ang = t.ang - 1440 - ((((t.ang - target) % 360) + 360) % 360), el = $('#rw'); if (el) { el.getBoundingClientRect(); el.style.transform = `rotate(${ang}deg)`; }
    setTimeout(() => {
      if (T[k] !== t) return; let back = 0, all = 0; const hits = [];
      for (const b in t.bets) { all += t.bets[b]; if (L.rNums(b).includes(n)) { back += t.bets[b] * (L.rPays(b) + 1); hits.push(rName(b)); } }
      settle(k, back, all); st(k).hands++; t.prev = t.bets; t.bets = {}; t.undo = []; t.spin = false; t.ang = ang % 360; t.last = n; t.hist.push(n);
      t.msg = `${rn(n)}${rc(n) === 'G' ? ', green' : rc(n) === 'R' ? ', red' : ', black'}. ${net(back - all)}`;
      t.cT = hits.length ? 'You hit ' + hits.join('; ') : 'No hit this time'; t.cM = rc(n) === 'G' ? 'Zero beats every outside bet. That is where the house makes its money.' : `You had ${money(all)} on the table. The average cost of that spin is ${money(Math.round(all * (S.dz ? 2 / 38 : 1 / 37) * 100) / 100)}, however you spread it.`;
      save(); if (V.g === k && V.tab === 'play') render();
    }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 300 : 3100);
  };

  /* ---------- Baccarat ---------- */
  /* Dealt one card at a time. It stops at each draw decision: "Show me why" explains it and waits for Next card. "Let me guess" asks you first. */
  const BRULE = { 0: 'always draws', 1: 'always draws', 2: 'always draws', 3: "draws unless Player's third card counts 8", 4: "draws if Player's third card counts 2 to 7", 5: "draws if Player's third card counts 4 to 7", 6: "draws if Player's third card counts 6 or 7", 7: 'always stands' };
  const bacInfo = r => { const pt = L.bacTotal(r.p.slice(0, 2)), bt = L.bacTotal(r.b.slice(0, 2)), pd = r.p.length === 3; return { pt, bt, pd, bd: r.b.length === 3, p3: pd ? L.bacVal(r.p[2]) : null, rule: pd ? `With ${bt}, Banker ${BRULE[bt]}.${bt > 2 && bt < 7 ? ` That card counts ${L.bacVal(r.p[2])}.` : ''}` : `Player stood, so Banker uses the simple rule: 0 to 5 draws, 6 or 7 stands.` }; };
  const bacView = () => {
    const k = 'baccarat', t = table(k); if (!st(k) || (st(k).s < 5 && !t.out && !t.hist.length)) return sit(k);
    const B = t.bets, r = t.res, live = ['deal', 'P', 'B', 'wait'].includes(t.phase), P = r && r.p.slice(0, t.n.p), K = r && r.b.slice(0, t.n.b), x = r && bacInfo(r), ask = t.phase === 'P' || t.phase === 'B';
    const hand = (who, cs, key, win) => `<div class="hand bac ${win ? 'on' : ''}"><span class="lab">${who}${cs.length ? ': ' + L.bacTotal(cs) : ''}</span><div class="cards">${cs.map((c, i) => card(c, key + t.id + '-' + i + ':', i === 2 ? 'third' : '')).join('')}</div></div>`;
    const over = t.phase === 'done';
    return `<section class="tablew">${bar(k)}${r ? `<div class="hands">${hand('Player', P, 'bp', t.phase === 'P' || (over && r.win === 'player'))}${hand('Banker', K, 'bb', t.phase === 'B' || (over && r.win === 'banker'))}</div>` : ''}
      <p class="msg" role="status">${t.msg || 'Bet on Player, Banker or Tie.'}</p>
      ${ask ? `<p>${t.phase === 'P' ? 'Player draws on 0 to 5 and stands on 6 or 7.' : x.rule}</p>${S.guess ? `<div class="row fill">${btn('Draws a card', 'bcall', { c: 'go', d: { v: 1 } })}${btn('Stands', 'bcall', { c: 'go', d: { v: 0 } })}</div>` : btn((t.phase === 'P' ? x.pd : x.bd) ? 'Next card' : 'No card. Continue', 'bcall', { c: 'go', d: { v: '' } })}` : ''}
      ${t.steps?.length && (S.coach || live) ? `<div class="coach"><b>${over ? 'How the hand went' : 'So far'}</b><ol style="margin:4px 0 0;padding-left:20px">${t.steps.map(y => `<li>${y}</li>`).join('')}</ol>${over && t.tieBet ? 'You also bet Tie, which costs about 14.4% over time.' : ''}</div>` : ''}
      ${live ? `<p class="lab">Your bet: ${Object.entries(B).map(([b, a]) => `${money(a)} on ${b[0].toUpperCase() + b.slice(1)}`).join(', ')}</p>` : `<div class="spots g3">${spot('player', 'Player', '1 to 1', B.player)}${spot('tie', 'Tie', '8 to 1', B.tie)}${spot('banker', 'Banker', '0.95 to 1', B.banker)}</div>
      <div class="row fill">${btn('Deal', 'bdeal', { c: 'go', off: !t.out })}${btn('Undo', 'cundo', { off: !t.undo.length })}${btn('Same again', 'rebet', { off: t.out || !t.prev })}</div>${chipRow()}`}
      ${live ? '' : `<div><p class="lab">At each draw decision</p>${seg('bguess', S.guess, [[false, 'Show me why'], [true, 'Let me guess']], 'At each draw decision')}</div>`}
      ${r ? '' : coach('What to do', 'Tap Banker and deal. It has the lowest edge, 1.06%. After the first four cards I stop and explain who gets another card. Tap Next card to see it.')}
      ${t.calls ? score(`Draw calls right: ${t.callsOk} of ${t.calls}`, 'calls') : ''}
      ${t.hist.length ? `<div><p class="lab">Past hands. Players track these, but they predict nothing.</p><div class="beads">${t.hist.slice(-20).map(h => `<i style="background:${{ player: '#1f5fd0', banker: '#c8102e', tie: '#177a45' }[h]}">${h[0].toUpperCase()}</i>`).join('')}</div></div>` : ''}</section>`;
  };
  const bacShow = () => { if (V.g === 'baccarat' && V.tab === 'play') render(); };
  const bacLater = (ms, fn) => { const t = table('baccarat'), id = t.id; setTimeout(() => { if (T.baccarat !== t || t.id !== id) return; fn(t); bacShow(); }, ms); };
  const bacDeal = () => {
    const t = table('baccarat'); if (!t.out || ['deal', 'P', 'B', 'wait'].includes(t.phase)) return; if (t.shoe.length < 20) t.shoe = L.shoe(8);
    t.id++; t.res = L.baccarat(() => t.shoe.pop()); t.n = { p: 1, b: 0 }; t.steps = []; t.undo = []; t.phase = 'deal'; t.msg = 'First card to Player...';
    [['b', 'Then one to Banker...'], ['p', 'Second card to Player...'], ['b', 'Second card to Banker...']].forEach(([w, m], i) => bacLater(750 * (i + 1), t => { t.n[w]++; t.msg = m; }));
    bacLater(3100, t => {
      const x = bacInfo(t.res); t.steps.push(`Two cards each: Player has ${x.pt}, Banker has ${x.bt}.`);
      if (x.pt >= 8 || x.bt >= 8) { t.phase = 'wait'; t.msg = 'A natural. Nobody draws.'; t.steps.push(`${x.pt >= 8 && x.bt >= 8 ? 'Both hands have' : x.pt >= 8 ? 'Player has' : 'Banker has'} a natural 8 or 9, so the hand ends here.`); bacLater(1600, bacEnd); } else bacAsk(t, 'P');
    });
  };
  const bacAsk = (t, who) => {
    const x = bacInfo(t.res), n = who === 'P' ? 'Player' : 'Banker', v = who === 'P' ? x.pt : x.bt;
    t.phase = who; t.msg = S.guess ? `${n} has ${v}. Draw or stand?` : `${n} has ${v}${who === 'B' && v > 2 && x.pd ? `. Player's card counts ${x.p3}` : ''}, so ${n} ${(who === 'P' ? x.pd : x.bd) ? 'gets another card' : 'stands'}.`;
  };
  const bacTurn = (t, who, call) => {
    const x = bacInfo(t.res), pl = who === 'P', d = pl ? x.pd : x.bd; let lead = '';
    if (call != null) { const ok = call === d; t.calls = (t.calls || 0) + 1; t.callsOk = (t.callsOk || 0) + ok; lead = ok ? 'Right. ' : 'Not this time. '; }
    if (d) t.n[pl ? 'p' : 'b'] = 3; t.phase = 'wait';
    const now = L.bacTotal(pl ? t.res.p : t.res.b), n = pl ? 'Player' : 'Banker';
    t.msg = `${lead}${n} ${d ? `draws and now has ${now}` : `stands on ${now}`}.`;
    t.steps.push(pl ? (d ? `Player had ${x.pt}, so it drew. The card counts ${x.p3}, which makes ${now}.` : `Player had ${x.pt}, so it stood.`) : `${x.rule} ${d ? `Banker drew and now has ${now}` : `Banker stood on ${now}`}.`);
    bacLater(call != null ? 1600 : 1200, t => pl ? bacAsk(t, 'B') : bacEnd(t));
  };
  const bacEnd = t => {
    const k = 'baccarat', B = t.bets, r = t.res; let back = 0; const all = t.out;
    if (r.win === 'tie') back = (B.tie || 0) * 9 + (B.player || 0) + (B.banker || 0); else if (r.win === 'player') back = (B.player || 0) * 2; else back = (B.banker || 0) * 1.95;
    settle(k, back, all); t.phase = 'done'; t.tieBet = B.tie; t.prev = B; t.bets = {}; t.hist.push(r.win);
    t.msg = `${r.win === 'tie' ? 'Tie' : r.win === 'player' ? 'Player wins' : 'Banker wins'}, ${Math.max(r.P, r.B)} to ${Math.min(r.P, r.B)}. ${net(back - all)}`; save();
  };

  /* ---------- Three Card Poker ---------- */
  const tcView = () => {
    const k = 'threecard', t = table(k); if (!st(k) || (st(k).s < 5 && !t.out && t.phase !== 'done')) return sit(k); const bet = t.phase === 'bet' || t.phase === 'done';
    return `<section class="tablew">${bar(k)}${t.me ? `<div><span class="lab">Dealer${t.phase === 'done' ? ': ' + L.hand3(L.eval3(t.d)) : ''}</span>${cards(t.phase === 'done' ? t.d : [-1, -1, -1], 'td' + t.id)}</div><div><span class="lab">You: ${L.hand3(L.eval3(t.me))}</span>${cards(t.me, 'tm' + t.id)}</div>` : ''}
      ${t.phase === 'done' ? `<p class="msg" role="status">${t.msg}</p><div class="log">${t.log.map(([a, b]) => `<div><span>${a}</span><b class="${b > 0 ? 'good' : b < 0 ? 'bad' : ''}">${b > 0 ? '+' : ''}${b ? money(b) : 'returned'}</b></div>`).join('')}</div>` : ''}
      ${bet ? `<div class="spots g2">${spot('ante', 'Ante', 'tap to add', t.ante)}${spot('pp', 'Pair plus', 'optional side bet', t.pp)}</div><div class="row fill">${btn('Deal', 'tdeal', { c: 'go', off: t.ante < 5 })}${btn('Clear bets', 'tclear', { d: { k } })}</div>${chipRow()}` : `<div class="row fill">${btn('Play, ' + money(t.ante), 'tplay', { c: 'go', d: { v: 1 } })}${btn('Fold', 'tplay', { d: { v: 0 } })}</div>${btn('Hint', 'thint', { c: 'line' })}`}
      ${t.hint ? `<div class="coach"><b>${L.eval3(t.me) >= L.Q64 ? 'Play' : 'Fold'}</b>${why3(t.me)}</div>` : t.fb ? coach(...t.fb) : t.phase === 'bet' ? coach('One rule', 'Ante and deal. Then play with Q-6-4 or better and fold the rest.') : ''}</section>`;
  };
  const why3 = h => { const s = L.eval3(h), n = L.hand3(s); return L.cat(s) ? `You have ${n}. Any pair or better is an easy play.` : s >= L.Q64 ? `${n} is at or above Q-6-4. Playing loses less than giving up the ante.` : `${n} is below Q-6-4. Folding costs one bet. Playing it costs more than that on average.`; };
  const tcDeal = () => { const k = 'threecard', t = table(k); if (!take(k, t.ante)) return; if (t.pp && !take(k, t.pp)) { settle(k, t.ante, t.ante); return; } const s = L.shoe(1); t.id++; t.me = s.slice(0, 3); t.d = s.slice(3, 6); t.phase = 'act'; t.fb = ''; t.hint = false; };
  const tcPlay = go => {
    const k = 'threecard', t = table(k); if (go && !take(k, t.ante)) return; const m = L.eval3(t.me), d = L.eval3(t.d), good = m >= L.Q64, log = [], a = t.ante, stake = t.out; let back = 0;
    if (!go) log.push(['Ante, folded', -a]);
    else {
      if (d < L.Q_HIGH) { back += 3 * a; log.push(['Dealer does not qualify. Ante pays', a], ['Play bet', 0]); }
      else if (m > d) { back += 4 * a; log.push(['Ante', a], ['Play', a]); } else if (m < d) log.push(['Ante', -a], ['Play', -a]); else { back += 2 * a; log.push(['Tie, both bets', 0]); }
      const b = L.ANTEB[L.cat(m)]; if (b) { back += b * a; log.push(['Ante bonus', b * a]); }
    }
    if (t.pp) { const p = L.PP[L.cat(m)]; if (p) { back += (p + 1) * t.pp; log.push(['Pair plus', p * t.pp]); } else log.push(['Pair plus', -t.pp]); }
    settle(k, back, stake); t.phase = 'done'; t.log = log; t.hint = false; t.msg = net(back - stake); t.fb = [go === good ? 'That was the right play' : `The rule says ${good ? 'play' : 'fold'}`, why3(t.me)];
  };

  /* ---------- Ultimate Texas Hold'em ---------- */
  const uAdvice = t => {
    if (t.phase === 'pre') return L.uthPre(t.me) ? ['4', 'Raise 4x', 'This start beats a random dealer hand often enough to bet the most, right now.'] : ['0', 'Check', 'Not strong enough for 4x. Checking is free and shows you three cards.'];
    if (t.phase === 'flop') return L.uthFlop(t.me, t.bd.slice(0, 3)) ? ['2', 'Raise 2x', 'You have a pair using your own card, two pair or better, or four to a flush with a high card of yours.'] : ['0', 'Check', 'No pair of your own and no strong flush draw. See the last two cards for free.'];
    const r = t.rv || (t.rv = L.uthRiver(t.me, t.bd)); return r.ev > -2 ? ['1', 'Raise 1x', `The dealer beats you with ${pct(r.lose)} of their possible hands. Raising averages ${money(Math.round(r.ev * t.ante * 100) / 100)}, and folding costs ${money(2 * t.ante)}.`] : ['f', 'Fold', `The dealer beats you with ${pct(r.lose)} of their possible hands. Raising averages ${money(Math.round(r.ev * t.ante * 100) / 100)}, worse than the ${money(2 * t.ante)} you lose by folding.`];
  };
  const uView = () => {
    const k = 'uth', t = table(k); if (!st(k) || (st(k).s < 10 && !t.out && t.phase !== 'done')) return sit(k); const bet = t.phase === 'bet' || t.phase === 'done', nb = t.nb || 0, run = t.phase === 'run' || t.phase === 'turn'; let ctl = '';
    if (bet) ctl = `<div class="spots g2">${spot('ante', 'Ante + blind', 'two equal bets', t.ante)}${spot('trips', 'Trips', 'optional side bet', t.trips)}</div><div class="row fill">${btn('Deal', 'udeal', { c: 'go', off: t.ante < 5 })}${btn('Clear bets', 'tclear', { d: { k } })}</div>${chipRow()}`;
    else if (run) ctl = `<p class="msg" role="status">${t.msg}</p>${btn(nb === 0 ? 'Deal the flop (3 cards)' : nb < 5 ? `Next card: the ${nb === 3 ? 'turn' : 'river'}` : "Show the dealer's cards", 'unext', { c: 'go' })}`;
    else { const x = { pre: 4, flop: 2, river: 1 }[t.phase]; ctl = `<div class="row fill">${btn(`Raise ${x}x, ${money(x * t.ante)}`, 'uact', { c: 'go', d: { v: x }, off: st(k).s < x * t.ante })}${t.phase === 'river' ? btn('Fold', 'uact', { d: { v: 'f' } }) : btn('Check', 'uact', { d: { v: 0 } })}</div>${btn('Hint', 'thint', { c: 'line' })}`; }
    const adv = t.hint && !bet && !run ? uAdvice(t) : null;
    return `<section class="tablew">${bar(k)}${t.me ? `<div><span class="lab">Dealer${t.phase === 'done' ? ': ' + L.handName(L.eval([...t.d, ...t.bd])) : ''}</span>${cards(t.phase === 'done' ? t.d : [-1, -1], 'ud' + t.id)}</div><div><span class="lab">Board</span>${cards(t.bd.map((c, i) => i < nb ? c : -1), 'ub' + t.id)}</div><div><span class="lab">You${nb ? ': ' + L.handName(L.eval([...t.me, ...t.bd.slice(0, nb)])) : ''}</span>${cards(t.me, 'um' + t.id)}</div>` : ''}
      ${t.phase === 'done' ? `<p class="msg" role="status">${t.msg}</p><div class="log">${t.log.map(([a, b]) => `<div><span>${a}</span><b class="${b > 0 ? 'good' : b < 0 ? 'bad' : ''}">${b > 0 ? '+' : ''}${b ? money(b) : 'returned'}</b></div>`).join('')}</div>` : ''}${ctl}
      ${adv ? `<div class="coach"><b>${adv[1]}</b>${adv[2]}</div>` : t.fb ? coach(...t.fb) : t.phase === 'bet' ? coach('You raise once', 'Deal, then decide: 4x now, 2x after the flop, or 1x at the end. The strategy tab has the full list of 4x hands.') : ''}</section>`;
  };
  const uDeal = () => { const k = 'uth', t = table(k); if (!take(k, 2 * t.ante)) return; if (t.trips && !take(k, t.trips)) { settle(k, 2 * t.ante, 2 * t.ante); return; } const s = L.shoe(1); t.id++; t.me = s.slice(0, 2); t.d = s.slice(2, 4); t.bd = s.slice(4, 9); t.phase = 'pre'; t.nb = 0; t.fb = ''; t.hint = false; t.rv = null; };
  const uAct = v => {
    const k = 'uth', t = table(k), adv = uAdvice(t); if (+v && !take(k, v * t.ante)) return; t.hint = false; t.fb = [adv[0] === v ? `${adv[1]}. Correct` : `Better: ${adv[1].toLowerCase()}`, adv[2]];
    if (v === '0') { if (t.phase === 'pre') { t.phase = 'flop'; t.nb = 3; } else { t.phase = 'turn'; t.nb = 4; t.msg = uSay(t); } return; }
    if (v === 'f') return uEnd(v);
    t.raise = v; t.phase = 'run'; t.msg = `You raised ${v}x. ${t.nb < 5 ? 'No more decisions. Watch the board come out.' : "All bets are in. Now for the dealer's hand."}`;
  };
  const uSay = t => `${t.nb === 3 ? 'The flop is ' + t.bd.slice(0, 3).map(cardTxt).join(' ') : `The ${t.nb === 4 ? 'turn' : 'river'} is ${cardTxt(t.bd[t.nb - 1])}`}. You have ${L.handName(L.eval([...t.me, ...t.bd.slice(0, t.nb)])).replace(/^(\S+) high$/, 'only $1 high')}.`;
  const uNext = () => {
    const t = table('uth'); if (t.phase !== 'run' && t.phase !== 'turn') return; if (t.nb === 5) return uEnd(t.raise);
    t.nb = t.nb ? t.nb + 1 : 3; t.msg = uSay(t); if (t.phase === 'turn') { t.phase = 'river'; t.fb = ''; }
  };
  const uEnd = v => {
    const k = 'uth', t = table(k); t.nb = 5;
    const a = t.ante, stake = t.out, m = L.eval([...t.me, ...t.bd]), d = L.eval([...t.d, ...t.bd]), log = []; let back = 0;
    if (v === 'f') log.push(['Folded ante and blind', -2 * a]);
    else {
      const p = v * a, q = L.cat(d) >= 1, bp = L.blindPay(m);
      if (m > d) { back += 2 * p + a * (q ? 2 : 1) + a * (1 + bp); log.push(['Play', p], [q ? 'Ante' : 'Ante, dealer has no pair', q ? a : 0], ['Blind', a * bp]); }
      else if (m === d) { back += p + 2 * a; log.push(['Tie, all bets', 0]); }
      else { back += q ? 0 : a; log.push(['Play', -p], [q ? 'Ante' : 'Ante, dealer has no pair', q ? -a : 0], ['Blind', -a]); }
    }
    if (t.trips) { const x = L.tripsPay(m); if (x) { back += t.trips * (x + 1); log.push(['Trips', t.trips * x]); } else log.push(['Trips', -t.trips]); }
    settle(k, back, stake); t.phase = 'done'; t.log = log; t.msg = net(back - stake);
  };

  /* ---------- Video poker ---------- */
  const vpBest = t => { for (let m = 0; m < 32; m++) if (t.ev[m] == null) t.ev[m] = L.vpEV(t.first, m); let b = 0; for (let m = 1; m < 32; m++) if (t.ev[m] > t.ev[b] + 1e-9) b = m; return b; };
  const vpThink = (t, id, m = 31) => { if (m < 0 || t.id !== id || t.phase !== 'hold') return; if (t.ev[m] == null) t.ev[m] = L.vpEV(t.first, m); setTimeout(() => vpThink(t, id, m - 1), 0); };
  const holdTxt = (h, m) => m ? 'Hold ' + h.filter((_, i) => m >> i & 1).map(cardTxt).join(' ') : 'Hold nothing';
  const vpView = () => {
    const k = 'poker', t = table(k); if (!st(k) || (st(k).s < 5 && !t.out && t.phase !== 'done')) return sit(k); const cur = t.hand ? L.vp(...t.hand) : -1, hold = t.phase === 'hold';
    return `<section class="tablew">${bar(k)}<div class="ptab">${[800, 50, 25, 9, 6, 4, 3, 2, 1].map(p => `<span class="${p === cur ? 'on' : ''}">${L.VPN[p]}</span><b class="${p === cur ? 'on' : ''}">${money(p * t.bet)}</b>`).join('')}</div>
      ${t.hand ? `<div class="vp">${t.hand.map((c, i) => `<button data-act="vhold" data-v="${i}" ${hold ? '' : 'disabled'} aria-pressed="${!!(t.mask >> i & 1)}">${card(c, 'v' + t.id + (t.mask >> i & 1 || hold ? 'a' : 'b') + i)}${t.mask >> i & 1 ? 'Held' : '&nbsp;'}</button>`).join('')}</div>` : ''}
      <p class="msg" role="status">${t.phase === 'done' ? t.msg : hold ? 'Tap the cards you want to keep.' : 'Set your bet and deal.'}</p>
      ${hold ? `<div class="row fill">${btn('Draw', 'vdraw', { c: 'go' })}${btn('Hint', 'vhint')}</div>` : `<div class="row fill">${btn(`Deal, ${money(t.bet)}`, 'vdeal', { c: 'go', off: t.bet < 5 })}${btn('Clear bet', 'vclear')}</div>${chipRow()}`}
      ${t.fb && (S.coach || t.hint) ? `<div class="coach"><b>${t.fb[0]}</b>${t.fb[1]}</div>` : t.phase === 'bet' ? coach('How the coach works', 'After each draw I compare your hold with all 32 ways to play the hand, worked out exactly.') : ''}</section>`;
  };
  const vpDraw = () => {
    const k = 'poker', t = table(k), b = vpBest(t), mine = t.ev[t.mask], best = t.ev[b]; let j = 5; t.hand = t.hand.map((c, i) => t.mask >> i & 1 ? c : t.deck[j++]);
    const p = L.vp(...t.hand), bet = t.out; settle(k, p * bet, bet); t.phase = 'done'; t.msg = p > 1 ? `${L.VPN[p]}. ${net((p - 1) * bet)}` : p === 1 ? 'Jacks or better. You get your bet back' : net(-bet);
    const ok = best - mine < .0005; t.hint = false; t.fb = [ok ? 'Perfect hold' : `Better: ${holdTxt(t.first, b).toLowerCase()}`, ok ? `That choice returns ${mine.toFixed(2)} per $1 on average.` : `It returns ${best.toFixed(2)} per $1 on average. Yours returns ${mine.toFixed(2)}.`];
  };

  /* ---------- Learn and strategy pages ---------- */
  const learn = g => {
    const G = GAMES[g];
    return `<div class="pg">${tut(g)}<section><h2>How the game works</h2><p style="max-width:66ch">${G.goal}</p><div class="defs">${G.rules.map(([a, b]) => `<div><b>${a}</b><p>${b}</p></div>`).join('')}</div></section>
      <div class="two"><section><h2>Your options</h2><div class="defs">${G.moves.map(([a, b]) => `<div><b>${a}</b><p>${b}</p></div>`).join('')}</div></section><section><h2>What it pays</h2><div class="pays">${G.pays.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div></section></div>
      <section><h2>Mistakes to avoid</h2><ul class="list">${G.dont.map(x => `<li>${x}</li>`).join('')}</ul></section>
      <div class="row fill">${btn('Play with demo chips', 'tab', { c: 'go', d: { v: 'play' } })}${btn('See the strategy', 'tab', { c: 'line', d: { v: 'strategy' } })}</div></div>`;
  };
  const tut = g => {
    const s = GAMES[g].tut, a = tutAt[g] || (tutAt[g] = { i: 0, pick: null }), x = s[a.i], pic = str => str.split(' ').map(y => y === '?' ? -1 : c(y)[0]), end = a.i === s.length - 1;
    if (a.fin) return `<section class="tut" style="background:var(--felt)"><h2>Tutorial done</h2><p>You got ${a.ok} of ${s.length} on the first try. The best way to make it stick is to play a few hands with the coach on.</p><div class="row fill">${btn('Play with demo chips', 'tab', { c: 'go', d: { v: 'play' } })}${btn('Start over', 'tutre', { d: { g } })}</div></section>`;
    return `<section class="tut" aria-label="Tutorial"><h2>Tutorial</h2><div class="dots" role="img" aria-label="Step ${a.i + 1} of ${s.length}">${s.map((_, i) => `<i class="${i <= a.i ? 'on' : ''}"></i>`).join('')}</div><p>${x.say}</p>
      ${x.dealer ? `<div><span class="lab">${x.dealerLabel || 'Dealer'}</span>${cards(pic(x.dealer))}</div>` : ''}${x.board ? `<div><span class="lab">Board</span>${cards(pic(x.board))}</div>` : ''}${x.you ? `<div><span class="lab">${x.youLabel || 'You'}</span>${cards(pic(x.you))}</div>` : ''}
      ${x.dice ? `<div class="row">${x.dice.map(n => die(n)).join('')}</div>` : ''}${x.wheel != null ? `<div>${wheelSvg(false, -L.WHEEL1.indexOf(x.wheel) * 360 / 37)}</div>` : ''}
      <h3>${x.ask.q}</h3><div class="row">${x.ask.opts.map((o, i) => btn(o + (a.pick != null && i === x.ask.right ? ' \u2713' : ''), 'tut', { c: a.pick != null && i === x.ask.right ? 'go' : '', d: { g, v: i }, off: a.pick != null && i !== x.ask.right })).join('')}</div>
      ${a.pick != null ? `<div class="why" role="status"><b>${a.pick === x.ask.right ? 'Right. ' : 'Not quite. '}</b>${x.ask.why}</div>${btn(end ? 'Finish' : 'Next', 'tutnext', { c: 'go', d: { g } })}` : ''}</section>`;
  };
  const chartT = (rows, lab) => `<table class="ct"><thead><tr><th scope="col">${lab}</th>${['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'].map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(([n, s]) => `<tr><th scope="row">${n}</th>${[...s].map(x => { const u = x === 'd' ? 'D' : x === 'r' || x === 'q' ? 'R' : x; return `<td class="k${u}">${u}${x === u ? '' : '*'}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
  const drillBox = (title, body) => `<section class="tut"><h2>${title}</h2>${body}</section>`;
  const drillEnd = () => D.pick == null ? '' : `<div class="why" role="status"><b>${D.pick === D.right ? 'Right. ' : `It is ${D.opts.find(o => o[0] === D.right)[1].toLowerCase()}. `}</b>${D.why}</div>${btn('Next one', 'dnext', { c: 'go' })}`;
  const dOpts = () => `<div class="row">${D.opts.map(([v, t]) => btn(t, 'dpick', { c: D.pick != null && v === D.right ? 'go' : '', d: { v }, off: D.pick != null && v !== D.right })).join('')}</div>${drillEnd()}${D.n ? score(`${D.ok} of ${D.n} right`, 'drill') : '<p class="lab">Pick an answer</p>'}`;
  const newQ = kind => {
    const o = D && D.kind === kind ? { ok: D.ok, n: D.n } : { ok: 0, n: 0 }; D = { kind, ...o, pick: null };
    if (kind === 'bj') {
      const r = (a, b) => a + L.rnd(b - a), mk = x => x + 13 * L.rnd(4), roll = L.rnd(10); let h;
      if (roll < 3) { const p = [0, 1, 2, 3, 4, 5, 6, 7, 8, 12][L.rnd(10)]; h = [p, p + 13]; } else if (roll < 6) h = [mk(12), mk(r(0, 8))]; else do h = [mk(r(0, 12)), mk(r(0, 12))]; while (L.bjTotal(h).t < 8 || L.bjTotal(h).t > 17 || L.bjVal(h[0] % 13) === L.bjVal(h[1] % 13));
      D.h = h; D.up = mk(L.rnd(13)); D.right = L.basic(h, D.up, { h17: S.h17 }); D.why = whyBJ(h, D.up, D.right); const pr = L.bjVal(h[0] % 13) === L.bjVal(h[1] % 13);
      D.opts = Object.entries(NAME).filter(([a]) => a !== 'P' || pr);
    }
    if (kind === '3c') { let s; do s = L.shoe(1).slice(0, 3); while (L.cat(L.eval3(s)) > 0 || Math.max(...s.map(x => x % 13)) !== [9, 10, 10, 10, 11][L.rnd(5)]); D.h = s; D.right = L.eval3(s) >= L.Q64 ? 'p' : 'f'; D.why = why3(s); D.opts = [['p', 'Play'], ['f', 'Fold']]; }
    if (kind === 'uth') { let s; do s = L.shoe(1).slice(0, 2); while (Math.max(...s.map(x => x % 13)) < 8 && L.rnd(5)); D.h = s; D.right = L.uthPre(s) ? '4' : '0'; D.why = D.right === '4' ? 'It is on the 4x list.' : 'It is below the 4x list, so see the flop for free.'; D.opts = [['4', 'Raise 4x'], ['0', 'Check']]; }
    if (kind === 'tc') { D.rc = L.rnd(20) - 6; D.left = (L.rnd(10) + 2) / 2; const x = Math.floor(D.rc / D.left); D.right = String(x); const o2 = new Set([x]); while (o2.size < 4) o2.add(x + L.rnd(7) - 3); D.opts = [...o2].sort((a, b) => a - b).map(v => [String(v), sign(v)]); D.why = `${sign(D.rc)} divided by ${D.left} is ${(D.rc / D.left).toFixed(1).replace('-', '\u2212')}. Round down to ${sign(x)}.`; }
    if (kind === 'ix') { const p = L.I18[L.rnd(18)], tc = p[2] + L.rnd(5) - 2; D.p = p; D.tc = tc; D.right = tc >= p[2] ? 'a' : 'b'; D.opts = [['a', p[3]], ['b', p[4]]]; D.why = `The index is ${sign(p[2])}. At ${sign(p[2])} or higher: ${p[3].toLowerCase()}. Below that: ${p[4].toLowerCase()}.`; }
    if (kind === 'val') { D.c = L.rnd(52); D.right = String(L.hilo(D.c)); D.t0 = performance.now(); D.times = o.n ? D.times : []; }
  };
  const need = kind => { if (!D || D.kind !== kind) newQ(kind); };
  const strat = {
    blackjack() {
      need('bj'); const ch = L.chart(S.h17), H = Object.entries(ch.hard).reverse().map(([n, s]) => [{ 17: '17', 8: '8-' }[n] || n, s]), X = Object.entries(ch.soft).reverse().map(([n, s]) => ['A,' + (n - 11), s]), P = Object.entries(ch.pair).reverse().map(([n, s]) => [n === '11' ? 'A,A' : n + ',' + n, s]);
      return `${drillBox('Quiz me on the chart', `<div class="row" style="gap:28px"><div><span class="lab">Dealer</span>${cards([D.up, -1])}</div><div><span class="lab">You: ${tot(D.h)}</span>${cards(D.h)}</div></div>${dOpts()}`)}
      <section><h2>The strategy chart</h2><p style="max-width:66ch">For 4 to 8 decks, double after split and late surrender. Find your hand on the left and the dealer's card on top.</p>${seg('h17', S.h17, [[true, 'Dealer hits soft 17'], [false, 'Dealer stands']], 'Table rule')}
      <div class="row small">${[['H', 'Hit'], ['S', 'Stand'], ['D', 'Double, or hit'], ['P', 'Split'], ['R', 'Surrender, or hit']].map(([a, b]) => `<span><b class="k${a}" style="padding:3px 8px;border-radius:4px">${a}</b> ${b}</span>`).join('')}</div><p class="small">D* means double, or stand if you cannot. R* means surrender. If you cannot, stand on 17 and split 8s. Always stand on hard 18 and up.</p></section>
      <div class="two"><section><h3>Hard hands</h3>${chartT(H, 'You')}</section><section><h3>Soft hands</h3>${chartT(X, 'You')}</section><section><h3>Pairs</h3>${chartT(P, 'You')}</section>
      <section><h3>Why it works: how often the dealer busts</h3>${bars([2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(v => { const p = L.dealerBust(v, S.h17) * 100; return [v === 11 ? 'Ace up' : v + ' up', +p.toFixed(0), v > 6]; }), 45)}<p class="small">After the dealer has checked for blackjack.</p></section></div>
      <section><h2>If you only learn seven rules</h2><ul class="list"><li>Hard 17 or more: stand.</li><li>Hard 13 to 16: stand against 2 to 6, hit against 7 or higher.</li><li>Hard 12: stand against 4, 5 and 6 only.</li><li>11: double. 10: double unless the dealer shows 10 or ace.</li><li>Split aces and 8s. One exception: surrender 8s against an ace if the dealer hits soft 17 and the table allows it.</li><li>Never split 10s or 5s.</li><li>Never take insurance.</li></ul></section>
      <div class="row fill">${btn('Next step: practice counting', 'tab', { c: 'go', d: { v: 'count' } })}</div>`;
    },
    craps: () => `<div class="two"><section><h2>A simple plan</h2><ol class="list"><li>Bet the table minimum on the pass line.</li><li>When a point is set, put odds behind it. Common limits are 3x on 4 and 10, 4x on 5 and 9, and 5x on 6 and 8.</li><li>Come bets and placing the 6 or 8 are the next cheapest choices. Place the 6 and 8 in multiples of $6. Every extra bet adds to what the game costs you.</li><li>Ignore everything in the middle.</li></ol><p style="max-width:66ch">Odds do not remove the edge on your line bet. They add money that has no edge, so a $10 line with full odds costs far less than $60 on any other bet. With 3-4-5x odds, the combined edge drops to about 0.37%.</p></section>
      <section><h2>What each bet costs</h2>${bars([['Odds', 0], ["Don't pass", 1.36], ['Pass and come', 1.41], ['Place 6 or 8', 1.52], ['Field (12 pays 3 to 1)', 2.78], ['Place 5 or 9', 4], ['Place 4 or 10', 6.67, 1], ['Hard 6 or 8', 9.09, 1], ['Hard 4 or 10, any craps', 11.11, 1], ['Any seven', 16.67, 1]], 17)}</section>
      <section><h2>36 ways two dice can land</h2>${bars([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => [n, 6 - Math.abs(7 - n), n === 7]), 6, ' in 36')}</section><section><h2>Can you control the dice?</h2><p style="max-width:66ch">Books and courses sell throwing techniques. No one has shown a lasting edge under casino conditions, where the dice must hit a rubber wall. Betting systems that raise your bet after a loss or a win do not change the edge either.</p></section></div>`,
    roulette: () => `<div class="two"><section><h2>The wheel is the strategy</h2>${bars([['Single zero with la partage, even-money bets', 1.35], ['Single zero', 2.7], ['Double zero', 5.26], ['Triple zero', 7.69, 1], ['Five-number bet on double zero', 7.89, 1]], 8)}<p class="small">La partage: you get half back on even-money bets when zero hits.</p></section>
      <section><h2>How to make it last</h2><ol class="list"><li>Find a single-zero table. Check its minimum, which is often higher.</li><li>Bet small and flat. Outside bets win more often, but they cost the same on average.</li><li>Fewer spins cost less. A slow live table is cheaper than a fast machine.</li><li>Stop at your limit, win or lose.</li></ol></section>
      <section><h2>Why doubling up fails</h2><p>Start at $10 on red and double after each loss. Your next bet after each loss in a row:</p>${bars([1, 2, 3, 4, 5, 6].map(n => [`${n} loss${n > 1 ? 'es' : ''}`, 10 * 2 ** n, n > 4, '$' + 10 * 2 ** n]), 640)}</section><section><h2>What about the other systems?</h2><p style="max-width:66ch">D'Alembert, Fibonacci, Paroli and Labouchere all change the size of your bets, not your chance of winning. Every dollar you bet still costs the same percentage. They can shape how a night feels, but not how it ends on average.</p></section></div>`,
    baccarat: () => `<div class="two"><section><h2>Bet Banker, skip Tie</h2>${bars([['Banker', 1.06], ['Player', 1.24], ['Tie at 8 to 1', 14.36, 1]], 15)}<ol class="list"><li>Bet Banker every hand, or Player if you prefer no commission. The difference is small.</li><li>Keep the bet the same size.</li><li>Leave Tie and the pair bets alone.</li></ol></section>
      <section><h2>When Banker draws</h2><p class="small">You never need this at the table, but it explains what you see.</p><div class="defs">${[['0 to 2', 'always draws'], ['3', 'draws unless Player drew an 8'], ['4', 'draws if Player drew 2 to 7'], ['5', 'draws if Player drew 4 to 7'], ['6', 'draws if Player drew 6 or 7'], ['7', 'stands']].map(([a, b]) => `<div><b>Banker has ${a}</b><p>${b[0].toUpperCase() + b.slice(1)}.</p></div>`).join('')}</div><p class="small">If Player stood, Banker draws on 0 to 5.</p></section>
      <section><h2>Do patterns mean anything?</h2><p style="max-width:66ch">No. Banker wins about 46% of hands, Player about 45% and 9.5% tie, whatever came before. Counting cards works in blackjack but gives almost nothing here.</p></section></div>`,
    threecard() { need('3c'); return `${drillBox('Play or fold?', `${cards(D.h)}<p class="lab">You: ${L.hand3(L.eval3(D.h))}</p>${dOpts()}`)}<div class="two"><section><h2>Q-6-4 or better</h2><ol class="list"><li>A pair or better, or any ace or king: play.</li><li>Queen high: look at your second card. 7 or higher, play. 5 or lower, fold.</li><li>Queen-6: look at the third card. 4 or 5, play. 2 or 3, fold.</li><li>Jack high or lower: fold.</li></ol><p style="max-width:66ch">Why there? A queen is what the dealer needs to qualify. Below Q-6-4, the hands you win do not cover the second bet you put out.</p></section><section><h2>What each bet costs</h2>${bars([['Ante and play, with the rule', 3.37], ['Pair plus, flush pays 4 to 1', 2.32], ['Pair plus, flush pays 3 to 1 (this demo)', 7.28, 1]], 8)}<p class="small">The ante figure is per ante. Counted over all the money you bet, it is about 2%.</p></section></div>`; },
    uth() { need('uth'); return `${drillBox('Raise 4x or check?', `${cards(D.h)}${dOpts()}`)}<div class="two"><section><h2>Before the board: raise 4x with</h2><div class="defs">${[['Pairs', '3s or higher'], ['Ace', 'with anything'], ['King, same suit', 'with anything'], ['King, different suits', 'with 5 or higher'], ['Queen, same suit', 'with 6 or higher'], ['Queen, different suits', 'with 8 or higher'], ['Jack, same suit', 'with 8 or higher'], ['Jack, different suits', 'with 10']].map(([a, b]) => `<div><b>${a}</b><p>${b[0].toUpperCase() + b.slice(1)}</p></div>`).join('')}</div></section>
      <section><h2>After the flop: raise 2x with</h2><ul class="list"><li>Two pair or better.</li><li>Any pair that uses one of your cards, except pocket 2s.</li><li>Four to a flush, if your own card in that suit is a 10 or higher.</li></ul><h2>At the end: raise 1x with</h2><ul class="list"><li>Any pair that uses one of your cards, or better.</li><li>Otherwise, count the dealer cards that would beat you. Raise if there are fewer than 21, and fold if there are 21 or more.</li></ul><p class="small">On this last step the demo's coach checks all 990 dealer hands, so it can differ from the shortcut on close calls.</p></section></div>`; },
    poker: () => `<div class="two"><section><h2>What to hold</h2><p>Go down the list and stop at the first line your hand fits.</p><ol class="list">${VPSTRAT.map(x => `<li>${x}</li>`).join('')}</ol><p class="small">This short list comes within about 0.1% of perfect play. High cards are jack, queen, king and ace.</p></section><section><h2>The pay table decides</h2><p>Returned per $100 bet with perfect play. The two numbers are full house and flush.</p>${bars([['9/6 (this demo)', 99.54], ['9/5', 98.45], ['8/6', 98.39], ['8/5', 97.3], ['7/5', 96.15, 1], ['6/5', 95, 1]].map(([n, v, w]) => [n, +(100 - v).toFixed(2), w, '$' + v.toFixed(2)]), 5.2)}<p class="small">The bars show what each machine keeps.</p></section></div>`,
  };

  /* ---------- Counting pages ---------- */
  const countPage = () => {
    const sub = V.sub, back = btn('All counting drills', 'sub', { c: 'line', d: { v: '' } });
    if (sub === 'table') { const t = table('count'); return `<div class="pg" style="padding-bottom:18px;gap:14px"><div class="row">${back}</div><div class="row" style="gap:14px"><div><p class="lab">Decks</p>${seg('cdecks', S.cfg.decks, [[1, '1'], [2, '2'], [6, '6']], 'Decks')}</div><div><p class="lab">Other players</p>${seg('cbots', S.cfg.bots, [[0, '0'], [1, '1'], [3, '3']], 'Other players')}</div><div><p class="lab">Check me every</p>${seg('cevery', S.cfg.every, [[1, '1 hand'], [2, '2 hands'], [3, '3 hands']], 'Check every')}</div></div></div>${bjView('count')}${t.check ? '' : resetFoot('count')}`; }
    if (sub === 'values') { need('val'); const avg = D.times.length ? (D.times.reduce((a, b) => a + b, 0) / D.times.length / 1000).toFixed(1) : null; return `<div class="pg"><div class="row">${back}</div>${drillBox('What is this card worth?', `<div class="big">${card(D.paused ? -1 : D.c)}</div>${D.paused ? `<div class="row fill">${btn('Continue', 'valpause', { c: 'go' })}</div>` : `<div class="row fill">${[['1', '+1'], ['0', '0'], ['-1', '\u22121']].map(([v, l]) => btn(l, 'val', { c: 'go', d: { v } })).join('')}</div>`}<p class="msg" role="status">${D.paused ? 'Paused. You get a new card when you continue.' : D.fb || 'Go for speed. Aim for under one second.'}</p>${D.paused ? '' : `<div class="row">${btn('Pause', 'valpause')}</div>`}${D.n ? score(`${D.ok} of ${D.n} right, ${avg} seconds each`, 'drill') : '<p class="lab">2 to 6 are +1. 7, 8 and 9 are 0. 10 to ace are \u22121.</p>'}`)}</div>`; }
    if (sub === 'deck') return `<div class="pg"><div class="row">${back}</div>${drillBox('Count down a deck', deckBody())}<section><h2>How to use this drill</h2><p style="max-width:66ch">A full deck always adds up to 0. I hold back one card, so your final count tells you what it is: if you finish at +1, the hidden card is a \u22121. Counters aim for a whole deck in 25 to 30 seconds. When singles feel easy, switch to pairs and cancel out a high card with a low one.</p></section></div>`;
    if (sub === 'true') { need('tc'); return `<div class="pg"><div class="row">${back}</div>${drillBox('Find the true count', `<p style="font-size:20px">Running count <b>${sign(D.rc)}</b>, with <b>${D.left}</b> deck${D.left === 1 ? '' : 's'} left.</p>${dOpts()}`)}<section><h2>Tip</h2><p style="max-width:66ch">Round down: 2.7 becomes 2, and \u22121.2 becomes \u22122. At the table, look at the discard tray, guess the decks used to the nearest half, and subtract.</p></section></div>`; }
    if (sub === 'index') { need('ix'); const p = D.p; return `<div class="pg"><div class="row">${back}</div>${drillBox('When the count changes the play', `<p style="font-size:20px">${p[0] === 'Insurance' ? 'The dealer shows an ace and offers insurance.' : `You have <b>${p[0]}</b>. The dealer shows <b>${p[1] === 'A' ? 'an ace' : p[1]}</b>.`} True count <b>${sign(D.tc)}</b>.</p>${dOpts()}`)}
      <section><h2>The 18 that matter most</h2><p style="max-width:66ch">Don Schlesinger picked these out as the changes worth the most money. Learn the first three first. They are listed for a shoe where the dealer stands on soft 17 and you cannot surrender. If the dealer hits soft 17, double 11 against an ace at any count, and a few other numbers move by a point or two. The demo table starts with the dealer hitting soft 17 and lets you surrender, so its best play can differ from this list.</p><div class="pays">${L.I18.map(x => `<div><span>${x[0] === 'Insurance' ? 'Insurance' : `${x[0]} against ${x[1]}`}</span><b>${x[3]} at ${sign(x[2])}</b></div>`).join('')}</div></section></div>`; }
    return `<div class="pg"><section><h2>Practice counting</h2><div class="pick">${[['table', 'Play and count', 'Play hands at a table. Every few hands I stop and ask for the count.'], ['values', 'Card values', 'One card at a time. Build speed first.'], ['deck', 'Deck countdown', 'Cards flash past. Finish with the right number.'], ['true', 'True count', 'Turn the running count into the number you bet on.'], ['index', 'Strategy changes', 'When a high or low count changes the right play.']].map(([v, a, b]) => `<button data-act="sub" data-v="${v}"><b>${a}</b><span>${b}</span></button>`).join('')}</div></section>
      <section><h2>The Hi-Lo system in four steps</h2><div class="defs">
      <div><b>Give each card a value</b><p>2, 3, 4, 5, 6 are +1. 7, 8, 9 are 0. 10, J, Q, K, A are \u22121.</p><div class="row" style="margin:8px 0">${cards(c('2h 5s 6d'), null, 'sm')}<b>+1</b>&nbsp; ${cards(c('7c 9h'), null, 'sm')}<b>0</b>&nbsp; ${cards(c('10s Kd Ah'), null, 'sm')}<b>\u22121</b></div></div>
      <div><b>Keep a running count</b><p>Start at 0 after a shuffle. Add the value of every card you see, from every player and the dealer. A plus number means small cards have gone and big ones remain.</p></div>
      <div><b>Turn it into a true count</b><p>Divide by the decks still to come. +6 with three decks left is a true count of +2. With one deck left it is +6.</p></div>
      <div><b>Bet with it</b><p>You start about half a percent behind. Each +1 of true count is worth roughly half a percent to you. So +1 is about even, and from +2 you have the edge.</p></div></div></section>
      <div class="two"><section><h2>A simple bet ladder</h2>${bars([['+1 or lower', 1], ['+2', 2], ['+3', 3], ['+4 or higher', 5]].map(([a, b]) => ['True count ' + a, b, 0, b + (b > 1 ? ' units' : ' unit')]), 5)}<p class="small">One unit is your normal bet. Betting more when the count is high also means bigger losses when those hands go wrong.</p></section>
      <section><h2>Why high cards help you</h2><ul class="list"><li>More blackjacks. You are paid 3 to 2 for yours, and the dealer is not.</li><li>Your doubles on 10 and 11 land more often.</li><li>The dealer must hit 12 to 16 and busts more.</li></ul></section></div>
      <section><h2>Before you try it for real</h2><ul class="list"><li>Counting in your head is generally legal in Canada and the US, but rules differ from place to place, and this is not legal advice. Casinos do not allow a phone or any other device to help you, and in some places using one is a crime. Never use this app at a table.</li><li>Casinos can still ask counters to stop playing or to leave.</li><li>The edge is only about 0.5% to 1% when everything is done right. Losing for weeks is normal, even with perfect play.</li><li>It does not work on tables with continuous shuffling machines or in online games that shuffle every hand. Avoid 6 to 5 tables too.</li><li>Learn the strategy chart first. Each chart mistake can cost more than the count gives you.</li></ul></section></div>`;
  };
  let DK = { on: false, speed: 1000, size: 1 };
  const dkCards = () => DK.i ? cards(DK.deck.slice(DK.i - DK.size, DK.i)) : '', dkAt = () => DK.i ? `${Math.min(51, DK.i)} of 51` : '';
  const deckBody = () => DK.on ? `<div class="big" id="flash">${dkCards()}</div><p class="lab" id="flashn">${dkAt()}</p>${DK.paused ? '<p role="status"><b>Paused.</b> Catch up on your count, then continue. The clock is stopped too.</p>' : ''}<div class="row fill">${btn(DK.paused ? 'Continue' : 'Pause', 'dkpause', { c: 'go' })}${btn('Stop', 'dkstop')}</div>` : DK.ask ? `<p>The deck is out, except for one hidden card. What is your count?</p>${stepper(DK.v)}<div class="row fill">${btn('Check it', 'dkans', { c: 'go' })}</div>` :
    `${DK.res ? `<p class="msg" role="status"><span class="${DK.v === DK.rc ? 'good' : 'bad'}">${DK.v === DK.rc ? 'Correct' : `You said ${sign(DK.v)}`}.</span> The count was ${sign(DK.rc)}, in ${DK.secs} seconds. The hidden card:</p>${cards([DK.hid])}${DK.v === DK.rc ? '' : `<details><summary style="min-height:44px;padding:10px 0;cursor:pointer;font-weight:700">See the whole deck</summary>${seq(DK.deck, 0)}</details>`}` : '<p>Keep the running count as the cards go by.</p>'}
     <div class="row" style="gap:14px"><div><p class="lab">Speed</p>${seg('dkspeed', DK.speed, [[1600, 'Slow'], [1000, 'Medium'], [600, 'Fast']], 'Speed')}</div><div><p class="lab">Show</p>${seg('dksize', DK.size, [[1, 'Singles'], [2, 'Pairs']], 'Cards at once')}</div></div>${btn(DK.res ? 'Go again' : 'Start', 'dkgo', { c: 'go' })}`;
  const dkRun = () => {
    clearTimeout(DK.timer); const d = L.shoe(1); DK = { ...DK, on: true, paused: false, i: 0, used: 0, res: false, ask: false, hid: d[0], deck: d.slice(1), t0: performance.now(), v: 0 }; render(); dkTick();
  };
  const dkNext = () => { clearTimeout(DK.timer); DK.timer = setTimeout(dkTick, DK.speed * (DK.size === 2 ? 1.3 : 1)); };
  const dkTick = () => {
    if (!DK.on || DK.paused) return; const el = $('#flash'); if (!el) { DK.on = false; return; }
    if (DK.i >= 51) { DK.on = false; DK.ask = true; DK.rc = L.running(DK.deck); DK.secs = Math.round((DK.used + performance.now() - DK.t0) / 1000); render(); return; }
    DK.i += DK.size; el.innerHTML = dkCards(); $('#flashn').textContent = dkAt(); dkNext();
  };
  /* Pausing keeps the current card up. Continuing gives it a full turn before the next one. Paused time is not counted. */
  const dkPause = on => { if (!DK.on || DK.paused === on) return; DK.paused = on; if (on) { clearTimeout(DK.timer); DK.used += performance.now() - DK.t0; } else { DK.t0 = performance.now(); dkNext(); } };
  const valPause = on => { if (D?.kind !== 'val' || !!D.paused === on) return; D.paused = on; if (!on) { D.c = L.rnd(52); D.right = String(L.hilo(D.c)); D.t0 = performance.now(); } };

  /* ---------- Pages ---------- */
  const TABS = g => [['learn', 'Learn'], ['strategy', 'Strategy'], ...(g === 'blackjack' ? [['count', 'Counting']] : []), ['play', 'Play']];
  const plays = { blackjack: () => bjView('blackjack'), craps: crapsView, roulette: rlView, baccarat: bacView, threecard: tcView, uth: uView, poker: vpView };
  const deskPage = () => `<div class="ghead" style="--felt:var(--deep)"><div class="in"><button class="back" data-act="home">\u2190 Casino floor</button><h1 style="padding-bottom:18px">Your first visit</h1></div></div><div class="pg"><div class="two">${DESK.map(([h, l]) => `<section><h2>${h}</h2><ul class="list">${l.map(x => `<li>${x}</li>`).join('')}</ul></section>`).join('')}
    <section><h2>If it stops being fun</h2><p>Chasing losses, hiding what you spend or playing with bill money are signs to stop and talk to someone. In Ontario, ConnexOntario is free and open day and night: call <a class="tel" href="tel:18665312600">1-866-531-2600</a> or text CONNEX to 247247. Other places have similar lines, and you can ask any casino to ban you from playing.</p></section></div>
    <section><h2>About the demo chips</h2><p style="max-width:66ch">They are pretend. You cannot buy them, win anything with them or cash them in. Results come from fair random cards, dice and spins, at the odds shown on each page. A good night here does not predict a good night there.</p><div class="row">${btn('Reset chips and scores', 'reset', { c: 'line' })}${V.reset ? '<span role="status">Done. Every table starts fresh.</span>' : ''}</div></section></div>`;
  const floorPage = () => {
    view.replaceChildren($('#floorT').content.cloneNode(true)); const done = ORDER.filter(g => S.done[g]);
    $('#edges').innerHTML = [...ORDER].sort((a, b) => GAMES[a].edgeN - GAMES[b].edgeN).map(g => `<button data-act="open" data-g="${g}"><span><span>${GAMES[g].name}${S.done[g] ? ' \u2713' : ''}</span><span>${GAMES[g].edge}</span></span><i style="width:${GAMES[g].edgeN / 3.6 * 100}%"></i></button>`).join('');
    $('#prog').textContent = done.length ? `Tutorials finished: ${done.length} of ${ORDER.length}.` : 'Finish a tutorial and it gets a tick here.';
  };
  const render = () => {
    const a = document.activeElement, sig = a?.dataset?.act && view.contains(a) ? Object.entries(a.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('') : null, open = [...view.querySelectorAll('details')].map(d => d.open), { g, tab } = V;
    if (!g) floorPage(); else if (g === 'desk') view.innerHTML = deskPage();
    else {
      const G = GAMES[g];
      view.innerHTML = `<div style="--felt:${G.felt}"><div class="ghead"><div class="in"><button class="back" data-act="home">\u2190 Casino floor</button><h1>${G.name}</h1>${tab === 'play' ? '' : `<p>House edge ${G.edge.replace('About', 'about')} ${G.edgeNote}.</p>`}<nav class="tabs" aria-label="${G.name}">${TABS(g).map(([v, t]) => `<button data-act="tab" data-v="${v}" ${v === tab ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</nav></div></div>${tab === 'learn' ? learn(g) : tab === 'strategy' ? `<div class="pg">${strat[g]()}</div>` : tab === 'count' ? countPage() : plays[g]() + resetFoot(g)}</div>`;
    }
    view.querySelectorAll('details').forEach((d, i) => { if (open[i]) d.open = true; }); if (sig) view.querySelector(sig)?.focus({ preventScroll: true }); toast = '';
  };
  const route = () => { const [g, tab, sub] = decodeURIComponent(location.hash.slice(1)).split('-'); const ok = GAMES[g]; V = ok ? { g, tab: TABS(g).some(t => t[0] === tab) ? tab : 'learn', sub: sub || null } : { g: g === 'desk' ? 'desk' : null }; DK.on = false; asking = null; if (V.g && V.g !== 'desk' && (V.tab === 'play' || V.sub === 'table')) table(V.sub === 'table' ? 'count' : g); render(); scrollTo(0, 0); };
  const go = (g, tab, sub) => { sheet.close(); const h = g ? [g, tab, sub].filter(Boolean).join('-') : ''; if (location.hash.slice(1) === h) route(); else location.hash = h; };
  const openSheet = g => {
    if (g === 'desk') return go('desk'); const G = GAMES[g];
    sheet.style.setProperty('--felt', G.felt);
    sheet.innerHTML = `<div class="hd"><h2 id="sheetT">${G.name}</h2><p>${G.blurb}</p></div><div class="bd"><dl><dt>House edge</dt><dd>${G.edge} ${G.edgeNote}</dd><dt>Skill</dt><dd>${G.skill}</dd></dl>${btn('How to play', 'go', { c: 'go', d: { g, v: 'learn' } })}${btn('Play a demo game', 'go', { d: { g, v: 'play' } })}<div class="row fill">${btn('Strategy', 'go', { d: { g, v: 'strategy' } })}${g === 'blackjack' ? btn('Practice counting', 'go', { d: { g, v: 'count' } }) : ''}</div>${btn('Back to the floor', 'close', { c: 'line' })}</div>`; sheet.showModal();
  };

  /* ---------- Taps ---------- */
  const undoBet = k => { const t = table(k), [b, a] = t.undo.pop(); t.bets[b] -= a; if (t.bets[b] <= 0) delete t.bets[b]; settle(k, a, a); t.tip = ''; };
  const put = (k, b, a) => { const t = table(k); if (!take(k, a)) return; t.bets[b] = (t.bets[b] || 0) + a; t.undo.push([b, a]); };
  const A = {
    home: () => go(), close: () => sheet.close(), open: d => openSheet(d.g), go: d => go(d.g, d.v), tab: d => go(V.g, d.v), sub: d => go('blackjack', 'count', d.v),
    coach: () => { S.coach = !S.coach; }, chip: d => { S.chip = +d.v; if (['blackjack', 'count', 'poker'].includes(tk()) && T[tk()].phase !== 'hold') { const t = T[tk()]; if (t.bet + S.chip <= st(tk()).s) t.bet += S.chip; else toast = 'That is more than you have.'; } },
    buy: d => { S.buy = +d.v; }, sit: d => { S.stacks[d.k] = { s: S.buy, start: S.buy, hands: 0 }; S.coach = d.c === '1'; T[d.k] = fresh[d.k](); },
    h17: d => { S.h17 = d.v === 'true'; if (D?.kind === 'bj') D = null; }, dz: d => { const t = table('roulette'); if (t.spin) return; while (t.undo.length) undoBet('roulette'); if (t.out) { settle('roulette', t.out, t.out); t.bets = {}; } S.dz = d.v === 'true'; t.prev = null; t.ang = 0; t.last = null; },
    bjdeal: d => { const t = table(d.k); if (t.bet > st(d.k).s) t.bet = Math.floor(st(d.k).s / 5) * 5; bj.deal(d.k); }, bjclear: d => { table(d.k).bet = 0; }, ins: d => bj.insure(d.k, d.v === '1'), bj: d => { if (table(d.k).phase === 'play') bj.act(d.k, d.v); }, hint: d => { table(d.k).hint = true; },
    check: () => { table('count').check = { at: 1, v: 0 }; },
    step: d => { const q = V.sub === 'deck' ? DK : table('count').check; q.v = Math.max(-40, Math.min(40, q.v + +d.v)); },
    answer: () => { const t = table('count'), q = t.check, rc = L.running(t.seen); if (q.at === 1) { q.rc = q.v; S.cnt.n++; if (q.v === rc) S.cnt.ok++; q.at = 2; q.v = 0; } else { q.tc = q.v; q.tok = Math.abs(q.v - rc / Math.max(.5, t.shoe.length / 52)) < 1; q.at = 3; } },
    endcheck: () => { const t = table('count'); t.check = null; t.since = 0; t.due = false; t.mark = t.seen.length; t.phase = 'bet'; t.dealer = []; t.hands = []; t.fb = ''; },
    cdecks: d => cfg('decks', d.v), cbots: d => cfg('bots', d.v), cevery: d => { S.cfg.every = +d.v; },
    spot: d => { const k = tk(), t = table(k); if (k === 'craps') return crapsTap(d.k); if (k === 'baccarat') return put(k, d.k, S.chip); const need2 = (k === 'uth' ? 2 * t.ante + t.trips : t.ante + t.pp) + S.chip * (k === 'uth' && d.k === 'ante' ? 2 : 1); if (need2 > st(k).s) { toast = 'That is more than you have.'; return; } t[d.k] += S.chip; },
    roll: () => { const t = table('craps'), before = t.out; t.dice = [L.rnd(6) + 1, L.rnd(6) + 1]; const r = L.craps(t.bets, t.point, ...t.dice), left = Object.values(t.bets).reduce((a, b) => a + b, 0); settle('craps', r.back, before - left); t.point = r.point; t.note = r.note; t.ev = r.ev; t.last = r.ev.reduce((a, e) => a + e.w, 0); t.undo = []; t.tip = ''; t.rolls.push(r.n); t.anim = true; setTimeout(() => { t.anim = false; }, 600); },
    cundo: () => undoBet(tk()), rundo: () => undoBet('roulette'), cdown: () => { const t = table('craps'); for (const b in t.bets) if (/place|hard|odds|lay/.test(b)) { settle('craps', t.bets[b], t.bets[b]); delete t.bets[b]; } t.undo = t.undo.filter(([b]) => t.bets[b]); t.tip = 'You can take these back at any time. Pass and come bets have to stay once they are on a number.'; },
    rmode: d => { table('roulette').mode = +d.v; }, rnum: (d, e, el) => { const t = table('roulette'); if (!t.spin) { const q = e?.detail && el.getBoundingClientRect(), b = 'n:' + (q ? L.rGroup(t.mode, +d.v, (e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height) : L.rGroup(t.mode, +d.v)).join('-'); put('roulette', b, S.chip); t.cT = `${rName(b)} pays ${L.rPays(b)} to 1`; t.cM = `It covers ${L.rNums(b).length} of ${S.dz ? 38 : 37} pockets, so it wins ${(L.rNums(b).length / (S.dz ? 38 : 37) * 100).toFixed(1)}% of the time.`; } }, rout: d => { const t = table('roulette'); if (!t.spin) { put('roulette', d.k, S.chip); t.cT = `${RN[d.k]} pays ${L.rPays(d.k)} to 1`; t.cM = `It wins ${(L.rNums(d.k).length / (S.dz ? 38 : 37) * 100).toFixed(1)}% of the time. Zero loses.`; } },
    rebet: () => { const k = tk(), t = table(k); for (const b in t.prev) put(k, b, t.prev[b]); }, bdeal: bacDeal, bcall: d => { const t = table('baccarat'); if (t.phase === 'P' || t.phase === 'B') bacTurn(t, t.phase, d.v === '' ? null : d.v === '1'); }, bguess: d => { S.guess = d.v === 'true'; }, rebuy: d => { if (T[d.k]?.out) return; S.stacks[d.k] = { s: S.buy, start: S.buy, hands: 0 }; T[d.k] = fresh[d.k](); asking = null; }, askreset: d => { asking = d.k; }, keep: () => { asking = null; },
    tdeal: tcDeal, tplay: d => tcPlay(d.v === '1'), thint: () => { table(tk()).hint = true; }, tclear: d => { const t = table(d.k); t.ante = 0; if ('pp' in t) t.pp = 0; if ('trips' in t) t.trips = 0; }, udeal: uDeal, uact: d => uAct(d.v), unext: uNext,
    vdeal: () => { const t = table('poker'); if (t.bet > st('poker').s) t.bet = Math.floor(st('poker').s / 5) * 5; if (t.bet < 5 || !take('poker', t.bet)) return; t.deck = L.shoe(1); t.hand = t.deck.slice(0, 5); t.first = t.hand.slice(); t.mask = 0; t.id++; t.ev = []; t.fb = ''; t.hint = false; t.phase = 'hold'; setTimeout(() => vpThink(t, t.id), 60); },
    vhold: d => { const t = table('poker'); if (t.phase === 'hold') t.mask ^= 1 << d.v; }, vdraw: vpDraw, vclear: () => { table('poker').bet = 0; }, vhint: () => { const t = table('poker'), b = vpBest(t); t.hint = true; t.fb = [holdTxt(t.first, b), `It returns ${t.ev[b].toFixed(2)} per $1 on average, the best of all 32 choices.`]; },
    tut: d => { const a = tutAt[d.g]; if (a.pick == null) { a.pick = +d.v; a.ok = (a.ok || 0) + (+d.v === GAMES[d.g].tut[a.i].ask.right); } }, tutnext: d => { const a = tutAt[d.g]; a.pick = null; if (a.i < GAMES[d.g].tut.length - 1) a.i++; else { a.fin = true; S.done[d.g] = true; } }, tutre: d => { delete tutAt[d.g]; },
    rescore: d => { if (d.v === 'drill') { const k = D.kind; D = null; newQ(k); } else if (d.v === 'calls') { const t = table('baccarat'); t.calls = t.callsOk = 0; } else S[d.v] = { ok: 0, n: 0 }; },
    dpick: d => { if (D.pick == null) { D.pick = d.v; D.n++; if (d.v === D.right) D.ok++; } }, dnext: () => newQ(D.kind),
    val: d => { const ok = d.v === D.right, c0 = D.c, tm = [...(D.times || []), Math.min(9999, performance.now() - D.t0)], n = D.n + 1, k = D.ok + ok; newQ('val'); D.n = n; D.ok = k; D.times = tm; D.fb = ok ? '<span class="good">Right</span>' : `<span class="bad">${cardTxt(c0)} is ${sign(L.hilo(c0))}</span>`; },
    dkgo: () => { dkRun(); return false; }, dkstop: () => { DK.on = false; }, dkpause: () => dkPause(!DK.paused), valpause: () => valPause(!D.paused), bjpause: () => bj.pause(!T.count.paused), bjstep: () => { if (T.count.paused) bj.step('count'); }, dkspeed: d => { DK.speed = +d.v; }, dksize: d => { DK.size = +d.v; }, dkans: () => { DK.ask = false; DK.res = true; },
    spin: () => { spin(); return false; },
    reset: () => { S.stacks = {}; S.done = {}; S.acc = { ok: 0, n: 0 }; S.cnt = { ok: 0, n: 0 }; for (const k in T) delete T[k]; tutAt = {}; V.reset = true; },
  };
  const tk = () => V.sub === 'table' ? 'count' : V.g;
  const cfg = (k, v) => { S.cfg[k] = +v; const o = T.count; if (o) { if (o.out && st('count')) settle('count', o.out, o.out); const b = o.bet; T.count = fresh.count(); T.count.bet = b; } };
  const NAV = new Set(['home', 'close', 'open', 'go', 'tab', 'sub']);
  document.addEventListener('click', e => { if (e.target === sheet) return sheet.close(); const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const act = el.dataset.act, r = A[act](el.dataset, e, el); if (!NAV.has(act) && r !== false) render(); save(); });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-act]')) { e.preventDefault(); A[e.target.dataset.act](e.target.dataset); } });
  addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) return; save(); if (V.sub === 'table' && T.count?.phase === 'dealer' && !T.count.paused) { bj.pause(true); render(); } else if (V.g === 'blackjack' && V.tab === 'count' && (V.sub === 'deck' ? DK.on && !DK.paused : V.sub === 'values' && D?.kind === 'val' && !D.paused)) { dkPause(true); valPause(true); render(); } });

  const hot = window.claude?.hot;
  const start = d => { load(d?.S); if (d?.tutAt) tutAt = d.tutAt; route(); };
  hot?.snapshot?.(() => ({ S: pack(), tutAt }));
  hot?.ready ? hot.ready(start) : start(hot?.data);
  if (location.hostname === '127.0.0.1') window.__app = { S, T, L }; // for local tests
}
