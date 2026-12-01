"""Assemble the custom frontend alongside the generated notes and tutorials."""
from pathlib import Path
from shutil import copy2

ROOT = Path(__file__).resolve().parents[1]
PAGES = (
    "index.html", "about.html", "blog.html", "notes.html", "chapter.html",
    "projects.html", "project.html", "tutorials.html", "tutorial.html",
)


def on_post_build(config):
    output = Path(config.site_dir)
    for name in PAGES:
        html = (ROOT / name).read_text(encoding="utf-8")
        # MkDocs has already copied docs/assets/ to the public assets/ URL.
        (output / name).write_text(html.replace("docs/assets/", "assets/"), encoding="utf-8")

    public_ui = output / "assets" / "ui"
    public_ui.mkdir(parents=True, exist_ok=True)
    for source in (ROOT / "assets" / "ui").iterdir():
        if source.suffix in {".css", ".js"}:
            copy2(source, public_ui / source.name)
    copy2(ROOT / "assets" / "site-icon.png", output / "assets" / "site-icon.png")
