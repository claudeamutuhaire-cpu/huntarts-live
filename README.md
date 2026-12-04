# HuntArts — Deploy to Render.com (no card required)

This gets HuntArts live using **Render.com** — free web hosting + free
PostgreSQL database, no credit or debit card needed. Everything below is
done through Render's website, which works fine from your phone browser.

---

## Step 1: Get the code onto GitHub

Render deploys from a GitHub repository, so the code needs to live there
first.

1. Go to **github.com** and create a free account (if you don't have one).
2. Tap **+ → New repository**. Name it `huntarts`. Keep it **Public**.
   Don't add a README (you already have one). Tap **Create repository**.
3. On the new repo page, tap **Add file → Upload files**.
4. Unzip `huntarts-live.zip` on your phone first (most file manager apps
   can do this — tap the zip, "Extract"), then upload the *contents* of
   the folder (not the zip itself) — all the files and folders
   (`server.js`, `views/`, `public/`, `package.json`, etc.) into the
   repo root.
5. Scroll down, tap **Commit changes**.

You should end up with a repo where `server.js` sits directly in the root
— not inside an extra `huntarts-live` folder. If GitHub shows a nested
folder, open it and re-upload one level up.

---

## Step 2: Create the free database

1. Go to **render.com**, sign up free (email is enough, no card).
2. Dashboard → **New → PostgreSQL**.
3. Name: `huntarts-db`. Region: pick the one closest to you (e.g.
   Frankfurt or Singapore — whichever Render offers nearest East Africa).
4. Instance type: **Free**.
5. Tap **Create Database**. Wait about a minute while it provisions.
6. Once it's ready, open the database page. Under **Connections**, you'll
   see:
   - **Internal Database URL**
   - **Hostname**, **Port**, **Database**, **Username**, **Password**

   Keep this page open — you'll copy these values into Step 4.

---

## Step 3: Load the schema

On the database page, scroll to **Connect** and open the **Shell** tab —
Render gives you a live `psql` prompt connected to your database, right
in the browser.

1. Open `schema.sql` from your GitHub repo, copy its entire contents.
2. Paste them into the Shell, then press Enter. This creates all the
   tables.
3. Type `\q` and Enter to exit.

---

## Step 4: Deploy the web app

1. Dashboard → **New → Web Service**.
2. Connect your GitHub account if prompted, then select the `huntarts`
   repo.
3. Fill in:
   - **Name**: `huntarts`
   - **Region**: same as your database
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Instance Type**: **Free**
4. Scroll to **Environment Variables**, tap **Add Environment Variable**,
   and add each of these one at a time (values come from your database
   page in Step 2):

   | Key | Value |
   |---|---|
   | `DB_HOST` | the Hostname from Render's database Connections panel |
   | `DB_USER` | the Username shown there |
   | `DB_PASSWORD` | the Password shown there |
   | `DB_NAME` | the Database name shown there — copy exactly |
   | `DB_PORT` | `5432` |
   | `JWT_SECRET` | a random string of at least 32 characters; do not reuse other secrets |
   | `ADMIN_EMAIL` | the exact email address that should receive the admin role |
   | `NODE_ENV` | `production` |

5. Tap **Create Web Service**.

Render builds and deploys automatically — takes a few minutes. When it's
done, it gives you a live URL like `https://huntarts.onrender.com`.

---

## Step 5: Seed the 9 UACE subjects

Once the web service shows **Live**:

1. Open its page, find the **Shell** tab (same idea as the database
   Shell — a live terminal inside your deployed app).
2. Run:
   ```bash
   node scripts/init-db.js
   ```
3. You should see `Seeded 9 subjects.`

---

## Step 6: Go live and become admin

1. Open your live URL.
2. Tap **Sign up** and use the exact email address you configured in
   `ADMIN_EMAIL` — that account automatically receives the admin role.
3. You'll land in the **Admin portal** — start posting content,
   assignments, and watch students appear under "Students" as they join.

---

## A note on the free plan

Render's free web service **sleeps after 15 minutes of no traffic**, and
takes about 30-60 seconds to wake up on the next visit. That's fine for
testing and early users. If HuntArts starts getting real daily traffic,
upgrading to Render's paid tier (~$7/month, no free-tier sleep) is the
natural next step — no code changes needed, just a plan upgrade.

The free PostgreSQL database also expires after 90 days on Render's free
plan (a Render policy, not something in this code) — worth knowing so
you're not caught off guard. You'd create a fresh free one and reload
`schema.sql`, or upgrade it before then.

---

## Redeploying after changes

Any time you edit a file on GitHub and commit, Render automatically
redeploys — no manual step needed.

---

## What's next

- File uploads (not just links) — possible on Render too, ask and I'll
  wire it in.
- Real AI-driven tutoring (Claude API) — the search bar is already
  structured so an AI layer can slot in without rebuilding the frontend.
- Payments — Flutterwave or Paystack integrate directly into the current
  Express routes.
- A card-free path to Google Cloud later, if you get access to one — the
  Dockerfile in this project still works there unchanged.
