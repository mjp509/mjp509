import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "site" / "data"
VODS = DATA / "vods.json"
PENDING = ROOT / "pending.json"


def cfg(key, env=None, default=""):
    """Setting from vods/config.json; a non-empty environment variable (e.g. a repo variable) overrides it."""
    import os
    if env and os.environ.get(env, "").strip():
        return os.environ[env].strip()
    if not hasattr(cfg, "data"):
        f = ROOT / "config.json"
        cfg.data = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
    v = cfg.data.get(key, default)
    return v if isinstance(v, (dict, list)) else str(v or default)


def get_json(url, headers=None, data=None):
    req = urllib.request.Request(url, data=data, headers={"User-Agent": "vod-site", **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        host = urllib.parse.urlsplit(url).netloc
        body = e.read().decode("utf-8", "replace")[:300]
        raise RuntimeError(f"{host} refused the request (HTTP {e.code}): {body}") from None


def load(path, default):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


def save(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def youtube_id(value):
    value = value.strip()
    m = re.search(r"(?:v=|youtu\.be/|/embed/|/live/|/shorts/)([A-Za-z0-9_-]{11})", value)
    if m:
        return m.group(1)
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", value):
        return value
    sys.exit(f"Could not find a YouTube video ID in: {value!r}")


SEVENTV_SETS = """query($id: String!, $glob: Boolean!, $user: Boolean!) {
  emoteSets @include(if: $glob) { global { emotes { items { alias emote { id } } } } }
  users @include(if: $user) { userByConnection(platform: TWITCH, platformId: $id) {
    style { activeEmoteSet { emotes { items { alias emote { id } } } } } } }
}"""


def seventv(query, **variables):
    """7TV's v4 GraphQL API."""
    d = get_json("https://7tv.io/v4/gql", {"Content-Type": "application/json"},
                 json.dumps({"query": query, "variables": variables}).encode())
    if d.get("errors"):
        raise RuntimeError(d["errors"][0].get("message"))
    return d["data"]


def seventv_emotes(twitch_user_id, include_global=True):
    """Emote name -> 7TV id, from the channel's active 7TV set (and the global set)."""
    try:
        d = seventv(SEVENTV_SETS, id=str(twitch_user_id or ""), glob=include_global, user=bool(twitch_user_id))
    except Exception as e:
        print(f"7TV fetch failed: {e}")
        return {}
    channel = (((d.get("users") or {}).get("userByConnection") or {}).get("style") or {}).get("activeEmoteSet")
    emotes = {e["alias"]: e["emote"]["id"] for s in ((d.get("emoteSets") or {}).get("global"), channel) if s
              for e in s["emotes"]["items"] if e.get("alias") and e.get("emote")}
    print(f"7TV: {len(emotes)} emotes")
    return emotes


def parts_for(msg, stv):
    out = []

    def add_text(text):
        for tok in re.split(r"(\s+)", text):
            if not tok:
                continue
            if tok in stv:
                out.append(["7", stv[tok], tok])
            elif out and isinstance(out[-1], str):
                out[-1] += tok
            else:
                out.append(tok)

    frags = msg.get("fragments") or [{"text": msg.get("body", "")}]
    for f in frags:
        em = f.get("emoticon") or {}
        eid = em.get("emoticon_id") or em.get("emoticonID")
        if eid:
            out.append(["t", str(eid), f.get("text", "")])
        elif f.get("text"):
            add_text(f["text"])
    if len(out) == 1 and isinstance(out[0], str):
        return out[0]
    return out


def convert(raw, stv=None):
    video = raw.get("video") or {}
    vid = str(video.get("id") or "").strip()
    if not vid:
        sys.exit("Chat file has no video.id")
    stv = stv if stv is not None else seventv_emotes((raw.get("streamer") or {}).get("id"))

    comments = []
    for c in raw.get("comments") or []:
        msg = c.get("message") or {}
        who = c.get("commenter") or {}
        comments.append([
            round(float(c.get("content_offset_seconds", 0)), 2),
            who.get("display_name") or who.get("name") or "?",
            msg.get("user_color") or "",
            parts_for(msg, stv),
        ])
    comments.sort(key=lambda x: x[0])

    chapters = [{"t": int((ch.get("startMilliseconds") or 0) / 1000),
                 "game": ch.get("gameDisplayName") or ch.get("description") or ""}
                for ch in video.get("chapters") or []]
    game = video.get("game") or (chapters[0]["game"] if chapters else "")
    if isinstance(game, dict):
        game = game.get("displayName") or game.get("name") or ""
    duration = video.get("length") or video.get("end") or (comments[-1][0] if comments else 0)

    (DATA / "chat").mkdir(parents=True, exist_ok=True)
    (DATA / "chat" / f"{vid}.json").write_text(
        json.dumps(comments, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    return {
        "id": vid,
        "youtube": "",
        "title": video.get("title") or f"Stream {vid}",
        "date": video.get("created_at") or "",
        "duration": int(duration),
        "game": game,
        "chapters": chapters,
        "messages": len(comments),
        "offset": 0.0,
    }


def publish(entry):
    vods = [v for v in load(VODS, []) if v["id"] != entry["id"]]
    vods.append(entry)
    vods.sort(key=lambda v: v.get("date", ""), reverse=True)
    save(VODS, vods)
    pending = [p for p in load(PENDING, []) if p["id"] != entry["id"]]
    if PENDING.exists() or pending:
        save(PENDING, pending)


def tool_env():
    """Environment for third-party binaries (TwitchDownloaderCLI): everything except our keys and tokens."""
    import os
    secret = ("SECRET", "TOKEN", "KEY", "CLIENT_ID", "PASSWORD")
    return {k: v for k, v in os.environ.items() if not any(w in k.upper() for w in secret)}
