// lowercase all page text; abbreviations (VODs, OSRS, XP), chess moves (Nf3, O-O), chat and emote names stay as they are
(() => {
  const SKIP = "script,style,textarea,code,pre,noscript,.msg,q,.emote-link,.aga,[data-case]";
  const SAN = /^(\d+\.+|\.\.\.)?(O-O(-O)?|[KQRBN][a-h1-8]?x?[a-h][1-8](=[QRBN])?|[a-h](x[a-h])?[1-8]=[QRBN])[+#!?]*\.?$/;
  const keep = w => { const c = w.replace(/[^\p{L}\p{N}]/gu, ""); return /\p{Lu}{2}/u.test(c) || (!/\p{Ll}/u.test(c) && c !== "A" && c !== "I") || SAN.test(w); };
  const low = s => s.replace(/[\p{L}\p{N}.'’+#=-]+/gu, w => keep(w) ? w : w.toLowerCase());
  const text = t => { const v = low(t.data); if (v !== t.data) t.data = v; };
  const attrs = e => {
    if (e.tagName === "IMG") return;
    for (const a of ["title", "placeholder"]) { const v = e.getAttribute(a), l = v && low(v); if (l !== v) e.setAttribute(a, l); }
  };
  const walk = r => {
    const e = r.nodeType === 1 ? r : r.parentElement;
    if (!e || e.closest(SKIP)) return;
    if (r.nodeType === 3) return text(r);
    if (r.nodeType !== 1) return;
    const w = document.createTreeWalker(r, 5, { acceptNode: n => n.nodeType === 1 && n.matches(SKIP) ? 2 : 1 });
    for (let n = r; n; n = w.nextNode()) n.nodeType === 3 ? text(n) : attrs(n);
  };
  new MutationObserver(ms => { for (const m of ms) m.type === "childList" ? m.addedNodes.forEach(walk) : m.type === "characterData" ? walk(m.target) : m.target.closest(SKIP) || attrs(m.target); })
    .observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["title", "placeholder"] });
  walk(document.documentElement);
})();
