const { createStockApiHandler } = require('../lib/stock-api-proxy');

module.exports = createStockApiHandler('/recent_announcements', ['stock_name']);
