"""Include this build's source and dependency notices in the deployed site."""
import html
import json
import shutil
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
credits = dist / "licenses"
credits.mkdir(exist_ok=True)
rows = []
lock = json.loads((root / "package-lock.json").read_text(encoding="utf-8"))
for location, package in sorted(lock["packages"].items()):
    if not location or package.get("dev"):
        continue
    installed = root / location
    if not installed.exists() and package.get("optional"):
        continue
    name = location.split("node_modules/")[-1]
    dest = credits / location.replace("node_modules/", "npm/")
    notices = []
    for file in sorted(installed.glob("*")):
        if file.is_file() and file.name.lower().startswith(("licen", "notice", "copying", "copyright", "ofl")):
            dest.mkdir(parents=True, exist_ok=True)
            shutil.copy2(file, dest / file.name)
            url = (dest / file.name).relative_to(dist).as_posix()
            notices.append(f'<a href="{html.escape(url)}">{html.escape(file.name)}</a>')
    source = html.escape(package["resolved"], quote=True)
    label = html.escape(f'{name} {package["version"]} ({package.get("license", "see source")})')
    rows.append(f'<li>{label} · <a href="{source}">Pinned package source</a> ' + " ".join(notices) + "</li>")
(dist / "dependencies.html").write_text('<!doctype html><meta charset="utf-8"><title>Third-party notices</title><h1>Third-party notices</h1><ul>' + "".join(rows) + "</ul>", encoding="utf-8")
with zipfile.ZipFile(dist / "source.zip", "w", zipfile.ZIP_DEFLATED) as archive:
    for entry in sorted(root.iterdir()):
        if entry.name in {"node_modules", "dist", ".git", ".wrangler", ".astro"} or entry.name.startswith(".env"):
            continue
        files = sorted(entry.rglob("*")) if entry.is_dir() else [entry]
        for file in files:
            if file.is_file():
                archive.write(file, file.relative_to(root))

