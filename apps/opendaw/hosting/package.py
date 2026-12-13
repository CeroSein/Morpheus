"""Package the Morpheus source offer and dependency notices next to the studio."""
import json
import os
import shutil
import tomllib
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "packages/app/studio/dist"
LEGAL = OUT / "legal"
LIMIT = 25 * 1024 * 1024


def notices(folder):
    for file in sorted(folder.iterdir()):
        if file.is_file() and file.name.lower().startswith(("license", "licence", "copying", "notice", "copyright", "thirdpartynotices")):
            yield file


def package():
    for name in ["index.html", "build-info.json", "_headers", "credits.html", "wasm-engine/wasm/engine.wasm"]:
        if not (OUT / name).is_file():
            raise SystemExit(f"Studio production build is missing {name}")
    LEGAL.mkdir(exist_ok=True)
    shutil.copyfile(ROOT / "LICENSE", LEGAL / "LICENSE.txt")
    # Pages negotiates compression. Standalone debug maps can exceed its asset limit.
    for file in OUT.rglob("*"):
        if file.is_file() and file.suffix in {".br", ".map"}:
            file.unlink()
    assets = OUT / "assets"
    for wasm in assets.glob("ort-wasm-simd-threaded.jsep-*.wasm"):
        binary = wasm.read_bytes()
        middle = (len(binary) + 1) // 2
        if middle > LIMIT:
            raise SystemExit("Inference runtime exceeds the two-part size budget")
        for index, data in enumerate((binary[:middle], binary[middle:]), 1):
            (assets / f"ort-jsep.part{index}").write_bytes(data)
        wasm.unlink()
    original = ROOT / "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.wasm"
    if b"".join((assets / f"ort-jsep.part{i}").read_bytes() for i in (1, 2)) != original.read_bytes():
        raise SystemExit("Packaged inference runtime does not match the pinned dependency")
    (OUT / "sponsors.json").write_text('{"fetchedAt":null,"totalCount":0,"sponsors":[]}')
    volumes = []
    paths = json.loads((ROOT / "hosting/files.json").read_text(encoding="utf-8"))
    archive = None
    try:
        for name in paths:
            file = ROOT / name
            if not archive or archive.fp.tell() >= 12 * 1024 * 1024:
                volumes.append(f"opendaw-source-{len(volumes) + 1}.zip")
                if archive:
                    archive.close()
                archive = ZipFile(LEGAL / volumes[-1], "w", ZIP_DEFLATED)
            archive.write(file, name)
    finally:
        if archive:
            archive.close()
    lock = json.loads((ROOT / "package-lock.json").read_text(encoding="utf-8"))
    with ZipFile(LEGAL / "third-party-notices.zip", "w", ZIP_DEFLATED) as archive:
        for path, meta in lock["packages"].items():
            folder = ROOT / path
            if not path or meta.get("link") or not (folder / "package.json").is_file():
                continue
            for f in notices(folder):
                archive.write(f, path + "/" + f.name)
        for f in (ROOT / "licenses").rglob("*"):
            if f.is_file():
                archive.write(f, "upstream/" + f.relative_to(ROOT / "licenses").as_posix())
        cargo = tomllib.loads((ROOT / "crates/Cargo.lock").read_text(encoding="utf-8"))
        cargo_home = Path(os.environ.get("CARGO_HOME", Path.home() / ".cargo"))
        for item in cargo["package"]:
            if not item.get("source", "").startswith("registry+"):
                continue
            name = item["name"] + "-" + item["version"]
            for folder in (cargo_home / "registry/src").glob("*/" + name):
                for f in notices(folder):
                    archive.write(f, "rust/" + name + "/" + f.name)
        archive.write(ROOT / "package-lock.json", "package-lock.json")
        archive.write(ROOT / "crates/Cargo.lock", "Cargo.lock")
        archive.write(ROOT / "UPSTREAM-README.md", "openDAW-credits.md")
    links = "".join(f'<li><a href="{v}">{v}</a></li>' for v in volumes)
    (LEGAL / "source.html").write_text(
        '<!doctype html><meta charset="utf-8"><title>openDAW source</title><main>'
        '<h1>Source for this Morpheus edition</h1><p>Extract all archives to one folder. '
        'Build instructions are in README.md. Dependencies are pinned in the lockfiles.</p>'
        '<ul>' + links + '</ul><p><a href="third-party-notices.zip">Third-party license texts and notices</a> · '
        '<a href="LICENSE.txt">AGPL</a> · <a href="/credits.html">Credits</a></p></main>', encoding="utf-8")
    files = [f for f in OUT.rglob("*") if f.is_file()]
    oversized = [f for f in files if f.stat().st_size > LIMIT]
    if oversized or len(files) > 20000:
        raise SystemExit(f"Pages limits exceeded: {len(files)} files, oversized: {oversized}")
    print(f"Packaged {len(files)} files; largest {max(f.stat().st_size for f in files):,} bytes.")


if __name__ == "__main__":
    package()
