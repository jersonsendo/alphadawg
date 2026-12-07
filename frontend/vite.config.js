import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
var vite_config_default = defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:8080"
    }
  },
  build: {
    outDir: "../src/main/resources/static",
    emptyOutDir: true
  }
});
export {
  vite_config_default as default
};
