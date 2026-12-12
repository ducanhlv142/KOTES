import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\/core\/(.*)$/, replacement: path.resolve(__dirname, "packages/core/src/$1") },
      { find: /^@\//, replacement: `${path.resolve(__dirname, "src")}/` },
    ],
  },
  test: { include: ["src/**/*.test.ts", "packages/*/src/**/*.test.ts"] },
});
