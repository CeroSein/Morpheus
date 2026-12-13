import { openCanvasDocument } from './engine/open-document.js';
import { registerRevisionAuthors } from './engine/revisions.js';
import './styles/index.css';
import { el } from './ui/dom.js';
import { editorView } from './views/editor.js';
import { createDocx } from './engine/docx.js';
import { paragraph } from './engine/model.js';
import { parseLink } from './collab/protocol.js';
import { localGuest } from './views/collab.js';

/** The local harness uses no cloud SDK or account. All files stay in this tab. */
class LocalDocument extends EventTarget {
  constructor(name, blob) { super(); this.name = name; this.blob = blob; this.dirty = false; this.path = null; }
  attach(exporter) { this.exporter = exporter; }
  changed() { if (this.writes === false) return; this.dirty = true; this.dispatchEvent(new Event('status')); }
  discardEdits() { this.dirty = false; }
  /** A tab that joined a local shared document keeps no changes of its own to download. */
  setSaving(on) { this.writes = on; if (!on) this.dirty = false; }
  async flush() { return true; }
  destroy() {}
}

let current, request = 0;
const host = el('div.playground-editor');
const open = async (name, blob, { initial = false, collab = null } = {}) => {
  const token = ++request;
  // Opened once: the editor starts from this validated package and its measurements.
  let opened = null;
  const release = () => { for (const image of opened?.images.values() || []) image.close(); };
  try {
    // Reviewers' colors are set before the first layout, as the editor does (registerRevisionAuthors).
    if (blob) opened = await openCanvasDocument(blob, { beforeLayout: pkg => registerRevisionAuthors(pkg.paragraphs) });
  }
  catch (e) { document.getElementById('playground-error').textContent = e.message; return; }
  if (token !== request) { release(); return; }
  if (!initial && current?.doc.dirty && !window.confirm('Open another document? Download your current changes first if you want to keep them.')) { release(); return; }
  current?.destroy();
  const doc = new LocalDocument(name, blob);
  doc.opened = opened;
  if (collab) { doc.collab = collab; doc.setSaving(false); }
  current = editorView({
    doc, local: true,
    goHome: () => open('Untitled document', null), newDoc: () => open('Untitled document', null),
    importFile: file => open(file.name.replace(/\.docx$/i, ''), file),
  });
  host.replaceChildren(current.el);
  document.getElementById('playground-error').textContent = '';
  current.ready.catch(() => {});
};
function sample(long, initial = false) {
  const first = 'A small beginning. Click anywhere in this paragraph and start writing.';
  const second = 'Select words across these two paragraphs, apply bold, then undo. Download the DOCX and open it here again to check that your changes survived.';
  const ps = long ? [paragraph(first), paragraph(`${second} ${'Every page is another chance to make the editor a little better. '.repeat(60)}`)] : [paragraph(first), paragraph(second)];
  return open(long ? 'Across two pages' : 'Two paragraphs', createDocx(ps).export(), { initial });
}
document.getElementById('app').append(el('main.playground-shell', {},
  el('nav.playground-nav', { 'aria-label': 'Document actions' },
    el('strong', {}, 'Morpheus Documents'),
    el('button.btn', { onclick: () => open('Untitled document', null) }, 'New'),
    el('button.btn', { onclick: () => sample(false) }, 'Two paragraphs'),
    el('button.btn', { onclick: () => sample(true) }, 'Across pages'),
    el('a', { href: './credits.html' }, 'Credits'),
    el('a', { href: 'https://morpheus-cero.pages.dev/' }, 'Morpheus Home')),
  el('p', { id: 'playground-error', role: 'alert' }), host));
window.addEventListener('beforeunload', e => { if (current?.doc.dirty) { e.preventDefault(); e.returnValue = ''; } });
// A link from Share in another tab of this browser (#collab-local=…) joins that tab's document.
async function joinFromLink() {
  let link = null;
  try { link = parseLink(location.href); } catch (e) { document.getElementById('playground-error').textContent = e.message; }
  if (!link?.local) return false;
  try {
    const { joinRoom } = await import('./collab/live.js');
    const joined = await joinRoom(link, localGuest());
    await open(joined.name, new Blob([joined.base]), { initial: true, collab: { client: joined.client, link } });
    return true;
  } catch (e) { document.getElementById('playground-error').textContent = e.message; return false; }
}
joinFromLink().then(joined => { if (!joined) open('Untitled document', null, { initial: true }); });
