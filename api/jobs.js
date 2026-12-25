const { createStockApiHandler } = require('../lib/stock-api-proxy');

module.exports = createStockApiHandler('/jobs', ['limit'], {
  origin: 'https://jobs.indianapi.in',
  apiKeyEnv: 'JOBS_API_KEY',
  fallbackApiKeyEnv: 'X_API_KEY',
  apiName: 'Jobs API'
});
