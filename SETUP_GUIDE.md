# Setup Guide — publish your Altair dashboard (zero coding)

You only have to do this **once** (about 10–15 minutes on your PC). After that,
Altair updates itself automatically every weekday evening and you just open it
on your phone.

**What you will get**

- An Altair website at **`https://<your-github-username>.github.io/altair/`**
- A public GitHub repository named **`altair`** that holds the project and its data
- Automatic runs at **7:15 pm and 9:15 pm IST, Monday–Friday** (plus a manual
  “Run workflow” button whenever you want one)
- No servers, no API keys, no payment, no coding

**Before you start** make sure you have:

- [ ] The Altair project folder (the folder containing `.github`, `data`, `etl`,
      `web`, `README.md` and this guide)
- [ ] A free GitHub account — create one at <https://github.com/signup> if needed,
      and remember your **username** (the part after `github.com/` in your profile URL)
- [ ] Your PC (Windows) with internet, and your Android phone nearby

---

## Part 1 — Create the empty repository (in the browser)

1. Sign in at <https://github.com>.
2. Click the **`+`** button at the top-right corner → **New repository**.
3. Fill in exactly:
   - **Repository name:** `altair` (any name works — your site address follows it)
   - **Description:** optional (e.g. “Altair — NSE end-of-day breadth”)
   - **Visibility:** **Public** (required for free GitHub Pages)
   - **Do NOT tick** “Add a README file”, “Add .gitignore” or “Choose a license”.
     The repository must start completely empty.
4. Click the green **Create repository** button. Leave this page open.

## Part 2 — Turn on the two required settings (still in the browser)

On the page of your new `altair` repository:

1. **GitHub Pages:** click **Settings** (top menu) → **Pages** in the left sidebar.
   Under **Build and deployment → Source**, choose **GitHub Actions**
   (if you see a “GitHub Pages” starter-workflow box, ignore it — the workflow
   is already included in the project).
2. **Let the workflow save data back to the repo:** click **Settings** →
   **Actions** → **General** (left sidebar) → scroll down to **Workflow permissions**
   → select **Read and write permissions** → click **Save**.
   (If it is already selected, you are done.)

That is all the configuration needed — no secrets or environment variables.

## Part 3 — Install GitHub Desktop and clone your empty repo

1. Download and install **GitHub Desktop** from <https://desktop.github.com/>.
2. Open it and sign in with the same GitHub account.
3. In GitHub Desktop, click **File → Clone repository…**
   (or **Clone a repository from the Internet** on the welcome screen).
4. Choose the **GitHub.com** tab, click your **`altair`** repository in the list.
5. Set **Local path** to `C:\Users\mhifa\Documents\Default Project`
   (or any folder you like) and click **Clone**.
   - GitHub Desktop creates a new folder named `altair` inside that location.
   - If it warns that the repository is empty, that is expected — continue.
   - Make a note of the exact path of this **new `altair` folder**.

> Use GitHub Desktop’s clone so the hidden `.git` folder and branch are set up
> correctly. Do **not** create the repository from scratch locally.

## Part 4 — Copy the project into the cloned `altair` folder

1. Open File Explorer and go to your Altair project folder.
2. Select all items inside it (`Ctrl+A`) and copy (`Ctrl+C`).
   You should be copying, at minimum:
   - the folders **`.github`**, **`etl`**, **`web`**, **`data`**
   - files **`.gitignore`**, **`README.md`**, **`SETUP_GUIDE.md`**
3. Open the **`altair`** folder you cloned in Part 3 and paste (`Ctrl+V`).
   - If asked to merge/overwrite, choose **Replace/Yes** for destination files.
   - Do **not** paste into a sub-folder like `altair\altair` or
     `altair\web\altair`; the files must sit directly inside `altair`.
4. Check that `altair` now contains `.github`, `data`, `etl`, `web`, `README.md`
   and `SETUP_GUIDE.md` **next to** the hidden `.git` folder (turn on
   View → Show → Hidden items if needed to see `.git`).

## Part 5 — Commit and push (in GitHub Desktop)

1. Switch back to **GitHub Desktop**. You should see a long list of added files
   under **Changes** on the left.
   - Do **not** worry if `web/node_modules`, `web/dist`, or `__pycache__` folders
     exist on your PC — they are ignored automatically.
2. At the bottom-left, in **Summary**, type: `Initial Altair dashboard`
   (the **Description** box can stay empty).
3. Click **Commit to main**.
4. Click **Push origin** (top bar). You should not see a “Publish repository”
   dialog because the repo already exists online; if you do, keep the name
   `altair`, keep it public, and click **Publish repository**.

## Part 6 — Watch the first automatic run

1. Go to <https://github.com> and open your **`altair`** repository.
2. Click the **Actions** tab. You should see a run named
   **Update data and deploy dashboard** (yellow dot = running).
   - If nothing appears after a minute, open **Actions → Update data and deploy
     dashboard** in the left sidebar, click **Run workflow** (branch `main`),
     then the green **Run workflow** button.
3. Click the run → click the job **update-and-deploy** to watch the steps.
   The first run normally takes **2–4 minutes** (it checks NSE data, installs the
   web packages, builds the page and deploys it).
4. When the workflow shows a **green tick**, open your site:
   **`https://<your-github-username>.github.io/altair/`**
   - Example: if your username is `mhifa`, the address is
     `https://mhifa.github.io/altair/`.
   - The **Settings → Pages** screen also shows the exact URL under
     “Your site is live at”.
   - If the page shows 404, wait 1–2 minutes and refresh; or check that Pages
     source is “GitHub Actions” (Part 2) and re-run the workflow from the
     Actions tab.

✅ Done — Altair is live.

## Part 7 — Put Altair on your Android home screen

1. Open **Chrome** on your phone.
2. Go to `https://<your-github-username>.github.io/altair/`
   (easy way to avoid typing: in Chrome on your PC, use the **Share** icon in the
   address bar → **Send to your devices**, then open it on the phone).
3. Tap the **⋮** menu (top-right) → **Add to Home screen** → confirm
   (Chrome may say **Install** first, then **Install** / **Add**).
4. An icon named **Altair** is added. Open it from there any time — it opens
   full-screen without the browser address bar.
5. **Light or dark edition:** tap the moon/sun icon in the header. Your phone
   remembers the choice; until you choose, Altair follows your phone’s theme.
6. **Two tabs — Dashboard and Screener:** the header has a square-LED **ALTAIR**
   wordmark and two tabs. **Dashboard** is the market-breadth view described
   below; **Screener** is the top-gainers list. The address bar remembers the
   tab (`#screener`), so you can bookmark or add the Screener straight to your
   home screen.
7. **Tips for phone use:**
   - The hero shows the day’s verdict, the Breadth Compass, the calligraphic
     signature and both benchmarks. The benchmark tape sits directly under the
     verdict so NIFTY 50 and NIFTY 500 are visible without scrolling.
   - Just under the hero, the **NIFTY 50 daily chart** shows the index’s last 30
     trading sessions: latest close, day change, 30-session change and the
     window’s high and low. Drag across the chart for any day’s close, or open
     **View daily closes as a table** for all 30 values.
   - **Today’s tape** gives advances/declines, moving-average participation and
     52-week highs/lows, each with a 10-session sparkline. Choose the
     **Comparison window** (**1D · 1W · 1M**, default **1W** = five trading
     sessions ago) above the cards to change every delta badge at once.
     **This week in breadth** below the cards lists the last six sessions and
     flags moving-average breadth as Strengthening, Weakening or Stable
     (a ±2.0 percentage-point band over five sessions).
   - **Market internals** has four charts in a swipeable deck; choose
     **1W · 1M · 3M · 6M · 1Y** (1W is six stored sessions) to change every
     chart at once, and open “View data as a table” under any chart for exact
     values.
   - **Sector strength** starts with two or three automatic readings, then
     **Sector Pulse**: ranked horizontal 3-month bars with one-day diamonds,
     1-day and 1-week returns, the one-week change in 50-DMA participation, two
     participation meters and a small 50-DMA sparkline. The league table below
     includes **1W Return** and **Δ % > 50-DMA (1W)** and can be re-sorted with
     **Sort by** and the direction button.
   - **Tap any sector** (Pulse row, league row, or a bubble on a tablet/desktop)
     to open its detail sheet: a summary strip and every stock in the sector
     ranked by 3-month return, with a diverging bar, close, 1-day change,
     1-week return and status marks. Swipe the sheet down or press Close /
     Escape to dismiss.
   - **Screener tab — top gainers:** choose **1 month · 3 months · 6 months** at
     the top. It ranks **every NSE EQ stock** (about 2,830), not just index
     members. A short takeaway names the leader and how many stocks rose or
     fell; search by symbol or company, or filter by **NSE industry** (including
     Healthcare, Textiles and Other / Unclassified). The top 25 stocks show
     first — tap **Show 25 more** for the next 25 until all are listed. Tapping
     a stock that belongs to one of Altair’s 15 tracked sector indices opens its
     sector sheet, scrolled to that stock and marked **Screened**. Stocks
     without enough price history for the chosen window are left out of the
     ranking and the count says how many.
   - **How to read this** keeps every definition, methodology note and the
     disclaimer one tap away.

---

## How the daily updates work (nothing for you to do)

- Every weekday at **7:15 pm** and again at **9:15 pm IST**, GitHub runs the
  workflow `update-and-deploy` on its own servers.
- It downloads the new NSE and BSE end-of-day files, updates statistics, saves
  the new data back into your repository, rebuilds the page and republishes it.
  A normal run takes about 1–2 minutes.
- **Holidays / late publication:** if there is no new file, the workflow simply
  keeps the last available session — the site continues to show the latest
  trading day. The 9:15 pm run is the safety net for late files; a missing BSE
  file is retried on later runs.
- **No new data is ever typed in by hand** — everything is fetched from official
  NSE and BSE files. The dashboard has two switchable universes: **All India
  Equities** (NSE EQ companies plus BSE mainboard regular-settlement companies
  not listed on NSE, one company per ISIN; SME and trade-to-trade scrips
  excluded) and **All NSE Equities** (the original NSE EQ series). That includes
  the 1-week, 1-month, 3-month and 6-month stock returns, sector 1W returns and
  sector breadth history, which are recomputed on every update. The dashboard
  payload (`data.json`, ~176 KB) keeps both universe histories and 15-sector
  aggregates; the full NSE stock list (`screener.json`, all ~2,830 EQ lines with
  returns, marks, official industry tags and sector membership) is generated
  alongside it and loaded only by the Screener or a sector detail sheet. Sector
  strength covers 15 official NSE sectoral indices; stocks without an official
  industry tag are grouped as Other / Unclassified.
- The first run commits the database file (`data/market.db`) and the data files
  to your repository; you will see a commit named *“chore: update NSE market
  breadth data”*. Later runs only create a new commit on days when the exchanges
  actually published new data or changed an index constituent list.

### Manual refresh (if you ever want it right now)

1. On github.com, open your **`altair`** repository → **Actions**.
2. Click **Update data and deploy dashboard** in the left sidebar.
3. Click **Run workflow** → keep branch `main` → click the green **Run workflow**.
4. After ~1–2 minutes the deployment is done. On your phone, close and reopen the
   app (or pull down to refresh in Chrome).

## Troubleshooting

| What you see | What to do |
| --- | --- |
| 404 at `https://<username>.github.io/altair/` | Wait 2 minutes after a green run. Then check **Settings → Pages**: Source must be **GitHub Actions**, and the URL shown there must include `/altair/`. |
| You used a different repository name | That is fine — open `https://<username>.github.io/<repo-name>/`. The build uses relative asset paths and works under any sub-path. |
| The run stops with an error at **Commit refreshed database** or **git push** | Go to **Settings → Actions → General → Workflow permissions** and select **Read and write permissions** → Save. Then re-run the workflow. |
| The run stops at **Deploy to GitHub Pages** | **Settings → Pages → Source** must be **GitHub Actions**. Fix it, then open the failed run → **Re-run all jobs**. |
| Data did not change after market close | NSE sometimes publishes later than usual. Try **Run workflow** manually (see above) after 8 pm. Check the last run’s log in the **Actions** tab — the `[prices]` lines show which sessions were downloaded. |
| A red run but the site still shows yesterday’s data | That is safe — the old site and data stay live. Re-run the workflow later. If the next scheduled run succeeds it heals itself. |
| Phone still shows old data after a successful run | Close the app from recent apps and reopen; or in Chrome tap ⋮ → Refresh. |
| Phone shows a “stuck” page or wrong edition | Pull to refresh. The edition is stored per device; tap the moon/sun icon to change it. |
| The site says “Couldn’t load the breadth data” | The data file could not be fetched (often a deploy still in progress). Wait a minute and tap **Try again**. |
| Scheduled runs stop after a long break | GitHub pauses schedules after ~60 days with no repository activity. Open the repo → **Actions** tab → enable / re-run the workflow. (Normal daily data commits keep the repo active automatically.) |
| Want to update text or design later | Edit files inside your local `altair` folder on the PC → open GitHub Desktop → write a Summary → **Commit to main** → **Push origin**. Pushes containing code changes automatically rebuild and redeploy the site. |

## Optional: upload without installing GitHub Desktop (browser only)

If you cannot install GitHub Desktop, you can use GitHub’s website instead:

1. On the empty `altair` repository page, click the **uploading an existing file** link.
2. In File Explorer open the Altair project folder, then drag these items into the
   browser’s upload area: the folders **`.github`**, **`etl`**, **`web`** and the
   files **`.gitignore`**, **`README.md`**, **`SETUP_GUIDE.md`**.
3. Also drag **`data`** if you can — but skip **`data/market.db`** (it is about
   38 MB, above GitHub's 25 MB web-upload limit). The first workflow run will
   fetch the full NSE and BSE history and create the database automatically in a
   few minutes. If you have Git installed, committing the database with Git
   avoids the upload limit and skips that first full backfill.
   - Never upload `web/node_modules` (it has thousands of files and is not
     needed). `web/dist` is also unnecessary.
4. Type a short commit message such as `Initial Altair dashboard` and click
   **Commit changes**.
5. Continue from **Part 6**. (If the uploader struggles with whole folders, drag
   them one folder at a time or use GitHub Desktop.)

## Good to know

- **Public means visible:** the repository and the site are public to anyone who
  has the link. Nothing secret is stored in it. The site is unlisted (no custom
  domain, no promotion, no analytics or cookies; the only browser storage used
  is your chosen light/dark edition and breadth universe).
- **Free forever:** GitHub Actions minutes and GitHub Pages hosting are free for
  public repositories, and the data comes from NSE’s and BSE’s public archive
  files.
- **Data volume:** the database is about 38 MB and grows roughly 65 KB per trading
  day — far inside GitHub’s limits. The generated dashboard payload
  (`web/public/data/data.json`) is about 176 KB (hard ceiling 205 KB) and
  `web/public/data/screener.json` (every NSE EQ line) is about 745 KB, served
  with gzip by GitHub Pages. Both files are committed back by the workflow.
- **Not investment advice:** Altair is a personal educational dashboard. See the
  disclaimer at the bottom of the page and in `README.md`.
