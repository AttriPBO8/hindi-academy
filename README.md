# Games for All Graders · India (English / हिन्दी)

A separate website for India, built from the free preview games. It does not change the five-country site.
18 free quiz games (Maths, Science, Geography; 2 per subject for each of Classes 1–4, 5–8 and 9–12), 5 levels each plus 2 bonus levels earned by giving feedback. No sign-up, no server. Stars, likes and the empathy-test log stay in the player's own browser.

## Language: English or Hindi
- `index.html` is the first page. The player picks **English** or **हिन्दी**. The choice is saved on the device (`gfa:lang`) and can be changed from "Change language / भाषा बदलें" at the top of the games page.
- In Hindi, everything is in Hindi: menus, buttons, messages, animations, the how-to-play walkthrough, likes and rewards, game titles, stories, level names, and all questions and answers.
- Maths, Science and Geography are all translated. English-language quizzes (subject `english`) would stay in English; there are none yet.
- Numbers stay as 0–9, as in NCERT Hindi-medium books. Chemical symbols (Na, CO₂), sin/cos/tan, x and y, and short forms such as GIS, GPS and IST stay as they are.
- Fonts: Baloo 2 and Hind (Google Fonts) for Devanagari.

## How it fits together
- `index.html`: language picker. `hub.html`: the 18 games for India. `games/*.html`: the 18 game files.
- `js/i18n.js`: the language switch and the Hindi text for every menu, button and message (`T("English text")`).
- `js/question-bank.js`: English questions (edit questions here). `js/question-bank-hi.js`: the Hindi version of every question, answer and level name (`QHI`), Hindi maths generators in rupees (`GEN`) and Hindi game titles and stories (`GAMES_HI`). If you add an English question, add its Hindi line to `QHI`; until then it shows in English.
- Each Hindi question is paired with its English twin, so likes, stats and picture hints are shared between the two languages.
- `js/visual-hints.js`, `js/games.js`, `js/quiz-engine.js`, `js/empathy.js`, `css/style.css`: as in the main site.
- `admin.html` + `js/admin.js`: the admin report card (not linked from student pages).

## Quests (Hindi, Classes 5 and up)
- In Hindi mode, each level of the Classes 5–8 and 9–12 games is a quest of 5 quizzes of 3 questions. Get 2 of 3 right to clear a quiz. Clear 3 quizzes to open the next level (QUIZZES and QUEST_NEED in js/quiz-engine.js).
- The game page shows a quest map: quizzes done and left for the whole game and for each level, with a tick for each cleared quiz. Tap any open quiz to play it.
- Every Science and Geography topic has 15 or more Hindi questions: the translated originals plus 440 new ones in `js/quests-hi.js`, split between the 5 quizzes so each quiz has its own questions. Maths topics make new numbers for every quiz.
- English mode and the Classes 1–4 games keep one quiz per level.

## How questions are jumbled
Each level picks 3 questions from its pool at random, and the 4 answer choices are shuffled every time. Maths levels generate new numbers on every attempt. Get 2 of 3 right to unlock the next level.

## Visual hints
Every question shows a picture panel. Younger Maths levels draw the sum itself: pebbles to count, coins, price tags and fraction bars. Other questions get emoji picked from their key words, and answer choices such as animals, foods, directions and continents get their own icon.

## Animations and game feel
- **Every answer** plays a short animation with a kind message: 5 celebrations for a right answer (confetti, star, thumbs up, sparkles, rocket) and 4 gentle ones for a miss (light bulb, sprout, thought bubble, thinking face).
- **Level end**: a trophy or party popper, stars that pop in one at a time, confetti, and a "Level 2 is now open!" note. A missed level shows a growing sprout and "Every try grows your brain."
- **While playing**: progress dots turn green or amber, a "🔥 3 in a row!" chip appears for streaks (it just disappears quietly on a miss; nothing is lost), answers slide in, and a newly opened level pulses with a "New!" tag on the map.
- **Story clip**: "Play the story" runs 5 short scenes (about 13 seconds): the story, what to do, how to open levels, how to earn bonus levels, and "Ready?".
- **Counting pictures**: pebbles, tens and fruit are drawn one by one in colour groups of five with a gap between groups. Pebbles that roll away are shown as dashed outlines.
- **Animations: Full / Calm** button in the top bar. Calm is chosen automatically when the device has "Reduce motion" (or Windows "Animation effects" off) and uses soft fades instead of movement, but still shows every picture and message. **Sound** is a button too, off by default, and uses tiny generated tones (no audio files).
- Everything is CSS and a few lines of script: no images, video, libraries or audio files. The whole site is still under 300 KB (80 KB zipped).

## Country differences
- Grade labels: Grades (Canada, USA), Years (UK, Australia, New Zealand), Classes (India).
- Spelling: color/colour, meter/metre, center/centre, Math/Maths, and so on.
- Money in Market Day Coins uses each country's coins (¢, p, c; $, £ or ₹).
- A few geography questions ask about the player's own country (continent, hemisphere, capital).

## India (CBSE / NCERT)
- Labels use Classes 1–4, 5–8 and 9–12, and the hub shows "CBSE · NCERT". In Classes 1–4, Science and Geography games are labelled EVS (Environmental Studies), as in the NCERT books.
- Market Day Coins uses whole rupees (₹1, ₹2, ₹5, ₹10 coins, ₹100 notes), with no paise.
- Home-country questions answer for India (Asia, north of the Equator, New Delhi).
- `window.LOCAL_QUESTIONS.in` at the end of `js/question-bank.js` adds 24 India-only questions from the same NCERT topics (monsoon, Himalayas, Ganga, Tropic of Cancer, IST, NavIC, Survey of India, Barren Island, turmeric indicator and more). They join the level's pool for India only. Add more the same way, or add a section for another country.

## Flags
Each country has a small SVG flag (drawn in `quiz-engine.js`, because emoji flags do not show on Windows): on the country cards, the hub heading, the "Change country" link and the game top bar.

## Guiding arrows
If a player does nothing for 10 seconds, bouncing arrows point at the next step with a short tip: the country cards, a game to play (or the one already started), the next level, the answer buttons, "Next question", or the next-level button. Any tap, key press or scroll-wheel hides them and starts the 10 seconds again. The delay is `IDLE_MS` in the `Guide` part of `quiz-engine.js`. In Calm mode the arrows pulse instead of bouncing.

## How to play walkthrough
The country page and every country hub have a "❓ How to play" button. It plays a 10-second animation: pick a game, tap the right answer, get 2 of 3 right to clear the level, and the next level opens. It plays by itself the first time someone opens a menu page on a device, and "Watch again" replays it. In Calm mode the scenes fade instead of the pointer moving.

## Hosting
Plain static files. Upload the whole folder to any web host (GitHub Pages, Netlify, school web space). Opening `index.html` directly from a computer also works.

## Empathy testing (likes, engagement log, rewards)
Players can tap **👍 Like** or **👎 Not for me** on every question, level, game and story clip, then optionally tap a reason (Fun, I learned something, Nice pictures / Too hard, Too easy, Confusing, Boring). No typing and no names.

The log also records, on this device only: game opens, level starts, answers (right or wrong, seconds taken), level results, where a player left a level part-way, retries after a miss, story clip plays and finishes, and bonus level play. Each device gets a random code that is not linked to a person. A "Stop saving my taps" link on every country page turns logging off.

### Rewards: feedback unlocks free levels
Each game has two bonus levels: **Mixed Challenge** (5 mixed questions from all levels) opens after 3 votes in that game, and **Master Round** (5 questions from levels 4–5) after 8. Votes across all games also earn badges at 5, 15 and 30 (Trail Helper, Game Tester, Junior Game Designer). Rules that keep the feedback honest and child-safe:
- 👎 earns exactly the same as 👍, so children are never paid for praise.
- One vote per thing counts; changing a vote adds nothing. No timers, streaks or anything that can be lost.

### Country versions and the A/B test
Set in `VERSIONS` at the top of `js/empathy.js`. Each country has its own reward token (Canada 🍁 maple leaves, USA 🌟 bright sparks, UK 🌼 daisies, Australia 🐚 shells, New Zealand 🪶 feathers), greeting (G'day, Kia ora…) and badge names, on top of the existing spelling, money and grade labels. Each country also runs an A/B test on *when* to ask for feedback:
- **Design A**: 👍 👎 under every question, right after answering.
- **Design B**: one short review card at the end of each level.
Devices are split at random and stay in their group. Set `force: "A"` for a country to switch everyone, or add `?variant=A` / `?variant=B` to a page address to pin a test device.

### Admin report card (`admin.html`)
Sorts everything into **1. Behaviours to encourage** (graded A–D: retrying after a miss, finishing levels, giving feedback, honest dislikes, giving reasons, watching the story, bonus play, trying several games, coming back another day), **2. Designs and ideas that work** and **3. Fix or remove** (disliked, too hard, too easy, players leaving, story clips skipped), each with a suggested next step. It also compares the five countries and Designs A and B. Filter by country and design. Thresholds are in `RULES` at the top of `js/admin.js`. "Show demo data" fills it with made-up players so you can see how it reads.

**Collecting data from a test:** on each test device open `admin.html` and press *Export this data*; then on your computer open `admin.html` and *Import test files* (many at once). *Download report* gives a CSV for spreadsheets.

### Videos
Each game has a "Story clip" card. Until real videos exist it plays a short animated story. To use a real video, add `video: { src: "videos/fraction-forge.mp4", poster: "videos/fraction-forge.jpg" }` to the game in `js/games.js`; plays, finishes and skips are logged automatically. Host videos yourself (or use youtube-nocookie) so no third-party tracking reaches children.

### What needs a backend later
- Collecting results from many devices automatically instead of export/import files.
- A real login for the admin page (it has none now; just do not link to it).
- Parent accounts with verifiable consent (COPPA) before any personal data or cross-device progress is stored, and a privacy notice in the UK Children's Code / GDPR-K style.
- Keeping rewards and votes when a child changes device or clears the browser.
Until then, get consent from parents or the school before any test session, even though no names are collected.
