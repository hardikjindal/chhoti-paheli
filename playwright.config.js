// TEST_BROWSER: chrome (default) or msedge use the installed browser.
// firefox or webkit need "npx playwright install firefox webkit" first.
const browser = process.env.TEST_BROWSER || 'chrome';
const port = process.env.PORT || 8131;

export default {
  testDir: 'test',
  testMatch: '*.spec.js',
  fullyParallel: true,
  timeout: 20000,
  use: {
    ...(['firefox', 'webkit'].includes(browser) ? { browserName: browser } : { channel: browser }),
    baseURL: `http://localhost:${port}`,
    viewport: { width: 360, height: 640 },
    locale: 'en-GB',
  },
  webServer: { command: 'node serve.js', env: { PORT: String(port) }, port: Number(port) },
};
