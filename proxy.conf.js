const fs = require('node:fs');
const path = require('node:path');

const localEnvFile = path.join(__dirname, '.env.local');
if (fs.existsSync(localEnvFile)) {
  for (const line of fs.readFileSync(localEnvFile, 'utf8').split(/\r?\n/)) {
    const entry = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (entry && process.env[entry[1]] === undefined) {
      process.env[entry[1]] = entry[2].replace(/^(["'])(.*)\1$/, '$2');
    }
  }
}

const apiKey = process.env.X_API_KEY;

const proxyOptions = {
  target: 'https://stock.indianapi.in',
  secure: true,
  changeOrigin: true,
  headers: apiKey ? { 'X-Api-Key': apiKey } : {}
};

const jobsProxyOptions = {
  target: 'https://jobs.indianapi.in',
  secure: true,
  changeOrigin: true,
  headers: (process.env.JOBS_API_KEY || process.env.X_API_KEY)
    ? { 'X-Api-Key': process.env.JOBS_API_KEY || process.env.X_API_KEY }
    : {}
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
  },
  '/api/jobs': {
    ...jobsProxyOptions,
    pathRewrite: { '^/api/jobs': '/jobs' }
  }
};
