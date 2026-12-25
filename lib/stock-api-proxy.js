const API_ORIGIN = 'https://stock.indianapi.in';

function createStockApiHandler(path, queryParameters = []) {
  return async function stockApiHandler(req, res) {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const apiKey = process.env.X_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Stock API is not configured' });
    }

    const upstreamUrl = new URL(path, API_ORIGIN);
    for (const parameter of queryParameters) {
      const value = req.query?.[parameter];
      if (typeof value === 'string' && value.length > 0) {
        upstreamUrl.searchParams.set(parameter, value);
      }
    }

    try {
      const upstreamResponse = await fetch(upstreamUrl, {
        headers: {
          Accept: 'application/json',
          'X-Api-Key': apiKey
        }
      });
      const body = await upstreamResponse.text();
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', upstreamResponse.headers.get('content-type') || 'application/json');
      return res.status(upstreamResponse.status).send(body);
    } catch {
      return res.status(502).json({ error: 'Unable to reach the stock API' });
    }
  };
}

module.exports = { createStockApiHandler };
