"""Wall of Aga: add agas uploaded to 7TV after the wall was made to data/agas.json (oldest first, at the end)."""
import json
import re

import vodlib

PATH = vodlib.DATA / "agas.json"
SEARCH = """query($page: Int) { emotes { search(query: "aga", sort: {sortBy: UPLOAD_DATE, order: DESCENDING}, page: $page, perPage: 250) {
  pageCount items { id defaultName deleted } } } }"""
NOT_AGA = re.compile(r"^(again|agamemnon|agamotto|agatha|agata|agatka|agave|agartha|agarra|agalia|agate|agahnim|agario|agalloch"
                     r"|agatsuki|agape$|agarar|agaragar|agarthshan|agalmata)", re.I)
ULID = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"


def uploaded(emote_id):
    """7TV ids are ULIDs: the first 10 characters are the upload time."""
    return sum(ULID.index(c) * 32 ** (9 - k) for k, c in enumerate(emote_id[:10].upper())) / 1000


def is_aga(name):
    return re.sub(r"[^a-z]", "", name.lower()) == "aga" or (name.lower().startswith("aga") and not NOT_AGA.match(name))


def update():
    d = vodlib.load(PATH, None)
    if not d:
        return
    have = {i for i, _ in d["agas"]}
    new, page, pages = {}, 1, 1
    while page <= min(pages, 40):
        r = vodlib.seventv(SEARCH, page=page)["emotes"]["search"]
        pages, page = r["pageCount"], page + 1
        for e in r["items"]:
            if not e["deleted"] and e["id"] not in have and uploaded(e["id"]) > d["since"] and is_aga(e["defaultName"]):
                new[e["id"]] = e["defaultName"]
    if new:
        d["agas"] += sorted(new.items(), key=lambda a: uploaded(a[0]))
        rows = ",\n".join(json.dumps(list(a), ensure_ascii=False) for a in d["agas"])
        PATH.write_text(f'{{"since": {d["since"]}, "agas": [\n{rows}\n]}}\n', encoding="utf-8")
    print(f"agas: {len(d['agas'])} ({len(new)} new)")


if __name__ == "__main__":
    update()
