import { defineConfig } from "vitest/config";
var vitest_config_default = defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.js"]
  },
  esbuild: {
    jsx: "automatic"
  }
});
export {
  vitest_config_default as default
};
