const { test, expect } = require("@playwright/test");

// Browser-requested favicons are outside this example's runtime contract.
test.beforeEach(async ({ page }) => {
  await page.route("**/favicon.ico", (route) => route.fulfill({ status: 204 }));
});

test("host integrates a hook-using remote without duplicate roots or scripts", async ({ page }, testInfo) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Container App", exact: true })).toBeVisible();
  await expect(page.getByText("Child App Exposed Component", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Child App", exact: true }))
    .toHaveCount(testInfo.project.name === "javascript" ? 1 : 0);
  await expect(page.locator('script[src="bundle.js"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("standalone remote mounts exactly once", async ({ page }) => {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("http://127.0.0.1:3001");
  await expect(page.getByRole("heading", { name: "Child App", exact: true })).toHaveCount(1);
  await expect(page.locator('script[src="bundle.js"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("slow remote keeps the host visible and announces loading", async ({ page }) => {
  let release;
  const ready = new Promise((resolve) => { release = resolve; });
  await page.route("**/remoteEntry.js", async (route) => {
    await ready;
    await route.continue();
  });
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Container App", exact: true })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Loading App1 component" })).toBeVisible();
  } finally {
    release();
  }
  await expect(page.getByText("Child App Exposed Component", { exact: true })).toBeVisible();
});

test("unavailable remote preserves host, handles rejections, and recovers after reload", async ({ page }) => {
  await page.addInitScript(() => {
    window.unhandledRejections = [];
    window.addEventListener("unhandledrejection", (event) => {
      window.unhandledRejections.push(String(event.reason));
    });
  });
  await page.route("**/remoteEntry.js", (route) => route.abort("connectionrefused"));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Container App", exact: true })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(1);
  await expect(page.getByRole("alert")).toContainText("App1 is unavailable");
  // A caught development error must not leave Webpack's overlay over the recovery UI.
  await expect(page.locator("#webpack-dev-server-client-overlay")).toHaveCount(0);
  expect(await page.evaluate(() => window.unhandledRejections)).toEqual([]);
  await page.unroute("**/remoteEntry.js");
  await page.getByRole("button", { name: "Reload application" }).first().click();
  await expect(page.getByText("Child App Exposed Component", { exact: true })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("remote mount is side-effect free, rejects duplicate roots, and supports cleanup/remount", async ({ page }) => {
  // Keep the real loopback origin but suppress automatic standalone bootstrap.
  await page.route("**/bundle.js", (route) => route.fulfill({
    contentType: "application/javascript", body: "",
  }));
  await page.goto("http://127.0.0.1:3001");
  await page.unroute("**/bundle.js");
  await page.evaluate(() => {
    const target = document.createElement("div");
    target.id = "target";
    document.body.appendChild(target);
  });
  await page.addScriptTag({ url: "http://127.0.0.1:3001/remoteEntry.js" });
  // Use a fresh document and share scope so this tests the public remote contract directly.
  await page.evaluate(async () => {
    await window.App1.init({});
    const factory = await window.App1.get("./root");
    window.remoteMount = factory().mount;
  });
  await expect(page.locator("#app1")).toBeEmpty();
  await page.evaluate(() => {
    window.disposeRemote = window.remoteMount(document.getElementById("target"));
  });
  await expect(page.locator("#target").getByRole("heading", { name: "Child App", exact: true })).toBeVisible();
  const duplicateError = await page.evaluate(() => {
    try {
      window.remoteMount(document.getElementById("target"));
      return null;
    } catch (error) {
      return error.message;
    }
  });
  expect(duplicateError).toContain("already mounted");
  await page.evaluate(() => {
    window.disposeRemote();
    window.disposeRemote();
  });
  await expect(page.locator("#target")).toBeEmpty();
  await page.evaluate(() => {
    window.disposeRemote = window.remoteMount(document.getElementById("target"));
  });
  await expect(page.locator("#target").getByRole("heading", { name: "Child App", exact: true })).toHaveCount(1);
  await page.evaluate(() => window.disposeRemote());
  await expect(page.locator("#target")).toBeEmpty();
});

test("a remote render exception stays inside the host error boundary", async ({ page }) => {
  test.skip(process.env.MF_BUILD !== "1", "React development mode intentionally reports caught render errors to the developer overlay");
  // Stub the federation interface, rather than depending on generated chunk contents.
  await page.route("**/remoteEntry.js", (route) => route.fulfill({
    contentType: "application/javascript",
    body: `window.App1 = {
      init() {},
      get(request) {
        return Promise.resolve(() => request === "./ChildComp"
          ? { default: function BrokenRemote() { throw new Error("Simulated render failure"); } }
          : { mount: function mount() { return function unmount() {}; } });
      }
    };`,
  }));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Container App", exact: true })).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("App1 is unavailable");
  await expect(page.getByRole("button", { name: "Reload application" })).toBeVisible();
});

test("a mounted App failure is isolated while ChildComp stays healthy, then cleans up and recovers", async ({ page }, testInfo) => {
  test.skip(process.env.MF_BUILD !== "1", "Exercise actual production chunks without the development error overlay");
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.unhandledRejections = [];
    window.addEventListener("unhandledrejection", (event) => {
      window.unhandledRejections.push(String(event.reason));
    });
  });

  let injected = false;
  const remoteScripts = /^http:\/\/(localhost|127\.0\.0\.1):3001\/.*\.js(?:\?.*)?$/;
  await page.route(remoteScripts, async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    // Fault only App's render expression. Keep the real federation and mount boundary.
    // Fail explicitly below if a future build changes this deliberately narrow anchor.
    if (body.includes("already mounted in this element") && body.includes('"Child App"')) {
      body = body.replace('"Child App"', `(() => {
        if (window.failMountedApp) throw new Error("Simulated mounted App render failure");
        return "Child App";
      })()`);
      injected = true;
    }
    await route.fulfill({ response, body });
  });

  await page.goto("/");
  await expect(page.getByText("Child App Exposed Component", { exact: true })).toBeVisible();
  if (testInfo.project.name === "javascript") {
    await expect(page.getByRole("region", { name: "Mounted App1" })
      .getByRole("heading", { name: "Child App", exact: true })).toBeVisible();
  }
  // TypeScript's host intentionally remains component-only. Explicitly mount its public
  // whole-app export in the same document to verify both root implementations equally.
  await page.evaluate(async () => {
    const factory = await window.App1.get("./root");
    window.mountForFailureTest = factory().mount;
    const target = document.createElement("section");
    target.id = "fault-target";
    target.setAttribute("aria-label", "Fault-injected App1");
    document.body.appendChild(target);
    window.failMountedApp = true;
    window.disposeFaultApp = window.mountForFailureTest(target);
  });
  const target = page.getByRole("region", { name: "Fault-injected App1" });
  await expect(target.getByRole("alert")).toContainText("App1 could not be displayed");
  await expect(target.getByRole("button", { name: "Reload application" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Container App", exact: true })).toBeVisible();
  await expect(page.getByText("Child App Exposed Component", { exact: true })).toBeVisible();
  expect(injected).toBe(true);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.unhandledRejections)).toEqual([]);

  // A failed tree still belongs to its owner until the returned cleanup is invoked.
  const duplicateError = await page.evaluate(() => {
    try {
      window.mountForFailureTest(document.getElementById("fault-target"));
      return null;
    } catch (error) {
      return error.message;
    }
  });
  expect(duplicateError).toContain("already mounted");
  await page.evaluate(() => {
    window.disposeFaultApp();
    window.disposeFaultApp();
  });
  await expect(target).toBeEmpty();
  await page.evaluate(() => {
    window.failMountedApp = false;
    window.disposeFaultApp = window.mountForFailureTest(document.getElementById("fault-target"));
  });
  await expect(target.getByRole("heading", { name: "Child App", exact: true })).toBeVisible();
  await page.evaluate(() => window.disposeFaultApp());
  await expect(target).toBeEmpty();

  // Recovery UI must also work when the document is reloaded after a remote fix.
  await page.evaluate(() => {
    window.failMountedApp = true;
    window.disposeFaultApp = window.mountForFailureTest(document.getElementById("fault-target"));
  });
  await expect(target.getByRole("alert")).toBeVisible();
  await page.unroute(remoteScripts);
  await target.getByRole("button", { name: "Reload application" }).click();
  await expect(page.getByText("Child App Exposed Component", { exact: true })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  expect(errors).toEqual([]);
});
