#!/usr/bin/env python3
"""Save chat for new Twitch VODs, then publish once the matching YouTube upload exists."""
import json
import os
import re
import subprocess
import tempfile
import urllib.parse
from datetime import datetime, timedelta, timezone
from pathlib import Path

import vodlib

CHANNEL = vodlib.cfg("channel", "TWITCH_CHANNEL", "itsmotch").lower()
TDL = os.environ.get("TDL", "TwitchDownloaderCLI")


def twitch():
    cid, secret = os.environ["TWITCH_CLIENT_ID"].strip(), os.environ["TWITCH_CLIENT_SECRET"].strip()
    q = urllib.parse.urlencode({"client_id": cid, "client_secret": secret, "grant_type": "client_credentials"})
    token = vodlib.get_json(f"https://id.twitch.tv/oauth2/token?{q}", data=b"")["access_token"]
    h = {"Client-ID": cid, "Authorization": f"Bearer {token}"}

    def helix(path, full=False):
        r = vodlib.get_json(f"https://api.twitch.tv/helix/{path}", h)
        return r if full else r["data"]
    return helix


def norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())


def save_clips(helix, uid):
    since = (datetime.now(timezone.utc) - timedelta(days=30)).strftime("%Y-%m-%dT%H:%M:%SZ")
    clips, period = helix(f"clips?broadcaster_id={uid}&first=20&started_at={since}"), "month"
    if len(clips) < 4:
        clips, period = helix(f"clips?broadcaster_id={uid}&first=20"), "all"
    keep = ["id", "url", "title", "view_count", "created_at", "thumbnail_url", "duration", "creator_name"]
    clips = sorted(clips, key=lambda c: -c.get("view_count", 0))[:12]
    vodlib.save(vodlib.DATA / "clips.json", {"period": period, "clips": [{k: c.get(k) for k in keep} for c in clips]})


def shinyboard_api(token):
    """Your shinies from shinyboard's API, with a personal key that can read shinies (secret SHINYBOARD_TOKEN)."""
    api, h = "https://shinyboard.net/api/v1", {"Authorization": f"Bearer {token}", "Accept": "application/json"}
    rows, page, last = [], 1, 1
    while page <= last:
        d = vodlib.get_json(f"{api}/me/shinies?per_page=100&page={page}", h)
        rows += d["data"]
        page, last = page + 1, d["pagination"]["last_page"]
    old = vodlib.load(vodlib.DATA / "shinies.json", {}).get("shinies", [])
    sprites = {s["pid"]: s["sprite"].replace("-f.gif", ".gif") for s in old if s.get("pid") and s.get("sprite")}
    out = []
    for s in rows:
        pid = s["pokemon_id"]
        if pid not in sprites:
            sprites[pid] = vodlib.get_json(f"{api}/pokemon/{pid}").get("sprite_url") or ""
        female = (s.get("variant") or "").lower() == "female"
        caught = s.get("date_caught") or ""
        day, when = caught[:10], caught and datetime.fromisoformat(caught.replace("Z", "+00:00"))
        out.append({
            "name": s["pokemon"] + (" (Female)" if female else ""), "species": s["pokemon"], "nick": s.get("nickname") or "",
            "sprite": sprites[pid].replace(".gif", "-f.gif") if female and sprites[pid] else sprites[pid],
            "date": day, "ts": int((when if when.tzinfo else when.replace(tzinfo=timezone.utc)).timestamp()) if when else 0,
            "enc": s.get("encounter_count") or 0, "method": s.get("encounter_method") or "", "loc": s.get("location") or "",
            "ivs": [int(n) for n in s["ivs"].split("/")] if s.get("ivs") else [], "nature": s.get("nature") or "",
            "alpha": bool(s.get("is_alpha")), "secret": bool(s.get("secret_shiny")), "fav": False,
            "yt": s.get("reaction_youtube_url") or "", "ball": s.get("pokeball") or "", "charm": bool(s.get("shiny_charm_used")),
            "status": s.get("status") or "", "pid": pid,
        })
    return out


def save_shinies():
    """Shiny log from shinyboard.net: the API when SHINYBOARD_TOKEN is set, else the public profile page."""
    user = vodlib.cfg("shinyboard_user", "SHINYBOARD_USER")
    if not user:
        (vodlib.DATA / "shinies.json").unlink(missing_ok=True)
        return
    import html as htmllib
    import urllib.request
    url = f"https://shinyboard.net/users/{urllib.parse.quote(user)}?tab=showcase"
    token = os.environ.get("SHINYBOARD_TOKEN", "").strip()
    if token:
        try:
            keep = sorted(shinyboard_api(token), key=lambda s: -s["ts"])
            vodlib.save(vodlib.DATA / "shinies.json", {"user": user, "url": url, "shinies": keep})
            print(f"Shinies: {len(keep)} from the shinyboard API")
            return
        except Exception as e:
            print(f"::warning::shinyboard API failed, reading the profile page instead: {e}")
    try:
        req = urllib.request.Request(url,
                                     headers={"User-Agent": "Mozilla/5.0 (vod-site shiny log)"})
        with urllib.request.urlopen(req, timeout=30) as r:
            page = r.read().decode("utf-8", "replace")
        m = re.search(r'<script type="application/json" id="sb-showcase-data">(.*?)</script>', page, re.S)
        raw = json.loads(m.group(1)) if m else []
    except Exception as e:
        print(f"::warning::Couldn't read shinyboard: {e}")
        return
    keep = []
    for s in raw:
        sprite = (s.get("sprite") or {}).get("src", "")
        keep.append({
            "name": htmllib.unescape(s.get("pokemonDisplayName") or s.get("pokemonName") or "?"),
            "species": htmllib.unescape(s.get("pokemonSpeciesName") or ""),
            "nick": htmllib.unescape(s.get("nickname") or ""),
            "sprite": sprite if sprite.startswith("https://shinyboard.net/") else "",
            "date": s.get("caughtAt") or "", "ts": s.get("timestamp") or 0,
            "enc": s.get("encounterCount") or 0, "method": s.get("method") or "",
            "loc": htmllib.unescape(s.get("location") or ""), "ivs": s.get("ivSpread") or [],
            "nature": s.get("natureName") or "", "alpha": bool(s.get("isAlpha")), "secret": bool(s.get("isSecret")),
            "fav": bool(s.get("isFavourite")), "yt": s.get("reactionYoutubeUrl") or "",
        })
    keep.sort(key=lambda s: -(s["ts"] or 0))
    vodlib.save(vodlib.DATA / "shinies.json", {"user": user, "url": url, "shinies": keep})
    print(f"Shinies: {len(keep)} from shinyboard")


def save_osrs():
    try:
        import osrs
        osrs.build()
    except Exception as e:
        print(f"::warning::OSRS overview skipped: {e}")


def save_chess():
    try:
        import chesscom
        chesscom.build()
    except Exception as e:
        print(f"::warning::chess.com stats skipped: {e}")


def save_agas():
    try:
        import agas
        agas.update()
    except Exception as e:
        print(f"::warning::new agas skipped: {e}")


def save_weekly():
    """Usual stream days from config.json, shown when the Twitch schedule is empty."""
    from zoneinfo import ZoneInfo
    s = vodlib.cfg("schedule") or {}
    path = vodlib.DATA / "weekly.json"
    if not isinstance(s, dict) or not s.get("days"):
        path.unlink(missing_ok=True)
        return
    off = datetime.now(ZoneInfo(vodlib.cfg("time_zone", default="UTC"))).utcoffset().total_seconds() / 3600
    vodlib.save(path, {**s, "utc_offset": int(off) if off == int(off) else off})


def reset_data(old):
    """The channel in config.json changed (e.g. a fresh copy of this repo): drop the old channel's VODs, chat and stats."""
    print(f"Channel changed from {old}: clearing the old channel's data")
    for f in [vodlib.VODS, vodlib.PENDING, vodlib.ROOT / "uploads.json", *(vodlib.DATA / "chat").glob("*.json"),
              *vodlib.DATA.glob("*.json"), *(vodlib.ROOT / "insights").glob("*.json")]:
        f.unlink(missing_ok=True)


def save_schedule(helix, uid):
    """Upcoming streams from the channel's Twitch schedule, for the homepage."""
    try:
        r = helix(f"schedule?broadcaster_id={uid}&first=14", full=True)["data"]
    except RuntimeError as e:  # 404 when no schedule is set up on Twitch
        print(f"Schedule: none on Twitch ({str(e)[:80]})")
        r = {}
    segs = [{"start": s["start_time"], "end": s.get("end_time"), "title": s.get("title") or "",
             "game": (s.get("category") or {}).get("name", ""), "canceled": bool(s.get("canceled_until"))}
            for s in r.get("segments") or []]
    vac = r.get("vacation") or None
    vodlib.save(vodlib.DATA / "schedule.json", {"segments": segs, "vacation": vac and {"start": vac["start_time"], "end": vac["end_time"]}})
    print(f"Schedule: {len(segs)} upcoming")


def save_boxart(helix):
    """Box art for every game in saved streams, for the Most played games row."""
    names = sorted({c["game"] for v in vodlib.load(vodlib.VODS, []) + vodlib.load(vodlib.PENDING, [])
                    for c in v.get("chapters", []) if c.get("game")} | {v["game"] for v in vodlib.load(vodlib.VODS, []) if v.get("game")})
    art = {}
    for i in range(0, len(names), 100):
        q = "&".join("name=" + urllib.parse.quote(n) for n in names[i:i + 100])
        for g in helix(f"games?{q}"):
            art[g["name"]] = g["box_art_url"].replace("{width}x{height}", "285x380")
    if art:
        vodlib.save(vodlib.DATA / "games.json", art)


def save_avatars(helix):
    """Twitch profile pictures for everyone who has chatted (data/avatars.json, login -> image URL)."""
    path = vodlib.DATA / "avatars.json"
    known = vodlib.load(path, {})
    names = set()
    for f in (vodlib.DATA / "chat").glob("*.json"):
        for m in json.loads(f.read_text(encoding="utf-8")):
            n = str(m[1]).lower()
            if re.fullmatch(r"[a-z0-9_]{1,25}", n):  # display name == login; others can't be looked up by name
                names.add(n)
    names = sorted(names)
    try:
        for i in range(0, len(names), 100):
            for u in helix("users?" + "&".join("login=" + n for n in names[i:i + 100])):
                if u.get("profile_image_url"):
                    known[u["login"]] = u["profile_image_url"]
    except RuntimeError as e:
        print(f"::warning::Couldn't fetch chatter avatars: {e}")
    vodlib.save(path, known)
    print(f"Avatars: {len(known)} chatters")


def save_new_chats():
    helix = twitch()
    user = helix(f"users?login={CHANNEL}")[0]
    old = vodlib.load(vodlib.DATA / "channel.json", {})
    if old.get("id") and old["id"] != user["id"]:
        reset_data(old.get("name"))
    vodlib.save(vodlib.DATA / "channel.json", {"id": user["id"], "name": user.get("display_name", CHANNEL), "avatar": user.get("profile_image_url", "")})
    save_clips(helix, user["id"])
    live = helix(f"streams?user_id={user['id']}")
    live_since = live[0]["started_at"] if live else None
    known = {v["id"] for v in vodlib.load(vodlib.VODS, [])} | {p["id"] for p in vodlib.load(vodlib.PENDING, [])}
    stv = None

    save_boxart(helix)
    save_schedule(helix, user["id"])
    videos = helix(f"videos?user_id={user['id']}&type=archive&first=20")
    tv = {v["id"]: v.get("view_count", 0) for v in videos}
    for path in (vodlib.VODS, vodlib.PENDING):
        items = vodlib.load(path, [])
        for it in items:
            it["twitch_views"] = tv.get(it["id"], it.get("twitch_views", 0))
        if items:
            vodlib.save(path, items)

    for v in reversed(videos):
        if v["id"] in known or (live_since and v["created_at"] >= live_since):
            continue
        print(f"Saving chat for {v['id']}: {v['title']}")
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "chat.json"
            subprocess.run([TDL, "chatdownload", "--id", v["id"], "-o", str(out)], check=True, env=vodlib.tool_env())
            raw = json.loads(out.read_text(encoding="utf-8"))
        raw.setdefault("streamer", {}).setdefault("id", user["id"])
        raw.setdefault("video", {}).setdefault("title", v["title"])
        raw["video"].setdefault("created_at", v["created_at"])
        if stv is None:
            stv = vodlib.seventv_emotes(user["id"])
        entry = vodlib.convert(raw, stv)
        entry["twitch_views"] = v.get("view_count", 0)
        pending = vodlib.load(vodlib.PENDING, [])
        pending.append(entry)
        vodlib.save(vodlib.PENDING, pending)
    save_avatars(helix)


def iso_seconds(d):
    m = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", d or "")
    if not m:
        return 0
    days, h, mi, sec = (int(x or 0) for x in m.groups())
    return days * 86400 + h * 3600 + mi * 60 + sec


def youtube_uploads():
    """Recent uploads with title, publish time, length and privacy. Uses OAuth (sees unlisted) if set up."""
    env = lambda k: os.environ.get(k, "").strip()
    api = "https://www.googleapis.com/youtube/v3"
    headers = None
    if env("YT_REFRESH_TOKEN"):
        try:
            body = urllib.parse.urlencode({"client_id": env("YT_CLIENT_ID"), "client_secret": env("YT_CLIENT_SECRET"),
                                           "refresh_token": env("YT_REFRESH_TOKEN"), "grant_type": "refresh_token"}).encode()
            token = vodlib.get_json("https://oauth2.googleapis.com/token", data=body)["access_token"]
            headers, auth = {"Authorization": f"Bearer {token}"}, ""
            chans = vodlib.get_json(f"{api}/channels?part=snippet,contentDetails&mine=true", headers).get("items", [])
            if not chans:
                raise RuntimeError("signed-in Google account has no YouTube channel")
            uploads = chans[0]["contentDetails"]["relatedPlaylists"]["uploads"]
            print(f"YouTube sign-in OK: channel '{chans[0]['snippet']['title']}'")
        except RuntimeError as e:
            if not (env("YOUTUBE_API_KEY") and env("YOUTUBE_CHANNEL_ID")):
                raise
            print(f"::warning::YouTube sign-in failed, using public uploads only (unlisted ones won't be found): {e}")
            headers = None
    if headers is None:
        m = re.search(r"UC[A-Za-z0-9_-]{22}", env("YOUTUBE_CHANNEL_ID"))
        if not m:
            raise RuntimeError("YOUTUBE_CHANNEL_ID should be the ID starting with UC (youtube.com/account_advanced)")
        headers, auth = {}, f"&key={env('YOUTUBE_API_KEY')}"
        uploads = "UU" + m.group(0)[2:]
    items = vodlib.get_json(f"{api}/playlistItems?part=contentDetails&maxResults=50&playlistId={uploads}{auth}",
                            headers).get("items", [])
    ids = [i["contentDetails"]["videoId"] for i in items]
    if not ids:
        return []
    vids = vodlib.get_json(f"{api}/videos?part=snippet,contentDetails,status&id={','.join(ids)}{auth}",
                           headers).get("items", [])
    return [{"id": v["id"], "title": v["snippet"]["title"], "at": v["snippet"]["publishedAt"],
             "dur": iso_seconds(v["contentDetails"].get("duration")), "privacy": v["status"]["privacyStatus"]}
            for v in vids]


def match_youtube():
    pending = sorted(vodlib.load(vodlib.PENDING, []), key=lambda p: p["date"])
    signed_in = bool(os.environ.get("YT_REFRESH_TOKEN", "").strip())
    if not pending and not signed_in:
        return
    try:
        videos = youtube_uploads()
        if signed_in:
            unlisted = sum(v["privacy"] == "unlisted" for v in videos)
            print(f"YouTube: {len(videos)} recent uploads visible ({unlisted} unlisted)")
    except RuntimeError as e:
        hint = " (channel ID wrong, or the channel has no uploads yet)" if "HTTP 404" in str(e) else ""
        print(f"::warning::YouTube lookup failed{hint}: {e}. Chat is saved; VODs publish once YouTube works.")
        return
    used = {v["youtube"] for v in vodlib.load(vodlib.VODS, [])}
    auto = vodlib.load(vodlib.ROOT / "uploads.json", {})  # streams the auto-uploader put on YouTube

    for p in pending:
        cands = [v for v in videos if v["id"] not in used and v["privacy"] != "private" and v["at"] >= p["date"]]
        pick = next((v for v in cands if v["id"] == auto.get(p["id"])), None)
        if p["id"] in auto and not pick:
            print(f"Waiting for auto-upload {auto[p['id']]} to be unlisted/public: {p['title']}")
            continue
        pick = pick or next((v for v in cands if norm(v["title"]) == norm(p["title"])), None)
        if not pick and p.get("duration"):
            close = [v for v in cands if abs(v["dur"] - p["duration"]) <= max(120, p["duration"] * 0.02)]
            pick = min(close, key=lambda v: abs(v["dur"] - p["duration"]), default=None)
        if pick:
            used.add(pick["id"])
            p["youtube"] = pick["id"]
            vodlib.publish(p)
            print(f"Published {p['id']} -> {pick['id']} ({pick['privacy']}, '{pick['title']}')")
        else:
            print(f"Waiting for YouTube upload: {p['title']}")


def update_youtube_views():
    vods = vodlib.load(vodlib.VODS, [])
    ids = [v["youtube"] for v in vods if v.get("youtube")]
    stats = {}
    for i in range(0, len(ids), 50):
        url = ("https://www.googleapis.com/youtube/v3/videos?part=statistics"
               f"&id={','.join(ids[i:i + 50])}&key={os.environ['YOUTUBE_API_KEY'].strip()}")
        try:
            found = vodlib.get_json(url).get("items", [])
        except RuntimeError as e:
            print(f"::warning::Couldn't refresh YouTube views: {e}")
            return
        for it in found:
            stats[it["id"]] = int(it.get("statistics", {}).get("viewCount", 0))
    for v in vods:
        if v.get("youtube") in stats:
            v["yt_views"] = stats[v["youtube"]]
    if vods:
        vodlib.save(vodlib.VODS, vods)


if __name__ == "__main__":
    try:
        import insights
        insights.fold()
    except Exception as e:
        print(f"::warning::Couldn't fold live monitor data: {e}")
    save_new_chats()
    save_weekly()
    save_shinies()
    save_osrs()
    save_chess()
    save_agas()
    match_youtube()
    update_youtube_views()
