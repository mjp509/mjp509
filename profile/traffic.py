"""Running totals of views and clones for each repo (GitHub only keeps 14 days). Only views get a badge: clones are mostly automation."""
import json
import os
import urllib.error
import urllib.request
from pathlib import Path

OWNER = "mjp509"
REPOS = ["mjp509", "channel-point-wheel", "showemote-local", "twitch-chat-tts", "twitch-live-captions"]
HERE = Path(__file__).parent
DATA = HERE / "traffic.json"
BADGES = HERE / "badges"


def get(path, token):
    req = urllib.request.Request(f"https://api.github.com/repos/{OWNER}/{path}", headers={
        "Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "profile-traffic"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def badge(name, label, message):
    BADGES.mkdir(exist_ok=True)
    (BADGES / f"{name}.json").write_text(json.dumps({
        "schemaVersion": 1, "label": label, "message": message,
        "color": "f47ee4", "labelColor": "1d181d", "namedLogo": "github"}) + "\n")


def main():
    token = os.environ.get("STATS_TOKEN", "").strip()
    if not token:
        print("::warning::no STATS_TOKEN secret, views and clones not updated")
        return
    data = json.loads(DATA.read_text()) if DATA.exists() else {}
    for repo in REPOS:
        days = data.setdefault(repo, {})
        try:
            for kind in ("views", "clones"):
                for d in get(f"{repo}/traffic/{kind}", token)[kind]:
                    days.setdefault(d["timestamp"][:10], {})[kind] = d["count"]  # set, not add: today's count grows during the day
        except urllib.error.HTTPError as e:
            print(f"::warning::{repo}: traffic not readable (HTTP {e.code}), the token needs Administration: read-only")
            continue
        data[repo] = dict(sorted(days.items()))
        views, clones = (sum(d.get(k, 0) for d in days.values()) for k in ("views", "clones"))
        badge(f"{repo}-views", "views", f"{views:,}")
        print(f"{repo}: {views} views, {clones} clones since {min(days, default='-')}")
    DATA.write_text(json.dumps(data, indent=1) + "\n")


if __name__ == "__main__":
    main()
