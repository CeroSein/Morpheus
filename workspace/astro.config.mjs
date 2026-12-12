import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
  server: { port: 4388 },
  preview: { port: 4388 },
});
