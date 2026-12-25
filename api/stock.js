const { createStockApiHandler } = require('../lib/stock-api-proxy');

module.exports = createStockApiHandler('/stock', ['name']);
