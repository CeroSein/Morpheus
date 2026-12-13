# Morpheus Slides

Standalone edition of [Puter Presentation](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/presentation) by Puter Technologies Inc. and contributors. Upstream revision 43369a73bcbddb8baad7ca29d68956a9280e1e7b. [Original README](UPSTREAM-README.md) · [AGPL-3.0-only](LICENSE).

Morpheus changes dated December 13, 2026 adapt the editor for local PPTX import and download, remove the hosted SDK, account controls, AI entry points and analytics, and add public credits and corresponding source. Device recovery drafts use the upstream local library. Download a PPTX to keep a separate file.

## Cloudflare Pages

Select the Morpheus repository, branch main, root directory apps/puter-slides, framework preset None, build command npm run build, output dist and NODE_VERSION=24. Install development dependencies so the upstream postinstall applies its fflate patch. Reproduce the build with npm ci followed by npm run build on Node 24 with Python 3 and npm registry access.

Deploy the complete dist directory. The build includes the modified source archive, build instructions, locked runtime packages and [public credits](public/credits.html). [Upstream asset and library review](DEPENDENCY_REVIEW.md) · [Distributed notices](public/THIRD_PARTY_NOTICES.txt).
