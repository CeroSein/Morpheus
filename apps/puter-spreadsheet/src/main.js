import './styles/index.css';
import { Doc } from './lib/doc.js';
import { session } from './lib/session.js';
import { appOptions } from './lib/app-options.js';
import { installAppOptions } from './lib/apply-options.js';
import { initI18n } from './i18n/index.js';
import { editorView } from './views/editor.js';
import { templateById } from './core/templates.js';
import { fileProblem } from './core/filetypes.js';
import { toast } from './ui/toast.js';

let current;
let generation = 0;

function blank() {
  return Doc.blank({ excel: true, start: appOptions() });
}

function mount(doc) {
  generation++;
  current?.destroy();
  current = editorView({
    doc,
    newDoc: () => mount(blank()),
    goHome: () => location.assign('https://morpheus-cero.pages.dev/'),
    importFile: openFile,
    templateDoc: (id) => {
      const template = templateById(id);
      if (template) mount(id === 'blank' ? blank() : new Doc({ wb: template.build(), name: template.name }));
    },
  });
  document.body.dataset.view = 'editor';
  document.getElementById('app').replaceChildren(current.el);
}

async function openFile(file) {
  const request = ++generation;
  let doc;
  try {
    doc = await Doc.fromBrowserFile(file);
    if (request !== generation || !(await current.flush()) || request !== generation) {
      doc.destroy();
      return;
    }
    mount(doc);
  } catch (error) {
    if (request === generation) toast(fileProblem(error) || 'Could not open this workbook.', { icon: 'alert' });
  }
}

async function start() {
  await initI18n();
  await session.init();
  installAppOptions();
  mount(blank());
  window.addEventListener('dragover', event => {
    if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
  });
  window.addEventListener('drop', event => {
    const files = Array.from(event.dataTransfer?.files || []);
    if (!files.length) return;
    event.preventDefault();
    current.acceptDrop(files[0], { files, x: event.clientX, y: event.clientY });
  });
}
start().catch(error => {
  console.error(error);
  document.getElementById('app').textContent = 'The spreadsheet could not open. Reload to try again.';
});
