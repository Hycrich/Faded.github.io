"""Render Markdown with the archive layout and preserve published entry URLs."""
import base64
import re
import shutil
from pathlib import Path

from mkdocs.exceptions import PluginError

SECTIONS = {
    "home": ("Home", "index.md"),
    "notes": ("Notes", "Notes/index.md"),
    "tutorials": ("Tutorials", "tutorials.md"),
    "projects": ("Projects", "projects.md"),
    "blog": ("Blog", "blog.md"),
    "about": ("About", "about.md"),
}
COMPONENT = re.compile(r"<!--\s*component:\s*([a-z][a-z0-9-]*)\s*-->")
COMPONENT_ASSETS = {
    "park": ("assets/park/visit.css?v=cup2", "assets/park/visit.js?v=park2-cards"),
    "concert-film": ("assets/concert/film.css?v=shared-switch", "assets/concert/film.js"),
    "intro": ("assets/introduction/intro.css?v=shared-switch",),
    "music-room": (
        "assets/music-room/flowers.css", "assets/music-room/concert.css?v=park2-cards",
        "assets/music-room/flowers.js", "assets/music-room/concert.js?v=park2-cards",
    ),
    "blog-river": ("assets/ui/blog.css", "assets/ui/blog.js"),
    "signal-button": ("assets/ui/about.css", "assets/ui/comments-config.js", "assets/ui/about.js"),
    "routes": (),
    "course-shelf": (),
    "tutorial-list": (),
    "project-grid": (),
}


def on_files(files, config):
    # Keep the original public filenames for the archive landing pages.
    for _, source in SECTIONS.values():
        file = files.get_file_from_path(source)
        if source != "index.md" and "/" not in source:
            file.dest_uri = file.url = source.removesuffix(".md") + ".html"
    return files


def on_env(env, config, files):
    sections = {key: (label, files.get_file_from_path(src).url) for key, (label, src) in SECTIONS.items()}
    groups = {"chapters": [], "tutorials": [], "projects": [], "blog": []}
    for file in files.documentation_pages():
        page = file.page
        if page is None:
            continue
        group = page.meta.get("collection")
        if group in groups:
            groups[group].append(page)
    for pages in groups.values():
        pages.sort(key=lambda page: (page.meta.get("order", 999), page.meta.get("chapter", 0), page.file.src_uri))

    env.globals.update(sections=sections, collections=groups)
    config.extra["archive_env"] = env
    aliases = {
        "notes.html": ("", {"": sections["notes"][1]}),
        "Homepage/index.html": ("", {"": "../"}),
        **{
            name + "/index.html": ("", {"": "../" + sections[name][1]})
            for name in ("tutorials", "blog", "about")
        },
        "tutorial.html": ("article", {page.meta["legacy"]: page.url for page in groups["tutorials"] if "legacy" in page.meta}),
        "project.html": ("project", {page.meta["legacy"]: page.url for page in groups["projects"] if "legacy" in page.meta}),
        "chapter.html": ("course", {
            f"{page.meta['course']}:{page.meta['chapter']:02}": page.url for page in groups["chapters"]
        }),
    }
    redirect = env.get_template("legacy.html")
    for path, (parameter, routes) in aliases.items():
        destination = Path(config.site_dir, path)
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(
            redirect.render(parameter=parameter, routes=routes, fallback=next(iter(routes.values()), "")),
            encoding="utf-8",
        )
    return env


def on_post_build(config):
    # Keep each Git blob small while serving a single seekable MP4.
    film = Path(config.site_dir, "assets/concert/sunward-v18.mp4")
    media = Path(__file__).resolve().parent.parent / "media"
    with film.open("wb") as output:
        for index in range(6):
            with (media / f"{film.name}.part{index:02d}").open("rb") as part:
                shutil.copyfileobj(part, output, length=1024 * 1024)

    # Browsers restrict fetch on file://. Only direct local previews load these scripts.
    root = Path(config.site_dir, "assets/park/walk")
    for name in ("arrival", "detail"):
        encoded = base64.b64encode((root / f"{name}.bin").read_bytes()).decode("ascii")
        (root / f"{name}.js").write_text(f'window.walkAssets.{name}="{encoded}";', encoding="ascii")


def on_page_context(context, page, config, nav):
    if page.meta.get("template") != "archive.html":
        return context

    env = config.extra["archive_env"]

    def render_component(match):
        name = match[1]
        if name not in COMPONENT_ASSETS:
            raise PluginError(f"{page.file.src_uri}: unknown component '{name}'")
        assets.update(dict.fromkeys(COMPONENT_ASSETS[name]))
        return env.get_template(f"components/{name}.html").render(context)

    assets = {}
    context["archive_content"] = COMPONENT.sub(render_component, page.content)
    context["component_styles"] = [asset for asset in assets if asset.partition("?")[0].endswith(".css")]
    context["component_scripts"] = [asset for asset in assets if not asset.partition("?")[0].endswith(".css")]
    return context
