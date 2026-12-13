import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: { target: "es2022", license: { fileName: "legal/bundle-licenses.md" } },
});
