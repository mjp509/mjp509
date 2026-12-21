"""Wall of Aga: add every aga on 7TV that isn't on the wall yet to the end of data/agas.json (oldest first)."""
import json
import re

import vodlib

PATH = vodlib.DATA / "agas.json"
SEARCH = """query($page: Int) { emotes { search(query: "aga", sort: {sortBy: UPLOAD_DATE, order: DESCENDING}, page: $page, perPage: 250) {
  pageCount items { id defaultName deleted } } } }"""
# names with "aga" in them that are other words, not agas (againg, agatard and agaTearsOfJoy are agas)
NOT_AGA = re.compile(r"(?<!ag)again(?!g)|agamemnon|agatha|agarth|agarr|agatka|agata(?![tr])|agahnim|agalloch|agalmata"
                     r"|agape|agario|agar ?agar|agarar|agate(arrive|lazy|l$)|^agave$|agavendick", re.I)
ULID = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"


def uploaded(emote_id):
    """7TV ids are ULIDs: the first 10 characters are the upload time."""
    return sum(ULID.index(c) * 32 ** (9 - k) for k, c in enumerate(emote_id[:10].upper())) / 1000


def is_aga(name):
    return "aga" in re.sub(r"[^a-z]", "", name.lower()) and not NOT_AGA.search(name)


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
            if not e["deleted"] and e["id"] not in have and is_aga(e["defaultName"]):
                new[e["id"]] = e["defaultName"]
    if new:
        d["agas"] += sorted(new.items(), key=lambda a: uploaded(a[0]))
        rows = ",\n".join(json.dumps(list(a), ensure_ascii=False) for a in d["agas"])
        PATH.write_text(f'{{"agas": [\n{rows}\n]}}\n', encoding="utf-8")
    print(f"agas: {len(d['agas'])} ({len(new)} new)")


if __name__ == "__main__":
    update()
