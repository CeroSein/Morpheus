import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const fonts = "node_modules/@excalidraw/excalidraw/dist/prod/fonts";
for (const family of await readdir(fonts)) {
  if (family === "Liberation") continue;
  await cp(path.join(fonts, family), path.join("dist/fonts", family), { recursive: true });
}
// The editor expects this filename for its sans-serif export fallback.
await mkdir("dist/fonts/Liberation", { recursive: true });
await cp("node_modules/@fontsource/arimo/files/arimo-latin-400-normal.woff2",
  "dist/fonts/Liberation/LiberationSans-Regular.woff2");
await cp("node_modules/@fontsource/arimo/LICENSE", "dist/legal/Arimo-LICENSE.txt");

// Keep the notices embedded by the editor's own bundler as well as Vite's notices.
const editor = "node_modules/@excalidraw/excalidraw/dist/prod";
const notices = new Set();
for (const name of await readdir(editor)) {
  if (!name.endsWith(".js")) continue;
  const code = await readFile(path.join(editor, name), "utf8");
  for (const match of code.matchAll(/\/\*[^]*?\*\//g)) {
    if (/copyright|permission is hereby granted|@license|bundled license/i.test(match[0])) notices.add(match[0]);
  }
}
await writeFile("dist/legal/editor-notices.txt", [...notices].join("\n\n"));
