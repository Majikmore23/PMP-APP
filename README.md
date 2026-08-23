# Ridgeline Ops

A shared job tracker for a roofing company's bid pipeline, communications,
payments, reviews, job progress, and jobsite photos. Built as a plain
HTML/CSS/JS static site backed by [Supabase](https://supabase.com) (Postgres
+ auth + realtime), hosted on GitHub Pages.

Everyone with an account sees the same live data. Edits from one person
appear on everyone else's screen within about a second, with no manual
refresh — verified with real login sessions in separate browser tabs.

## One-time setup

You only need to do this once. It takes about 10 minutes.

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com), sign up for a free account, and
create a new project. Pick any region close to you and set a database
password (store it somewhere safe — you likely won't need it again, but
don't lose it).

### 2. Run the database setup script

In your new project, open **SQL Editor** in the left sidebar, click
**New query**, paste in the entire contents of
[`supabase/schema.sql`](supabase/schema.sql) from this repo, and click
**Run**. This creates all the tables, security rules, and the one-click
"add a teammate" mechanism described below. It's safe to run more than
once if you ever need to.

### 3. Turn off public sign-up

In **Authentication → Sign In / Providers** (or **Authentication →
Settings**, depending on the current Supabase UI), turn **off** "Allow new
users to sign up." This app should only ever gain users through the invite
step below — never through a public sign-up form.

### 4. Invite your team

In **Authentication → Users**, click **Add user → Send invitation**, and
enter your email. Do the same for anyone else who should have access. Each
invited person gets an email with a link; the first time they click it,
they'll be asked to set a password, then they're in.

**Adding someone later** (a new hire, etc.) is the exact same step —
one click in this same screen, any time. No code changes, no redeploy.

### 5. Get your API keys

In **Settings → API**, copy the **Project URL** and the **anon / public**
key (not the `service_role` key — that one should never leave this
dashboard). Send both values to whoever is setting up the site for you, or
paste them directly into `js/config.js` in this repo:

```js
export const SUPABASE_URL = "https://your-project-ref.supabase.co";
export const SUPABASE_ANON_KEY = "your-anon-key-here";
```

Both of these values are safe to commit — the anon key only works within
the access rules (Row Level Security) defined in `schema.sql`, which
restrict every table to people who've been invited.

### 6. Turn on GitHub Pages

In this repo's **Settings → Pages**, set **Source** to "Deploy from a
branch," pick the `main` branch and `/ (root)` folder, and save. GitHub
will give you a URL (something like
`https://majikmore23.github.io/pmp-app/`) — that's the link everyone uses
to open the app. A push to `main` typically shows up there within a
minute or two.

That's it — from here on, using the app is just opening that link and
signing in.

## Keeping it running

- **Free Supabase projects pause after 7 days with no activity.** If the
  app stops loading after a quiet week, open your Supabase dashboard and
  click **Resume** — no data is lost, it just needs a manual restart.
- **Never paste the `service_role` key anywhere in this repo or into the
  app.** Only the `anon` key belongs in `js/config.js`.
- If you ever need to change a security rule or add a field, edit
  `supabase/schema.sql` and re-run it in the SQL Editor — it's written to
  be safe to run again.

## What's in this repo

```
index.html          Login screen + app shell (tabs, sidebar, search)
css/styles.css       All styling
js/config.js          Your Supabase URL + anon key (fill in during setup)
js/vendor/supabase.js  The Supabase client library, vendored locally —
                        no external CDN dependency at runtime
js/main.js             Boots the app, handles sign-in/out and tab switching
js/auth.js              Session and login/password logic
js/data.js               Database reads/writes + realtime subscriptions
js/store.js               Shared in-memory copy of the data, kept in sync
js/views/                 One file per tab (dashboard, pipeline, etc.)
js/csv.js                  "Export all data" button logic
js/messages.js               The 3 one-click "copy a message" templates
supabase/schema.sql    Database tables, security rules, and setup triggers
```

No build step — this is deployed exactly as it's written. Editing any file
and pushing to `main` is the entire deploy process.
