const { defineConfig } = require('@playwright/test');
const { existsSync } = require('node:fs');
const { join } = require('node:path');
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
module.exports = defineConfig({
  testDir:'e2e', globalSetup:'./e2e/server.js', workers:1, reporter:'list',
  outputDir:join(__dirname,'.local-verification','screenshots','playwright'),
  use:{ baseURL:'http://127.0.0.1:42619', serviceWorkers:'block', browserName:'chromium',
    launchOptions:{ ...(existsSync(chrome) && {executablePath:chrome}), args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] },
    trace:'off',video:'off',screenshot:'off' },
});
