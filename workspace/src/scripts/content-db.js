/** One record per field lets a note edit leave the wallpaper untouched. */
export function openContentDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("morpheus.workspace", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("content");
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Close other workspace tabs and retry."));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

// Resolve on commit. A successful request alone can still be rolled back.
function transaction(db, mode, run) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("content", mode);
    const result = run(tx.objectStore("content"));
    tx.oncomplete = () => resolve(result());
    tx.onabort = () => reject(tx.error || new Error("Workspace storage transaction aborted."));
  });
}

export function readContent(db) {
  return transaction(db, "readonly", (store) => {
    const notes = store.get("notes");
    const wallpaper = store.get("wallpaper");
    return () => {
      return { notes: notes.result, wallpaper: wallpaper.result };
    };
  });
}

export function copyLegacyContent(db, notes, wallpaper) {
  return transaction(db, "readwrite", (store) => {
    store.put(notes, "notes");
    store.put(wallpaper, "wallpaper");
    return () => undefined;
  });
}

export function editContent(db, key, edit) {
  return transaction(db, "readwrite", (store) => {
    const request = store.get(key);
    request.onsuccess = () => store.put(edit(request.result), key);
    return () => undefined;
  });
}
