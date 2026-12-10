import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { execFileSync } from "node:child_process";
function git(args: string[]) {
  try {
    return execFileSync("git", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}
const commit =
  git(["rev-parse", "HEAD"]) || process.env.VERCEL_GIT_COMMIT_SHA || null;
const history = git(["log", "-8", "--format=%H%x09%s"]);
const changes = git(["status", "--porcelain"]);
export default defineConfig({
  define: {
    __APP_BUILD__: JSON.stringify({
      builtAt: new Date().toISOString(),
      commit,
      commits: history
        ? history.split("\n").map((line) => {
            const [hash, ...subject] = line.split("\t");
            return { hash, subject: subject.join("\t") };
          })
        : commit && process.env.VERCEL_GIT_COMMIT_MESSAGE
          ? [
              {
                hash: commit,
                subject: process.env.VERCEL_GIT_COMMIT_MESSAGE.split("\n")[0],
              },
            ]
          : [],
      uncommitted: changes === null ? null : changes.length > 0,
    }),
  },
  plugins: [react(), tailwindcss()],
  optimizeDeps: { include: ["pdfjs-dist"] },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    watch: {
      ignored: [
        "**/artifacts/**",
        "**/test-results/**",
        "**/playwright-report/**",
      ],
    },
  },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
  build: { sourcemap: false, chunkSizeWarningLimit: 900 },
});
