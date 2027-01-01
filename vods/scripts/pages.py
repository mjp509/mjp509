#!/usr/bin/env python3
"""Generate site/v/<id>/index.html (watch page with link-preview tags) for each VOD. Run at deploy."""
import html
import json
import os
import re
import time

import vodlib

SITE = vodlib.ROOT / "site"

# The hand-written pages. Each gets the shared nav and footer below at build time.
PAGES = ("index.html", "vod.html", "game.html", "shinies.html", "osrs.html", "profile.html", "chess.html",
         "chess-stats.html", "aga.html", "stats.html", "privacy.html", "404.html")
NEEDS = {"shinies.html": "shinies.json", "osrs.html": "osrs.json", "chess-stats.html": "chess.json", "aga.html": "agas.json"}  # removed when that data isn't set up
# Link previews and the sitemap: page -> (title, description)
META = {"shinies.html": ("Shiny log · itsmotch", "Every PokeMMO shiny itsmotch has caught: encounters, method, route, nature and IVs, linked to the stream VOD."),
        "osrs.html": ("OSRS stats · itsmotch", "itsmotch's Old School RuneScape account: skills, boss kill counts, raids, clues, pets and collection log progress."),
        "chess.html": ("Opening Trainer · itsmotch", "Drill the Caro-Kann, the Staunton Gambit and the London System move by move: short lines, traps, speed rounds and daily streaks."),
        "chess-stats.html": ("Chess stats · itsmotch", "itsmotch on chess.com: ratings, rating history, recent games and how the Caro-Kann, Staunton Gambit and London System are scoring."),
        "aga.html": ("Wall of Aga · itsmotch", "1337 aga emotes from 7TV on a wall that never ends. Keep scrolling."),
        "privacy.html": ("Privacy · itsmotch VODs", "What itsmotch VODs collects (Google Analytics visit counts), what stays in your browser, credits and takedowns.")}
UNLISTED = {"privacy.html"}  # not in the sitemap
# Header nav: (link, icon, label)
NAV = [("./", "📺", "VODs"), ("shinies.html", "✨", "shinies"), ("osrs.html", "⚔️", "OSRS"), ("profile.html", "💬", "chatters"),
       ("chess.html", "♟️", "chess"), ("aga.html", '<img src="img/aga.webp" alt="">', "agas")]
TIPS = {"chess.html": "Chess opening trainer", "aga.html": "Wall of Aga"}  # tooltip when it isn't the label
ALSO = {"./": ("index.html", "vod.html", "game.html"), "chess.html": ("chess.html", "chess-stats.html")}  # nav item -> pages that highlight it
MUSIC = "♪ Music is removed from VODs for copyright reasons&nbsp;♪"
FOOT_NOTE = {"index.html": MUSIC, "game.html": MUSIC,
             "chess-stats.html": 'Stats from <a href="https://www.chess.com" target="_blank" rel="noopener">chess.com</a>, updated every 4 hours. Pieces: staunty by sadsnake1 (CC BY-NC-SA 4.0)',
             "osrs.html": 'Stats from <a href="https://templeosrs.com" target="_blank" rel="noopener">TempleOSRS</a>, updated every 4 hours. Images from the OSRS Wiki and RuneLite. Old School RuneScape belongs to Jagex, not affiliated',
             "shinies.html": 'Pokémon and its sprites belong to Nintendo, Creatures and GAME FREAK. Not affiliated with them or PokeMMO'}
FOOT = ('<a class="oss" href="https://github.com/mjp509/mjp509/tree/main/vods" target="_blank" rel="noopener" title="The source code for this site on GitHub">'
        '<span class="oss-f" aria-hidden="true">💐</span><span class="oss-t">take it, use it, just make it your own</span>'
        '<span class="oss-f oss-f2" aria-hidden="true">💐</span></a><br>{note}'
        '<a href="https://twitch.tv/itsmotch" target="_blank" rel="noopener">Follow on Twitch</a> · {home}<a href="privacy.html">Privacy</a><br>'
        '<span class="homage">heavily inspired by <a href="https://poke.gg/" target="_blank" rel="noopener">poke.gg</a> 💚 long live Bogg Dann</span>')


def rewrite(names, fn):
    """Run fn(name, html) -> html over each of these pages that exists."""
    for name in names:
        f = SITE / name
        if f.exists():
            f.write_text(fn(name, f.read_text(encoding="utf-8")), encoding="utf-8")


def chrome():
    """Fill in the shared header nav and footer (pages without a footer slot, like the watch page and the aga wall, get none)."""
    spotify = vodlib.cfg("spotify_url")
    home = vodlib.cfg("home_url")
    home = f'<a href="{html.escape(home, quote=True)}">{html.escape(home.split("//")[-1].strip("/"))}</a> · ' if home else ""

    def fill(name, s):
        nav = ""
        for href, icon, label in NAV:
            if (SITE / href).exists():
                on = ' class="on" aria-current="page"' if name in ALSO.get(href, (href,)) else ""
                tip = TIPS.get(href, label)
                nav += (f'<a href="{href}"{on} title="{tip}" aria-label="{tip}"><span class="ni" aria-hidden="true">{icon}</span>'
                        f'<span class="nt">{label}</span></a>')
        if spotify:
            nav += (f'<a href="{html.escape(spotify, quote=True)}" class="nav-spotify" target="_blank" rel="noopener" title="itsmotch on Spotify" '
                    'aria-label="Spotify"><span class="ni" aria-hidden="true">🎵</span><span class="nt">spotify</span></a>')
        note = FOOT_NOTE.get(name)
        foot = FOOT.format(note=note + "<br>" if note else "", home=home)
        s = re.sub(r'<nav class="site-nav">.*?</nav>', lambda m: f'<nav class="site-nav">{nav}</nav>', s, count=1, flags=re.S)
        return re.sub(r'<footer class="site-foot">.*?</footer>', lambda m: f'<footer class="site-foot">{foot}</footer>', s, count=1, flags=re.S)
    rewrite(PAGES, fill)


def fmt_dur(s):
    h, m = divmod(int(s) // 60, 60)
    return f"{h}h {m}m" if h else f"{m}m"


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "game"


def game_pages(vods, site):
    """site/game/<slug>/index.html for every game played, so each game has its own indexable page."""
    template = (SITE / "game.html").read_text(encoding="utf-8")
    games = {}
    for v in vods:
        for g in {v.get("game")} | {c.get("game") for c in v.get("chapters", [])}:
            if g:
                games.setdefault(g, []).append(v)
    e = lambda t: html.escape(str(t), quote=True)
    art = vodlib.load(vodlib.DATA / "games.json", {})
    for g, vs in games.items():
        url = f"{site}/game/{slug(g)}/" if site else ""
        img = art.get(g) or f"https://static-cdn.jtvnw.net/ttv-boxart/{g.replace(' ', '%20')}-285x380.jpg"
        hours = sum(v.get("duration", 0) for v in vs) / 3600
        desc = (f"Every {g} stream by itsmotch with full Twitch chat replay. {len(vs)} VOD{'s' if len(vs) != 1 else ''}, "
                f"{hours:.0f} hours" + (", plus the shiny log." if g == "PokeMMO" else "."))
        head = (f"<title>{e(g)} VODs · itsmotch</title>\n  <meta name=\"description\" content=\"{e(desc)}\">\n"
                f"  <meta property=\"og:title\" content=\"{e(g)} VODs · itsmotch\">\n  <meta property=\"og:description\" content=\"{e(desc)}\">"
                + f"\n  <meta property=\"og:type\" content=\"website\">\n  <meta property=\"og:image\" content=\"{e(img)}\">"
                + "\n  <meta name=\"twitter:card\" content=\"summary\">"
                + (f"\n  <link rel=\"canonical\" href=\"{e(url)}\">\n  <meta property=\"og:url\" content=\"{e(url)}\">" if url else ""))
        if url:
            ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": f"{g} VODs · itsmotch", "url": url, "description": desc,
                  "image": img, "about": {"@type": "VideoGame", "name": g},
                  "mainEntity": {"@type": "ItemList", "itemListElement": [
                      {"@type": "ListItem", "position": i + 1, "url": f"{site}/v/{v['id']}/", "name": v["title"]}
                      for i, v in enumerate(sorted(vs, key=lambda v: v.get("date", ""), reverse=True)[:30])]}}
            head += f'\n  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("</", "<\\/")}</script>'
        page = (template.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  <base href="../../">', 1)
                .replace("<title>Game VODs · itsmotch</title>", head, 1)
                .replace('  <meta name="robots" content="noindex">\n', "", 1)
                .replace('<h1 class="page-title" id="game-title"></h1>', f'<h1 class="page-title" id="game-title">{e(g)} VODs</h1>', 1)
                .replace("<body>", f'<body data-game="{e(g)}">', 1))
        out = SITE / "game" / slug(g)
        out.mkdir(parents=True, exist_ok=True)
        (out / "index.html").write_text(page, encoding="utf-8")
    return {g: max(v.get("date", "")[:10] for v in games[g]) for g in sorted(games, key=lambda g: -len(games[g]))}  # game -> last streamed


def fmt_time(s):
    h, rem = divmod(int(s), 3600)
    return f"{h}:{rem // 60:02d}:{rem % 60:02d}" if h else f"{rem // 60}:{rem % 60:02d}"


def fmt_date(iso):
    from datetime import datetime
    try:
        from zoneinfo import ZoneInfo  # streamer's local day
        return datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(ZoneInfo(vodlib.cfg("time_zone", default="UTC"))).strftime("%b %-d, %Y")
    except ValueError:
        return ""


def iso_duration(sec):
    h, rem = divmod(int(sec), 3600)
    return f"PT{h}H{rem // 60}M{rem % 60}S"


def meta(title, desc, image, page_title=None):
    e = lambda s: html.escape(s, quote=True)
    return (f'<title>{e(page_title or title)}</title>\n'
            f'  <meta name="description" content="{e(desc)}">\n'
            f'  <meta property="og:type" content="video.other">\n'
            f'  <meta property="og:site_name" content="itsmotch VODs">\n'
            f'  <meta property="og:title" content="{e(title)}">\n'
            f'  <meta property="og:description" content="{e(desc)}">\n'
            f'  <meta property="og:image" content="{e(image)}">\n'
            f'  <meta name="twitter:card" content="summary_large_image">\n'
            f'  <meta name="theme-color" content="#f47ee4">')


def round_favicon(url, path=None):
    try:
        import io
        import urllib.request
        from PIL import Image, ImageDraw
        if path:
            img = Image.open(path).convert("RGBA")
        else:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "vod-site"}), timeout=30) as r:
                img = Image.open(io.BytesIO(r.read())).convert("RGBA")
        size, big = 128, 512
        img = img.resize((big, big), Image.LANCZOS)
        mask = Image.new("L", (big, big), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, big - 1, big - 1), fill=255)
        img.putalpha(mask)
        img.resize((size, size), Image.LANCZOS).save(SITE / "favicon.png")
        return "favicon.png"
    except Exception as e:
        print(f"round favicon skipped: {e}")
        return url


def local_day(iso):
    from datetime import datetime
    try:
        from zoneinfo import ZoneInfo
        return datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(ZoneInfo(vodlib.cfg("time_zone", default="UTC"))).strftime("%Y-%m-%d")
    except ValueError:
        return ""


def compact(n):
    for div, unit in ((1e6, "M"), (1e3, "K")):
        if n >= div:
            x = n / div
            return (f"{x:.1f}".rstrip("0").rstrip(".") if x < 10 else f"{x:.0f}") + unit
    return str(n)


def prerender(vods):
    """Write the VOD lists, related VODs and shiny log into the HTML, so search engines see them without running the page's JS.
    The JS re-renders the same markup over them once it has loaded."""
    e = lambda t: html.escape(str(t), quote=True)
    recent = sorted(vods, key=lambda v: v.get("date", ""), reverse=True)
    views = lambda v: (v.get("yt_views") or 0) + (v.get("twitch_views") or 0)
    thumb = lambda v: (f'<img loading="lazy" src="https://i.ytimg.com/vi_webp/{e(v["youtube"])}/hqdefault.webp" decoding="async" alt=""\n'
                       """        onload="this.classList.add('loaded');this.parentNode.classList.remove('shimmer')" """
                       """onerror="if(!thumbFallback(this))this.parentNode.classList.remove('shimmer')">""")

    def card(v, meta):
        return (f'\n      <a class="card" href="v/{e(v["id"])}/">\n        <div class="thumb shimmer">{thumb(v)}\n'
                f'        <span class="badge">{fmt_time(v.get("duration", 0))}</span></div>\n'
                f'        <div class="info"><h3>{e(v["title"])}</h3><div class="meta">{" · ".join(e(x) for x in meta if x)}</div></div>\n      </a>')

    def fill(f, pairs):
        if not f.exists():
            return
        t = f.read_text(encoding="utf-8")
        for old, new in pairs:
            t = t.replace(old, new, 1)
        f.write_text(t, encoding="utf-8")

    n = len(vods)
    fill(SITE / "index.html", [('<div class="grid" id="grid"></div>', '<div class="grid" id="grid">' + "".join(
        card(v, [fmt_date(v.get("date", "")), f"{compact(views(v))} views" if views(v) else "", v.get("game", "")]) for v in recent[:12]) + "</div>"),
        ('<span class="count" id="count"></span>', f'<span class="count" id="count">{n} VOD{"" if n == 1 else "s"}</span>')])

    shinies = vodlib.load(vodlib.DATA / "shinies.json", {}).get("shinies", [])
    plays = lambda v, g: v.get("game") == g or any(c.get("game") == g for c in v.get("chapters", []))
    by_day = {local_day(v.get("date", "")): v for v in sorted(vods, key=lambda v: v.get("date", "")) if plays(v, "PokeMMO")}

    for g in {x for v in vods for x in [v.get("game")] + [c.get("game") for c in v.get("chapters", [])] if x}:
        vs = [v for v in recent if plays(v, g)]
        hours = sum(v.get("duration", 0) for v in vs) / 3600
        sub = f'{len(vs)} stream{"" if len(vs) == 1 else "s"} · {hours:.{1 if hours < 10 else 0}f} hours of {g} with chat replay'
        pairs = [('<div class="grid" id="grid"></div>', '<div class="grid" id="grid">' + "".join(card(v, [fmt_date(v.get("date", ""))]) for v in vs) + "</div>"),
                 ('<p class="hint" id="game-sub"></p>', f'<p class="hint" id="game-sub">{e(sub)}</p>')]
        if g == "PokeMMO" and shinies:
            mini = "".join(f'<a class="shiny mini" href="shinies.html" title="{e(x["name"])}{" “" + e(x["nick"]) + "”" if x.get("nick") else ""} · {x.get("enc") or 0:,} encounters">'
                           + (f'<img loading="lazy" src="{e(x["sprite"])}" alt="{e(x["name"])}">' if x.get("sprite") else "")
                           + f'<b>{e(x.get("species") or x["name"])}</b><small>{x.get("enc") or 0:,} enc</small></a>' for x in shinies[:12])
            pairs += [('<section class="panel-box" id="game-shinies" hidden>', '<section class="panel-box" id="game-shinies">'),
                      ('<div class="shiny-row" id="game-shiny-row"></div>', f'<div class="shiny-row" id="game-shiny-row">{mini}</div>')]
        fill(SITE / "game" / slug(g) / "index.html", pairs)

    caught = {}
    for x in shinies:
        if by_day.get(x.get("date")):
            caught.setdefault(by_day[x["date"]]["id"], []).append(x)
    for v in vods:
        others = [o for o in recent if o["id"] != v["id"]]
        pick = sorted(others, key=lambda o: not (v.get("game") and o.get("game") == v.get("game")))[:4]  # stable: same game first, newest first
        more = "".join(f'\n    <a class="more-card" href="v/{e(o["id"])}/">\n      <div class="thumb"><img loading="lazy" src="https://i.ytimg.com/vi_webp/{e(o["youtube"])}/mqdefault.webp" '
                       f"""decoding="async" alt="" onload="this.classList.add('loaded')" onerror="thumbFallback(this)"><span class="badge">{fmt_time(o.get("duration", 0))}</span></div>\n"""
                       f'      <div class="info"><h3>{e(o["title"])}</h3><div class="meta">{" · ".join(e(x) for x in [fmt_date(o.get("date", "")), o.get("game", "")] if x)}</div></div>\n    </a>'
                       for o in pick)
        pairs = [('<section class="more-vods" id="more-vods" hidden>', '<section class="more-vods" id="more-vods">'),
                 ('<div class="more-row" id="more-row"></div>', f'<div class="more-row" id="more-row">{more}</div>')] if pick else []
        got = caught.get(v["id"], [])
        if got:
            names = [f'{e(x.get("species") or x["name"])}' + (f' after {x["enc"]:,} encounters' if x.get("enc") else "") for x in got]
            line = (f' Shin{"y" if len(got) == 1 else "ies"} caught this stream: '
                    + (", ".join(names[:-1]) + " and " + names[-1] if len(names) > 1 else names[0])
                    + ' (<a href="shinies.html">shiny log</a>).')
            pairs.append(("Chat replays in sync with the video.</p>", "Chat replays in sync with the video." + line + "</p>"))
        fill(SITE / "v" / v["id"] / "index.html", pairs)

    if shinies:
        lab = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"]
        method = {"single": "Single", "horde": "Horde", "fishing": "Fishing", "egg": "Egg", "safari": "Safari", "fossil": "Fossil",
                  "gift": "Gift", "honey": "Honey", "headbutt": "Headbutt", "rocksmash": "Rock Smash"}

        def full(x):
            ivs = x.get("ivs") or []
            iv = ('<div class="ivs" title="IVs ' + "/".join(map(str, ivs)) + '">' + "".join(
                f'<span class="iv{" max" if n == 31 else ""}" title="{lab[i]} {n}"><i style="--h:{round(n / 31 * 100)}%"></i><b>{lab[i]}</b><small>{n}</small></span>'
                for i, n in enumerate(ivs)) + "</div>") if len(ivs) == 6 else ""
            tags = "".join(t for t in [x.get("fav") and '<span class="stag fav" title="Favourite">★</span>', x.get("alpha") and '<span class="stag">Alpha</span>',
                                       x.get("secret") and '<span class="stag">Secret</span>', x.get("charm") and '<span class="stag" title="Shiny charm">Charm</span>',
                                       x.get("status") and x["status"] != "owned" and f'<span class="stag">{e(x["status"])}</span>'] if t)
            v = by_day.get(x.get("date"))
            when = fmt_date(x["date"] + "T18:00:00Z") if x.get("date") else ""  # noon in Saskatchewan, so it's the same day
            enc = f"{x['enc']:,}" if x.get("enc") else "?"
            return (f'<div class="shiny">\n    <div class="sprite">' + (f'<img loading="lazy" src="{e(x["sprite"])}" alt="Shiny {e(x["name"])}">' if x.get("sprite") else "")
                    + (f'<div class="stags">{tags}</div>' if tags else "") + '</div>\n    <div class="sinfo">\n'
                    + f'      <h3>{e(x["name"])}</h3>' + (f'<div class="nick">“{e(x["nick"])}”</div>' if x.get("nick") else "")
                    + f'\n      <div class="enc"><b>{enc}</b> encounters · {e(method.get(x.get("method"), x.get("method") or "unknown"))}</div>'
                    + f'\n      <div class="smeta">{e(x.get("loc") or "")}{" · " + e(x["nature"]) if x.get("nature") else ""}</div>'
                    + f'\n      <div class="smeta">{when}{" · " + e(x["ball"]) if x.get("ball") else ""}</div>\n      {iv}'
                    + '\n      <div class="slinks">' + (f'<a href="v/{e(v["id"])}/">▷ Watch the stream</a>' if v else "")
                    + (f'<a href="{e(x["yt"])}" target="_blank" rel="noopener">Reaction ↗</a>' if x.get("yt") else "") + "</div>\n    </div></div>")
        rows = sorted(shinies, key=lambda x: -(x.get("ts") or 0))
        fill(SITE / "shinies.html", [('<div class="shiny-grid" id="shiny-grid"></div>', '<div class="shiny-grid" id="shiny-grid">' + "".join(map(full, rows)) + "</div>"),
                                    ('<span class="count" id="scount"></span>', f'<span class="count" id="scount">{len(rows)} shin{"y" if len(rows) == 1 else "ies"}</span>'),
                                    ('<p class="hint" id="shiny-sub">Every shiny caught in PokeMMO.</p>',
                                     f'<p class="hint" id="shiny-sub">Every shiny caught in PokeMMO. {len(rows)} and counting.</p>')])


# EU, UK and Switzerland: analytics without cookies. Ads storage off everywhere
CONSENT = ("gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});"
           "gtag('consent','default',{analytics_storage:'denied',region:['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']});")


def add_tracking():
    """Google Analytics (repo variable GA_ID) and Search Console verification (GSC_VERIFY), when set."""
    ga = os.environ.get("GA_ID", "").strip()
    gsc = os.environ.get("GSC_VERIFY", "").strip()
    gsc = re.sub(r'.*content="([^"]+)".*', r"\1", gsc)  # accept the whole <meta> tag too
    head = ""
    # The tag loads once the page has finished loading (and only once a prerendered page is actually opened),
    # so analytics never slows the first paint or counts hover-prerenders as visits
    src = (f"https://www.googletagmanager.com/gtm.js?id={ga}" if re.fullmatch(r"GTM-[A-Z0-9]{4,16}", ga)
           else f"https://www.googletagmanager.com/gtag/js?id={ga}" if re.fullmatch(r"G-[A-Z0-9]{4,16}", ga) else "")
    if src:
        # gtag.js wants js + config; Tag Manager wants its gtm.js start event, or its Page View triggers never fire
        boot = f"gtag('js',new Date());gtag('config','{ga}');" if ga.startswith("G-") else "dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});"
        head += ("  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}"
                 f"{CONSENT}{boot}"
                 "(function(){function go(){var s=document.createElement('script');s.async=true;"
                 f"s.src='{src}';document.head.appendChild(s)}}"
                 "function idle(){'requestIdleCallback'in window?requestIdleCallback(go,{timeout:2500}):setTimeout(go,1200)}"
                 "function start(){document.readyState==='complete'?idle():addEventListener('load',idle,{once:true})}"
                 "document.prerendering?document.addEventListener('prerenderingchange',start,{once:true}):start()})();</script>\n")
    if ga and not src:
        print(f"GA_ID '{ga}' doesn't look like a G-XXXXXXX or GTM-XXXXXXX ID; skipped")
    if re.fullmatch(r"[A-Za-z0-9_-]{20,100}", gsc):
        head += f'  <meta name="google-site-verification" content="{gsc}">\n'
    elif gsc:
        print("GSC_VERIFY doesn't look like a Search Console token; skipped")
    if not head:
        return
    pages = ([SITE / n for n in PAGES]
             + [f for d in ("v", "game", "chess") for f in (SITE / d).glob("*/index.html")])
    for f in pages:
        if f.exists():
            s = f.read_text(encoding="utf-8")
            if "googletagmanager" not in s and "google-site-verification" not in s:
                f.write_text(s.replace("<head>\n", "<head>\n" + head, 1) if "<head>\n" in s else s.replace("</head>", head + "</head>", 1), encoding="utf-8")


def rebrand(channel):
    """The pages say "itsmotch" as a placeholder; swap in the channel from config.json (no-op for itsmotch)."""
    if not channel or channel.lower() == "itsmotch":
        return
    files = [f for ext in ("*.html", "*.js", "*.css", "*.xml", "*.txt") for f in SITE.rglob(ext) if "data" not in f.relative_to(SITE).parts]
    for f in files:
        s = f.read_text(encoding="utf-8")
        if "itsmotch" in s:
            f.write_text(s.replace("itsmotch", channel), encoding="utf-8")


def drop_unused():
    """No shiny log / OSRS data (not set in config.json): remove those pages and every link to them."""
    for page, data in NEEDS.items():
        if (vodlib.DATA / data).exists():
            continue
        (SITE / page).unlink(missing_ok=True)
        link = re.compile(r'<a [^>]*?href="[./]*' + re.escape(page) + r'"[^>]*>.*?</a>')
        for f in SITE.rglob("*.html"):
            s = f.read_text(encoding="utf-8")
            if page in s:
                f.write_text(link.sub("", s), encoding="utf-8")


def aga_count():
    """The wall's "1337 agas" becomes however many data/agas.json has now."""
    n = len(vodlib.load(vodlib.DATA / "agas.json", {}).get("agas", []))
    if n:
        META["aga.html"] = tuple(t.replace("1337", str(n)) for t in META["aga.html"])
        rewrite(["aga.html"], lambda _, s: s.replace("1337 aga", f"{n} aga"))


def lowercase():
    """Lowercase everything but abbreviations: lower.js runs on every page, titles and link previews are done here."""
    js = SITE / "lower.js"
    if not js.exists():
        return
    script = "  <script>" + js.read_text(encoding="utf-8").split("\n", 1)[1].strip() + "</script>\n"
    js.unlink()
    san = re.compile(r"(\d+\.+|\.\.\.)?(O-O(-O)?|[KQRBN][a-h1-8]?x?[a-h][1-8](=[QRBN])?|[a-h](x[a-h])?[1-8]=[QRBN])[+#!?]*\.?")

    def word(m):
        w = m.group(0)
        c = re.sub(r"[\W_]", "", w)
        keep = any(a.isupper() and b.isupper() for a, b in zip(c, c[1:])) or (c == c.upper() and c not in ("A", "I")) or san.fullmatch(w)
        return w if keep else w.lower()
    low = lambda m: m.group(1) + re.sub(r"[\w.'’+#=-]+", word, m.group(2)) + m.group(3)
    tags = (re.compile(r"(<title>)([^<]*)(</title>)"),
            re.compile(r'(<meta (?:name="description"|property="og:(?:title|description)") content=")([^"]*)(")'))
    for f in SITE.rglob("*.html"):
        if "data" in f.relative_to(SITE).parts:
            continue
        s = f.read_text(encoding="utf-8")
        for t in tags:
            s = t.sub(low, s)
        f.write_text(s.replace("</head>", script + "</head>", 1), encoding="utf-8")


def page_meta(site, image):
    """Canonical link and link-preview tags for the hand-written pages that are in the sitemap."""
    if not site:
        return
    e = lambda t: html.escape(str(t), quote=True)

    def tags(name, s):
        if 'rel="canonical"' in s:
            return s
        title, desc = META[name]
        url = f"{site}/{name}"
        t = (f'\n  <link rel="canonical" href="{e(url)}">\n  <meta property="og:type" content="website">'
             f'\n  <meta property="og:url" content="{e(url)}">\n  <meta property="og:title" content="{e(title)}">'
             f'\n  <meta property="og:description" content="{e(desc)}">\n  <meta property="og:image" content="{e(image)}">'
             f'\n  <meta name="twitter:card" content="summary">')
        if '<meta name="description"' not in s:
            t = f'\n  <meta name="description" content="{e(desc)}">' + t
        return s.replace("</title>", "</title>" + t, 1)
    rewrite(META, tags)


def chess_pages(site):
    """site/chess/<id>/index.html for each trainer opening, with its lines in the HTML, so each one can be found on its own."""
    import subprocess
    try:
        out = subprocess.run(["node", "-e", 'global.window={};require("./chess-lines.js");console.log(JSON.stringify(window.CHESS_REP))'],
                             cwd=SITE, capture_output=True, text=True, check=True).stdout
        reps = json.loads(out)
    except (OSError, subprocess.CalledProcessError, ValueError) as err:
        print(f"chess pages skipped: {err}")
        return []
    e = lambda t: html.escape(str(t), quote=True)
    side = lambda r: "White" if r["side"] == "w" else "Black"
    tabs = lambda cur: "".join(
        f'<a href="chess/{r["id"]}/" role="tab" data-r="{r["id"]}" aria-selected="{str(r is cur).lower()}"{' class="on"' if r is cur else ""}>'
        f'<i class="cx-av {r["side"]}k"></i><span><b>{e(r["name"])}</b><small>{side(r)} · {len(r["lines"])} lines</small></span></a>' for r in reps)
    tpl = (SITE / "chess.html").read_text(encoding="utf-8")
    (SITE / "chess.html").write_text(tpl.replace('<div class="cx-reps" id="reps" role="tablist" aria-label="Opening"></div>',
                                                 f'<div class="cx-reps" id="reps" role="tablist" aria-label="Opening">{tabs(None)}</div>', 1), encoding="utf-8")
    for r in reps:
        n, traps = len(r["lines"]), sum(1 for l in r["lines"] if l.get("trap"))
        title = f'{r["name"]} trainer · free, move by move · itsmotch'
        desc = (f'Learn the {r["name"]} as {side(r)}: {n} short lines and {traps} traps, every move checked with Stockfish. '
                'Play them with a coach, then drill them from memory.')
        url = f"{site}/chess/{r['id']}/" if site else ""
        lines, ch = "", None
        for l in r["lines"]:
            if l["ch"] != ch:
                ch = l["ch"]
                lines += (f'<li class="cx-ch"><button type="button" data-ch="{e(ch)}" aria-pressed="false"><span>{e(ch)}</span>'
                          f'<small>0/{sum(1 for x in r["lines"] if x["ch"] == ch)}</small></button></li>')
            lines += (f'<li><button type="button" data-l="{e(l["id"])}">'
                      + ('<span class="cx-trap" title="Trap: they slip up, you win stuff">🪤</span>' if l.get("trap") else "") + f'{e(l["name"])}</button></li>')
        head = (f'<title>{e(title)}</title>\n  <meta name="description" content="{e(desc)}">'
                + (f'\n  <link rel="canonical" href="{e(url)}">\n  <meta property="og:url" content="{e(url)}">' if url else "")
                + f'\n  <meta property="og:type" content="website">\n  <meta property="og:title" content="{e(title)}">'
                + f'\n  <meta property="og:description" content="{e(desc)}">\n  <meta name="twitter:card" content="summary">')
        page = (tpl.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  <base href="../../">', 1)
                .replace("<title>Opening Trainer · itsmotch</title>", head, 1)
                .replace(f'<meta name="description" content="{e(META["chess.html"][1])}">\n', "", 1)
                .replace('<h1 class="cx-title">Opening Trainer ', f'<h1 class="cx-title">{e(r["name"])} Trainer ', 1)
                .replace('<div class="cx-reps" id="reps" role="tablist" aria-label="Opening"></div>',
                         f'<div class="cx-reps" id="reps" role="tablist" aria-label="Opening">{tabs(r)}</div>', 1)
                .replace('<p class="cx-blurb" id="rep-blurb"></p>', f'<p class="cx-blurb" id="rep-blurb">{e(r["blurb"])}</p>', 1)
                .replace('<ol class="cx-rules" id="rules" aria-label="Big rules"></ol>', '<ol class="cx-rules" id="rules" aria-label="Big rules">'
                         + "".join(f'<li><i aria-hidden="true">{i}</i><span>{e(t)}</span></li>' for i, t in r.get("rules", [])) + "</ol>", 1)
                .replace('<ul id="lines"></ul>', f'<ul id="lines">{lines}</ul>', 1)
                .replace('<body class="chess-page">', f'<body class="chess-page" data-rep="{e(r["id"])}">', 1))
        out = SITE / "chess" / r["id"]
        out.mkdir(parents=True, exist_ok=True)
        (out / "index.html").write_text(page, encoding="utf-8")
    return [r["id"] for r in reps]


def own_avatar():
    return next((f"img/{n}" for n in ("avatar.gif", "avatar.webp", "avatar.png") if (SITE / "img" / n).exists()), None)


def bake_site_avatar():
    """Use the site's own avatar (site/img/avatar.gif, else avatar.webp) for the header logo instead of the Twitch picture."""
    pick = own_avatar()
    if not pick:
        return
    tag = '<img class="avatar" id="avatar" alt="">'
    rewrite(PAGES, lambda name, s: s.replace(tag, f'<img class="avatar" id="avatar" alt="itsmotch" src="{pick}" data-fixed>', 1))


def bake_avatar(avatar, path=None):
    fav = round_favicon(avatar, path)
    rewrite(PAGES, lambda name, s: s.replace('id="favicon" href="https://unavatar.io/twitch/itsmotch"', f'id="favicon" href="{fav}"')
            .replace("https://unavatar.io/twitch/itsmotch", avatar))


def main():
    drop_unused()  # first, so nothing below links to a page that's gone
    chrome()
    aga_count()
    # Settings the pages read in the browser (live status, Spotify via Discord)
    vodlib.save(vodlib.DATA / "site.json", {"channel": vodlib.cfg("channel", "TWITCH_CHANNEL", "itsmotch").lower(),
                                           "discord_id": vodlib.cfg("discord_id")})
    channel = vodlib.load(vodlib.DATA / "channel.json", {})
    site = (os.environ.get("SITE_URL", "") or vodlib.cfg("site_url")).rstrip("/")
    if site.startswith("http://"):  # Pages reports http even with Enforce HTTPS on
        site = "https://" + site[len("http://"):]
    own = own_avatar()  # the site's own picture wins over the Twitch one for the favicon and link previews too
    if own and site:
        channel["avatar"] = f"{site}/{own}"
    if channel.get("avatar"):
        bake_avatar(channel["avatar"], SITE / own if own else None)
    bake_site_avatar()
    openings = chess_pages(site)  # before page_meta, so each opening gets its own canonical and preview tags
    page_meta(site, channel.get("avatar") or "")
    template = (SITE / "vod.html").read_text(encoding="utf-8")
    vods = vodlib.load(vodlib.VODS, [])
    moments = vodlib.load(vodlib.DATA / "moments.json", None) or vodlib.load(vodlib.DATA / "stats.json", {}).get("moments", {})
    e = lambda t: html.escape(str(t), quote=True)
    person = {"@type": "Person", "name": "itsmotch", "url": "https://www.twitch.tv/itsmotch", "sameAs": vodlib.cfg("links") or None}
    person = {k: x for k, x in person.items() if x}
    for v in vods:
        game, date, dur = v.get("game", ""), fmt_date(v.get("date", "")), fmt_dur(v.get("duration", 0))
        off = v.get("offset", 0) or 0
        msgs = v.get("messages", 0)
        desc = (f"itsmotch {game + ' ' if game else ''}stream{' from ' + date if date else ''} ({dur}). "
                f"Watch the full Twitch VOD with chat replay" + (f" and all {msgs:,} chat messages." if msgs else "."))
        summary = (f"itsmotch streamed {game or 'live'} for {dur}{' on ' + date if date else ''}"
                   + (f", with {msgs:,} chat messages" if msgs else "") + ". Chat replays in sync with the video.")
        thumb = f"https://i.ytimg.com/vi/{v['youtube']}/hqdefault.jpg"
        url = f"{site}/v/{v['id']}/" if site else ""
        views = (v.get("yt_views") or 0) + (v.get("twitch_views") or 0)
        ld = {"@context": "https://schema.org", "@type": "VideoObject", "name": v["title"], "description": desc,
              "thumbnailUrl": [thumb, f"https://i.ytimg.com/vi/{v['youtube']}/mqdefault.jpg"],
              "uploadDate": v.get("date", ""), "duration": iso_duration(v.get("duration", 0)),
              "embedUrl": f"https://www.youtube.com/embed/{v['youtube']}", "inLanguage": "en",
              "author": person, "creator": person, "genre": game or None,
              "interactionStatistic": {"@type": "InteractionCounter", "interactionType": {"@type": "WatchAction"}, "userInteractionCount": views}}
        if url:
            ld["url"] = url
            clips = [(c["t"], c["game"]) for c in v.get("chapters", []) if len(v.get("chapters", [])) > 1]
            clips += [(m["t"], "Chat moment" + (f": {', '.join(m['words'][:3])}" if m.get("words") else ""))
                      for m in sorted(moments.get(v["id"], []), key=lambda m: -m.get("x", 0))[:6]]
            parts = []
            for t, name in sorted(clips):
                start = max(0, int(t - off))
                parts.append({"@type": "Clip", "name": name, "startOffset": start, "url": f"{url}?t={start}"})
            for i, c in enumerate(parts):
                c["endOffset"] = parts[i + 1]["startOffset"] if i + 1 < len(parts) else int(v.get("duration", 0) - off)
            parts = [c for c in parts if c["endOffset"] > c["startOffset"]]
            if parts:
                ld["hasPart"] = parts
        ld = {k: x for k, x in ld.items() if x is not None}
        crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "itsmotch VODs", "item": f"{site}/"},
            {"@type": "ListItem", "position": 2, "name": v["title"], "item": url}]} if url else None
        jsonld = lambda o: f'\n  <script type="application/ld+json">{json.dumps(o, ensure_ascii=False).replace("</", "<\\/")}</script>'
        extra = ((f'\n  <link rel="canonical" href="{e(url)}">\n  <meta property="og:url" content="{e(url)}">' if url else "")
                 + f'\n  <meta property="og:image:width" content="480">\n  <meta property="og:image:height" content="360">'
                 + (f'\n  <meta property="video:duration" content="{int(v.get("duration", 0))}">'
                    f'\n  <meta property="video:release_date" content="{e(v.get("date", ""))}">')
                 + jsonld(ld) + (jsonld(crumbs) if crumbs else ""))
        page_title = " · ".join(x for x in [v["title"], f"{game} VOD" if game else "VOD", "itsmotch"] if x)
        meta_line = " · ".join(x for x in [date, game, fmt_time(v.get("duration", 0))] if x)
        page = (template
                .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n  <base href="../../">', 1)
                .replace("<title>itsmotch VODs</title>", meta(v["title"], desc, thumb, page_title) + extra, 1)
                .replace('<meta name="robots" content="noindex">', "", 1)
                .replace('<h1 id="title"></h1>', f'<h1 id="title">{e(v["title"])}</h1>', 1)
                .replace('<div class="meta" id="meta"></div>', f'<div class="meta" id="meta">{e(meta_line)}</div>', 1)
                .replace('<p class="summary" id="summary"></p>', f'<p class="summary" id="summary">{e(summary)}</p>', 1)
                .replace("<body>", f'<body data-vod="{e(v["id"])}">', 1))
        page = page.replace('<meta name="description" content="Every itsmotch stream, with chat replay.">', "", 1)
        out = SITE / "v" / v["id"]
        out.mkdir(parents=True, exist_ok=True)
        (out / "index.html").write_text(page, encoding="utf-8")

    games = game_pages(vods, site)
    prerender(vods)
    if site:
        mod = lambda d: f"<lastmod>{d}</lastmod>" if d else ""

        def entry(v):
            x = html.escape
            dur, day, date = int(v.get("duration", 0)), v.get("date", "")[:10], v.get("date", "")
            about = " ".join(w for w in ["itsmotch", v.get("game", ""), "stream with Twitch chat replay"] if w)
            video = (f"<video:thumbnail_loc>https://i.ytimg.com/vi/{v['youtube']}/hqdefault.jpg</video:thumbnail_loc>"
                     f"<video:title>{x(v['title'].strip())}</video:title><video:description>{x(about)}</video:description>"
                     f"<video:player_loc>https://www.youtube.com/embed/{v['youtube']}</video:player_loc>"
                     + (f"<video:duration>{min(dur, 28800)}</video:duration>" if dur else "")
                     + (f"<video:publication_date>{date}</video:publication_date>" if date else ""))
            return f"  <url><loc>{x(site + '/v/' + v['id'] + '/')}</loc>{mod(day)}\n    <video:video>{video}</video:video></url>\n"
        osrs = vodlib.load(vodlib.DATA / "osrs.json", {})
        chess = vodlib.load(vodlib.DATA / "chess.json", {})
        shinies = vodlib.load(vodlib.DATA / "shinies.json", {}).get("shinies", [])
        last = {"shinies.html": max((x.get("date", "") for x in shinies), default=""),
                "osrs.html": time.strftime("%Y-%m-%d", time.gmtime(osrs["updated"])) if osrs.get("updated") else "",
                "chess-stats.html": time.strftime("%Y-%m-%d", time.gmtime(chess["recent"][0]["t"])) if chess.get("recent") else ""}
        pages = [p for p in META if p not in UNLISTED and (SITE / p).exists()]
        (SITE / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n'
            f"  <url><loc>{site}/</loc>{mod(vods[0].get('date', '')[:10] if vods else '')}</url>\n"
            + "".join(f"  <url><loc>{site}/{p}</loc>{mod(last.get(p))}</url>\n" for p in pages)
            + "".join(f"  <url><loc>{html.escape(site + '/game/' + slug(g) + '/')}</loc>{mod(d)}</url>\n" for g, d in games.items())
            + "".join(f"  <url><loc>{site}/chess/{o}/</loc></url>\n" for o in openings)
            + "".join(entry(v) for v in vods) + "</urlset>\n", encoding="utf-8")
        (SITE / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {site}/sitemap.xml\n", encoding="utf-8")

    if channel.get("avatar"):
        idx = SITE / "index.html"
        s = idx.read_text(encoding="utf-8")
        e = lambda t: html.escape(t, quote=True)
        desc = vodlib.cfg("tagline", default="Every itsmotch stream with chat replay")  # Discord card text (og:description)
        seo = vodlib.cfg("seo_description", default="Watch every itsmotch Twitch stream with full chat replay.")
        s = s.replace('<meta name="description" content="Every itsmotch stream, with chat replay.">',
                      f'<meta name="description" content="{e(seo)}">\n'
                      f'  <meta property="og:type" content="website">\n'
                      f'  <meta property="og:title" content="itsmotch">\n'
                      f'  <meta property="og:description" content="{e(desc)}">\n'
                      f'  <meta property="og:image" content="{e(channel["avatar"])}">\n'
                      f'  <meta name="twitter:card" content="summary_large_image">', 1)
        if site:
            ld = [{"@context": "https://schema.org", "@type": "WebSite", "name": "itsmotch VODs", "url": f"{site}/",
                   "about": {**person, "image": channel["avatar"]}},
                  {"@context": "https://schema.org", "@type": "ItemList", "itemListElement": [
                      {"@type": "ListItem", "position": i + 1, "url": f"{site}/v/{v['id']}/", "name": v["title"]}
                      for i, v in enumerate(vods[:30])]}]
            s = s.replace("  <link rel=\"stylesheet\" href=\"style.css\">",
                          f'  <link rel="canonical" href="{site}/">\n'
                          f'  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("</", "<\\/")}</script>\n'
                          '  <link rel="stylesheet" href="style.css">', 1)
        idx.write_text(s, encoding="utf-8")
    add_tracking()
    lowercase()
    rebrand(vodlib.cfg("channel", "TWITCH_CHANNEL", "itsmotch"))
    print(f"pages: {len(vods)} VOD pages")


if __name__ == "__main__":
    main()
