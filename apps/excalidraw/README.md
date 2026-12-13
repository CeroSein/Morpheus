# Morpheus Whiteboard

A standalone, account-free whiteboard using the official [Excalidraw editor](https://github.com/excalidraw/excalidraw/tree/v0.18.1), npm release 0.18.1, upstream commit a2ec2889babf7d2295469c6d90ebe77fae57df84. [Upstream package README](UPSTREAM-README.md) · [MIT license](LICENSE).

Morpheus hosts the editor and fonts, keeps the current board, images and personal library in this browser’s IndexedDB, and offers editable drawing files and PNG/SVG export. Download a drawing to keep a portable copy. Clearing site data removes the browser draft. Hosted Excalidraw+ accounts, trials, cloud sync and multiplayer services are outside this distribution.

## Cloudflare Pages

Connect the Morpheus repository, production branch main. Set the root to `apps/excalidraw`, framework preset None, build command `npm run build`, output `dist`, and `NODE_VERSION=24`. A fresh checkout builds with `npm ci` followed by the build command. Deploy the entire output, including fonts and legal files.

## Credits

Excalidraw and contributors retain the editor copyright. The editor is MIT licensed. React and other dependencies retain their individual notices. [Public credits](public/credits.html) links the exact editor license, font notices, and dependency notices generated during the production build. The distributed Arimo regular Latin font supplies the editor’s sans-serif export fallback in place of the upstream Liberation 1.05 binary. The original font metadata is retained in the distributed font files.
