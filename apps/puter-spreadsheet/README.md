# Morpheus Sheets

A local-file edition of [Puter Spreadsheet](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/spreadsheet) by Puter Technologies Inc. and contributors, revision 43369a73bcbddb8baad7ca29d68956a9280e1e7b. [Original README](UPSTREAM-README.md) · [AGPL-3.0-only](LICENSE).

Morpheus changes, December 13, 2026: start a blank workbook in the original ribbon interface, open device files, download XLSX on Save, and offer credits and corresponding source. The local entry runs without the Puter SDK, sign-in or AI assistant. Download the edited workbook to keep a file. The browser chooses the download location.

## Cloudflare Pages

Connect the Morpheus repository to a separate Pages project. Use root directory `apps/puter-spreadsheet`, preset None, Node 24, build command `npm run build`, and output directory `dist`. To reproduce the release in a fresh checkout, install the lockfile with `npm ci`, then run the same build command with Node 24 and Python 3 available as python3. The build uses the npm registry for the exact locked runtime distributions.

The packaging step publishes the matching modified source, library distributions, font notices and AGPL text on the same host. These are linked from the editor's Credits & source control. Deploy the entire output directory. The Morpheus repo can remain private.
