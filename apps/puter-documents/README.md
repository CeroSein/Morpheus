# Morpheus Documents

Standalone Puter Documents editor for the Morpheus app subdomain. Copyright © 2026 Puter Technologies Inc. [MIT license](LICENSE) · [Public credits](public/credits.html) · [Original project README](UPSTREAM-README.md).

Based on [HeyPuter/everything at 43369a7](https://github.com/HeyPuter/everything/tree/43369a73bcbddb8baad7ca29d68956a9280e1e7b/src/documents). Morpheus serves the upstream local playground as the root editor, starts with a blank document, retains the local sample generators and second-window editor, and adds navigation and credits. Edits stay in the tab until downloaded. The hosted entry does not load the Puter cloud SDK or require an account.

## Cloudflare Pages

Use a separate Pages project connected to the Morpheus repository. Set the root directory to `apps/puter-documents`, framework preset to None, build command to `npm run build`, output directory to `dist`, and `NODE_VERSION` to `24`. Pages installs the dependencies from the committed lockfile. The build runs the upstream license audit before creating the static site.

## Notices

Keep the contents of the public licenses, fonts, dictionaries and thesaurus folders with the site. The application uses the upstream MIT license; library notices, OpenType and Unicode terms, font-specific SIL OFL and Apache terms, the English spelling dictionary notices and Princeton WordNet terms are linked from Credits. The bundled app icons come from the pinned upstream project. Developer fixtures, cloud deployment worker and mock server are excluded from this distribution.
