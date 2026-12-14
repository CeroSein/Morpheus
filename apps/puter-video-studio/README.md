# Puter Video Studio for Morpheus

Use Import and edit for local footage. Projects autosave in browser storage when available. Download a project bundle from the project menu, then use Open project file to restore it. Export renders a video on the device. Available export formats depend on browser codecs. In temporary storage mode, download the bundle before closing the tab.

## Cloudflare Pages

Connect the Morpheus repository and create a separate Pages project with root directory `apps/puter-video-studio`, framework preset **None**, build command `npm run build`, output directory `dist`, and `NODE_VERSION=24`. Dependency installation uses the committed npm lockfile. The postbuild step uses Python 3 to include the matching source archive and dependency notices in the deployment.

## Credits and source

Based on [Puter Video Studio](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/video-studio) by Puter Technologies Inc. and contributors, revision `43369a73bcbddb8baad7ca29d68956a9280e1e7b`. Modified by CeroSein for local editing on December 14, 2026. The Morpheus edition removes sign-in, the Puter SDK, cloud workflows, analytics and AI controls.

The editor retains its [AGPL-3.0-only license](LICENSE). Third-party components retain their own terms. Video Studio uses Mediabunny (MPL-2.0), Lucide icons, Fontsource fonts and the upstream Rust audio kernels. MediaPipe models are excluded from this edition. See the package notices for individual font and icon terms. The hosted editor links to [credits](public/credits.html), including the exact deployed source, third-party notices and pinned package sources. See also the [original README](README.upstream.md).
