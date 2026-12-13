"""Publish the matching presentation source and upstream notices beside the Pages app."""
from pathlib import Path
from hashlib import sha512
from base64 import b64encode
from html import escape
from urllib.parse import urlsplit
from urllib.request import urlopen
from zipfile import ZipFile, ZIP_DEFLATED
import json
import shutil

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "dist"
LEGAL = OUT / "legal"
LEGAL.mkdir(exist_ok=True)
if not (OUT / "index.html").is_file():
    raise SystemExit("Build the presentation first.")

with ZipFile(LEGAL / "morpheus-slides-source.zip", "w", ZIP_DEFLATED) as archive:
    for name in ("LICENSE", "README.md", "UPSTREAM-README.md", ".gitignore", "index.html",
                 "DEPENDENCY_REVIEW.md", "package.json", "package-lock.json", "vite.config.js"):
        archive.write(ROOT / name, name)
    for folder in ("src", "public", "hosting", "dev", "lib", "patches", "scripts"):
        for file in sorted((ROOT / folder).rglob("*")):
            if file.is_file() and "__pycache__" not in file.parts:
                archive.write(file, file.relative_to(ROOT))

# Publish the exact npm distributions used by the runtime, including their own notices.
rows = []
packages = json.loads((ROOT / "package-lock.json").read_text(encoding="utf-8"))["packages"]
for location, package in packages.items():
    if not location or package.get("dev"):
        continue
    if urlsplit(package["resolved"]).hostname != "registry.npmjs.org":
        raise SystemExit("Review the new dependency source: " + location)
    with urlopen(package["resolved"], timeout=60) as response:
        data = response.read()
    checksum = "sha512-" + b64encode(sha512(data).digest()).decode("ascii")
    if checksum != package["integrity"]:
        raise SystemExit("Dependency integrity mismatch: " + location)
    name = location.split("node_modules/")[-1]
    filename = name.replace("/", "-") + "-" + package["version"] + ".tgz"
    (LEGAL / filename).write_bytes(data)
    rows.append(f'<li><a href="{escape(filename)}">{escape(name)} {escape(package["version"])}</a> ({escape(package.get("license", "see package license"))})</li>')

for notice in sorted((ROOT / "src/vendor").glob("*LICENSE.txt")):
    shutil.copyfile(notice, LEGAL / notice.name)
    rows.append(f'<li><a href="{notice.name}">{notice.name}</a></li>')
(LEGAL / "dependencies.html").write_text(
    '<!doctype html><meta charset="utf-8"><title>Presentation dependencies</title>'
    '<main><h1>Library sources and notices</h1><ul>' + "".join(rows) +
    '</ul><a href="../credits.html">Credits</a></main>', encoding="utf-8")
for file in OUT.rglob("*"):
    if file.is_file() and file.stat().st_size > 25 * 1024 * 1024:
        raise SystemExit("Pages asset exceeds 25 MiB: " + file.name)
