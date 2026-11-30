const { defineConfig } = require("@playwright/test");

const variant = process.env.MF_VARIANT || "javascript";
const production = process.env.MF_BUILD === "1";
if (!["javascript", "typescript"].includes(variant)) {
  throw new Error("MF_VARIANT must be javascript or typescript");
}

/** Exercise the actual host and remote without reusing an unrelated local server. */
module.exports = defineConfig({
  testDir: "./tests",
  timeout: 30000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3000",
    channel: process.env.BROWSER_CHANNEL || "chrome",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [{ name: variant }],
  webServer: [
    {
      command: production
        ? `node tests/serve-build.js ${variant}/app1/dist 3001`
        : `npm --prefix ${variant}/app1 start -- --host 127.0.0.1`,
      url: "http://127.0.0.1:3001/remoteEntry.js",
      reuseExistingServer: false,
      timeout: 60000,
    },
    {
      command: production
        ? `node tests/serve-build.js ${variant}/container/dist 3000`
        : `npm --prefix ${variant}/container start -- --host 127.0.0.1`,
      url: "http://127.0.0.1:3000",
      reuseExistingServer: false,
      timeout: 60000,
    },
  ],
});
