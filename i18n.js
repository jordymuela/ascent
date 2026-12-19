// Ascent i18n: picks a language, loads UI strings and data translations, adds the language menu.
(function () {
  const LANGS = { en: "English", zh: "中文", hi: "हिन्दी", es: "Español", ar: "العربية", fr: "Français", bn: "বাংলা", pt: "Português", ru: "Русский", id: "Bahasa Indonesia" };
  const RTL = { ar: 1 };
  const FLAG = { en: "🇬🇧", zh: "🇨🇳", hi: "🇮🇳", es: "🇪🇸", ar: "🇸🇦", fr: "🇫🇷", bn: "🇧🇩", pt: "🇧🇷", ru: "🇷🇺", id: "🇮🇩" };
  function pick() {
    const q = new URLSearchParams(location.search).get("lang");
    if (q && LANGS[q]) { try { localStorage.setItem("lang", q); } catch (_) {} return q; }
    try { const s = localStorage.getItem("lang"); if (s && LANGS[s]) return s; } catch (_) {}
    for (const l of navigator.languages || [navigator.language || "en"]) { const p = String(l).toLowerCase().slice(0, 2); if (LANGS[p]) return p; }
    return "en";
  }
  const lang = pick();
  const html = document.documentElement;
  html.lang = lang; html.dir = RTL[lang] ? "rtl" : "ltr";
  let S = {}, EN = {};
  const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  function t(key, vars) {
    let s = S[key] ?? EN[key] ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return s;
  }
  function apply(root) {
    (root || document).querySelectorAll("[data-i18n]").forEach((el) => { const k = el.dataset.i18n; if (S[k] || EN[k]) el.innerHTML = t(k); });
    (root || document).querySelectorAll("[data-i18n-attr]").forEach((el) => {
      el.dataset.i18nAttr.split(";").forEach((p) => { const [a, k] = p.split(":"); if (a && k) el.setAttribute(a, t(k)); });
    });
  }
  function menu() {
    const nav = document.querySelector("nav.top");
    if (!nav || nav.querySelector(".lang")) return;
    const sel = document.createElement("select");
    sel.className = "lang"; sel.setAttribute("aria-label", t("lang.label"));
    for (const [k, v] of Object.entries(LANGS)) { const o = document.createElement("option"); o.value = k; o.textContent = (FLAG[k] ? FLAG[k] + "  " : "") + v; o.lang = k; if (k === lang) o.selected = true; sel.appendChild(o); }
    sel.addEventListener("change", () => {
      try { localStorage.setItem("lang", sel.value); } catch (_) {}
      const u = new URL(location.href); u.searchParams.delete("lang"); location.href = u.pathname + u.search + u.hash;
    });
    nav.appendChild(sel);
    if (lang !== "en" && !document.querySelector(".ai-note")) {
      const n = document.createElement("div"); n.className = "ai-note"; n.innerHTML = t("ai.notice"); nav.after(n);
    }
  }
  // Merge translated titles/summaries into the graph. Untranslated items stay in English.
  function overlay(G, D) {
    const nodes = (D && D.nodes) || {}, ms = (D && D.missions) || {};
    G.nodes.forEach((n) => { const x = nodes[n.id]; if (x) { n.title = x[0] || n.title; n.summary = x[1] || n.summary; if (x[2]) n.unblock = x[2]; } });
    G.missions.forEach((m) => { const x = ms[m.id]; if (x) { m.title_en = m.title; m.title = x[0]; m.time = x[1]; m.who = x[2]; m.steps = x[3]; m.why = x[4]; } });
    (G.moves || []).forEach((m) => { if (m.i18n && m.i18n[lang]) m.headline = m.i18n[lang]; });
    return G;
  }
  const ready = Promise.all([get("/i18n/en.json"), lang === "en" ? Promise.resolve({}) : get(`/i18n/${lang}.json`)]).then(([e, s]) => {
    EN = e; S = lang === "en" ? e : s;
    const go = () => { apply(); menu(); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  });
  function graph() {
    return Promise.all([fetch("/data/graph.json").then((r) => r.json()), lang === "en" ? Promise.resolve(null) : get(`/data/i18n/${lang}.json`), ready]).then(([G, D]) => (D ? overlay(G, D) : G));
  }
  const date = (d, opt) => { try { return new Date(d + (d.length === 10 ? "T00:00:00Z" : "")).toLocaleDateString(lang, Object.assign({ timeZone: "UTC" }, opt || {})); } catch (_) { return d; } };
  const num = (n, opt) => { try { return new Intl.NumberFormat(lang, opt).format(n); } catch (_) { return String(n); } };
  window.i18n = { lang, LANGS, t, apply, ready, graph, date, num, name: LANGS[lang] };
})();
