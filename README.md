# Signal

Signal is an independent reading feed that brings together ideas from engineers, researchers, founders, and thinkers. It includes a sortable feed, a rotating five-piece digest, searchable author profiles, fuzzy search with combined filters, and browser-local bookmarks with JSON export.

## Run locally

Use Node.js 22.18+ and Python 3.12+. The checked-in collection works immediately.

```bash
npm ci
npm run dev
```

Open <http://localhost:3000>. To serve the same static output used in production:

```bash
npm run build
python -m http.server 8080 --directory out
```

## Collect and validate content

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m scripts.fetch_content
python -m scripts.validate_data
```

On Windows PowerShell, activate the environment with `.venv\Scripts\Activate.ps1`. You can also use the environment’s Python executable directly.

```bash
python -m scripts.fetch_content --source simon-willison --cold
python -m scripts.fetch_content --limit 1500
```

`--source` is repeatable. `--cold` disregards cached HTTP validators for troubleshooting. The archive defaults to 2,000 posts.

## Architecture

- **Collection.** Python fetches public RSS/Atom, YouTube channel XML, podcast RSS, or configured HTML archives. The Hacker News adapter accepts the official Firebase API’s submitted-items endpoint and checks each story’s author. Personal blogs and newsletters use their public feeds or archives. Requests use timeouts, retry backoff, per-host pacing, robots checks, response size limits, and conditional HTTP requests where available.
- **Processing.** The collector sanitizes text, normalizes URLs and dates, removes repeats by URL and author/title, and assigns categories and tags. Source failures are logged per source. Existing posts remain available and the archive is capped.
- **Presentation.** Next.js App Router exports HTML and static assets. TypeScript, Tailwind, and Lucide handle presentation. Fuse.js searches the bundled collection in the browser. localStorage handles bookmarks and theme. No login or backend is needed.
- **Data.** `data/sources.json` configures publishers. `data/categories.json` defines category labels. The collector maintains `data/people.json`, `data/posts.json`, and `data/source-status.json`.

### Add a source

1. Verify the original publisher, author coverage, terms, robots.txt, and whether excerpts may be syndicated.
2. Add a record to `data/sources.json` with a unique `id`, stable `authorId`, author name in `author`, short factual `bio`, official `website`, source `url`, `type`, `platform`, `category`, integer `priority` from 1 to 5, and `enabled`.
3. Use `rss`, `atom`, `youtube`, `podcast`, `archive`, or `hackernews`. For archives, supply a narrow CSS `selector` matching title links on the official site. For Hacker News, specify `username` and the `/v0/user/<username>/submitted.json` URL. Use `requireAuthor` or `pathPrefixes` to narrow mixed-author feeds. Optional `contentType` identifies a publication format such as Newsletter.
4. Run `python -m scripts.fetch_content --source <id> --cold`, review the logged outcome and generated posts, and run `python -m scripts.validate_data`.

Automatic ingestion collects titles and links by default. Set `allowExcerpt` only when the source permits syndication. For a reviewed item, an original short editorial description can be saved in `excerpt` with `editorial: true` in `data/posts.json`. The collector preserves that record. Excerpts are limited to 155 characters. Some publisher links may lead to public previews with paid continuations.

### Ranking and daily selection

`scripts/editorial.py` contains category phrases and scoring rules. Topic matches, source priority, educational/practical cues, and substantive descriptions increase the score. Promotional language, clickbait, and sparse metadata reduce it. Recommended adds a decaying recency bonus. Timeless omits that bonus. Latest uses known publication dates. Undated archives are retained without invented dates.

Scores are heuristic estimates of usefulness. The daily digest rotates by UTC date among high-ranking candidates within five topic groups and backfills from the collection when a group has no eligible item. A seven-day publication window determines the New label.

## Deploy on Vercel Hobby

1. Create a personal GitHub repository. In the extracted project directory, run:

   ```bash
   git init -b main
   git add .
   git commit -m "Build Signal"
   git remote add origin https://github.com/YOUR-USERNAME/signal.git
   git push -u origin main
   ```

2. Link the GitHub account in Vercel and import the repository into your Hobby account. Select the **Next.js** framework preset, Node.js **22.x** or **24.x**, and the `main` production branch. Use `npm run build` if setting a custom build command. The project’s static export is written to `out`. No runtime environment variables are needed.
3. Deploy and open the generated `.vercel.app` URL. Check **Settings → Git** to confirm that production deploys follow the repository’s production branch.

Vercel Hobby is for personal and non-commercial use within plan quotas. Platform limits and plan terms can change. See the [Vercel Hobby docs](https://vercel.com/docs/plans/hobby) and [Git deployment docs](https://vercel.com/docs/git).

### Enable GitHub Actions

1. Enable Actions in the repository. Ensure repository and branch rules permit the refresh job’s `GITHUB_TOKEN` to push to the default branch. The workflow requests `contents: write` and runs one refresh at a time.
2. In **Actions → Refresh Signal**, choose **Run workflow** on the default branch. The schedule runs at minute 23 every six hours (UTC). GitHub can delay runs or disable schedules for inactive public repositories.
3. Inspect the `source-status` artifact. It records source checks even when the collection is unchanged. The job caches HTTP validators and pushes only when the collection or directory changes.
4. Check that the resulting data commit appears under Vercel **Deployments**. If Vercel rejects the bot commit because of author verification, set GitHub repository variables `SIGNAL_COMMIT_NAME` and `SIGNAL_COMMIT_EMAIL` to your own linked Git author identity. Private repositories have additional commit-author restrictions on Hobby.

If branch protection rejects direct pushes, use a branch and merge flow under your repository’s rules or run the collector locally and commit the updated JSON yourself. See [GitHub schedule behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) and [Vercel commit author troubleshooting](https://vercel.com/docs/deployments/troubleshoot-project-collaboration).

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
python -m unittest discover -s tests
python -m scripts.validate_data
actionlint .github/workflows/fetch-content.yml
```

The Python tests use mocked responses. Running the collector separately checks the actual public endpoints. Verify deployments with a manual Actions run after connecting your accounts.

## Limits and future work

Feeds can change format, become inaccessible, omit dates, or point to previews. An official personal blog can be used when a publisher’s other endpoint disallows automated access. Automated X and LinkedIn integration is outside this release. Any future adapter would require official API access and the relevant permissions.

Deduplication and categorization use rules, so titles with sparse context can be misclassified and paraphrased duplicates can remain. The ranker and search index can be extended with TF-IDF, topic classifiers, embeddings, clustering, or preference models. A small set of human-labeled pairs would provide a starting point for evaluating ranking quality before introducing personalization.
