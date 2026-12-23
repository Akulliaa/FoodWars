# 🍳 FoodWars

Weekly cooking duels between friends.

1. Each week, a **random ingredient** is drawn. It's the same for everyone, and it's guaranteed to be **in season this month in every participant's country**.
2. Everyone has **one week** to invent a recipe around it, within a **limited budget**.
3. At the end of the week everyone cooks their plate and uploads a **photo**, the recipe, the cost and notes.
4. Everyone **marks** the other plates (taste / presentation / creativity, 1–10) and leaves remarks.
5. The admin closes the duel → podium, results and a league **leaderboard**. Every recipe stays in the league's history.

The app is available in **French and English** (FR / EN switch in the menu, remembered per device). Every ingredient has its own hand-made illustration (`src/data/icons.ts`).

Everything runs on free tiers, with no credit card and no subscription:

| Piece | Service | Free tier |
|---|---|---|
| Website | GitHub Pages | free for public repos |
| Accounts | Supabase Auth | 50 000 monthly users |
| Database | Supabase Postgres | 500 MB |
| Photos | Supabase Storage | 1 GB (photos are compressed to ~150–300 KB in the browser → ~4 000 plates) |

## How a duel works in the app

| Status | What happens |
|---|---|
| 🔪 **Cooking week** (`open`) | Each chef writes and edits their recipe, cost and photo. **Nobody (admins included) can see other recipes.** You only see *who* has submitted. |
| ⚖️ **Judging** (`judging`) | The admin starts judging once everyone has cooked. All plates become visible and each chef marks the others' plates (not their own). Marks stay secret. Recipes are locked, but admins can still fix them or add photos. |
| 🏁 **Closed** (`closed`) | All marks and remarks are revealed, with a podium. Points go into the league leaderboard (1st = 5, 2nd = 3, 3rd = 2, took part = 1). |

**Kitchen notebook:** during cooking week, each chef has a private notebook on the duel page:

- 🛒 **Shopping list**: every ingredient bought, with its quantity and price. Untick *In the final dish* for things only bought for a test, so they don't count towards the budget. The recipe form can pull its ingredients and cost from this list.
- 💡 **Ideas to try**: a to-do list of quick ideas, no recipe needed. Tick an idea once tried, give it a mark out of 10 and some feedback.
- 🧪 **Tested recipes**: a log of each attempt and how it turned out.

It follows the same secrecy rule as the recipes: nobody else can read it (admins included) until judging starts. Then it's shown to the league next to each plate, and locked.

**Budget rule:** a dish whose declared cost is over the budget is ranked after every in-budget dish.

**Ingredient draw:** the admin chooses the categories (vegetables, fruit, mushrooms, seafood, herbs, nuts) and the deadline, then draws an ingredient. The pool only contains ingredients that are in season in **every member's country** for **every month the duel covers** (a week can straddle two months). The last 10 ingredients of the league are avoided. The seasonal calendar lives in [`src/data/produce.ts`](src/data/produce.ts). It has temperate and mediterranean calendars, and southern-hemisphere countries have their seasons flipped. Edit that file to add ingredients or tweak months. You can browse it in the app under **In season**.

---

## Setup (about 10 minutes, one time)

### 1. Create the free Supabase project

1. Sign up at <https://supabase.com> (GitHub login works) and click **New project** on the Free plan. Choose a region close to you, e.g. *West EU (Paris)*.
2. Open **SQL Editor → New query**, paste the whole content of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates the tables, the security rules and the `dish-photos` storage bucket.
3. Go to **Project Settings → API** (or **API Keys**) and copy:
   - the **Project URL** (`https://xxxx.supabase.co`)
   - the **anon / publishable** key. It's meant to be public, and the security rules in `schema.sql` protect the data. Never use the `service_role` / secret key in the app.
4. **Required:** go to **Authentication → Sign In / Providers → Email** and turn **off "Confirm email"**, then save.
   Players sign up with just a **username + password**. Behind the scenes the app turns the username into a hidden address (`chef42` → `chef42@foodwars.local`) because Supabase needs one. Nothing is ever emailed, so confirmation has to be off.
5. *(Optional)* In **Authentication → URL Configuration**, set **Site URL** to `https://akulliaa.github.io/FoodWars/`.

### 2. Deploy on GitHub Pages

1. In the GitHub repo, go to **Settings → Secrets and variables → Actions → Variables tab** and create two **repository variables**:
   - `VITE_SUPABASE_URL` = the project URL
   - `VITE_SUPABASE_ANON_KEY` = the anon / publishable key
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main`. The *Deploy to GitHub Pages* workflow runs the tests, builds the app and publishes it at **https://akulliaa.github.io/FoodWars/**.

The *Keep Supabase awake* workflow pings the database every 3 days, because free projects are paused after 7 days without activity. If it does get paused, you can restore it with one click in the Supabase dashboard.

### Updating an existing installation

When `supabase/schema.sql` changes, paste the whole file in the **SQL Editor** and **Run** it again. It only adds what's missing and keeps your data. Until that's done, the app still works but shows a notice instead of the missing parts of the kitchen notebook.

### 3. Play

1. Create an account (username + password), then **Create a league**. You're its admin.
2. Click **📋 Copy invite** and send the message to your friends. They sign up and enter the 6-letter code.
3. Make sure everyone has set the right **country** in their profile. Then draw the first ingredient and launch the duel 🚀

### Forgotten password

There's no email, so an admin resets it in Supabase: **SQL Editor → New query**, replace the username and the new password, then click **Run**:

```sql
update auth.users
set encrypted_password = extensions.crypt('new-password-here', extensions.gen_salt('bf'))
where email = 'the_username@foodwars.local';
```

The player can then sign in and change it again from their **profile**.

---

## Local development

```bash
cp .env.example .env    # fill in your Supabase URL + anon key
npm install
npm run dev             # http://localhost:5173
npm test                # seasonal-draw + scoring unit tests
npm run test:db         # runs schema.sql in an in-memory Postgres (PGlite) and checks every security rule
```

Stack: Vite + React + TypeScript, `@supabase/supabase-js`, hash routing (works on GitHub Pages without server config).

```
src/data/        seasonal produce calendar, countries, draw logic (+ tests)
src/lib/         supabase client, auth context, scoring, image compression
src/pages/       Login, Home (leagues), League, Duel, Season, Profile
src/components/  DrawPanel, EntryForm, IdeaList, ShoppingList, TestLog, RatingForm, …
supabase/        schema.sql (tables + row level security + storage) and its tests
```
