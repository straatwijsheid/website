# Contribution form Worker

Receives submissions from the form on https://straatwijsheid.nl/meedoen/ and opens a public issue in
`straatwijsheid/knowledge` labelled `from-form`. The optional email is kept in Workers KV under `email:<issue number>`
and expires after 90 days; it is never put in the issue. Design: website#3.

    cd worker && npm test                  # unit tests, no network or Cloudflare account needed

## Deploy (once, from your machine)

    cd worker && npm install
    npx wrangler login
    npx wrangler kv namespace create EMAILS      # paste the id into wrangler.toml
    npx wrangler secret put GH_APP_PRIVATE_KEY < ~/Downloads/<app>.private-key.pem   # see "GitHub App" below
    npx wrangler secret put TURNSTILE_SECRET     # from the Turnstile site (see below)
    npx wrangler deploy                          # prints https://straatwijsheid-form.<account>.workers.dev

Then set two **variables** (not secrets) in the website repository, Settings, Secrets and variables, Actions:
`PUBLIC_FORM_URL` (the Worker address plus `/submit`) and `PUBLIC_TURNSTILE_SITEKEY` (the Turnstile site key), and re-run the deploy.

Turnstile: Cloudflare dashboard, Turnstile, Add widget, hostname `straatwijsheid.nl`, mode Managed.

## GitHub App

The Worker signs in as a GitHub App, so issues show the App as their author and no personal token is involved. The App belongs to the
`straatwijsheid` organisation, has **Issues: Read and write** and nothing else (GitHub adds read-only metadata), has no webhook, and is installed
on `knowledge` only. Its ID is `GH_APP_ID` in `wrangler.toml`. For each submission the Worker asks for an installation token limited to that
repository and to issues. Keep this App for the form only: its key sits in a public-facing Worker, so do not give it more permissions or reuse it
for other automation.

The private key is the `.pem` file as GitHub downloads it (no conversion needed). Store it with `wrangler secret put` as above, then delete the
file. **To replace the key:** generate a new one on the App's page, store it the same way, then delete the old one there.

**Fallback:** with no `GH_APP_PRIVATE_KEY` the Worker uses a `GH_TOKEN` secret (a fine-grained token: knowledge only, Issues: Read and write).
With a key that does not work, submissions fail; it does not fall back. `npx wrangler secret delete GH_APP_PRIVATE_KEY` returns to the token.

## Deleting someone's email

    npx wrangler kv key delete --binding EMAILS "email:<issue number>"

## Rate limits

Turnstile is the main defence. Behind it, two Cloudflare rate-limit bindings in `wrangler.toml`: `LIMITER` (3 submissions per minute per sender
address) and `LIMITER_ALL` (20 per minute in total). Cloudflare counts them per location and only approximately, so they stop floods, not a slow
trickle. A submission is only counted after it passes validation and Turnstile.
