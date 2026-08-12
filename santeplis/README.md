# Santeplis Demo — Step-by-Step Guide for Mac

This is a working preview of the visiting-nurse app. No coding knowledge needed — just follow these steps in
order. It should take about 10 minutes the first time.

Note: the app's interface itself is in French, since that's the language it's meant to ship in. The nurse's
own visit notes (free-text fields) are written in Haitian Creole in the sample data, since that's the language
she'd actually use day to day — only the surrounding buttons, labels, and menus are French.

## Step 1 — Unzip the folder

Find the file you downloaded (`santeplis-app.tar.gz`), usually in your **Downloads** folder. Double-click it.
It will create a new folder named **santeplis** in the same location. That folder contains the app.

## Step 2 — Install Node.js (one-time only)

This app needs a free program called Node.js to run. Skip this step if you already have it.

1. Open **Terminal**. The easiest way: press `Command (⌘) + Space`, type `Terminal`, press Return.
2. In the Terminal window, type this and press Return:
   ```
   node -v
   ```
3. Look at the result:
   - If you see something like `v20.11.0`, Node is already installed — skip to Step 3.
   - If you see `command not found`, you need to install it: go to **https://nodejs.org**, click the button
     that says **LTS**, open the downloaded file, and click Next through the installer (all default options
     are fine). When it's done, close and reopen Terminal, then repeat `node -v` to confirm it worked.

## Step 3 — Open Terminal in the app folder

1. Open Terminal again (`Command ⌘ + Space`, type `Terminal`, press Return) if it isn't already open.
2. Type `cd ` (the letters c, d, then one space) — **don't press Return yet**.
3. Open Finder, find the **santeplis** folder from Step 1, and drag that folder directly onto the Terminal
   window. This automatically types the correct folder path for you.
4. Now press Return. Your Terminal is now "inside" the app folder.

## Step 4 — Install the app's components (one-time only)

You should still have the same Terminal window open from Step 3, sitting inside the app folder.

1. Click once inside the Terminal window, so you can see the blinking cursor. This makes sure your typing
   goes into Terminal and not somewhere else.
2. Type exactly this (all lowercase):
   ```
   npm install
   ```
   Don't press Return yet — first double-check it says `npm install`, not `npm Install` or anything with a
   space missing.
3. Press Return.
4. Text will start scrolling by on its own — words like "added," package names, maybe a progress bar. **This
   is normal.** Don't type anything or press any keys while this is happening.
5. This takes anywhere from 30 seconds to about 3 minutes, depending on your internet connection. It can look
   like nothing is happening for a stretch — that's fine, just wait.
6. You'll know it's finished when the scrolling stops completely and you see a new empty line with a blinking
   cursor, ready for your next command. There's often a line near the end mentioning "packages" — that's
   expected and not an error.
7. It's normal to see one or two lines in yellow starting with "npm warn" — you can ignore those. You only
   need to worry if a line clearly starts with "npm error" (see the troubleshooting section below if that
   happens).

You only need to do this step once, unless you delete the `santeplis` folder and unzip it again from scratch.

## Step 5 — Start the app

Type:
```
npm run dev
```
Press Return. After a few seconds you'll see a message that includes the word **Ready**. That means the app
is running.

**Leave this Terminal window open** — closing it stops the app. You can minimize it.

## Step 6 — Open the app in your browser

Open Safari or Chrome and go to:
```
http://localhost:3000
```
You should see the Santeplis welcome screen.

## Step 7 — Sign in

Use any of these demo accounts. The password is the same for all of them: **demo1234**

| Who you're signing in as              | Email                     |
|----------------------------------------|---------------------------|
| Nurse #1 (Jacmel)                      | marjorie@santeplis.ht     |
| Nurse #2 (Jacmel)                      | roseline@santeplis.ht     |
| Santeplis advisor (assigns caregivers) | nadine@santeplis.ht       |
| Family member — son in the USA         | eugene.remy@example.com   |
| Family member — daughter in France     | nadege.joseph@example.fr  |
| Family member — son in Chile           | carlos.duval@example.cl   |

After entering the password, you'll be asked for a 6-digit verification code. In a real deployment this
would be emailed (or texted) to you; in this demo it's simply shown right on the screen for you to type in.

## Step 8 — When you're done

Click back into the Terminal window and press `Control + C` to stop the app.

## Starting it again later

You don't need to repeat every step. Just:

1. Open Terminal.
2. Type `cd ` (with a space), drag the **santeplis** folder onto the window, press Return.
3. Type `npm run dev` and press Return.
4. Go to `http://localhost:3000` in your browser.

(Skip the `npm install` step — you only need that once.)

## If something goes wrong

- **"command not found: npm" or "command not found: node"** — Node.js isn't installed correctly. Redo Step 2,
  then fully quit and reopen Terminal before trying again.
- **You see a line starting with "npm error" during Step 4** — try running `npm install` a second time first
  (type it again, press Return); a slow or dropped internet connection is the most common cause, and it often
  succeeds on retry. If it fails the same way twice in a row, copy the error text and share it so it can be
  looked into.
- **The browser says "can't connect" at localhost:3000** — check the Terminal window; the app needs to say
  "Ready" before the page will load. If you closed that Terminal window, the app has stopped — redo Step 5.
- **You want a completely fresh start** (undo any changes you made while testing) — quit the app
  (`Control + C`), then in Finder delete the file at `santeplis/data/db.json`, and run `npm run dev` again. A
  brand-new set of demo patients will be created automatically.

---

## Publishing this demo online (GitHub + Render)

Running it on `localhost:3000` only works on your own Mac. To get a real web link you can send to
friends or colleagues — one that opens on anyone's phone or computer — you publish the code to GitHub, then
connect that GitHub repository to Render, a free hosting service. This takes about 15 minutes the first
time and is a one-time setup; after that, sharing an update is a single Terminal command (see the last
section below).

Both services are free for this. Render's free tier is meant for demos like this one, not for a
permanently-busy production app — see the "Good to know" box at the end of this section for what that
means in practice.

### Part A — Put the code on GitHub

1. If you don't already have one, create a free account at **https://github.com** (click **Sign up**).
2. Once signed in, go to **https://github.com/new** to create a new, empty repository.
   - **Repository name**: type `santeplis` (or any name you like).
   - Leave it set to **Public** (or choose **Private** if you'd rather only people you invite can see the
     code — either works fine with Render).
   - **Important**: do **not** check any of the boxes for adding a README, `.gitignore`, or license — leave
     them all unchecked. The app folder already has its own.
   - Click **Create repository**. GitHub will show you a page with some commands — you don't need to copy
     those; just keep this browser tab open, you'll need the web address shown at the top (it looks like
     `https://github.com/your-username/santeplis.git`).
3. Open **Terminal** (`Command ⌘ + Space`, type `Terminal`, press Return).
4. Type `cd ` (the letters c, d, then one space) — don't press Return yet — then drag your **santeplis**
   folder from Finder onto the Terminal window, the same way you did in Step 3 of the setup guide above. Now
   press Return.
5. Type each of these lines one at a time, pressing Return after each:
   ```
   git init
   git add -A
   git commit -m "Santeplis demo"
   git branch -M main
   git remote add origin https://github.com/your-username/santeplis.git
   git push -u origin main
   ```
   Replace the `git remote add origin ...` line with the actual web address from Step 2 above — the one
   ending in `.git`.
6. On that last command (`git push`), a window may pop up asking you to sign in to GitHub — if so, sign in
   there once and the push will continue automatically. If Terminal instead asks for a "password" and your
   regular GitHub password doesn't work, GitHub now requires a **Personal Access Token** instead of a
   password for this: go to **https://github.com/settings/tokens** → **Generate new token (classic)** → give
   it any name, check the box labeled **repo**, click **Generate token**, then copy the long code shown and
   paste it in Terminal where it asks for your password (it won't show any characters as you paste — that's
   normal, just press Return after).
7. Refresh the GitHub page from Step 2 — you should now see all the app's files listed there.

### Part B — Deploy it on Render

1. Go to **https://render.com** and click **Get Started**, then sign up using your GitHub account (this
   also grants Render permission to read your repositories).
2. On the Render dashboard, click **New +** → **Blueprint**.
3. Select the **santeplis** repository from the list (Render may ask you to grant it access to the repo
   first — click **Configure account** and allow it).
4. Render will detect the `render.yaml` file already included in this app and show you a preview of one web
   service called **santeplis**, with the build command, start command, and a secure session key all filled
   in automatically — you don't need to type anything here.
5. Click **Apply**. Render will start building and deploying the app; this takes a few minutes the first
   time. You'll see a scrolling build log — this is normal.
6. Once it says **Live**, click the link near the top of the page (something like
   `https://santeplis.onrender.com`) — that's your public web address. This is what you share with friends.
7. Sign in using the same demo accounts from Step 7 of the setup guide above.

### Publishing an update later

Whenever you make a change to the app's files and want the live site to reflect it, go back to Terminal,
`cd` into the `santeplis` folder as before, and type:
```
git add -A
git commit -m "Describe what changed"
git push
```
Render is watching that GitHub repository and will automatically rebuild and redeploy within a minute or
two of every push — no need to touch the Render dashboard again.

### Good to know about the free plan

- **It falls asleep.** A free Render service that hasn't been visited in about 15 minutes goes to sleep.
  The next visitor triggers it waking back up, which takes roughly 30–60 seconds — the page will just look
  like it's loading a little slowly the first time, then it's back to normal speed until it falls asleep
  again. Worth mentioning to friends testing it so they don't think it's broken.
- **Demo data resets on each wake-up or redeploy.** Just like deleting `data/db.json` resets the local demo
  (see the troubleshooting section above), Render's free plan doesn't keep local files between restarts, so
  every time the service sleeps and wakes (or you push an update), it comes back with the original set of
  demo patients rather than whatever a tester typed in. That's expected for a Phase 1 demo; a real launch
  would use a proper database instead of a local file.

---

## About this demo (optional reading)

The sections below are for anyone curious about what's really working versus what's simulated for the demo.

### What's implemented (Phase 1 scope)

- **Patients & care plans** — each patient has a configurable checklist (blood pressure, glucose, wound care,
  weight) with per-patient alert thresholds.
- **Calendar** — recurring twice-weekly visit scheduling, with status tracking (completed / missed /
  rescheduled).
- **Visit checklist** — a comprehensive, timestamped checklist the nurse completes at every visit: vitals
  (blood pressure, glucose, temperature, pulse, respiratory rate, SpO2, weight), a medication checklist
  (administered per schedule, list reviewed, side effects checked, supply sufficient until next visit), and a
  follow-up/preventive checklist (fall-risk assessment, nutrition & hydration, safe-water/hygiene review, TB
  symptom screen, home-safety check, caregiver education, next visit confirmed), plus wound photo upload and a
  referral flag. Every save stamps the exact date and time the checklist was completed, and the patient page
  shows a "X/Y items completed" summary per visit so the administrator can see exactly what care was delivered
  at each visit. Out-of-range vitals or a flagged referral automatically trigger an escalation.
- **Biweekly reports** — one click builds a report from the last 14 days of visits (vitals trend, medication
  adherence, narrative, photos) and "sends" it via a mocked email and/or a mocked WhatsApp message, each
  containing only a secure link — the nurse can use either channel, or both, per family.
- **Caregiver verification** — a Santeplis advisor assigns which nurse cares for each patient, and the family
  member paying from abroad can see that nurse's photo, school, graduation year, license number, years of
  experience, and a copy of her diploma, plus who verified it and when — right from the family portal.
- **Supervision of nurse–family messages** — the advisor account has a dedicated "Supervision des échanges"
  view showing every message between every nurse and every family, across all patients, for quality oversight.
  A nurse still only sees the conversations for her own patients.
- **Family portal** — password + verification-code login, vitals trend charts, report archive, messaging with
  the nurse.
- **Billing** — itemized invoices (monthly fee + supplies), mock payment (stands in for Stripe/PayPal),
  payment history.
- **Audit log** — every patient-record access and change is recorded with who, what, and when.

### What's intentionally simulated (mocked)

Nothing in this demo requires a paid account, so three integrations are simulated rather than live:

- **Email and WhatsApp delivery** — report "sends" over either channel are logged and shown in a "delivery
  log" panel instead of actually going through a real email provider or a WhatsApp Business Solution Provider
  (e.g. Twilio, 360dialog, Wati).
- **Email/SMS verification code** — the code is shown on screen instead of being emailed or texted.
- **Payment processing** — clicking "Pay now" marks the invoice paid immediately, standing in for a real
  Stripe/PayPal checkout.

A developer can swap each of these for the real service later without changing anything else in the app.

### Where the data is stored

This demo saves everything to a plain file (`data/db.json`) inside the app folder, so it runs with no extra
setup. A file called `prisma/schema.prisma` documents the equivalent database structure for a real production
version down the road.

### Security notes

- Sign-in sessions are cryptographically signed and expire after 12 hours.
- Each family account can only ever see its own linked patient — there's no way to view someone else's data.
- Report links are unique, expire after 60 days, and never contain raw medical details — just a secure link.
- Every view or change to a patient's record is written to the audit log (visible to the nurse).

This demo has not been through a formal security audit. Before using it with real patient data, have the
sign-in, data storage, and payment handling reviewed by a qualified professional, and replace the simulated
integrations with real, compliant ones.
