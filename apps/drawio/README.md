# Morpheus Diagrams

Local-device edition of [draw.io v32.8.3](https://github.com/jgraph/drawio/tree/9d42d1cbb3b3043971f8fbebf5b2e932db154897), commit 9d42d1cbb3b3043971f8fbebf5b2e932db154897, developed by draw.io Ltd and draw.io AG. Open an existing .drawio diagram with File → Open, or create a diagram and use File → Save As to keep an editable file on the device. The browser may use its native file picker or a download.

## Cloudflare Pages

Select the Morpheus repository and the main branch. Use root directory apps/drawio, framework None, leave the build command empty and set the output directory to public. All deployable assets are already in public. No environment variables or server are required.

## Distribution and licenses

[Editor license](LICENSE) · [Original README](UPSTREAM-README.md) · [Public credits and asset licenses](public/credits.html).

The release declares Apache-2.0 for the editor code. The img, shapes and stencils directories each carry separate asset terms concerning Atlassian products and their marketplace/plugin ecosystem. This is an independent static website. Upstream exempts end-user diagram exports from the asset restriction. Templates carry CC BY 4.0 in their own LICENSE. Attribution, links, license files and embedded third-party notices travel with this edition. Upstream describes the public repository as an evaluation edition and separately offers a paid production edition.

Morpheus modifications, December 13, 2026: branded wrapper and loading screen, enforced device storage, disabled service worker and cloud providers, same-origin network policy, local viewer and asset configuration, and a template catalog limited to local libraries. Vendor template drawings are unmodified. The optional libavoid orthogonal auto-layout binary, routing adapter and integration bundle are omitted. The stock editor's manual connectors and flowchart shapes remain. Installed diagram files may reference external assets; import those assets from the device for a self-contained diagram.
