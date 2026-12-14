# Morpheus

**Live site · [https://morpheus-cero.pages.dev/](https://morpheus-cero.pages.dev/)**

Morpheus is a collection of free, open-source tools you can use in your browser. We bring small utilities and full web apps together on one searchable site. You can look up a tool by the job you need to do, even if you've never heard of the project that makes it. There's no sign-in, subscription, or software to install.

We built Morpheus for everyday jobs like resizing a picture or trimming a few seconds off a recording. Finding the right site, figuring out whether it's free, and remembering where you found it can take longer than the edit. Here you can open a tool, work on a file from your device, and download the result. The collection also includes editors for longer projects, like putting together a presentation or mapping out a flowchart.

If you come back often, you can name your own workspace, pin the tools you reach for, and find them again through recent activity. There's room for notes and a to-do list, too. Your workspace is saved in this browser on your device, so it's there the next time you visit.

## Licensing

The [MIT License](LICENSE) applies to original Morpheus code owned by CeroSein.

Each imported app keeps its upstream license, including when distributed here with Morpheus modifications. Bundled libraries, fonts, icons, stencils, and templates retain their own licenses and copyright notices. The credits table below links to the applicable terms for each app.

## Morpheus tools and credits

Morpheus brings browser tools together and maintains their hosting integrations. Each app retains its upstream authorship and applicable licenses.

| Tool | Created by | Morpheus distribution |
|---|---|---|
| [AudioMass](https://github.com/pkalogiros/AudioMass) | Pantelis Kalogiros and upstream contributors | [Packaging, local changes and licenses](apps/audiomass/README.md) · [Public credits and source downloads](apps/audiomass/public/about.html#license) |
| [Open Jellykit](https://github.com/OpenJellyKit/openjellykit) | Open Jellykit contributors | [Morpheus redistribution notes](tools/openjellykit-main/MORPHEUS-CREDITS.md) · [Original MIT license](tools/openjellykit-main/LICENSE) |
| [openDAW](https://github.com/andremichelle/openDAW) | André Michelle and openDAW contributors | [Morpheus packaging and licenses](apps/opendaw/README.md) · [Public credits](apps/opendaw/packages/app/studio/public/credits.html) |
| [Puter Documents](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/documents) | Puter Technologies Inc. and contributors | [Morpheus packaging](apps/puter-documents/README.md) · [Public credits and licenses](apps/puter-documents/public/credits.html) |
| [Puter Spreadsheet](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/spreadsheet) | Puter Technologies Inc. and contributors | [Morpheus Sheets packaging](apps/puter-spreadsheet/README.md) · [Credits and source offer](apps/puter-spreadsheet/public/credits.html) |
| [Puter Presentation](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/presentation) | Puter Technologies Inc. and contributors | [Morpheus Slides packaging](apps/puter-slides/README.md) · [Credits and source](apps/puter-slides/public/credits.html) |
| [Puter PDF Editor](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/pdf) | Puter Technologies Inc. and contributors | [Morpheus PDF packaging](apps/puter-pdf/README.md) · [Credits and source](apps/puter-pdf/public/credits.html) |
| [Puter 3D Studio](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/3d) | Puter Technologies Inc. and contributors | [Morpheus packaging](apps/puter-3d/README.md) · [AGPL license](apps/puter-3d/LICENSE) · [Credits and source](apps/puter-3d/public/credits.html) |
| [Puter Video Studio](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/video-studio) | Puter Technologies Inc. and contributors | [Morpheus packaging](apps/puter-video-studio/README.md) · [AGPL license](apps/puter-video-studio/LICENSE) · [Credits and source](apps/puter-video-studio/public/credits.html) |
| [Excalidraw](https://github.com/excalidraw/excalidraw) | Excalidraw and contributors | [Morpheus Whiteboard packaging](apps/excalidraw/README.md) · [Editor and font credits](apps/excalidraw/public/credits.html) |
| [draw.io](https://github.com/jgraph/drawio/tree/9d42d1cbb3b3043971f8fbebf5b2e932db154897) | draw.io Ltd, draw.io AG and third-party contributors | [Morpheus Diagrams packaging](apps/drawio/README.md) · [Credits and asset licenses](apps/drawio/public/credits.html) |

## Adding an app

1. Record the upstream project, authors, exact version or commit, hosting name and local changes in the app README. Keep the original README and license notices alongside it.
2. Inventory the files the browser receives, including codecs, compiled binaries, fonts, logos, samples, screenshots and videos. Record the source, license and required credits for each group. Replace or omit material with unclear redistribution rights.
3. Ship license texts, notices and any required corresponding source or build instructions on the app’s own public host. Link them from its About or Credits page, including when the project repository is private.
4. Add one credit row here. Before publishing or updating, check that the deployable folder includes the documented assets and the public notice and source links resolve.
