# Runbook

Cloudflare Workers Builds deploys the static assets and Worker from `main`.
The catalog workflow runs every six hours and also supports manual dispatch; it
needs `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` repository secrets. Do not
run or redeploy the existing Supabase SQL or Edge Functions. Before enabling
the backup schedule, configure its repository secrets and a private backup
repository.

## Local checks

The site has no visitor-side build step. Optional Node tooling supports the
commit-time generators (blog, documentation, CSS bundle) and repository checks:

```sh
npm ci
npm run check:posts
npm run check:schema
npm run check:links
npm run check:responsive
npm run check:docs
npm run check:worker
npm run check:security
node tools/stamp-footer.mjs --check
node tools/check-public-location.mjs
```

After editing a Markdown article or `public/why-skilltube/posts.json`, run
`npm run generate:posts`; after editing a guide in `content/docs/`, run
`npm run generate:docs`; after editing a file in `public/css/`, run
`npm run build`; then rerun the checks. GitHub Actions runs the schema
and link workflows on pushes and pull requests.

Workers Builds runs `npm run generate:llms-source` before deploying. Run the
same command locally after FAQ, article, guide or topic changes to inspect the
generated public metadata consumed by `/llms.txt`.

`public/css/app.css` is generated from the other files in `public/css/` and is
committed, because Workers Builds does not rebuild it. `npm run check:budgets`
fails when the committed file is out of date; run `npm run build` to fix that.

## When the Terms or Privacy Policy change

If a change is material (it changes what people agree to), do these three
things together:

1. Change the "Last updated" date on the Terms and Privacy Policy pages.
2. Set `termsVersion` in `public/js/config.js` to the same date (`YYYY-MM-DD`).
   Everyone is then asked once to confirm that they are 18 or older and accept
   the updated documents; the version and time are recorded by the
   `accept_terms` database function (the `15_consent` SQL).
3. Publish an announcement in Admin, Announcements, with the new date. Terms
   section 14 promises an in-app notice.

Small wording fixes do not need a new version: leave `termsVersion` alone.
