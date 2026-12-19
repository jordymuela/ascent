// "Ask AI" helper: sends the visitor's question, with Ascent's context, to the AI assistant they already use. No server, no cost.
(function () {
  if (document.getElementById("askbtn")) return;
  const T = k => (window.i18n ? i18n.t(k) : k);
  const css = `
#askbtn{position:fixed;right:18px;bottom:18px;z-index:60;display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px 0 14px;border-radius:999px;border:1px solid rgba(143,211,255,.5);background:linear-gradient(135deg,#8fd3ff,#b9a4ff 55%,#ffc46b);color:#04101f;font:600 15px "Hanken Grotesk",system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 30px -8px rgba(143,211,255,.55);transition:transform .2s}
#askbtn:hover{transform:translateY(-2px)}
#askbtn svg{width:20px;height:20px}
[dir=rtl] #askbtn,[dir=rtl] #askbox{right:auto;left:18px}
#askbox{position:fixed;right:18px;bottom:78px;z-index:61;width:min(380px,calc(100vw - 36px));border:1px solid #25345c;border-radius:20px;background:rgba(10,17,36,.94);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);color:#eef4ff;font:15px/1.5 "Hanken Grotesk",system-ui,sans-serif;padding:18px;box-shadow:0 30px 80px -20px rgba(0,0,0,.8);transform-origin:bottom right;animation:askin .25s ease-out}
@keyframes askin{from{opacity:0;transform:translateY(10px) scale(.97)}}
#askbox[hidden]{display:none}
#askbox h3{margin:0 0 4px;font-size:18px}
#askbox p{margin:0 0 12px;color:#9fb1cb;font-size:14px}
#askbox textarea{width:100%;box-sizing:border-box;min-height:84px;resize:vertical;border-radius:12px;border:1px solid #25345c;background:#050814;color:#eef4ff;font:inherit;padding:10px 12px}
#askbox textarea:focus{outline:2px solid #8fd3ff;outline-offset:1px}
#askbox .chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px}
#askbox .chips button{font:inherit;font-size:13px;color:#cfe3ff;background:#0f1a36;border:1px solid #25345c;border-radius:999px;padding:5px 10px;cursor:pointer;text-align:start}
#askbox .go{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
#askbox .go button{font:600 14px "Hanken Grotesk",system-ui,sans-serif;min-height:42px;border-radius:12px;border:1px solid #25345c;background:#14203d;color:#eef4ff;cursor:pointer}
#askbox .go button:first-child{background:#8fd3ff;color:#04101f;border-color:#8fd3ff}
#askbox small{display:block;color:#6f82a3;font-size:12px;margin-top:10px}
#askbox .x{position:absolute;top:10px;right:12px;background:none;border:0;color:#9fb1cb;font-size:22px;cursor:pointer;line-height:1}
[dir=rtl] #askbox .x{right:auto;left:12px}
#askbox .ok{color:#8fd3ff;font-size:13px;min-height:1em;margin-top:8px}
@media print{#askbtn,#askbox{display:none}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const btn = document.createElement("button");
  btn.id = "askbtn"; btn.type = "button"; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "askbox");
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg><span></span>';
  const box = document.createElement("div");
  box.id = "askbox"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-labelledby", "askh");
  box.innerHTML = '<button class="x" type="button" aria-label="Close">×</button><h3 id="askh"></h3><p class="lead"></p><textarea id="askq"></textarea><div class="chips"></div><div class="go"><button data-ai="chatgpt" type="button">ChatGPT</button><button data-ai="claude" type="button">Claude</button><button data-ai="gemini" type="button">Gemini</button></div><div class="ok" role="status"></div><small class="priv"></small>';
  document.body.append(box, btn);

  function fill() {
    btn.querySelector("span").textContent = T("ask.btn");
    box.querySelector("h3").textContent = T("ask.h");
    box.querySelector(".lead").textContent = T("ask.lead");
    box.querySelector("textarea").placeholder = T("ask.ph");
    box.querySelector(".x").setAttribute("aria-label", T("ask.close"));
    box.querySelector(".priv").textContent = T("ask.priv");
    const chips = box.querySelector(".chips"); chips.innerHTML = "";
    ["ask.s1", "ask.s2", "ask.s3"].forEach(k => { const b = document.createElement("button"); b.type = "button"; b.textContent = T(k); b.addEventListener("click", () => { box.querySelector("textarea").value = b.textContent; box.querySelector("textarea").focus(); }); chips.appendChild(b); });
  }
  (window.i18n ? i18n.ready : Promise.resolve()).then(fill);

  function prompt(q) {
    const lang = window.i18n ? i18n.name : "English";
    return `I'm on Ascent (https://ascent-type1.vercel.app), a free, open project that explains, in plain words, what stands between humanity and a "Type I civilization": a world with cheap, clean, abundant energy for everyone. Today humanity uses about 19 trillion watts, about 1/500 of Type I; the main barriers are human (cooperation, scattered knowledge, wasted attention, safety), not physics. The site has a barrier map, small missions anyone can do, a 3D globe and an essay.
I'm looking at this page: ${document.title} (${location.origin + location.pathname}).
Please answer my question simply, for someone with no science background, in ${lang}. If useful, point me to a part of the Ascent site or a mission I could do.

My question: ${q}`;
  }
  const ok = box.querySelector(".ok");
  box.querySelector(".go").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    const ta = box.querySelector("textarea"), q = ta.value.trim();
    if (!q) { ta.focus(); ok.textContent = T("ask.empty"); return; }
    const p = prompt(q), enc = encodeURIComponent(p);
    let url;
    if (b.dataset.ai === "chatgpt") url = "https://chatgpt.com/?q=" + enc;
    else if (b.dataset.ai === "claude") url = "https://claude.ai/new?q=" + enc;
    else {
      try { await navigator.clipboard.writeText(p); ok.textContent = T("ask.copied"); } catch (_) { ok.textContent = ""; }
      url = "https://gemini.google.com/app";
    }
    window.open(url, "_blank", "noopener");
  });
  const open = v => { box.hidden = !v; btn.setAttribute("aria-expanded", String(v)); if (v) { ok.textContent = ""; box.querySelector("textarea").focus(); } };
  btn.addEventListener("click", () => open(box.hidden));
  box.querySelector(".x").addEventListener("click", () => { open(false); btn.focus(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) { open(false); btn.focus(); } });
})();
