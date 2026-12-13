# Morpheus PDF

Standalone edition of [Puter PDF Editor](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/pdf) by Puter Technologies Inc. and contributors, revision 43369a73bcbddb8baad7ca29d68956a9280e1e7b. The upstream package declares [AGPL-3.0-only](LICENSE). [Original README](UPSTREAM-README.md).

Morpheus changes dated December 13, 2026 remove the Puter SDK, account and cloud file actions, and analytics. Open or drop a device file. Save PDF downloads the edited document. The editor also supports local page operations, forms and English OCR.

## Cloudflare Pages

Use the Morpheus repository, branch main, root apps/puter-pdf, framework None, build command npm run build, output dist and NODE_VERSION=24. To reproduce, run npm ci and npm run build with Node 24 and Python 3. Publish all of dist. The build regenerates third-party notices, copies PDF.js and Tesseract assets, and packages the exact app source and build inputs as ZIPs. Install the locked dependencies to rebuild. No server credentials are required.

[Credits and source offer](public/credits.html) · [Third-party notices](public/THIRD_PARTY_NOTICES.txt) · [Upstream engine review](docs/ENGINE_AND_LICENSES.md). The upstream build also publishes the Liberation font license and source alongside the fonts.
