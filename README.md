# Indian Stock Market

A modern Angular 17 dashboard for searching Indian stocks through the Indian Stock API.

## Features

- Name-based login with local session state
- Protected stock search route
- Stock name or symbol search
- Live stock overview, price, daily range, 52-week range, and market cap
- Responsive Angular Material interface
- Local development proxy for API authentication and CORS

## Run locally

```powershell
cd c:\SpringAndAnguler\IndianStockMarket\IndianStockMarket
npm start
```

Open `http://localhost:4200`.

1. Enter any name on the login page.
2. Search for a company such as `Reliance`, `TCS`, or `HDFC Bank`.
3. Submit to view the returned stock details.

## API configuration

The Angular development server proxies `/api/stock` to:

`https://stock.indianapi.in/stock`

The local development proxy reads the `X_API_KEY` environment variable and
forwards it as an `X-Api-Key` header. Set it in the same PowerShell session
before starting the development server:

```powershell
$env:X_API_KEY = "your-api-key"
$env:JOBS_API_KEY = "your-jobs-api-key"
npm start
```

For local-only keys, `proxy.conf.js` also reads `.env.local` from the project
root. Put `X_API_KEY=...` and `JOBS_API_KEY=...` in that file. Git ignores this
file, so it stays on your machine and is not included in commits or deployments.

## Security

A live API key must not be exposed in a production browser bundle. The local
Angular development proxy is not a production backend; deploy a server-side
proxy and store its key in a server environment variable or secrets manager.

## Vercel deployment

Add both `X_API_KEY` and `JOBS_API_KEY` under Project Settings ? Environment Variables for Production (and Preview if needed), then redeploy. `JOBS_API_KEY` is used by the Jobs function. Keep both keys server-side.


Add `X_API_KEY` under **Project Settings → Environment Variables** for the
Production environment (and Preview if needed), then redeploy. The `api/`
functions forward requests to the stock API without exposing the key to browser
code. `vercel.json` configures the Angular client-side route fallback.

## Build

```powershell
npm run build
```
