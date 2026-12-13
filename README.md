# Games for All Graders · India (English / हिन्दी)

A separate website for India, built from the free preview games. It does not change the five-country site.
18 free quiz games (Maths, Science, Geography; 2 per subject for each of Classes 1–4, 5–8 and 9–12), 5 levels each plus 2 bonus levels earned by giving feedback. When hosted with the small server in `server/`, learners sign in (Google or email), their progress is saved to their account, each learner has a progress map and admins get a portal to review everyone (see "Sign-in, progress maps and admin portal" below). Opening the files directly still works without an account, with stars kept in the browser.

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
With sign-in (recommended): host it on Render with the included server, as described in the next section. Without sign-in: the games are still plain static files, so any web host (GitHub Pages, Netlify, school web space) or opening `index.html` directly works, but there are then no accounts, progress maps or admin portal.

## Sign-in, progress maps and admin portal
Served by `server/server.js` (Node.js 18+, nothing to install; start with `npm start`, then open http://localhost:3000). Every page needs a signed-in account. All of it is in English and Hindi and follows the learner's language choice; the sign-in page also has an English / हिन्दी switch.

| Page | Who | What it shows |
|---|---|---|
| `/login` | everyone | Sign in with Google, or create an account / sign in with email and password. |
| `/progress` | every learner | Stars, levels done (of 90), games finished, right-answer rate, quest quizzes cleared, a ring per class group, a bar per subject, a 5-stone trail for each game and recent levels. Tap a game to play. Also: change name, add or change a password. |
| `/admin` | admins | Every account with last active, levels, stars and right-answer rate. Search, filters, sorting, CSV download. Select a learner to see their progress map and to make or remove an admin, switch the account off or on, sign them out everywhere, reset their password (one-time temporary password) or delete the account. |
| `/admin.html` | admins | The existing likes and feedback report card. |

Each level and each Hindi quest quiz a learner plays is saved to their account, so their stars and quest ticks follow them to any device. When someone else signs in on a shared computer, the previous learner's stars are cleared from that browser. Stars earned before signing in on a device are added to the account the first time someone signs in there.

### Put it online on Render (free plan)
1. Sign in at **render.com** with GitHub and choose **New → Blueprint**. Pick the `hindi-academy` repository and press **Apply**. `render.yaml` creates a free web service called `hindi-academy` and makes a `SESSION_SECRET`. Render then asks for the other settings; you can fill them in now or later under the service's **Environment** tab. Note the address Render gives the site, for example `https://hindi-academy.onrender.com`.
2. **Accounts store (Upstash, free).** Render's free plan has no lasting disk, so files on the server are wiped on every restart. Sign up at **upstash.com**, choose **Create database → Redis**, free plan, region closest to your Render region. On the database page, copy the **REST** values into `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. (Already using one Upstash database for another site? Set `STORE_PREFIX=india:` so the two never mix.) To check it worked, open `<your site>/healthz`: it must say `"store":"upstash"`. If it says `"file"`, accounts are wiped on every restart and the admin portal shows a red warning.
3. **Sign in with Google.** At **console.cloud.google.com** create a project, set up the **OAuth consent screen** (External, app name, support email, then **Publish app**), then **Credentials → Create credentials → OAuth client ID → Web application** with:
   - Authorised JavaScript origin: your Render address, e.g. `https://hindi-academy.onrender.com`
   - Authorised redirect URI: the same address plus `/auth/google/callback`
   - (optional, for testing on your computer) `http://localhost:3000` and `http://localhost:3000/auth/google/callback`

   Copy the **Client ID** and **Client secret** into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
4. **Admins.** Set `ADMIN_EMAILS` to your Gmail address (comma-separate several). Those people become admins when they sign in with Google, and nobody can claim those emails with a password.
5. Save. Render redeploys by itself. Open the site, press **Sign in with Google**, and an **Admin** button appears in the top bar.

Optional settings: `EMAIL_SIGNUP=off` (only Google can create accounts), `LOGIN_REQUIRED=off` (play without an account), `PUBLIC_URL=https://your.domain` (if you add your own domain; add it to the Google client too). The free plan sleeps after about 15 minutes without visitors, so the first visit after a quiet spell takes up to a minute.

### Safety and privacy
- Saved per account: name, email, how they sign in, and per game the stars per level, quest quizzes cleared, attempts and right answers, plus the last 150 level results. No photos, ages or free text.
- Passwords are stored as salted scrypt hashes. Sign-in is a signed, HttpOnly cookie that lasts 30 days. Repeated wrong passwords are slowed down.
- Email accounts are not email-verified, but only emails on the academy's list can sign in, and accepting an invite proves the person has that inbox. If someone later signs in with Google using the same email, Google proves ownership and the old password is removed.
- There is no "forgot password" email: an admin presses **Reset password** and passes on the temporary password, and the learner is asked to choose a new one.
- Under-13s: have a parent or teacher create the account and get consent before collecting progress (India's Digital Personal Data Protection Act 2023 needs verifiable parental consent for children's data).
- An email account can also be made an admin from a terminal on your own computer with the same Upstash settings: `node server/accounts/make-admin.js person@example.com`.

### Files
- `server/server.js`: serves the site, the sign-in pages and the API. `server/accounts/auth.js`: Google sign-in, passwords, sessions, admin API. `server/accounts/store.js`: Upstash or local JSON file (`server/data/accounts.json`, for your own computer only).
- `portal/`: `login.html`, `progress.html`, `admin.html`, `css/portal.css`, and `js/` (`account.js` adds the account bar and syncs stars; `progress-map.js` draws the map; `portal-i18n.js` holds the Hindi text for all of these).
- `js/quiz-engine.js` has one added line that sends each finished level to the account when someone is signed in.

## Running the academy: people, groups, quiz sets, reminders and certificates
The admin portal (`/admin`) has six tabs. Learners see the results under **My quiz sets** on `/progress`.

| Tab | What an admin can do |
|---|---|
| **Learners** | The progress report from before (every account, stars, levels, reset password, and so on). |
| **People** | The academy's list. Add one person (first name, last name, email) or many at once by pasting or uploading a CSV (`first,last,email,groups`, with several groups separated by `;`; missing groups are created). Send invites by email, or copy an invite link to send yourself. Edit or remove people. |
| **Groups** | Make groups (for example "Class 7 B") and tick who is in each. |
| **Quizzes** | Quiz sets: one title per set (in English and Hindi) holding any mix of the built-in games and uploaded quizzes. Three sets are made at the start, one per class group (Classes 1–4, 5–8, 9–12). Upload new quizzes from CSV or JSON (templates on the tab); press **Check** first to see what will be added and any row problems. |
| **Assign & remind** | Give one or more quiz sets to one or more groups in one go, with a start and due date and reminder rules: N days before the due date, on the due date, N days after the learner's first quiz, and every other day until finished. See each learner's progress, send a reminder now, and see every email sent. |
| **Certificates** | Every certificate issued, with a link to open or print it. |

**Who can sign in.** Only people on the list (and the `ADMIN_EMAILS` admins) can sign in, with Google or a password. Everyone who already had an account was added to the list automatically the first time the new version started, so nobody is locked out. Removing a person from the list stops them signing in; their progress is kept. `RESTRICT_LOGIN=off` turns the list check off.

**Invites.** An invite email (English and Hindi) has a link to `/login?invite=…`, valid for 30 days. The person can choose a password there or use Sign in with Google with the same email. Their name comes from the list.

**Uploaded quizzes.** Columns (CSV) or fields (JSON): `quiz_title`, `quiz_title_hi`, `subject` (Maths, Science, Geography), `class_group` (1-4, 5-8 or 9-12, or a class number), `level` (1 to 5), `level_name`, `question`, `question_hi`, `option_a` to `option_d` (plus `_hi`), `answer` (A to D, 1 to 4, or the exact text) and `explanation`. Each try asks up to 10 of a level's questions in a random order; 60% clears a level. Uploading a quiz with the same title again replaces it. Hindi is shown when the learner chose Hindi and the Hindi columns are filled.

**Certificates.** A learner earns one certificate per quiz set, when every game (all 5 levels) and every uploaded quiz (all levels) in the set is finished. It is made from their saved results, so learners who had already finished a set get theirs straight away. It shows their name from the list, the set, each item with stars, total stars, right answers and the completion date, and prints on A4 landscape (or save as PDF). Each has a code that anyone can check at `/verify/<code>` (shows only the first name and last initial). Set `CERT_SIGNATORY` for the name printed as signer.

### Emails and the daily reminder run
1. **Email service (free).** Sign up at **brevo.com** (300 emails a day free). Under **Senders, domains & dedicated IPs** add and confirm the address you want to send from. Under **SMTP & API → API keys** make a key. In Render set `BREVO_API_KEY` to the key and `MAIL_FROM` to the confirmed sender address. (Resend also works: set `RESEND_API_KEY` instead.) Without a key nothing is emailed: the portal shows each invite and reminder as a ready-to-send email link instead.
2. **Daily run.** Render's free plan sleeps, so a GitHub Action (`.github/workflows/reminders.yml`) wakes the site at 9:00 India time each day and asks it to send the day's reminders. In GitHub open the repository's **Settings → Secrets and variables → Actions** and add `SITE_URL` (for example `https://hindi-academy.onrender.com`) and `CRON_KEY` (copy the value Render made under the service's **Environment** tab). Run it once by hand from the **Actions** tab to check. While the site is awake it also checks every hour between 8 am and 8 pm. Each person gets at most one reminder email a day.

## Empathy testing (likes, engagement log, rewards)
Players can tap **👍 Like** or **👎 Not for me** on every question, level, game and story clip, then optionally tap a reason (Fun, I learned something, Nice pictures / Too hard, Too easy, Confusing, Boring). No typing and no names.

The log also records, on this device only: game opens, level starts, answers (right or wrong, seconds taken), level results, where a player left a level part-way, retries after a miss, story clip plays and finishes, and bonus level play. Each device gets a random code that is not linked to a person. A "Stop saving my taps" link on every country page turns logging off.

### Rewards: feedback unlocks free levels
Each game has two bonus levels: **Mixed Challenge** (5 mixed questions from all levels) opens after 3 votes in that game, and **Master Round** (5 questions from levels 4–5) after 8. Votes across all games also earn badges at 5, 15 and 30 (Trail Helper, Game Tester, Junior Game Designer). Rules that keep the feedback honest and child-safe:
- 👎 earns exactly the same as 👍, so children are never paid for praise.
- One vote per thing counts; changing a vote adds nothing. No timers, streaks or anything that can be lost.

### Rewards, language and the A/B test
Set in `VERSIONS` at the top of `js/empathy.js`. This site is India only: the reward token is 🪷 lotus flowers, with a Namaste greeting and badge names (in Hindi when the player chose Hindi). Every logged event records the player's language (`lg`: `en` or `hi`) so the report card can compare English and Hindi players. The site also runs an A/B test on *when* to ask for feedback:
- **Design A**: 👍 👎 under every question, right after answering.
- **Design B**: one short review card at the end of each level.
Devices are split at random and stay in their group. Set `force: "A"` to switch everyone, or add `?variant=A` / `?variant=B` to a page address to pin a test device.

### Admin report card (`admin.html`)
Sorts everything into **1. Behaviours to encourage** (graded A–D: retrying after a miss, finishing levels, giving feedback, honest dislikes, giving reasons, watching the story, bonus play, trying several games, coming back another day), **2. Designs and ideas that work** and **3. Fix or remove** (disliked, too hard, too easy, players leaving, story clips skipped), each with a suggested next step. It also compares English and Hindi players, and Designs A and B. Filter by language and design. Logs saved before the language was recorded show as "Not recorded". Thresholds are in `RULES` at the top of `js/admin.js`. "Show demo data" fills it with made-up players so you can see how it reads.

**Collecting data from a test:** on each test device open `admin.html` and press *Export this data*; then on your computer open `admin.html` and *Import test files* (many at once). *Download report* gives a CSV for spreadsheets.

### Videos
Each game has a "Story clip" card. Until real videos exist it plays a short animated story. To use a real video, add `video: { src: "videos/fraction-forge.mp4", poster: "videos/fraction-forge.jpg" }` to the game in `js/games.js`; plays, finishes and skips are logged automatically. Host videos yourself (or use youtube-nocookie) so no third-party tracking reaches children.

### What needs a backend later
- Collecting results from many devices automatically instead of export/import files.
- A real login for the admin page (it has none now; just do not link to it).
- Parent accounts with verifiable consent (COPPA) before any personal data or cross-device progress is stored, and a privacy notice in the UK Children's Code / GDPR-K style.
- Keeping rewards and votes when a child changes device or clears the browser.
Until then, get consent from parents or the school before any test session, even though no names are collected.
