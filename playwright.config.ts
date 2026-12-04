import { defineConfig } from "@playwright/test";

const port = 5181;

export default defineConfig({
  testDir: "./browser",
  workers: 1,
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
    timeout: 30_000,
    cwd: process.env.FACTORY_BROWSER_CHECKOUT ?? process.cwd(),
    stdout: "pipe",
    stderr: "pipe",
    gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
  },
});
