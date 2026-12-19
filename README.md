# MaxWinningNumbers.com

Canadian lottery winning numbers, past results, hot/cold stats, and fresh
number generators that never repeat a set that has actually been drawn.
Pure static HTML/CSS/JS — no build step needed to serve; two Node scripts
maintain the data and pages.

## Structure

- `index.html` — homepage (generated)
- `<game>-winning-numbers/index.html` — results page per game (generated)
- `<game>-generator/index.html` — generator page per game (generated)
- `about/`, `privacy-policy/`, `contact/`, `404.html` (generated)
- `data/<game>.json` — full draw history per game (compact JSON)
- `assets/style.css`, `assets/app.js` — design + generator logic
- `scripts/games.mjs` — game rules/config
- `scripts/update-results.mjs` — fetches latest history from the Lottizen
  Hugging Face dataset, validates, merges into `data/` (never removes draws)
- `scripts/build.mjs` — regenerates all HTML pages + sitemap from `data/`
- `.github/workflows/update.yml` — runs update + build daily at 04:45 UTC
  (after evening draws) and 14:00 UTC, commits changes

Games: Lotto Max, Lotto 6/49, Daily Grand, Ontario 49, Lottario,
Western Max, Western 6/49, BC/49, Québec 49, Atlantic 49.

## Local development

```bash
node scripts/update-results.mjs   # refresh data/*.json
node scripts/build.mjs            # regenerate pages
npx serve .                       # or any static server
```

## Deploy (GitHub → Cloudflare Pages → custom domain)

1. Create a GitHub repository (e.g. `maxwinningnumbers`) and push this folder:
   ```bash
   git init && git add -A && git commit -m "Initial site"
   git branch -M main
   git remote add origin https://github.com/<you>/maxwinningnumbers.git
   git push -u origin main
   ```
2. In Cloudflare dashboard → **Workers & Pages → Create → Pages →
   Connect to Git** → pick the repo.
   - Framework preset: **None**
   - Build command: *(leave empty — pages are pre-generated and committed)*
   - Build output directory: `/` (root)
3. Deploy. You get a `*.pages.dev` URL — check the site works there.
4. In the Pages project → **Custom domains → Set up a custom domain** →
   `maxwinningnumbers.com`. Since the domain is registered at Cloudflare,
   DNS records are created automatically. Also add `www.maxwinningnumbers.com`
   and set it to redirect to the apex (Rules → Redirect Rules, or accept
   Cloudflare's prompt).
5. The GitHub Actions workflow keeps results fresh: it commits updated
   data/pages twice daily, and Cloudflare Pages redeploys on every push.
   (Actions needs write permission — already declared in the workflow;
   if pushes fail, check repo Settings → Actions → General →
   Workflow permissions → "Read and write permissions".)

## Monetization (AdSense) checklist

1. Let the site run and get indexed first (submit `sitemap.xml` in
   Google Search Console).
2. Apply at google.com/adsense with the custom domain.
3. After approval: paste the AdSense script into `scripts/build.mjs`
   (marked comment in `<head>`), replace the `.ad-slot` placeholders with
   real ad units, put your publisher line in `ads.txt`, rebuild, push.

## Notes

- Results source: Lottizen's public dataset compiled from operator results
  (huggingface.co/datasets/lottizen/canada-lottery-draw-history), updated
  weekly upstream — new draws appear within a few days of each draw.
  The merge logic never deletes existing draws, so manually verified
  results can be added to `data/*.json` safely.
- Unofficial site: no operator logos, clear disclaimer in the footer.
  Always verify winning numbers with the official operator.
