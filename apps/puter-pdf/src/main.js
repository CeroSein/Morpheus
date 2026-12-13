import './style.css';
import './shell/shell.css';
import './glass-icons.css';
import {
  el,
  icon,
  appIcon,
  button,
  iconButton,
  modal,
  waitForAppDialogsToClose,
  confirmAction,
  promptText,
  toast,
  dismissToast,
  dismissErrorToast,
  fieldEditingKey,
  download,
  applyTheme,
  themeValue,
  syncThemeColor,
  formatBytes,
  formatShortcut,
} from './lib/ui.js';
import * as P from './lib/puter.js';
import { waitFor } from './lib/abort.js';
import { safeName, MAX_FILE_SIZE, MAX_IMAGE_SIZE } from './core/file-limits.js';

// pdf-lib's half of the app (about 600 KB) loads with the first PDF, not with the library.
const loadDocument = () => import('./core/document.js');
// The editor, the largest chunk, starts loading as a PDF starts opening rather than after it is
// read and checked, so the two downloads overlap.
const loadEditor = () => import('./editor.js');

const root = document.querySelector('#app');
/** The library's URL. Opening the app lands in the editor instead. */
const LIBRARY_HASH = '#library';
let editor = null, loading = false, openGeneration = 0, openController = null;
const run =
  (fn) =>
  async (...args) => {
    try {
      await fn(...args);
    } catch (e) {
      // Closing the sign-in dialog is a choice, not a failure worth a red toast.
      if (P.isSignInCancelled(e)) return;
      // Puter's SDK rejects with plain objects too, at times with the reason nested inside.
      toast(e?.message || e?.error?.message || 'Something went wrong. Please try again.', {
        error: true,
      });
    }
  };
function settings() {
  const select = el(
    'select',
    { id: 'theme-select', class: 'input', onchange: (e) => applyTheme(e.target.value) },
    ...['system', 'light', 'dark'].map((t) =>
      el(
        'option',
        { value: t, selected: themeValue() === t },
        `${t[0].toUpperCase()}${t.slice(1)}`,
      ),
    ),
  );
  const body = el(
    'div',
    { class: 'stack' },
    el('label', { for: 'theme-select' }, 'Appearance'),
    select,
    button('Keyboard shortcuts', 'Keyboard', () => {
      dialog.close();
      shortcuts();
    }),
    button('About PDF Editor', 'Info', () => {
      dialog.close();
      about();
    }),
  );
  const dialog = modal('Settings', body);
  dialog.classList.add('app-dialog');
}
function shortcuts() {
  // Written as each platform writes them, as the menus show them: ⌘S on a Mac, Ctrl+S elsewhere.
  const keys = (...specs) => specs.map(formatShortcut).join(' / ');
  const apple = formatShortcut('Mod') === '⌘';
  const dialog = modal(
    'Keyboard shortcuts',
    el(
      'div',
      { class: 'shortcut-list' },
      ...[
        ['Open a PDF', keys('Mod+O')],
        ['Save PDF', keys('Mod+S')],
        ['Download', keys('Mod+Shift+S')],
        ['Undo', keys('Mod+Z')],
        // Ctrl Y is the Windows and Linux redo; a Mac has ⇧⌘Z alone.
        ['Redo', apple ? keys('Mod+Shift+Z') : `${keys('Mod+Shift+Z')} or ${keys('Ctrl+Y')}`],
        ['Select all the text on the page', keys('Mod+A')],
        ['Bold, italic, underline while editing text', `${keys('Mod+B')}, I, U`],
        ['Edit the selected text', 'Enter / F2'],
        ['Delete the selected text, comment or object', 'Delete'],
        ['Save the text, note or reply being written', keys('Mod+Enter')],
        ['Cancel the text being edited', 'Esc'],
        ['Find in PDF', keys('Mod+F')],
        ['Find next / previous', `${keys('Mod+G')}, with Shift; F3`],
        ['Print', keys('Mod+P')],
        ['Zoom in / out', keys('Mod+Plus', 'Mod+Minus')],
        ['Fit page', keys('Mod+0')],
        ['Actual size', keys('Mod+1')],
        ['Fit width', keys('Mod+2')],
        ['Previous / next page', keys('Alt+←', 'Alt+→')],
        ['First / last page', 'Home / End'],
        ['Go to page', keys('Mod+Alt+G')],
        ['Rotate the page clockwise', keys('Mod+Shift+R')],
        ['Delete the page', keys('Mod+Shift+D')],
        ['Document properties', keys('Mod+D')],
        ['Full screen', keys('Mod+L')],
        ['Show or hide the side panel', 'F4'],
        ['Show or hide the tools pane', keys('Shift+F4')],
        ['Select tool / Hand tool', 'V / H'],
        ['Move the pages while held', 'Space'],
      ].map(([label, key]) => el('div', {}, el('span', {}, label), el('kbd', {}, key))),
    ),
  );
  dialog.classList.add('app-dialog');
  // The list is taller than most windows and holds nothing to focus, which left the keyboard
  // on the Close button with no way to scroll it. The list itself takes the focus instead, so
  // the arrow keys, Page Down, and End move through it.
  const body = dialog.querySelector('.dialog-body');
  body.tabIndex = 0;
  body.setAttribute('role', 'region');
  body.setAttribute('aria-labelledby', dialog.getAttribute('aria-labelledby'));
  body.focus();
}
function about() {
  modal(
    'About PDF Editor',
    el(
      'div',
      { class: 'stack' },
      appIcon(64),
      el(
        'p',
        {},
        'A focused workspace for reading, annotating, filling forms, and organizing PDFs.',
      ),
      el(
        'p',
        {},
        'PDF.js renders your pages. pdf-lib writes changes. Files open and download on your device.',
      ),
      el(
        'p',
        { class: 'muted' },
        'Use Text to click and edit supported existing text, or add text in an empty area. Compatible paragraphs reflow within their column. Marks and images become part of the page. Deleting text is not redaction: use Redact a PDF to remove content for good. Scan & OCR recognizes English text on the device. Password-protected PDFs open with their password and are encrypted again when saved; certificate-secured files are unsupported. Editing a signed PDF invalidates its signatures; sign last.',
      ),
      el(
        'a',
        { href: './credits.html', target: '_blank', rel: 'noopener' },
        'Credits, licenses & source',
      ),
    ),
  ).classList.add('app-dialog');
}
async function canLeave(signal) {
  if (signal?.aborted) return false;
  if (!editor?.dirty) return true;
  // Sign-in and saving can outlive this PDF or a newer open that is still reading its bytes.
  const leavingEditor = editor;
  const generation = openGeneration;
  const isCurrent = () =>
    !signal?.aborted && editor === leavingEditor && generation === openGeneration;
  {
    // Saving is offered right here, as a desktop editor does, rather than sending the reader
    // back to find the Save button and then leave again.
    const choice = await new Promise((resolve) => {
      const dialog = modal(
        'Leave this PDF?',
        el(
          'p',
          {},
          `${leavingEditor.name} has unsaved changes. Download a copy before leaving, or leave and discard them.`,
        ),
        [
          button('Cancel', null, () => dialog.close()),
          button(
            'Leave without saving',
            null,
            () => {
              resolve('leave');
              dialog.close();
            },
            'btn danger',
          ),
          button(
            'Download and leave',
            null,
            () => {
              resolve('save');
              dialog.close();
            },
            'btn primary',
          ),
        ],
        { signal },
      );
      dialog.classList.add('leave-save-dialog');
      dialog.addEventListener('close', () => resolve('stay'), { once: true });
    });
    if (!isCurrent()) return false;
    if (choice !== 'save') return choice === 'leave';
    try {
      await leavingEditor.save();
    } catch (error) {
      if (isCurrent()) toast(error.message || 'The PDF could not be saved.', { error: true });
      return false;
    }
    // A save that was cancelled or overtaken by new edits leaves the PDF open.
    return isCurrent() && !leavingEditor.dirty;
  }
}
const PICTURE_TYPES = 'image/png,image/jpeg';
const isPdfFile = (file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
const isPictureFile = (file) =>
  PICTURE_TYPES.split(',').includes(file.type) || /\.(png|jpe?g)$/i.test(file.name);
function pickFiles(accept) {
  const input = el('input', { type: 'file', accept, multiple: true });
  input.onchange = run(async () => {
    if (input.files.length) await openFiles([...input.files]);
  });
  input.click();
}
const pickDevice = () => pickFiles(`.pdf,application/pdf,${PICTURE_TYPES}`);
const pickPictures = () => pickFiles(PICTURE_TYPES);
/**
 * Only one PDF is open at a time. When several files arrive together and one of them is a PDF,
 * it opens and the reader learns what became of the others, and where they can be combined.
 */
function oneOfSeveral(opened, name, count) {
  if (opened && count > 1)
    toast(
      `Opened ${name}. One PDF opens at a time; to put several files into one PDF, use Combine files in Tools.`,
    );
}
/** A PDF opens as it is; pictures become the pages of a new PDF, one each, in the given order. */
async function openFiles(files) {
  const pdf = files.find(isPdfFile);
  if (pdf) return oneOfSeveral(await openDevice(pdf), pdf.name, files.length);
  const pictures = files.filter(isPictureFile);
  if (!pictures.length) throw new Error('Choose a PDF, or PNG and JPEG pictures.');
  const name = pictures[0].name.replace(/\.[^.]+$/, '') || 'Pictures';
  // The new PDF exists nowhere else yet, as a combined one does, so it starts out unsaved.
  const opened = await openDocument(
    async (signal) => {
      const [{ imagesToPdf, defaultPaper }, { normalizeImageFiles }] = await Promise.all([
        import('./core/image-pages.js'),
        import('./image-codec.js'),
      ]);
      signal.throwIfAborted();
      // A picture too large among several is named; the size check below would not say which.
      const large = pictures.length > 1 && pictures.find((file) => file.size > MAX_IMAGE_SIZE);
      if (large)
        throw new Error(
          `${large.name} is larger than 20 MB. Leave it out, or make it smaller, and try again.`,
        );
      const readers = await normalizeImageFiles(pictures, { lazy: true, signal });
      // An obsolete batch must not decode and embed pictures after its file reads finish.
      signal.throwIfAborted();
      // Among several pictures, one that cannot be read is named: "Choose a valid PNG or JPEG
      // image" alone left the reader to guess which of them it was.
      let current = 0;
      const images = readers.map((read, i) => () => {
        current = i;
        return read();
      });
      try {
        return await imagesToPdf(images, { paper: defaultPaper(), signal });
      } catch (error) {
        if (error?.code !== 'invalid-image' || pictures.length < 2) throw error;
        throw new Error(
          `${pictures[current].name} is not a PNG or JPEG picture that can be read. Leave it out and try again.`,
        );
      }
    },
    `${name}.pdf`,
    null,
    { unsaved: true },
  );
  // Files that are neither (a GIF, a document) were left out; the reader learns which.
  const skipped = files.filter((file) => !isPictureFile(file));
  if (opened && skipped.length)
    toast(
      `${skipped.length === 1 ? `${skipped[0].name} was` : `${skipped.length} files were`} left out. Only PNG and JPEG pictures become pages.`,
    );
}
/** A new PDF is a sheet of the paper the region prints on, as pictures turned into pages are. */
async function newBlankPdf() {
  const [{ PAPER_SIZES, defaultPaper }, { blankPdf }] = await Promise.all([
    import('./core/image-pages.js'),
    loadDocument(),
  ]);
  return blankPdf(PAPER_SIZES[defaultPaper()]);
}
async function samplePdf() {
  return (await loadDocument()).samplePdf();
}
async function openDevice(file) {
  if (file.size > MAX_FILE_SIZE) throw new Error('Choose a PDF smaller than 100 MB.');
  return openDocument(async () => new Uint8Array(await file.arrayBuffer()), file.name);
}
async function openDocument(
  readBytes,
  name,
  path = null,
  { signal: sourceSignal, source = null, unsaved = false } = {},
) {
  if (sourceSignal?.aborted) return;
  // The newest request wins: a file launched from the desktop replaces the landing document
  // even while that one is still opening. Reserve its turn before reading or converting the
  // source, so an older slow read (or its failure) cannot replace the latest choice.
  loading = true;
  const token = ++openGeneration;
  openController?.abort();
  const controller = (openController = new AbortController());
  // Cloud files belong to the account that requested them. Retire their entire open,
  // including parsing and password prompts, when that session ends. Local opens stay independent.
  const abortSource = () => {
    controller.abort(sourceSignal.reason);
    if (token === openGeneration) {
      openGeneration++;
      loading = false;
    }
  };
  sourceSignal?.addEventListener('abort', abortSource, { once: true });
  // A read that takes a while (a large file, a cloud file on a slow connection) says the PDF is
  // on its way; the choice otherwise seemed to do nothing until the PDF appeared. Not as the
  // app starts, which has nothing on screen to keep waiting over.
  let notice = 0;
  const slow =
    root.childElementCount &&
    setTimeout(() => {
      if (token === openGeneration) notice = toast(`Opening ${safeName(name)}…`, { persist: true });
    }, 600);
  const opened = () => {
    clearTimeout(slow);
    if (notice) dismissToast(notice);
    notice = 0;
  };
  let nextEditor;
  const documentModule = loadDocument();
  const editorModule = loadEditor();
  // An open that fails or is replaced first leaves them unused; a failure to load is reported
  // only where they are awaited.
  documentModule.catch(() => {});
  editorModule.catch(() => {});
  try {
    let bytes = await readBytes(controller.signal);
    if (token !== openGeneration) return;
    const { PdfSession, preparePdfForEditing } = await documentModule;
    if (token !== openGeneration) return;
    let protection = null,
      encryptedOriginal = null;
    try {
      bytes = await preparePdfForEditing(bytes);
    } catch (error) {
      if (token !== openGeneration) return;
      if (error.code !== 'encrypted') throw error;
      opened();
      // A protected file opens once its password is known; the working copy is then plain.
      const { promptUnlock } = await import('./unlock-dialog.js');
      if (token !== openGeneration) return;
      const unlocked = await promptUnlock(bytes, safeName(name), {
        signal: controller.signal,
        beforeOpen: () => waitForAppDialogsToClose({ signal: controller.signal }),
      });
      if (token !== openGeneration) return;
      if (!unlocked) {
        // A library already on screen keeps its search, sort, and the file chosen in it.
        if (!editor && !root.querySelector('.home')) showHome();
        return;
      }
      // Certificate signatures cover the encrypted file, so it is kept to validate them.
      encryptedOriginal = bytes;
      bytes = unlocked.bytes;
      protection = unlocked.protection;
      bytes = await preparePdfForEditing(bytes);
    }
    // The PDF is read; what follows asks (Leave this PDF?) or shows it.
    opened();
    if (
      token !== openGeneration ||
      !(await waitForAppDialogsToClose({ signal: controller.signal }))
    )
      return;
    if (token !== openGeneration || !(await canLeave(controller.signal))) return;
    const { createEditor } = await editorModule;
    if (token !== openGeneration) return;
    const hadFocus = viewHasFocus();
    editor?.destroy();
    const session = new PdfSession(bytes);
    // A PDF made here (combined files or pictures) exists nowhere else until it is saved or
    // downloaded.
    if (unsaved) session.markSaved(-1);
    nextEditor = createEditor({
      root,
      session,
      name: safeName(name),
      path,
      remote: (path && source?.remote) || null,
      blank: readBytes === newBlankPdf,
      protection,
      encryptedOriginal,
      settings,
      shortcuts,
      getUser: () => null,
      signedOut: () => true,
      goHome: run(async () => {
        if (await canLeave()) showHome();
      }),
      onOpen: pickDevice,
      onNew: run(() => openDocument(newBlankPdf, 'Untitled.pdf')),
      onOpenBytes: run((bytes, name) =>
        openDocument(async () => bytes, name, null, { unsaved: true }),
      ),
    });
    editor = nextEditor;
    dismissErrorToast();
    if (hadFocus) refocusView('.workspace');
    if (location.hash === LIBRARY_HASH)
      history.replaceState(null, '', location.pathname + location.search);
    await nextEditor.ready;
    // Whether this PDF is the one now open (a newer choice may have replaced it meanwhile).
    return token === openGeneration && editor === nextEditor;
  } catch (error) {
    if (token !== openGeneration) return;
    if (nextEditor && editor === nextEditor) showHome();
    throw error;
  } finally {
    opened();
    sourceSignal?.removeEventListener('abort', abortSource);
    if (token === openGeneration) loading = false;
    if (openController === controller) openController = null;
    controller.abort();
  }
}
/** Whether the focus is on a control in the current view, which replacing the view removes. */
const viewHasFocus = () =>
  document.activeElement !== document.body && root.contains(document.activeElement);
/**
 * A view that replaced the one holding the focus takes it, so the keyboard carries on in the
 * new view instead of starting again from the top of the document. A focus that has already
 * moved elsewhere is left alone, and so is a view that opens with the app.
 */
function refocusView(selector) {
  if (document.activeElement === document.body || !document.activeElement?.isConnected)
    root.querySelector(selector)?.focus({ preventScroll: true });
}
/**
 * Text as the library search compares it: without case or the accents of Latin, Greek and
 * Cyrillic letters. Other marks stay (Japanese voicing marks tell different syllables apart),
 * and the text is composed again so a Korean syllable is not matched by its first sounds.
 */
const fold = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .toLowerCase();
/** The app's name, and the library view's own heading. */
function brand() {
  return el('h1', { class: 'brand' }, appIcon(), el('span', {}, 'Morpheus PDF'));
}
function showHome() {
  openGeneration++;
  openController?.abort();
  openController = null;
  loading = false;
  const hadFocus = viewHasFocus();
  editor?.destroy();
  editor = null;
  document.title = 'Morpheus PDF';
  if (location.hash !== LIBRARY_HASH) history.replaceState(null, '', LIBRARY_HASH);
  root.replaceChildren(el('div', { class: 'home' },
    el('header', { class: 'topbar' }, brand(), iconButton('Settings', 'Settings2', settings)),
    el('main', { id: 'main', class: 'home-main', tabindex: '-1' },
      el('div', { class: 'start-grid' },
        el('button', { type: 'button', class: 'open-card', onclick: pickDevice },
          icon('Upload', 27), el('strong', {}, 'Open a PDF'),
          el('span', {}, 'Choose a file from your device or drop it here')),
        el('div', { class: 'quick-actions' },
          button('New blank PDF', 'FilePlus2', run(() => openDocument(newBlankPdf, 'Untitled.pdf')), 'quick-action'),
          button('Pictures to PDF', 'Images', pickPictures, 'quick-action'),
          el('a', { class: 'quick-action', href: './credits.html', target: '_blank', rel: 'noopener' }, 'Credits & source'))))));
  if (hadFocus) refocusView('#main');
}
window.addEventListener('beforeunload', (e) => {
  if (editor?.dirty) {
    e.preventDefault();
    e.returnValue = '';
  }
});
window.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || fieldEditingKey(e)) return;
  // Also by the key's place, for layouts whose letters are not Latin (Ctrl+O arrives as "щ").
  const o =
    e.key.toLowerCase() === 'o' || (e.code === 'KeyO' && !e.altKey && !/[\x00-\x7f]/.test(e.key));
  if ((e.ctrlKey || e.metaKey) && o) {
    e.preventDefault();
    // When Puter opened the app (a desktop window, or a tab from the dashboard) the files are
    // in the cloud, so Open browses it, as other desktop apps do; the device picker stays in
    // the File menu.
    pickDevice();
  }
});
let dragDepth = 0;
/**
 * A modal dialog owns the screen and the keyboard, as the Open shortcut above already respects.
 * A file dropped while one is open used to replace the document behind it, leaving the dialog
 * over a document it no longer belonged to, where its own button quietly did nothing.
 */
const dialogOpen = () => !!document.querySelector('dialog[open]');
window.addEventListener('dragenter', (e) => {
  if (!dialogOpen() && [...(e.dataTransfer?.types || [])].includes('Files')) {
    e.preventDefault();
    dragDepth++;
    document.body.classList.add('dropping');
  }
});
window.addEventListener('dragover', (e) => {
  if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault();
});
window.addEventListener('dragleave', () => {
  if (--dragDepth <= 0) {
    dragDepth = 0;
    document.body.classList.remove('dropping');
  }
});
window.addEventListener('drop', (e) => {
  // A folder arrives as a file without a type that cannot be read; it is named for what it is.
  const folders = new Set(
    [...(e.dataTransfer?.items || [])]
      .map((item) => item.kind === 'file' && item.webkitGetAsEntry?.())
      .filter((entry) => entry?.isDirectory)
      .map((entry) => entry.name),
  );
  const dropped = [...(e.dataTransfer?.files || [])];
  const files = dropped.filter((file) => !(folders.has(file.name) && !file.type));
  // Only file drops belong to the app. Text dragged into a field keeps its native insertion,
  // which cancelling the event here would silently discard.
  if (!dropped.length && !document.body.classList.contains('dropping')) return;
  // The drop is always cancelled, even when it is ignored: the browser would otherwise leave
  // the app and show the file itself.
  e.preventDefault();
  dragDepth = 0;
  document.body.classList.remove('dropping');
  if (!files.length && dropped.length)
    return toast('Folders cannot be opened. Open a PDF from the folder.', { error: true });
  if (!files.length) return;
  // The message lands in the open dialog, which is where the reader is looking.
  if (dialogOpen()) return toast('Close this dialog to open a dropped file.', { error: true });
  run(() => openFiles(files))();
});
window.addEventListener('hashchange', () => {
  if (location.hash !== LIBRARY_HASH || !editor) return;
  run(async () => {
    const generation = openGeneration;
    if (await canLeave()) showHome();
    else if (generation === openGeneration)
      history.replaceState(null, '', location.pathname + location.search);
  })();
});
// The skip link moves the focus, not the address: following #main left the library's own
// #library behind, so reloading opened a blank PDF instead, and Back first returned to #main.
document.querySelector('.skip-link')?.addEventListener('click', (e) => {
  const target = document.getElementById('main');
  if (!target) return;
  e.preventDefault();
  target.focus();
});
syncThemeColor();
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', syncThemeColor);
// Nobody has to sign in to work: the app opens straight into a blank PDF (or the library at
// its own URL), and Puter is asked for a sign-in at the first action that needs the cloud.
async function start() {
  if (location.hash === LIBRARY_HASH) {
    showHome();
    return;
  }
  try {
    await openDocument(newBlankPdf, 'Untitled.pdf');
  } catch (e) {
    if (!editor && !loading) showHome();
    toast(e.message || 'Something went wrong. Please try again.', { error: true });
  }
}
start();
