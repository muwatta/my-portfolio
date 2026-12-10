import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sw = readFileSync("public/sw.js", "utf8");
const hook = readFileSync("src/hooks/useAutoRefresh.js", "utf8");
const main = readFileSync("src/main.jsx", "utf8");
const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));

const page = (name) => readFileSync(`src/pages/${name}.jsx`, "utf8");

const POLLING_PAGES = [
  "AcademyLessons",
  "AcademyExams",
  "AcademyProgress",
  "AcademyTeacherDashboard",
  "AcademyAdminAccess",
  "AcademyAdminDashboard",
  "AcademyAdminStudents",
  "AcademySchoolAdminDashboard",
];

describe("Academy pages do not poll in the background", () => {
  it.each(POLLING_PAGES)("%s loads on entry without refreshing on return", (name) => {
    expect(page(name)).toMatch(/useAutoRefresh\(load\)/);
    expect(page(name)).not.toMatch(/interval:\s*\d+/);
  });

  it("the lesson list can be reloaded, because a completion changes it", () => {
    // Extracted from inside the fetch effect so the retry button and the
    // auto refresh share one path rather than two that can drift.
    const lessons = page("AcademyLessons");
    expect(lessons).toMatch(/const load = useCallback/);
    expect(lessons).not.toMatch(/setReloadToken/);
  });

  it("the lesson list still honours an explicit retry", () => {
    const lessons = page("AcademyLessons");
    expect(lessons).toMatch(/: \(\) => load\(\)/);
  });
});

describe("the refresh stays out of the reader's way", () => {
  it("disables periodic and focus-return refreshes by default", () => {
    expect(hook).toMatch(/DEFAULT_REFRESH_INTERVAL = 0/);
    expect(hook).toMatch(/refreshOnFocus: false/);
    expect(hook).toMatch(/if \(interval <= 0\) return;/);
  });

  it("does not refresh a hidden tab", () => {
    expect(hook).toMatch(/if \(document\.visibilityState === "hidden"\) return;/);
  });

  it("does not refresh while offline", () => {
    expect(hook).toMatch(/!navigator\.onLine\) return;/);
  });

  it("does not refresh a background pass while the reader is typing", () => {
    expect(hook).toMatch(/if \(background && isUserEditing\(\)\) return;/);
  });

  it("collapses focus and visibilitychange into one refetch", () => {
    // Both fire on one return, and doing two refetches is how the list used to
    // flicker on every tab switch.
    expect(hook).toMatch(/FOCUS_COOLDOWN_MS/);
    expect(hook).toMatch(/now - lastFocusRun < FOCUS_COOLDOWN_MS/);
  });

  it("puts the scroll position back unless the reader scrolled in the meantime", () => {
    expect(hook).toMatch(/Only put the reader back if they have not scrolled/);
  });

  it("never interrupts anyone with a failed background refresh", () => {
    expect(hook).toMatch(/A failed background refresh is not worth interrupting/);
  });
});

describe("the service worker hands back a fresh app", () => {
  it("serves navigations network first, so a refresh is never a cached page", () => {
    // The most direct reading of "refresh should be refreshed": a hard refresh
    // must not be answered from a cache.
    expect(sw).toMatch(/request\.mode === "navigate"[\s\S]*networkFirst\(request, APP_SHELL_CACHE\)/);
  });

  it("caches hashed assets first, which is safe because the name changes", () => {
    expect(sw).toMatch(/isCacheableAsset\(request, url\)[\s\S]*cacheFirst\(request, ASSET_CACHE\)/);
  });

  it("versions its caches, so a deploy does not leave a stale bundle behind", () => {
    expect(sw).toMatch(/const CACHE_VERSION = "v\d+";/);
    // Old versions are dropped on activate, which is what stops an old app
    // sitting in a cache forever.
    expect(sw).toMatch(/name\.startsWith\(CACHE_PREFIX\)/);
  });

  it("only trusts the Pyodide version it is built against", () => {
    expect(sw).toMatch(/cdn\.jsdelivr\.net[\s\S]*pyodide\/v0\.27\.2\//);
  });

  it("does not poll for updates every minute", () => {
    expect(main).not.toMatch(/registration\.update\(\)/);
    expect(main).not.toMatch(/setInterval/);
  });

  it("recovers once when a deploy leaves the page with a stale lazy chunk", () => {
    expect(main).toMatch(/vite:preloadError/);
    expect(main).toMatch(/wasPreloadReloaded\(\) \|\| !markPreloadReload\(\)/);
    expect(main).toMatch(/window\.location\.reload\(\)/);
  });

  it("removes cached service workers in development and registers them only in production", () => {
    expect(main).toMatch(/import\.meta\.env\.DEV[\s\S]*cleanupDevelopmentServiceWorker\(\)/);
    expect(main).toMatch(/navigator\.serviceWorker\.getRegistrations\(\)/);
    expect(main).toMatch(/registration\.unregister\(\)/);
    expect(main).toMatch(/name\.startsWith\("muwatta-academy-"\)/);
    expect(main).toMatch(/else if \("serviceWorker" in navigator\) \{[\s\S]*serviceWorker[\s\S]*\.register\("\/sw\.js"/);
  });

  it("does not cache the app shell or service worker, but keeps hashed assets immutable", () => {
    const headerValue = (source) =>
      vercel.headers.find((entry) => entry.source === source)?.headers[0]?.value;

    expect(headerValue("/")).toContain("no-store");
    expect(headerValue("/index.html")).toContain("no-store");
    expect(headerValue("/sw.js")).toContain("no-store");
    expect(headerValue("/assets/(.*)")).toContain("immutable");
  });

  it("does not precache the oversized 1024px app icon", () => {
    const shell = sw.slice(sw.indexOf("const APP_SHELL_URLS"), sw.indexOf("];", sw.indexOf("const APP_SHELL_URLS")));
    expect(shell).not.toContain("ate-icon-1024.png");
    expect(shell).toContain("ate-icon-192.png");
  });
});
