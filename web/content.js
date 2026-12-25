/* All the teaching text. c() turns "Ah 10s" into card numbers for the pictures. */
const c = str => str.split(' ').map(x => ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'].indexOf(x.slice(0, -1)) + 13 * 'cdhs'.indexOf(x.slice(-1)));

/* Tutorial steps: say (text), dealer / you / board (cards), dice, ask {q, opts, right, why} */
const GAMES = {
  blackjack: {
    name: 'Blackjack', felt: '#0d6a60', edge: 'About 0.5%', edgeN: 0.55, edgeNote: 'with the strategy chart, on a 3:2 table', skill: 'High. Your choices matter most here',
    blurb: 'Get closer to 21 than the dealer without going over.',
    goal: 'You play only against the dealer. Beat their total without passing 21. If you bust you lose at once, even if the dealer busts later. That is where the house gets its edge.',
    rules: [
      ['Card values', '2 to 10 count as printed. Jack, queen and king count 10. An ace counts 11, or 1 if 11 would bust you. A hand whose ace still counts 11 is called soft.'],
      ['The deal', 'You bet first. You get two cards face up. The dealer gets one up and one face down, called the hole card.'],
      ['Blackjack', 'An ace with a ten-value card as your first two cards is a blackjack. It pays 3 to 2: $15 on a $10 bet. It also beats any other 21, such as 7, 7, 7, which pays 1 to 1. If the dealer has one too, you push and get your bet back.'],
      ['The dealer has no choices', 'They draw to 16 and stop at 17. The one variation is soft 17 (ace and 6). Some tables hit it, which costs you about 0.2%. The felt says which.'],
    ],
    moves: [['Hit', 'Take a card. Tap the table with a finger.'], ['Stand', 'Stop. Wave a flat hand over your cards.'], ['Double', 'Double your bet and take exactly one more card.'], ['Split', 'Turn a pair into two hands, with a second equal bet.'], ['Surrender', 'Give up half your bet and end the hand. Not every table offers it.'], ['Insurance', 'A side bet that the dealer has blackjack. It pays 2 to 1. Say no, unless you are counting.']],
    pays: [['Win', '1 to 1'], ['Blackjack', '3 to 2'], ['Insurance', '2 to 1'], ['Push (tie)', 'Bet returned']],
    tut: [
      { say: 'You bet $10 and get these cards. An ace can be 1 or 11, so this is a soft 17.', you: 'Ah 6s', dealer: '7d ?', ask: { q: 'Can one more card bust you?', opts: ['Yes', 'No'], right: 1, why: 'If you draw high, the ace drops to 1. Any soft hand can take a card safely. That is why you never stand on soft 17.' } },
      { say: 'New hand. You have a hard 16, the worst total in the game. The dealer shows a 6.', you: '10c 6h', dealer: '6s ?', ask: { q: 'What do you do?', opts: ['Hit', 'Stand'], right: 1, why: 'With a 6 up, the dealer busts more than 40% of the time, more than with any other card. Let them take the risk.' } },
      { say: 'Same 16, but now the dealer shows a 10.', you: '10c 6h', dealer: 'Ks ?', ask: { q: 'Which choice loses the least over time?', opts: ['Stand', 'Surrender'], right: 1, why: 'You win this hand less than a quarter of the time. Giving up half costs less than playing. If the table has no surrender, hit.' } },
      { say: 'You have 11 and the dealer shows a 5. Four ranks out of thirteen make you 21.', you: '7h 4c', dealer: '5d ?', ask: { q: 'Best move?', opts: ['Hit', 'Double', 'Stand'], right: 1, why: 'You are strong and the dealer is weak, so get more money out. Doubling gives you one card, and one card is usually all you want here.' } },
      { say: 'A pair of 8s against a 9.', you: '8h 8s', dealer: '9c ?', ask: { q: 'Best move?', opts: ['Hit', 'Stand', 'Split'], right: 2, why: 'Together they are a terrible 16. Apart, each 8 is a fair start. Split aces and 8s. The one exception is 8s against an ace, where you surrender if the dealer hits soft 17 and the table allows it. Never split 10s or 5s.' } },
      { say: 'The dealer shows an ace and asks "Insurance?"', you: '10h 9s', dealer: 'Ad ?', ask: { q: 'Do you take it?', opts: ['Yes, protect my hand', 'No'], right: 1, why: 'It wins about 31% of the time and needs 33% to break even. It is a separate, losing bet. It does not protect your hand.' } },
    ],
    dont: ['Avoid tables that pay 6 to 5 for a blackjack. That one rule costs you about 1.4%.', 'Never copy the dealer by always hitting to 17.', 'Skip side bets like 21+3 and Perfect Pairs. Their edge is many times higher.', 'Do not touch your cards or your bet once the cards are out on a face-up table.'],
  },
  craps: {
    name: 'Craps', felt: '#1d4a94', edge: '1.41%', edgeN: 1.41, edgeNote: 'on the pass line, less once you add odds', skill: 'Low. Picking the right bets is the skill',
    blurb: 'Bet on two dice. One line bet is all you need to start.',
    goal: 'One player, the shooter, throws the dice for everyone. A round starts with a come-out roll and usually ends when the shooter repeats a number or throws a 7. The table looks busy, but the best bets are the simplest ones.',
    rules: [
      ['The come-out roll', 'Bet the pass line first. A 7 or 11 wins at once. A 2, 3 or 12, called craps, loses at once.'],
      ['The point', 'Any other number (4, 5, 6, 8, 9 or 10) becomes the point. The dealer flips the puck to ON. Now pass wins if the point rolls again before a 7.'],
      ['Seven out', 'If 7 comes first, pass loses and the dice go to the next player. This is why 7 is good on the come-out and bad afterwards.'],
      ['Why 7 rules the game', 'Six of the 36 dice combinations make 7, more than any other total. 6 and 8 have five each, 5 and 9 have four, 4 and 10 have three.'],
    ],
    moves: [['Pass line', 'Wins with the shooter. Locked in once a point is set.'], ["Don't pass", 'The reverse bet. A 12 on the come-out only pushes.'], ['Odds', 'An extra bet behind your line bet, once there is a point. It pays true odds, so the house has no edge on it.'], ['Lay odds', 'The odds bet for don\'t pass. You win if a 7 comes before the point. You are now the favourite, so you risk more to win less. There is no house edge on it.'], ['Come', 'A pass line bet you can start while a point is on. The next roll is its own come-out.'], ['Place', 'Pick a number to roll before a 7. Only 6 and 8 are good value.'], ['Field and centre bets', 'Settled in one roll, or by a hard pair. Fun and expensive.']],
    pays: [['Pass, come', '1 to 1'], ['Odds on 4, 10', '2 to 1'], ['Odds on 5, 9', '3 to 2'], ['Odds on 6, 8', '6 to 5'], ['Lay odds against 4, 10', '1 to 2'], ['Lay odds against 5, 9', '2 to 3'], ['Lay odds against 6, 8', '5 to 6'], ['Place 6, 8', '7 to 6'], ['Place 5, 9', '7 to 5'], ['Place 4, 10', '9 to 5'], ['Hard 6, 8', '9 to 1'], ['Hard 4, 10', '7 to 1'], ['Any seven', '4 to 1']],
    tut: [
      { say: 'You put $10 on the pass line. The puck is OFF, so this is a come-out roll.', dice: [5, 6], ask: { q: 'The shooter throws 11. What happens?', opts: ['You win $10', 'You lose', 'Nothing yet'], right: 0, why: '7 and 11 win right away on the come-out.' } },
      { say: 'You bet $10 again. New come-out roll.', dice: [4, 4], ask: { q: 'It is an 8. What happens?', opts: ['You win', 'You lose', '8 becomes the point'], right: 2, why: 'The puck flips to ON over the 8. You now need another 8 before a 7.' } },
      { say: 'The point is 8. This is when smart players add odds.', dice: [4, 4], ask: { q: 'What is special about the odds bet?', opts: ['It pays the most', 'It has no house edge'], right: 1, why: 'It pays exactly what the dice say it should: 6 to 5 on an 8. Your $10 line plus $20 odds costs you no more in the long run than the $10 alone.' } },
      { say: 'The next throw is a 5.', dice: [2, 3], ask: { q: 'What happens to your pass line bet?', opts: ['It loses', 'It waits'], right: 1, why: 'Only the point (8) or a 7 settles it. Everything else is just noise.' } },
      { say: 'The shooter throws again.', dice: [3, 4], ask: { q: 'It is a 7. What happens?', opts: ['You win', 'Seven out: line and odds lose'], right: 1, why: 'After a point is set, 7 loses for pass. The dice pass to the next shooter and a new come-out begins.' } },
      { say: 'You want one more bet working, and you see three on the felt.', ask: { q: 'Which costs the least?', opts: ['Any seven', 'Place the 6', 'Hard 8'], right: 1, why: 'Place 6 has a 1.52% edge. Hard 8 is 9.09% and any seven is 16.67%. The closer to the middle of the table, the worse the bet.' } },
    ],
    dont: ['Never bet any seven, or anything in the middle, as a habit.', 'Big 6 and Big 8 pay even money for what a place bet pays 7 to 6.', 'Do not say "seven" at the table. It is the oldest superstition in the room.', 'Put cash on the felt, never in the dealer\'s hand, and keep your hands up when the dice are out.', 'Throw with one hand and hit the far wall.'],
  },
  roulette: {
    name: 'Roulette', felt: '#0f5c74', edge: '2.70%', edgeN: 2.7, edgeNote: 'on a single-zero wheel, 5.26% on a double-zero wheel', skill: 'None. Choose the right wheel',
    blurb: 'Pick numbers or colours. The wheel does the rest.',
    goal: 'Guess where the ball lands. Inside bets are on numbers: they win rarely and pay a lot. Outside bets are on big groups: they win often and pay little. On a given wheel, both kinds cost you the same.',
    rules: [
      ['Two kinds of wheel', 'A single-zero wheel has 37 pockets. A double-zero wheel has 38. Payouts are the same on both, so the extra pocket only helps the house. Some casinos now run triple-zero wheels at 7.69%.'],
      ['Where the edge comes from', 'One number pays 35 to 1, but there are 37 pockets. Red pays even money, but zero is not red.'],
      ['Your own chips', 'Roulette tables give each player a colour, so nobody mixes up the bets. Trade them back for normal chips before you leave.'],
      ['No more bets', 'You can bet until the dealer calls it. After the ball lands, wait until the marker is lifted before you touch anything.'],
    ],
    moves: [['Single', 'One number.'], ['Split', 'Two neighbours: chip on the line.'], ['Street', 'A row of three.'], ['Corner', 'Four numbers that touch.'], ['Six line', 'Two rows.'], ['Dozen or column', 'Twelve numbers.'], ['Red, black, odd, even, low, high', 'Eighteen numbers.']],
    pays: [['Single', '35 to 1'], ['Split', '17 to 1'], ['Street', '11 to 1'], ['Corner', '8 to 1'], ['Six line', '5 to 1'], ['Dozen, column', '2 to 1'], ['Even-money bets', '1 to 1']],
    tut: [
      { say: 'You put $10 on red. The ball lands on 0, which is green.', wheel: 0, ask: { q: 'What happens?', opts: ['You lose', 'You push'], right: 0, why: 'Zero is neither red nor black, odd nor even. That one pocket is the whole house edge.' } },
      { say: 'Red has hit eight times in a row.', wheel: 32, ask: { q: 'What are the odds of red next time?', opts: ['Lower. Black is due', 'Exactly the same'], right: 1, why: 'The wheel has no memory. The screen with past numbers is there because it makes people bet.' } },
      { say: 'Two tables are open: one has 0, the other has 0 and 00.', ask: { q: 'How much worse is the second?', opts: ['Hardly at all', 'About twice as bad'], right: 1, why: '2.70% against 5.26%. Same bets, same payouts, nearly double the cost.' } },
      { say: 'A friend doubles his bet after each loss, starting at $10. He has lost six times.', ask: { q: 'How big is his next bet?', opts: ['$120', '$320', '$640'], right: 2, why: 'He has already lost $630 and now risks $640, to end up $10 ahead. Table limits or his wallet stop him. Doubling never changes the edge.' } },
    ],
    dont: ['Avoid double and triple-zero wheels if a single-zero one is open.', 'The five-number bet (0, 00, 1, 2, 3) is worse than all the others, at 7.89%.', 'Doubling systems only swap many small wins for one very large loss.'],
  },
  baccarat: {
    name: 'Baccarat', felt: '#4d2f80', edge: '1.06%', edgeN: 1.06, edgeNote: 'on Banker, including the commission', skill: 'None. One choice, no decisions',
    blurb: 'Bet on Player or Banker. Closest to 9 wins.',
    goal: 'Two hands are dealt, called Player and Banker. Neither one is you. You only bet on which will finish closer to 9. The dealer follows fixed rules for every card.',
    rules: [
      ['Card values', 'Ace counts 1. 2 to 9 count as printed. 10, jack, queen and king count 0. Only the last digit matters: 7 and 8 make 15, which counts as 5.'],
      ['Naturals', 'If either hand has 8 or 9 from two cards, the round ends there.'],
      ['Player draws first', 'On 0 to 5 it takes a third card. On 6 or 7 it stands.'],
      ['Banker draws second', 'Its rule depends on the card Player drew, which is a small advantage. That is why Banker wins more often and pays a 5% commission.'],
    ],
    moves: [['Player', 'Pays even money. Edge 1.24%.'], ['Banker', 'Pays even money less 5%. Edge 1.06%.'], ['Tie', 'Pays 8 to 1. Edge about 14.4%. On a tie, Player and Banker bets push.']],
    pays: [['Banker', '0.95 to 1'], ['Player', '1 to 1'], ['Tie', '8 to 1']],
    tut: [
      { say: 'Add these up the baccarat way.', you: '7h 8c', youLabel: 'Player', ask: { q: 'What is this hand worth?', opts: ['15', '5', '0'], right: 1, why: 'Drop the first digit. 15 counts as 5.' } },
      { say: 'Player has a king and a 9.', you: 'Ks 9d', youLabel: 'Player', dealer: '4c 3h', dealerLabel: 'Banker', ask: { q: 'What happens now?', opts: ['Banker draws', 'The round is over'], right: 1, why: 'King is 0, so Player has a natural 9. Nobody draws and Player wins 9 to 7.' } },
      { say: 'Player has 4, so it must draw.', you: '2h 2s', youLabel: 'Player', dealer: '10c 7h', dealerLabel: 'Banker', ask: { q: 'Do you decide if it draws?', opts: ['Yes', 'No'], right: 1, why: 'The rules decide everything. Your only choice was the bet, and you made it before the deal.' } },
      { say: 'Player drew a 6 and now has 0. Banker has 5, and its rule looks at the card Player just drew.', you: '2h 2s 6d', youLabel: 'Player', dealer: '10c 5h', dealerLabel: 'Banker', ask: { q: 'With 5, Banker draws if that card counts 4 to 7. What happens?', opts: ['Banker draws', 'Banker stands'], right: 0, why: 'The card was a 6, so Banker draws, even though it is already ahead 5 to 0. Only the third card matters, not the new total.' } },
      { say: 'This time Player has 7 and stands. Banker has 5.', you: 'Kd 7c', youLabel: 'Player', dealer: '9h 6s', dealerLabel: 'Banker', ask: { q: 'Player took no third card. What does Banker do?', opts: ['Draws', 'Stands'], right: 0, why: 'When Player stands, Banker follows the simple rule: draw on 0 to 5, stand on 6 or 7. So one hand can have three cards and the other only two.' } },
      { say: 'You have $20 to bet on one hand.', ask: { q: 'Where does it lose the least over time?', opts: ['Player', 'Banker', 'Tie'], right: 1, why: 'Banker at 1.06%, even after the commission. Player at 1.24% is close behind. Tie, at about 14.4%, is one of the worst bets in the casino.' } },
    ],
    dont: ['Leave the tie bet and the pair side bets alone.', 'The scorecards players fill in do not predict anything.', 'If you owe commission, the dealer collects it before you leave.'],
  },
  threecard: {
    name: 'Three Card Poker', short: 'Three Card', felt: '#a8431c', edge: '3.37%', edgeN: 3.37, edgeNote: 'of your ante, with the Q-6-4 rule', skill: 'Low. One rule to remember',
    blurb: 'Three cards each. Fold or raise, once.',
    goal: 'Your three-card hand against the dealer\'s. You see your cards, then either fold and lose the ante, or put up an equal play bet and compare.',
    rules: [
      ['Hand order is different', 'From the top: straight flush, three of a kind, straight, flush, pair, high card. With only three cards, a straight is rarer than a flush, so it ranks higher.'],
      ['The dealer must qualify', 'They need queen high or better. If they miss, your ante pays 1 to 1 and your play bet is returned.'],
      ['If the dealer qualifies', 'The better hand wins. Ante and play both pay 1 to 1, or both lose.'],
      ['Ante bonus', 'A straight or better pays extra on your ante, even if the dealer beats you.'],
    ],
    moves: [['Ante', 'Your opening bet.'], ['Play', 'Equal to the ante. You place it after you see your cards.'], ['Fold', 'Give up the ante.'], ['Pair plus', 'A side bet that you get a pair or better. The dealer\'s hand does not matter.']],
    pays: [['Ante, play', '1 to 1'], ['Bonus: straight', '1 to 1'], ['Bonus: three of a kind', '4 to 1'], ['Bonus: straight flush', '5 to 1'], ['Pair plus: pair', '1 to 1'], ['Pair plus: flush', '3 to 1'], ['Pair plus: straight', '6 to 1'], ['Pair plus: three of a kind', '30 to 1'], ['Pair plus: straight flush', '40 to 1']],
    tut: [
      { say: 'Two hands to compare, with three cards each.', you: '5h 6c 7s', youLabel: 'Straight', dealer: '2d 9d Kd', dealerLabel: 'Flush', ask: { q: 'Which one wins here?', opts: ['Straight', 'Flush'], right: 0, why: 'In three-card poker a straight beats a flush. It is the reverse of normal poker.' } },
      { say: 'You anted $10 and got this.', you: 'Qh 7c 3s', ask: { q: 'Play or fold?', opts: ['Play', 'Fold'], right: 0, why: 'The rule is Q-6-4 or better. Compare card by card: queen matches, then 7 beats 6, so you play. The 3 no longer matters.' } },
      { say: 'And this one?', you: 'Qd 6s 3h', ask: { q: 'Play or fold?', opts: ['Play', 'Fold'], right: 1, why: 'Queen matches, 6 matches, then 3 is below 4. Fold.' } },
      { say: 'You played $10 more. The dealer turns over jack high.', you: 'Kh 8c 4s', dealer: 'Jh 8d 2c', ask: { q: 'What do you get?', opts: ['$10 on the ante, play bet back', '$10 on each bet'], right: 0, why: 'The dealer does not have queen high, so they do not qualify. Only the ante wins.' } },
    ],
    dont: ['Never play blind or copy your neighbour.', 'Check the pair plus table. A flush that pays 4 to 1 makes the edge about 2.3%. If it pays 3 to 1, the edge is about 7.3%.', 'Do not show your cards to the other players.'],
  },
  uth: {
    name: "Ultimate Texas Hold'em", short: 'Ultimate Hold\'em', felt: '#1a5d3f', edge: 'About 2.2%', edgeN: 2.2, edgeNote: 'of your ante, about 0.5% of all you bet', skill: 'Medium. Three points where you can raise',
    blurb: "Hold'em against the dealer. Raise early, raise big.",
    goal: "Texas Hold'em with no other players and no bluffing. You and the dealer each have two cards and share five on the board. You may raise once. The earlier you do it, the more you can bet.",
    rules: [
      ['Two opening bets', 'You put equal amounts on ante and blind.'],
      ['One raise, three chances', 'After your two cards: raise 4x your ante, or check. After the first three board cards: raise 2x, or check. After all five: raise 1x, or fold.'],
      ['The dealer must qualify', 'They need at least a pair. If they have less, the ante is returned. Blind and play still count.'],
      ['The blind bet', 'If you win with a straight or better it pays extra. If you win with less it is returned. If you lose, it is gone.'],
    ],
    moves: [['Raise 4x', 'Only before the board. Use it with every strong start.'], ['Raise 2x', 'Only on the flop.'], ['Raise 1x', 'Your last chance, or you fold.'], ['Trips', 'A side bet that you finish with three of a kind or better.']],
    pays: [['Ante, play', '1 to 1'], ['Blind: straight', '1 to 1'], ['Blind: flush', '3 to 2'], ['Blind: full house', '3 to 1'], ['Blind: four of a kind', '10 to 1'], ['Blind: straight flush', '50 to 1'], ['Blind: royal flush', '500 to 1'], ['Trips: 3 of a kind', '3 to 1'], ['Trips: straight', '4 to 1'], ['Trips: flush', '7 to 1'], ['Trips: full house', '8 to 1'], ['Trips: 4 of a kind', '30 to 1'], ['Trips: straight flush', '40 to 1'], ['Trips: royal flush', '50 to 1']],
    tut: [
      { say: 'You have ante and blind out. These are your two cards.', you: 'Ac 4d', ask: { q: 'Raise 4x, or check?', opts: ['Raise 4x', 'Check'], right: 0, why: 'Any ace is a 4x raise. New players check here because it looks weak, and that is the most common mistake in the game.' } },
      { say: 'A different start.', you: 'Js 5h', ask: { q: 'Raise 4x, or check?', opts: ['Raise 4x', 'Check'], right: 1, why: 'An unsuited jack needs a 10 beside it. Checking is free, so see three cards.' } },
      { say: 'You checked and the flop pairs your jack.', you: 'Js 5h', board: 'Jd 8c 2s', ask: { q: 'Raise 2x, or check?', opts: ['Raise 2x', 'Check'], right: 0, why: 'A pair that uses one of your own cards is a 2x raise.' } },
      { say: 'You checked twice. All five board cards are out.', you: '9c 4h', board: 'Kd Qs 7h 7c 3d', ask: { q: 'Raise 1x, or fold?', opts: ['Raise 1x', 'Fold'], right: 1, why: 'The pair of 7s belongs to everyone. Your cards add nothing, and the dealer beats you with any ace, king, queen, jack, 10, 7 or 3, or with a pocket pair. You would lose about 8 times in 10.' } },
    ],
    dont: ['Real tables also let you raise 3x before the board. Never do it. If the hand is worth 3x, it is worth 4x. This demo only offers 4x.', 'Do not check strong starts to be polite. The 4x raise is where your money comes from.', 'Treat trips as entertainment. It costs about 3.5% on this pay table.'],
  },
  poker: {
    name: 'Video Poker', felt: '#2f3a63', edge: '0.46%', edgeN: 0.46, edgeNote: 'on a 9/6 machine with perfect holds', skill: 'High. Which cards you hold decides it',
    blurb: 'Five cards. Keep the good ones, draw once.',
    goal: 'You play against a pay table, not a dealer. You get five cards, hold any you like and replace the rest once. A pair of jacks or better pays. The deck is a fair 52 cards, so the odds can be worked out exactly.',
    rules: [
      ['Read the pay table first', 'Look at full house and flush. 9 and 6 is the good version, at 99.54% returned. 8 and 5 returns 97.30%. They look the same from the aisle.'],
      ['Bet five coins', 'The royal flush pays 250 per coin for one to four coins, and 800 per coin for five. If five is too much, use a machine with smaller coins. This demo always pays the five-coin rate.'],
      ['Pays are "for 1"', 'A pair of jacks pays 1, which is your own bet back. It is a push, not a win.'],
    ],
    moves: [['Hold', 'Tap the cards you want to keep.'], ['Draw', 'Replace the others, once.']],
    pays: [['Royal flush', '800'], ['Straight flush', '50'], ['Four of a kind', '25'], ['Full house', '9'], ['Flush', '6'], ['Straight', '4'], ['Three of a kind', '3'], ['Two pair', '2'], ['Jacks or better', '1']],
    tut: [
      { say: 'You are dealt this.', you: '4h 4c 9s Kd 7h', ask: { q: 'What do you hold?', opts: ['The king', 'The 4s', 'Nothing'], right: 1, why: 'A low pair does not pay yet, but it can turn into two pair, three of a kind or more. It is worth almost twice as much as a lone king.' } },
      { say: 'Now you have two options.', you: 'Js Jd 8d 5d 2d', ask: { q: 'What do you hold?', opts: ['Four diamonds', 'The pair of jacks'], right: 1, why: 'A pair that already pays beats four to a flush. If the pair were 10s or lower, the four diamonds would be better.' } },
      { say: 'A made flush, and more.', you: '10h Jh Qh Kh 3h', ask: { q: 'What do you hold?', opts: ['The flush', 'The 10, J, Q, K'], right: 1, why: 'Break it. One card in 47 makes a royal flush worth 800, and you often still end up with a flush, a straight or a high pair. On average that is worth almost 20 coins, against 6 for the flush.' } },
      { say: 'An ugly one.', you: '2c 5d 7s 9h 10c', ask: { q: 'What do you hold?', opts: ['The 10', 'Nothing'], right: 1, why: 'No pair, no draw, nothing jack or higher. Take five new cards. Keeping a lone 10 is a common leak.' } },
    ],
    dont: ['Never keep a high kicker beside a pair. It only blocks better draws.', 'Do not hold three cards to a flush or an ordinary straight.', 'Do not use this strategy on Deuces Wild or Bonus machines. The pay table changes the right holds.'],
  },
};

const DESK = [
  ['Before you go in', ['Bring government photo ID. The legal age is 19 in most of Canada, 18 in Alberta, Manitoba and Quebec, and 21 in Las Vegas.', 'Decide what the night costs before you arrive, and treat it like a concert ticket. When it is gone, you are done.', 'Leave your bank card out of it.']],
  ['Sitting down', ['Read the small sign on the table: lowest bet, highest bet, main rules.', 'Wait for the hand to finish. Then put your cash flat on the felt and ask for change. Dealers cannot take money from your hand.', 'Pick a table where the lowest bet suits the amount you decided on. If it does not, watch or walk on.']],
  ['At the table', ['Use hand signals. The cameras need to see your decision.', 'Keep your phone off the table.', 'Once cards or dice are moving, do not touch your bet.', 'Ask the dealer when you are unsure. They explain the rules all day and will not mind.']],
  ['Tips and leaving', ['Tipping is optional. A small bet for the dealer now and then is the usual way.', 'Say "colour up" to trade small chips for large ones before you leave.', 'Dealers cannot pay you cash. Take your chips to the cashier.']],
  ['Words you will hear', ['House edge: the share of each bet the casino keeps on average. 1% means $1 per $100 bet, over the long run.', 'Push: a tie. You get your bet back.', 'Pit boss: the person who supervises a group of tables.', 'Marker: casino credit. Skip it.', 'Comp: a free drink or meal. It is priced into the edge.']],
];

const VPSTRAT = ['Four of a kind, straight flush, royal flush', 'Four cards to a royal flush', 'Three of a kind, straight, flush, full house', 'Four cards to a straight flush', 'Two pair', 'A pair of jacks, queens, kings or aces', 'Three cards to a royal flush', 'Four cards to a flush', 'A pair of 10s or lower', 'Four cards to a straight open at both ends', 'Two high cards of one suit', 'Three cards to a straight flush', 'Two high cards of different suits (the lowest two, if you have more)', 'A 10 with a jack, queen or king of its suit', 'One high card', 'Nothing. Draw five new cards'];
if (typeof module !== 'undefined') module.exports = { GAMES, DESK, VPSTRAT, c };
