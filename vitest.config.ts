import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The library never touches the DOM: tests build ValidatorInputs and adapters directly.
    environment: "node",
    globals: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/**/index.ts"],
    },
  },
});
