"""One-off converter: v10 static HTML pages -> Astro fragments.

Usage: python3 scripts/extract_fragments.py <path-to-site-folder> <path-to-src/fragments>

For every page it writes:
  <name>.html  body markup (without the trailing script tags, which Layout.astro adds)
  <name>.json  title, description, canonical path, og image, body attributes, extra scripts, JSON-LD
"""
import html
import json
import re
import sys
from pathlib import Path

PAGES = ["index", "medicare", "final-expense", "aca", "mortgage-protection", "iul",
         "packages", "aged-leads", "checkout"]

src = Path(sys.argv[1])
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)


def meta(doc, attr, name):
    m = re.search(r'<meta\s+%s="%s"\s+content="([^"]*)"' % (attr, re.escape(name)), doc)
    return html.unescape(m.group(1)) if m else ""


def clean_links(s):
    s = re.sub(r'(href|src|action)="(?:\./)?assets/', r'\1="/assets/', s)
    s = s.replace('action="send.php"', 'action="/api/send"')
    s = re.sub(r'href="(?:/)?index\.html(#[^"]*)?"', lambda m: 'href="/%s"' % (m.group(1) or ''), s)
    s = re.sub(r'href="/?([a-z\-]+)\.html(#[^"]*)?"', lambda m: 'href="/%s%s"' % (m.group(1), m.group(2) or ''), s)
    return s


for name in PAGES:
    doc = (src / f"{name}.html").read_text(encoding="utf-8")
    title = html.unescape(re.search(r"<title>(.*?)</title>", doc, re.S).group(1).strip())
    canon = re.search(r'<link rel="canonical" href="https://callnexai\.com([^"]*)"', doc).group(1) or "/"
    og_img = meta(doc, "property", "og:image").replace("https://callnexai.com", "")
    head = doc.split("</head>", 1)[0]
    jsonld = [json.loads(b) for b in re.findall(r'<script type="application/ld\+json">\s*(.*?)\s*</script>', head, re.S)]
    noindex = 'name="robots" content="noindex' in head
    body_tag = re.search(r"<body([^>]*)>", doc).group(1)
    attrs = dict(re.findall(r'([\w\-]+)="([^"]*)"', body_tag))
    body = doc.split(body_tag + ">", 1)[1].rsplit("</body>", 1)[0]
    # drop trailing importmap + script tags (Layout.astro renders them)
    idx = body.find('<script type="importmap">')
    tail = body[idx:]
    body = body[:idx].rstrip() + "\n"
    extra = [re.sub(r"^(?:\./)?assets/", "/assets/", s).split("?")[0]
             for s in re.findall(r'<script[^>]*src="([^"]+)"', tail)]
    extra = [s for s in extra if not s.endswith(("social.js", "scene.js", "main.js"))]
    data = {
        "title": title,
        "description": meta(doc, "name", "description"),
        "ogTitle": meta(doc, "property", "og:title") or title,
        "ogDescription": meta(doc, "property", "og:description") or meta(doc, "name", "description"),
        "path": canon,
        "ogImage": og_img or "/assets/img/og.png",
        "noindex": noindex,
        "bodyAttrs": attrs,
        "scripts": extra,
        "jsonld": jsonld,
    }
    (out / f"{name}.html").write_text(clean_links(body), encoding="utf-8")
    (out / f"{name}.json").write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(name, len(body), extra, noindex)
