const { createStockApiHandler } = require('../lib/stock-api-proxy');

module.exports = createStockApiHandler('/corporate_actions', ['stock_name']);
