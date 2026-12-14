# Puter 3D Studio for Morpheus

Use File → Open to select a scene from your device. Save As or Export writes the scene or model to a local file. The optional Python scripting runtime downloads on first use.

## Cloudflare Pages

Connect the Morpheus repository and create a separate Pages project with root directory `apps/puter-3d`, framework preset **None**, build command `npm run build`, output directory `dist`, and `NODE_VERSION=24`. Dependency installation uses the committed npm lockfile. The postbuild step uses Python 3 to include the matching source archive and dependency notices in the deployment.

## Credits and source

Based on [Puter 3D Studio](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/3d) by Puter Technologies Inc. and contributors, revision `43369a73bcbddb8baad7ca29d68956a9280e1e7b`. Modified by CeroSein for local editing on December 14, 2026. The Morpheus edition removes sign-in, the Puter SDK, cloud workflows, analytics and AI controls.

The editor retains its [AGPL-3.0-only license](LICENSE). Third-party components retain their own terms. The 3D editor uses Three.js and related rendering libraries, Rapier, xatlas, OpenType.js, Inter and JetBrains Mono. The upstream notices also document the optional Pyodide runtime. The hosted editor links to [credits](public/credits.html), including the exact deployed source, third-party notices and pinned package sources. See also the [original README](README.upstream.md).
