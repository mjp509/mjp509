"""chess.com stats (config chess_user / repo variable CHESS_USER) -> site/data/chess.json. Past months are cached in vods/chess-games.json."""
import re
import time

import vodlib

API = "https://api.chess.com/pub/player/"
UA = {"User-Agent": "vod-site chess stats"}  # a browser-like agent gets the bot check
CACHE = vodlib.ROOT / "chess-games.json"
CLASSES = ("rapid", "blitz", "bullet", "daily")
DRAWS = {"agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"}
FIX = {"Kings": "King's", "Queens": "Queen's", "Birds": "Bird's", "Bird": "Bird's", "Froms": "From's", "Alekhines": "Alekhine's",
       "Petrovs": "Petrov's", "Philidors": "Philidor's", "Owens": "Owen's", "Larsens": "Larsen's", "Bishops": "Bishop's",
       "Caro": "Caro-Kann", "Kann": "", "Nimzo": "Nimzo-", "Bogo": "Bogo-"}
FAMILY_END = {"Defense", "Opening", "Game", "Gambit", "Attack", "System", "Countergambit"}
NAMED = ("London System", "Staunton Gambit", "Caro-Kann Defense", "King's Indian Defense", "King's Indian Attack", "Bird's Opening")
# The trainer's repertoires, spotted from the moves (what the trainer drills), not chess.com's opening name: id, name, side, family
REP = [("london", "London System", "w", "London System"), ("staunton", "Staunton Gambit", "w", "Staunton Gambit"),
       ("bird", "Bird's Opening", "w", "Bird's Opening"), ("caro", "Caro-Kann", "b", "Caro-Kann Defense"),
       ("kid", "King's Indian", "b", "King's Indian Defense")]

# Games where the opponent allowed a repertoire and it wasn't played: id -> (test(me, moves), tip, plies to show)
MISSED = {"staunton": (lambda me, m: me == "w" and m[:2] == ["d4", "f5"] and len(m) > 2 and m[2] != "e4",
                       "They played the Dutch (1...f5), so 2.e4 is the Staunton Gambit.", 3),
          "caro": (lambda me, m: me == "b" and m[:1] == ["e4"] and len(m) > 1 and m[1] != "c6",
                   "They opened 1.e4, so 1...c6 is the Caro-Kann.", 2)}


def numbered(m):
    return " ".join(f"{i // 2 + 1}.{x}" if i % 2 == 0 else x for i, x in enumerate(m))


def opening(eco):
    words = [w for w in eco.rstrip("/").rsplit("/", 1)[-1].split("-") if w]
    for i, w in enumerate(words):
        if re.match(r"^\d+\.", w):
            words = words[:i]
            break
    return " ".join(FIX.get(w, w) for w in words).replace("- ", "-").replace("  ", " ").replace("Van t ", "Van't ").strip()


def family(name):
    for n in NAMED:
        if n in name:
            return n
    words = name.split()
    for i, w in enumerate(words):
        if w in FAMILY_END:
            return " ".join(words[:i + 1])
    return name


def sans(pgn, n=16):
    body = re.sub(r"\{[^}]*\}", " ", "\n".join(l for l in (pgn or "").splitlines() if not l.startswith("[")))
    return [t for t in body.split() if not re.match(r"^(\d+\.+|1-0|0-1|1/2-1/2|\*)$", t)][:n]


def rep_of(me, m):
    mine = m[0::2] if me == "w" else m[1::2]
    if me == "w":
        if m[:1] == ["f4"]:
            return "bird"
        if m[:3] == ["d4", "f5", "e4"]:
            return "staunton"
        if m[:1] == ["d4"] and "Bf4" in mine[:4]:
            return "london"
    else:
        if m[:2] == ["e4", "c6"] or ("e4" in m[0::2][:2] and mine[:2] == ["c6", "d5"]):
            return "caro"
        if m[:1] and m[0] != "e4" and {"g6", "Bg7", "d6"} <= set(mine[:6]):
            return "kid"
    return ""


def row(g, user):
    me = "w" if g["white"]["username"].lower() == user else "b"
    a, b = (g["white"], g["black"]) if me == "w" else (g["black"], g["white"])
    res = "win" if a["result"] == "win" else "draw" if a["result"] in DRAWS else "loss"
    return {"t": g.get("end_time", 0), "url": g.get("url", ""), "tc": g.get("time_class", ""), "clk": g.get("time_control", ""),
            "rated": bool(g.get("rated")), "me": me, "r": a.get("rating", 0), "opp": b.get("username", ""), "or": b.get("rating", 0),
            "res": res, "how": b["result"] if res == "win" else a["result"], "eco": g.get("eco", ""),
            "acc": (g.get("accuracies") or {}).get("white" if me == "w" else "black"), "mv": " ".join(sans(g.get("pgn")))}


def clock(c):
    if "/" in c:
        d = int(c.split("/")[1]) // 86400
        return f"{d} day" + ("s" if d != 1 else "")
    base, _, inc = c.partition("+")
    s = int(base) if base.isdigit() else 0
    m = f"{s // 60}" if s >= 60 else f"{s} sec"
    return f"{m}|{inc}" if inc and inc != "0" else m if s < 60 else f"{m} min"


def wdl(rows):
    return {k: sum(1 for r in rows if r["res"] == k) for k in ("win", "draw", "loss")}


def build():
    user = vodlib.cfg("chess_user", "CHESS_USER").lower()
    out = vodlib.DATA / "chess.json"
    if not user:
        out.unlink(missing_ok=True)
        return
    try:
        prof = vodlib.get_json(API + user, UA)
        stats = vodlib.get_json(API + user + "/stats", UA)
        archives = vodlib.get_json(API + user + "/games/archives", UA).get("archives", [])
    except RuntimeError as e:
        print(f"::warning::chess.com stats: {e}")
        return
    cache = vodlib.load(CACHE, {})
    months = cache.get("months", {}) if cache.get("user") == user else {}
    newest = max(months, default="")
    for url in archives:
        key = "/".join(url.rstrip("/").split("/")[-2:])
        if key in months and key < newest:
            continue  # a finished month never changes
        try:
            games = vodlib.get_json(url, UA).get("games", [])
        except RuntimeError as e:
            print(f"::warning::chess.com {key}: {e}")
            continue
        months[key] = [row(g, user) for g in games if g.get("rules") == "chess"]
        time.sleep(0.3)
    vodlib.save(CACHE, {"user": user, "months": months})

    rows = sorted((r for m in months.values() for r in m), key=lambda r: r["t"])
    for r in rows:
        r["rep"], r["op"] = rep_of(r["me"], r["mv"].split()), opening(r["eco"]) if r["eco"] else ""
    ratings = {}
    for c in CLASSES:
        s = stats.get(f"chess_{c}")
        if s:
            rec, best = s.get("record", {}), s.get("best", {})
            ratings[c] = {"now": s.get("last", {}).get("rating"), "best": best.get("rating"), "best_t": best.get("date"),
                          "best_url": best.get("game", ""), "win": rec.get("win", 0), "draw": rec.get("draw", 0), "loss": rec.get("loss", 0)}
    if (stats.get("tactics") or {}).get("highest"):
        ratings["puzzles"] = {"best": stats["tactics"]["highest"].get("rating")}
    if ((stats.get("puzzle_rush") or {}).get("best") or {}).get("score"):
        ratings["rush"] = {"best": stats["puzzle_rush"]["best"]["score"]}

    history = {c: [[r["t"], r["r"]] for r in rows if r["rated"] and r["tc"] == c and r["r"]] for c in CLASSES}
    history = {c: h for c, h in history.items() if h}

    reps = []
    fam_of = {rid: fam for rid, _, _, fam in REP}
    for rid, name, side, _ in REP:
        rs = [r for r in rows if r["rep"] == rid]
        reps.append({"id": rid, "name": name, "side": side, "g": len(rs), **wdl(rs), "last": rs[-1]["t"] if rs else 0})
        if rid in MISSED:
            test, tip, n = MISSED[rid]
            miss = [r for r in rows if test(r["me"], r["mv"].split())]
            if miss:
                reps[-1].update(miss=len(miss), tip=tip, miss_wdl=wdl(miss),
                                missed=[{"t": r["t"], "url": r["url"], "mv": numbered(r["mv"].split()[:n])} for r in miss[::-1][:3]])
    fams = {"w": {}, "b": {}}
    for r in rows:
        if r["op"]:
            fams[r["me"]].setdefault(fam_of.get(r["rep"]) or family(r["op"]), []).append(r)
    top = {side: [{"name": n, "g": len(rs), **wdl(rs)} for n, rs in sorted(f.items(), key=lambda kv: -len(kv[1]))[:8]]
           for side, f in fams.items()}

    ends = {"win": {}, "loss": {}, "draw": {}}
    best_streak = streak = 0
    for r in rows:
        ends[r["res"]][r["how"]] = ends[r["res"]].get(r["how"], 0) + 1
        streak = streak + 1 if r["res"] == "win" else 0
        best_streak = max(best_streak, streak)
    beaten = [r for r in rows if r["rated"] and r["res"] == "win" and r["or"]]
    best_win = max(beaten, key=lambda r: r["or"]) if beaten else None
    keep = ("t", "url", "tc", "me", "r", "opp", "or", "res", "how", "op", "acc", "rep")
    recent = [{**{k: r[k] for k in keep}, "clk": clock(r["clk"])} for r in reversed(rows[-20:])]

    vodlib.save(out, {
        "user": prof.get("username", user), "url": prof.get("url", f"https://www.chess.com/member/{user}"),
        "joined": prof.get("joined"), "followers": prof.get("followers"), "league": prof.get("league", ""),
        "updated": int(time.time()), "ratings": ratings, "history": history,
        "total": {"g": len(rows), **wdl(rows), "w": wdl([r for r in rows if r["me"] == "w"]), "b": wdl([r for r in rows if r["me"] == "b"])},
        "reps": reps, "top": top, "ends": ends, "streak": {"best": best_streak, "now": streak},
        "best_win": {k: best_win[k] for k in ("t", "url", "tc", "opp", "or", "r")} if best_win else None,
        "recent": recent})
    print(f"Chess: {len(rows)} games from chess.com")
