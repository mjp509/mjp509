#!/usr/bin/env python3
"""Deploy-time speed pass over the built site (runs after pages.py, on the copy that gets deployed):
- CSS is inlined into each page, so nothing blocks the first paint
- scripts get a ?v=<content hash> and defer, so browsers and CDNs can cache them for good
- the small data files are packed into one bundle the page preloads (one request instead of ~10)
- hovering an internal link prerenders it (Speculation Rules), so clicking feels instant
- a service worker keeps assets and data on the device for instant repeat visits
GitHub Pages can't set cache headers, so versioned URLs are what make long caching safe."""
import hashlib
import json
import re
from pathlib import Path

import vodlib

SITE = vodlib.ROOT / "site"
DATA = vodlib.DATA
NOT_BUNDLED = {"stats.json", "chess.json", "agas.json", "chatters.json", "avatars.json", "bundle.json"}  # big, and only one page needs each

SPECULATION = ('<script type="speculationrules">{"prerender":[{"where":{"and":[{"href_matches":"/*"},'
               '{"not":{"selector_matches":"[target=_blank], [download]"}}]},"eagerness":"moderate"}]}</script>')
REGISTER_SW = ("<script>if('serviceWorker'in navigator)addEventListener('load',function(){"
               "navigator.serviceWorker.register(new URL('sw.js',document.baseURI)).catch(function(){})})</script>")


def digest(data):
    return hashlib.sha1(data).hexdigest()[:10]


def bundle_data():
    files = sorted(f for f in DATA.glob("*.json") if f.name not in NOT_BUNDLED)
    out = {f.name: json.loads(f.read_text(encoding="utf-8")) for f in files}
    raw = json.dumps(out, separators=(",", ":"), ensure_ascii=False).encode()
    (DATA / "bundle.json").write_bytes(raw)
    return f"data/bundle.json?v={digest(raw)}"


def main():
    bundle = bundle_data()
    versions, css_cache = {}, {}

    def version(rel):
        if rel not in versions:
            f = SITE / rel
            versions[rel] = digest(f.read_bytes()) if f.exists() else ""
        return versions[rel]

    def css(rel):
        if rel not in css_cache:
            f = SITE / rel
            css_cache[rel] = f.read_text(encoding="utf-8").strip() if f.exists() else None
        return css_cache[rel]

    pages = [f for f in SITE.rglob("*.html") if "data" not in f.relative_to(SITE).parts]
    for page in pages:
        s = page.read_text(encoding="utf-8")
        is_404 = page.name == "404.html" and page.parent == SITE  # served at any path, so no relative URLs

        # Inline local stylesheets (in order) into one <style>
        styles = []
        def take_css(m):
            body = css(m.group(1).lstrip("/"))
            if body is None:
                return m.group(0)
            styles.append(body)
            return "<!--css-->"
        s = re.sub(r'[ \t]*<link rel="stylesheet" href="(?!https?:)([^"]+\.css)">\n?', take_css, s)
        if styles:
            s = s.replace("<!--css-->", "  <style>" + "\n".join(styles) + "</style>\n", 1).replace("<!--css-->", "")

        # Version and defer local scripts; defer external ones that would otherwise block (keeps execution order)
        def script(m):
            src, attrs = m.group(1), m.group(2) or ""
            if src.startswith(("http:", "https:", "//")):
                return m.group(0) if ("async" in attrs or "defer" in attrs) else f'<script src="{src}" defer></script>'
            v = version(src.lstrip("/"))
            return f'<script src="{src}{"?v=" + v if v else ""}" defer></script>'
        s = re.sub(r'<script src="([^"]+)"((?: (?:defer|async))*)></script>', script, s)

        head = ""
        if not is_404:
            head += f'  <link rel="preload" href="{bundle}" as="fetch" crossorigin data-bundle>\n'
        head += f"  {SPECULATION}\n"
        s = s.replace("</head>", head + "</head>", 1)
        if not is_404:
            s = s.replace("</body>", f"  {REGISTER_SW}\n</body>", 1)
        page.write_text(s, encoding="utf-8")

    # Service worker: its version changes whenever any asset or the data changes, which clears old caches
    stamp = digest(("".join(sorted(f"{k}{v}" for k, v in versions.items())) + bundle).encode())
    sw = (Path(__file__).parent / "sw_template.js").read_text(encoding="utf-8").replace("__VERSION__", stamp)
    (SITE / "sw.js").write_text(sw, encoding="utf-8")
    print(f"speed: {len(pages)} pages, {len(versions)} versioned scripts, data bundle {bundle}, sw {stamp}")


if __name__ == "__main__":
    main()
