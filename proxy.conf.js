const apiKey = process.env.X_API_KEY;

if (!apiKey) {
  throw new Error('Set X_API_KEY in the environment before running npm start.');
}

const proxyOptions = {
  target: 'https://stock.indianapi.in',
  secure: true,
  changeOrigin: true,
  headers: {
    'X-Api-Key': apiKey
  }
};

module.exports = {
  '/api/stock': {
    ...proxyOptions,
    pathRewrite: { '^/api/stock': '/stock' }
  },
  '/api/trending': {
    ...proxyOptions,
    pathRewrite: { '^/api/trending': '/trending' }
  },
  '/api/corporate-actions': {
    ...proxyOptions,
    pathRewrite: { '^/api/corporate-actions': '/corporate_actions' }
  },
  '/api/recent-announcements': {
    ...proxyOptions,
    pathRewrite: { '^/api/recent-announcements': '/recent_announcements' }
  },
  '/api/ipo': {
    ...proxyOptions,
    pathRewrite: { '^/api/ipo': '/ipo' }
  },
  '/api/commodities': {
    ...proxyOptions,
    pathRewrite: { '^/api/commodities': '/commodities' }
  }
};
