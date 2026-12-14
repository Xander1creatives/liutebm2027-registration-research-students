# LIUTEBM Registration - Netlify + Lipila + Web3Forms

## Layout
  public/                  website (index.html, logo)
  netlify/functions/       backend (JavaScript)
    payments-initiate.js   starts the K550 prompt on the phone (Lipila)
    payments-status.js     checks payment status (Lipila)
    registrations.js       confirms payment, then sends the details to Web3Forms
  netlify/lib/shared.js    shared helpers
  netlify.toml             build settings and /api routes
  .env.example             variables to set in Netlify

## Deploy
1. Push this folder to a GitHub repository.
2. In Netlify: Add new site > Import an existing project, and select the repo.
3. Site configuration > Environment variables: add the values from .env.example.
4. Deploy the site.
5. Test in sandbox: submit the form with a test number, approve the prompt, and check your Web3Forms email.
6. Go live: set LIPILA_BASE_URL to https://blz.lipila.io/api/v1 and use the live key.
