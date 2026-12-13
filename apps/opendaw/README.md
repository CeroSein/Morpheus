# openDAW for Morpheus

Independent desktop-browser studio by André Michelle and openDAW contributors. Source baseline [69f4d2e](https://github.com/andremichelle/openDAW/tree/69f4d2ee0d1a1071ccc4ad047c81d6b37b897a0a), studio package 0.5.2. [Upstream README](UPSTREAM-README.md) and [AGPL-3.0-or-later](LICENSE).

## Building the Pages site

Use Node 24, npm, Bash, Python 3.11 or newer and Rust via rustup. From this folder run:

    npm ci
    bash hosting/build.sh

The publish directory is `packages/app/studio/dist`. For Git-integrated Pages use `apps/opendaw` as the root, None for the preset and `bash hosting/build.sh` as the command. The build machine must have rustup. When using a local build, upload only the completed publish directory as a separate Pages project. The studio requires HTTPS and the isolation headers included in `_headers`. Test the studio on desktop. Upstream offers a landing screen on phones.

## Distribution

The studio About page links to `/credits.html` and `/legal/source.html`. Morpheus publishes the app source snapshot and build instructions alongside each build. Restore all source ZIP volumes into the same directory to rebuild. Keep the original license and copyright notices. Dependency versions are recorded in the npm and Cargo lockfiles.

Morpheus changes dated December 13, 2026 include Pages headers, public source and credit links, host identification, removal of the upstream visitor-counter call, text links for sample partners, a licensed Open Sans font replacement, and packaging only the CC0 Tubular Classics bank. The original sample libraries, optional cloud plugin catalog, models and external FFmpeg engine are not copied to this site. Optional online features and authentication callbacks can depend on upstream services and their allowed origins.

The studio uses CTAGDRC, Matchering, Signalsmith Stretch, Neural Amp Modeler and browser libraries with their own notices. See [credits](packages/app/studio/public/credits.html) and the generated notices in the release. Ordinary WAV mixdown uses the local engine. Upstream users discussed render ranges in [issue 434](https://github.com/andremichelle/openDAW/issues/434); no manual song export was performed for this packaging review.

Cloudflare packaging also omits debug maps and Brotli sidecars, and splits the optional ONNX inference runtime into two assets. The inference worker reassembles them before use. The studio footer links directly to the source. Upstream error reporting and optional network services retain their upstream behavior.
