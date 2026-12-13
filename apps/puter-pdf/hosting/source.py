"""Publish independently extractable source archives under the Pages asset limit."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from contextlib import ExitStack

root = Path(__file__).resolve().parents[1]
legal = root / "dist/legal"
files = [root / n for n in ("index.html", "vite.config.js", "package.json", "package-lock.json",
                            ".gitignore", "LICENSE", "README.md", "UPSTREAM-README.md")]
for folder in ("src", "scripts", "public", "vendor", "docs", "hosting"):
    files.extend(sorted(p for p in (root / folder).rglob("*") if p.is_file() and "__pycache__" not in p.parts))
links = []
with ExitStack() as stack:
    archive = None
    size = 0
    for path in files:
        length = path.stat().st_size
        if archive is None or size + length > 16 * 1024 * 1024:
            if archive:
                archive.close()
            name = f"morpheus-pdf-source-{len(links) + 1}.zip"
            archive = stack.enter_context(ZipFile(legal / name, "w", ZIP_DEFLATED))
            links.append(f'<li><a download href="{name}">Source part {len(links) + 1}</a></li>')
            size = 0
        archive.write(path, path.relative_to(root))
        size += length
(legal / "source.html").write_text('<!doctype html><html lang="en"><meta charset="utf-8"><title>Morpheus PDF source</title><main><h1>Morpheus PDF source</h1><p>Download all parts and extract them into one folder. The README includes build instructions.</p><ol>' + "".join(links) + '</ol><a href="../credits.html">Credits</a></main></html>', encoding="utf-8")
for asset in (root / "dist").rglob("*"):
    if asset.is_file() and asset.stat().st_size > 25 * 1024 * 1024:
        raise SystemExit("Pages asset exceeds 25 MiB: " + str(asset))
