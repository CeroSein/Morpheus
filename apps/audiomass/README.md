# AudioMass

AudioMass was created by **Pantelis Kalogiros**. Morpheus independently packages and hosts this edition. The deployable site is in `public/`, including the editor, codecs, fonts, examples, license and third-party notices.

## Preview locally

From this directory run `python -m http.server 5055 --bind 127.0.0.1 --directory public` and open <http://127.0.0.1:5055/>.

## Cloudflare Pages

Create a Pages project connected to the ecosystem repository. Use these settings for the AudioMass project.

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Root directory | `apps/audiomass` |
| Build command | `exit 0` |
| Build output directory | `public` |

After deployment, open **Custom domains** on this Pages project and add the chosen hostname, for example `audio.example.com`. Confirm the DNS record shown there. With external DNS, create a CNAME from that hostname to the assigned Pages hostname. Open the final HTTPS address and test import and export there.

[Cloudflare static hosting](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/) · [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)

## Upstream and local packaging

Based on Pantelis Kalogiros’s [AudioMass production snapshot](https://github.com/pkalogiros/AudioMass/tree/21f5ee1362a47be6f0dbe6e4969a15e43d21b044). The site serves the upstream unbundled entry point. Local packaging uses same-site icons and social metadata, links the license files from the About page, and omits upstream development servers and unused cached/bundled entry points. The mobile welcome text remains, with its illustration omitted. The audio editing and export scripts are the upstream copies. Keep both notice files with each deployment. On update, compare the source and notices at the new revision and repeat the local editing and export check.


## Credits and redistribution review

The original editor code is MIT. Bundled components have their own terms. The original [license](LICENSE), [third-party notices](THIRD_PARTY_NOTICES.md) and [upstream README](UPSTREAM-README.md) are retained. The [public credits](public/about.html#license), [full notices](public/licenses/) and [matching MP3 encoder source](public/licenses/lamejs-source.zip) ship inside the deployable folder.

| Distributed component | Attribution and review evidence |
|---|---|
| Waveform and regions | Katspaugh and contributors, [WaveSurfer 2.0.5](https://github.com/katspaugh/wavesurfer.js/tree/1b6bba1c5991f8070d213c5e53c62ef7fb11d4bb), BSD-3-Clause. |
| MP3 worker | Alex Zhukov and LAME/jump3r contributors. Compared the complete encoder prefix to [lamejs 1.1.0](https://github.com/zhuker/lamejs/tree/ecd90688b6c22606377be5288532dbe9865bccbe) with line endings normalized. Its package declares LGPL-3.0, and individual source files retain earlier license notices. The ZIP includes the matching modules, original license notice, build scripts, exact AudioMass suffix and an offline reassembly script. Replacing the standalone worker does not require rebuilding the editor. |
| FLAC and WebAssembly runtime | The binary identifies libFLAC 1.3.3. Includes [Xiph’s BSD license](https://github.com/xiph/flac/tree/f764434a39e8a8715d5871bb263189e5a7298280), the [JavaScript wrapper’s MIT license](https://github.com/mmig/libflac.js), libogg and runtime notices. |
| RNNoise | [Xiph.Org RNNoise](https://github.com/xiph/rnnoise/tree/cdf196b1e9de2f8ff1003328ebf9a4316477429d), BSD-3-Clause. Includes project and component notices. The exact RNNoise build revision and compiler version are unspecified by AudioMass. |
| LZ4 compression | [Raymond Hill’s lz4-wasm](https://github.com/gorhill/lz4-wasm/tree/8995cdef7b3adc4a4d2fc4fc86b84a86789ff858), BSD-2-Clause. |
| ID3 and MP4 metadata | Reader functions in `id3.js` match the structure and named routines in the [JavaScript ID3 Reader](https://github.com/aadsm/JavaScript-ID3-Reader/tree/3ef70f3e29dee2fa69e49e9738bc8fe42e88aa77). The distribution includes its authors, BSD notices and the MIT notice for the iTunes metadata reader. |
| WOFF, TTF, SVG and EOT icon font | All 16 named SVG glyphs match names and code points in [Keyamoon’s IcoMoon Free](https://github.com/Keyamoon/IcoMoon-Free/tree/d006795ede82361e1bac1ee76f215cf1dc51e4ca). The hosted subset uses the pack’s CC BY 4.0 option. |
| Demo recordings and icons | Twelve MP3s and both PNG site icons are generated locally under [CC0](public/licenses/cc0.txt). [Generator](generate-demo-assets.py). The upstream recordings, screenshots, demonstration video and phone illustration had no asset-specific redistribution terms identified and are excluded. The original project name identifies the upstream software. |

For updates, review the actual files at the new revision, including embedded and dynamically loaded dependencies. Refresh the source download, notices and public credits together. See the [Morpheus app intake pattern](../../README.md#adding-an-app).
