import './styles/fonts.js';
import './styles/tokens.css';
import './styles/base.css';
import './styles/editor.css';
import './styles/timeline.css';
import './styles/home.css';
import './styles/responsive.css';
import { h } from './lib/dom.js';
import { icon, appIcon } from './lib/icons.js';
import { applyTheme } from './ui/prefs.js';
import { Library } from './storage/library.js';
import { opfsBackend, opfsAvailable, memoryBackend } from './storage/backends.js';
import { Home } from './ui/home.js';
import { toast, confirmDialog } from './ui/dialog.js';
import { loadDsp } from './media/dsp.js';

const root = document.getElementById('app');
applyTheme();
loadDsp();

let library = null;
let account = null;
let view = null;
// Only the latest navigation may replace the screen; late reads still release their claims.
let navigation = 0;

function navigate(run) {
  const token = ++navigation;
  const job = run(() => navigation === token);

  return job;
}

function loading(text) {
  root.setAttribute('aria-busy', 'true');
  root.replaceChildren(h('div.splash', { role: 'status' }, appIcon(56), h('div.spinner'), h('p', text)));
}

function errorScreen(title, message, retry, retryLabel = 'Try again') {
  root.removeAttribute('aria-busy');
  root.replaceChildren(h('main#main.splash', icon('cloudOff', 32), h('h1.splash-title', title), h('p.splash-sub', message), retry ? h('button.btn.primary', { type: 'button', onclick: retry }, retryLabel) : null));
}

/** A part of the app failed to load: say so, with a reload (which also picks up a new version). */
function cantLoad(err, what) {
  console.error(err);
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  toast(offline ? `Couldn't open ${what} while offline. Connect and try again.` : `Couldn't open ${what}. Reload the page and try again.`, {
    kind: 'error',
    duration: 12000,
    action: { label: 'Reload', onClick: () => location.reload() },
  });
}

function showHome() {
  navigation++;
  view?.dispose?.();
  if (/#(project|review)=/.test(location.hash)) history.replaceState(null, '', `${location.pathname}${location.search}`);
  view = new Home(root, {
    library,
    account,
    onOpen: (id) => openProject(id),
    onCreate: (opts) => createProject(opts),
    onImportFiles: (files) => createProject({ ratio: 'original' }, files),
  });
}

function openProject(id, files) {
  return navigate((current) => openProjectNow(id, files, current));
}

async function openProjectNow(id, files, current) {
  // Asked for while an editor is open (an old "Open" button on a Home message): its last
  // edits are saved first, and the user can stay when they cannot be.
  if (view?.prepareToLeave && !view._disposed && !(await view.prepareToLeave())) return;
  if (!current()) return;
  view?.dispose?.();
  view = null;
  loading('Opening project...');
  let project;
  let claim;
  try {
    // Read once claimed: something written into the file meanwhile stays (see openForEditing).
    ({ project, claim } = await library.openForEditing(id));
  } catch (err) {
    if (!current()) return;
    toast(err?.message || "Couldn't open the project.", { kind: 'error' });
    showHome();
    return;
  }
  if (!current()) {
    claim?.release();
    return;
  }
  if (project.deletedAt) {
    toast(`${project.name} is in the Trash. Restore it to open it.`, { kind: 'error' });
    history.replaceState(null, '', '#trash');
    showHome();
    return;
  }
  // Open in another tab too: edits in both would overwrite each other, so ask first.
  if (!claim.held) {
    const ok = await confirmDialog({
      title: 'Project open in another tab',
      message: `${project.name} is already open in another tab or window. Changes made in both places overwrite each other. Open it here anyway?`,
      confirm: 'Open anyway',
      cancel: 'Go back',
    });
    if (!current()) {
      claim.release();
      return;
    }
    if (!ok) {
      claim.release();
      showHome();
      return;
    }
  }
  try {
    const { Editor } = await import('./ui/editor.js');
    if (!current()) {
      claim.release();
      return;
    }
    view = new Editor(root, {
      library,
      project,
      claim,
      account,
      onExit: () => showHome(),
      onNewProject: () => createProject({ ratio: 'original' }),
      onOpenProject: (other) => openProject(other),
    });
  } catch (err) {
    // The editor's code didn't load (offline, or the app was updated meanwhile) or couldn't start:
    // back to Home rather than "Opening project..." for good, and let another tab open it.
    claim.release();
    if (!current()) return;
    view = null;
    cantLoad(err, 'the editor');
    showHome();
    return;
  }
  history.replaceState(null, '', `#project=${encodeURIComponent(id)}`);
  if (files?.length) {
    const editor = view;
    const { ctx } = editor;
    const assets = await ctx.actions.importFiles(files);
    // A later navigation may have been declined: finish while this editor still owns the screen.
    if (view !== editor || editor._disposed) return;
    // One after another, as one undo step (the first picture or video sets the project's shape).
    ctx.actions.addAssets(assets, { start: ctx.store.duration });
    ctx.store.seek(0);
  }
}

function createProject(opts = {}, files) {
  return navigate((current) => createProjectNow(opts, files, current));
}

async function createProjectNow(opts, files, current) {
  loading('Creating project...');
  try {
    const project = await library.createProject({ name: await library.nextProjectName(), ratio: opts.ratio || 'original' });
    if (!current()) return;
    await openProject(project.id, files);
  } catch (err) {
    if (!current()) return;
    console.error(err);
    toast("Couldn't create a project.", { kind: 'error' });
    showHome();
  }
}

function route() {
  const id = new URLSearchParams(location.hash.slice(1)).get('project');
  if (id) openProject(id);
  else showHome();
}
library = new Library(opfsAvailable() ? opfsBackend() : memoryBackend());
account = { user: null, env: 'web' };
route();
window.addEventListener('beforeunload', (event) => {
  if (library.unsavedMedia) {
    event.preventDefault();
    event.returnValue = '';
  }
});
