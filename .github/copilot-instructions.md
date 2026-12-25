# IndianStockMarket

- Angular 17 standalone application.
- Login: enter a name; authentication state is stored in localStorage.
- Stock route: `/stock`; protected by `authGuard`.
- API: `/api/stock` is proxied to `https://stock.indianapi.in/stock`.
- Development API authentication is set in `proxy.conf.json`.
- Do not expose the live API key in production browser builds; use a backend or server-side proxy.
- Run with `npm start` and open `http://localhost:4200`.
