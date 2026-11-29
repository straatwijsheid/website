# Contribution form Worker

Receives submissions from the form on https://straatwijsheid.nl/meedoen/ and opens a public issue in
`straatwijsheid/knowledge` labelled `from-form`. The optional email is kept in Workers KV under `email:<issue number>`
and expires after 90 days; it is never put in the issue. Design: website#3.

    cd worker && npm test                  # unit tests, no network or Cloudflare account needed

## Deploy (once, from your machine)

    cd worker && npm install
    npx wrangler login
    npx wrangler kv namespace create EMAILS      # paste the id into wrangler.toml
    npx wrangler secret put GH_TOKEN             # fine-grained token: knowledge only, Issues: Read and write
    npx wrangler secret put TURNSTILE_SECRET     # from the Turnstile site (see below)
    npx wrangler deploy                          # prints https://straatwijsheid-form.<account>.workers.dev

Then set two **variables** (not secrets) in the website repository, Settings, Secrets and variables, Actions:
`PUBLIC_FORM_URL` (the Worker address plus `/submit`) and `PUBLIC_TURNSTILE_SITEKEY` (the Turnstile site key), and re-run the deploy.

Turnstile: Cloudflare dashboard, Turnstile, Add widget, hostname `straatwijsheid.nl`, mode Managed.

## Deleting someone's email

    npx wrangler kv key delete --binding EMAILS "email:<issue number>"

## Rate limits

Turnstile is the main defence. Behind it, two Cloudflare rate-limit bindings in `wrangler.toml`: `LIMITER` (3 submissions per minute per sender
address) and `LIMITER_ALL` (20 per minute in total). Cloudflare counts them per location and only approximately, so they stop floods, not a slow
trickle. A submission is only counted after it passes validation and Turnstile.
