# House Edge Academy: handoff for Claude Code

An app that teaches casino table games. You tap a table on a casino floor map, learn the rules, study the strategy, then play a demo with fake chips. **Learning is the point.** The demo games are there to practise what was taught.

**Status on 2026-12-24:** the web version is finished and working. The iPhone app is written in `App/` (a SwiftUI shell around `web/`) but has not been compiled yet. See `docs/TESTFLIGHT.md`.

**The next job:** wrap this for iPhone and get it onto the owner's TestFlight. See "Getting to TestFlight".

Live web version (private to the owner's Claude account): https://claude.ai/artifact/2n5zqUtNHEhU3Zig6zeHMY

## What is in this folder

| Path | What it is |
|---|---|
| `web/index.html` | Page shell, all CSS, the floor map drawing |
| `web/logic.js` | Pure rules and maths for every game. No page code. Exposes `L`, works in Node |
| `web/content.js` | All teaching text: `GAMES` (rules, payouts, tutorials), `DESK` (first-visit guide), `VPSTRAT` |
| `web/app.js` | Screens, live tables, drills, saving, navigation |
| `tests/sim.js` | Simulates every game and prints house edges to compare with published ones |
| `tests/edge.js` | Larger blackjack simulation, by rule set |
| `tests/facts.js` | Checks tutorial answers against the engine |
| `tests/ui.py`, `tests/bac.py`, `tests/uth.py`, `tests/reset.py`, `tests/roulette.py`, `tests/pause.py` | Browser tests with Playwright |
| `web/fonts/` | Limelight and Figtree, used offline (SIL Open Font License) |
| `App/` | The iPhone app. `project.yml` generates the Xcode project |
| `.github/workflows/` | `build.yml` tests and takes screenshots. `testflight.yml` uploads |

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies. No network requests.

## Running it

From `web/`: `python -m http.server 8000`, then open http://localhost:8000

Tests, from `tests/`:

```
node sim.js            # about 40 seconds
node facts.js
node edge.js h h       # dealer hits soft 17, matching chart. Or: node edge.js s s
pip install playwright # uses the installed Chrome
python ui.py
python bac.py
python uth.py
```

`ui.py` taps at random through every screen, and checks that the chips always add up and nothing is wider than a 390px phone. `ERR []` means it passed. On `bac.py` and `uth.py`, look for `bad 0` and no errors.

## What is built

**Every game has:** a sheet on the floor map, a tutorial with questions, rules, options, payouts, mistakes to avoid, a strategy page and a demo table. The demo opens with "Play craps with $1,000 of demo chips?" and offers a coached game, a plain game or the tutorial first.

| Game | Demo rules | Extras |
|---|---|---|
| Blackjack | 6 decks, 3:2, double after split, late surrender, up to 4 hands, split aces get one card, dealer hits soft 17 (can be switched) | Coach checks each decision against the chart, hint, accuracy score, chart quiz |
| Craps | Pass, don't pass, come, odds up to 3-4-5x, lay odds up to 6x, place, field (12 pays 3:1), hardways, any seven, any craps. Place bets and hardways are off on the come-out | Coach says what each bet costs |
| Roulette | Single or double zero. Single, split, street, corner, six line and all outside bets | Spinning wheel, bet cost shown |
| Baccarat | 8 decks, 5% commission, tie pays 8:1 | Dealt card by card. "Show me why" or "Let me guess" at each draw |
| Three Card Poker | Ante bonus 1-4-5, pair plus 1-3-6-30-40 | Q-6-4 drill |
| Ultimate Texas Hold'em | Blind pays 500-50-10-3-1.5-1, trips 50-40-30-8-7-4-3 | Board revealed one tap at a time. River advice checks all 990 dealer hands. 4x drill |
| Video poker | 9/6 Jacks or Better, always at the five-coin rate | Coach compares the hold with all 32 choices, worked out exactly |

**Card counting (blackjack, Counting tab), Hi-Lo system:**
- Play and count: play hands at a table with 1, 2 or 6 decks and 0, 1 or 3 other players. After every 1, 2 or 3 hands it asks for the running count, then the true count, shows each card with its value if the answer was wrong, and suggests the next bet.
- Drills for card values, deck countdown, true count and the 18 best-known index plays.
- A lesson, a bet ladder, and a plain section on legality and risk.

**Front desk:** etiquette, tipping, table words, a problem gambling helpline and a reset button.

## Behaviour the owner asked for. Keep it

- The main thing is learning. Explain why, not only what.
- Baccarat must never deal everything at once. After the first four cards it stops, explains who gets a card, and waits for **Next card**.
- Hold'em must never run out the board after a raise. Flop, turn, river and the dealer's hand each wait for a tap.
- Three Card Poker turns over all three dealer cards together. The owner said that is fine.

## How the code works

- `S` is saved state (chips, scores, settings). `T` holds live tables. `V` is the current screen. `render()` redraws the screen from these.
- Buttons carry `data-act="name"`. One click handler looks the name up in the `A` object.
- Screens are in the address hash: `#blackjack-learn`, `#craps-play`, `#blackjack-count-table`, `#desk`.
- Saved with `localStorage`, key `casino-how-to-v1`. Chips out on a table are counted back into the stack when saving, so closing mid-hand returns the bet.
- Cards are numbers 0 to 51. `rank = c % 13` (0 is a 2, 12 is an ace), `suit = floor(c / 13)` in the order clubs, diamonds, hearts, spades.
- Random numbers come from `crypto.getRandomValues` without bias. Never rig results: the demo has to match the odds it teaches.
- `window.claude` and `<claude-header>` only matter on claude.ai. They do nothing elsewhere and can be removed for iOS.

## What was checked

- Simulated edges were close to the published figures: blackjack about 0.55% (dealer hits soft 17) and 0.38% (stands), Three Card Poker 3.35%, pair plus 7.28% (exact), craps bets, baccarat bets and Hold'em within the noise of the sample.
- Tutorial answers that depend on strategy were checked against the engine.
- Browser tests passed in Chrome at phone width.

**Not verified:**
- The 18 index plays are the standard published list, but only 4 were confirmed against a source (insurance +3, 16 v 10 at 0, 15 v 10 at +4, 12 v 2 at +3). Check the other 14 in `L.I18` before release.
- Never tested on a real iPhone, in Safari or in a WKWebView.
- No accessibility pass with VoiceOver.

## Getting to TestFlight

The owner has a paid Apple Developer account, a Windows PC, and no Mac or Xcode. The other apps are native projects built on GitHub's cloud Macs and uploaded to TestFlight from there. Use the same route.

### Copy this pipeline

Repository `AlexandruB2001/fitness-app` (private):
- `.github/workflows/testflight.yml`: builds with XcodeGen, signs with an App Store Connect API key, uploads. The team, key and issuer IDs are in it.
- `docs/TESTFLIGHT.md`: every setup step and the problems already met.
- `App/project.yml`: a working XcodeGen file.

Walkscape uses a similar workflow, `walkscape-testflight.yml`, in `AlexandruB2001/hourlyinspire`. **Read these. Do not change the fitness app, Walkscape or HourlyInspire.**

### Approach (built)

A small SwiftUI app that shows `web/` in a `WKWebView`. It is the quickest way to a real TestFlight build and keeps one copy of the game code.

1. Bundle the `web` folder in the app. Serve it through a custom `WKURLSchemeHandler` rather than `file://`, so saved chips have a steady origin.
2. Replace the Google Fonts link with the files in `fonts/`, so it works offline.
3. Add `viewport-fit=cover` and safe-area padding. Keep the status bar light. Turn off text selection and double-tap zoom, but keep pinch-to-zoom.
4. Open `tel:` links outside the web view.
5. Reload if the web process is stopped by iOS, and test that chips survive closing the app.
6. Add an app icon (1024px, no transparency), portrait only, iPhone only, iOS 17 or later.
7. Set `ITSAppUsesNonExemptEncryption` to NO, and add a privacy manifest. The app collects nothing.
8. Run it in the simulator on the cloud Mac and look at screenshots before uploading.

### Values to use

| Item | Suggested | Note |
|---|---|---|
| Bundle ID | `com.alexandrub.casinohowto` | Permanent after the first upload. Confirm with the owner |
| App name | House Edge Academy | Must be free in App Store Connect. The name in the build must match it, or Apple may reject the upload |
| SKU | `casinohowto` | Never shown to users |

### Where the code lives

Two options. Ask the owner which one:
- **New private repository.** Cleaner. The owner must add the `ASC_PRIVATE_KEY` secret again, and the key file may have been deleted after the first setup, so a new key could be needed.
- **A separate branch of `fitness-app`.** Faster, because the secret is already there. Start it as an orphan branch, with a workflow that runs on push to that branch only. A manual "Run workflow" button appears only if the file is on the main branch.

Do not put it in the `hourlyinspire` repository without asking: that one is public.

### Steps only the owner can do

1. Sign in to Apple, including the two-factor code.
2. Approve creating the app record and registering the bundle ID.
3. Create or paste any `.p8` key. Never ask for it in chat and never commit it.
4. Add themselves as an internal tester, if they are not already in the group. Internal testing needs no Apple review.

### Cost

Mac builds use the GitHub Free allowance of $12 a month, shared across the owner's private repositories, at $0.062 a minute (figures from the fitness app's notes, checked 2026-12-19). Its TestFlight runs take about 6 minutes, so roughly $0.37 or less each. The spending limit is $0, so builds stop rather than bill. Do not raise it without asking.

## Before the public App Store

Not needed for TestFlight, but plan for it:
- Apple treats pretend-money casino games as simulated gambling, so answer the age rating questions that way and expect a high rating. Check the current rules, including any country limits.
- Apple can reject apps that are only a wrapped website. Offline use helps, and native touches such as haptics may be needed.
- Keep it free of real-money play, casino links and gambling ads unless the owner decides otherwise with advice.
- Keep the warning never to use the app at a real table.
- Use original artwork only. No casino names or logos.

## Rules for working with the owner

- Ask before spending money, accepting agreements, creating accounts, publishing or doing anything that cannot be undone.
- The owner makes product decisions. Recommend one option and say why.
- The owner is new to iOS development: give exact, step-by-step instructions for anything they must do.

## First message to paste into Claude Code

> Read README.md. Then read the TestFlight workflow and docs/TESTFLIGHT.md in my private fitness-app repo, without changing that app. Build the iPhone version of House Edge Academy as described and get it onto my TestFlight. Tell me which repository option you recommend, and stop when you need me to sign in to Apple or approve something.
