import React from "react";
import { createRoot } from "react-dom/client";
import { Excalidraw, MainMenu, hashElementsVersion } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import "./style.css";
import { openDraft, read, save } from "./storage.js";

window.EXCALIDRAW_ASSET_PATH = new URL("./", document.baseURI).href;
const notice = document.querySelector("#notice");
const warn = () => {
  notice.hidden = false;
  notice.textContent = "Browser saving is unavailable. Use the menu to save a drawing file.";
};
let database;
let scene;
let libraryItems;
try {
  database = await openDraft();
  [scene, libraryItems] = await Promise.all([read(database, "scene"), read(database, "library")]);
} catch {
  database = null;
  warn();
}

let pending;
let timer;
let lastSignature;
function flush() {
  clearTimeout(timer);
  if (!pending || !database) return;
  const snapshot = pending;
  pending = null;
  save(database, "scene", snapshot).catch(() => {
    lastSignature = undefined;
    warn();
  });
}
function remember(elements, state, files) {
  if (!database) return;
  const appState = {
    viewBackgroundColor: state.viewBackgroundColor,
    gridSize: state.gridSize,
    scrollX: state.scrollX, scrollY: state.scrollY, zoom: state.zoom,
    name: state.name, theme: state.theme,
  };
  const signature = JSON.stringify([hashElementsVersion(elements), appState, Object.keys(files)]);
  if (lastSignature === signature) return;
  lastSignature = signature;
  pending = { elements, appState, files };
  clearTimeout(timer);
  timer = setTimeout(flush, 300);
}
document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
window.addEventListener("pagehide", flush);
const Items = MainMenu.DefaultItems;
createRoot(document.querySelector("#board")).render(
  <Excalidraw autoFocus aiEnabled={false} isCollaborating={false}
    initialData={{ ...scene, libraryItems, scrollToContent: false }}
    onChange={remember}
    onLibraryChange={(items) => database && save(database, "library", items).catch(warn)}>
    <MainMenu>
      <Items.LoadScene /><Items.SaveToActiveFile /><Items.Export /><Items.SaveAsImage />
      <MainMenu.Separator /><Items.SearchMenu /><Items.ClearCanvas />
      <Items.ToggleTheme /><Items.ChangeCanvasBackground />
      <MainMenu.Separator /><MainMenu.ItemLink href="./credits.html" target="_blank" rel="noopener">Credits &amp; licenses</MainMenu.ItemLink>
    </MainMenu>
  </Excalidraw>
);
