// "Ask AI" helper. If /api/chat is switched on (Claude Haiku, see api/chat.js) it is a chat right here;
// otherwise, and always as a second option, it sends the question to the AI the visitor already uses.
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
#askbox .log{display:none;max-height:min(46vh,380px);overflow-y:auto;margin:0 0 10px;padding-right:2px;display:none;flex-direction:column;gap:8px}
#askbox.chat .log{display:flex}
#askbox .log:empty{display:none}
#askbox .msg{padding:9px 12px;border-radius:14px;white-space:pre-wrap;word-wrap:break-word;font-size:14.5px;max-width:92%}
#askbox .msg.u{align-self:flex-end;background:#8fd3ff;color:#04101f;border-bottom-right-radius:4px}
#askbox .msg.a{align-self:flex-start;background:#14203d;border:1px solid #25345c;border-bottom-left-radius:4px}
[dir=rtl] #askbox .msg.u{align-self:flex-start}[dir=rtl] #askbox .msg.a{align-self:flex-end}
#askbox .msg.w{color:#9fb1cb;font-style:italic}
#askbox .msg.e{background:#2a1620;border-color:#5c2538;color:#ffd0dc}
#askbox .row{display:none;gap:8px;align-items:flex-end}
#askbox.chat .row{display:flex}
#askbox.chat .row textarea{min-height:64px;height:64px;flex:1}
#askbox .send{min-height:64px!important;font:600 14px "Hanken Grotesk",system-ui,sans-serif;min-height:46px;padding:0 16px;border-radius:12px;border:0;background:#8fd3ff;color:#04101f;cursor:pointer}
#askbox .send:disabled{opacity:.5;cursor:default}
#askbox .orl{display:none;color:#9fb1cb;font-size:13px;margin:12px 0 6px;align-items:center;gap:8px}
#askbox.chat .orl{display:flex}
#askbox .chips[hidden]{display:none}
#askbox.chat .go button{min-height:34px;font-size:13px}
#askbox.chat .go button:first-child{background:#14203d;color:#eef4ff;border-color:#25345c}
#askbox .new{display:none;background:none;border:0;color:#8fd3ff;font:inherit;font-size:13px;cursor:pointer;padding:0;margin-inline-start:auto;text-decoration:underline}
#askbox.chat.has .new{display:inline}
@media print{#askbtn,#askbox{display:none}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const btn = document.createElement("button");
  btn.id = "askbtn"; btn.type = "button"; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "askbox");
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg><span></span>';
  const box = document.createElement("div");
  box.id = "askbox"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-labelledby", "askh");
  box.innerHTML = '<button class="x" type="button" aria-label="Close">×</button><h3 id="askh"></h3><p class="lead"></p><div class="log" aria-live="polite"></div><div class="row"><button class="send" type="button"></button></div><textarea id="askq" maxlength="600"></textarea><div class="chips"></div><div class="orl"><span></span><button class="new" type="button"></button></div><div class="go"><button data-ai="chatgpt" type="button">ChatGPT</button><button data-ai="claude" type="button">Claude</button><button data-ai="gemini" type="button">Gemini</button></div><div class="ok" role="status"></div><small class="priv"></small>';
  document.body.append(box, btn);

  const ta = box.querySelector("textarea"), row = box.querySelector(".row"), log = box.querySelector(".log"), send = box.querySelector(".send"), ok = box.querySelector(".ok");
  let chat = false, busy = false;
  let hist = []; try { hist = JSON.parse(sessionStorage.getItem("ascent.chat") || "[]"); } catch (_) {}
  const save = () => { try { sessionStorage.setItem("ascent.chat", JSON.stringify(hist.slice(-12))); } catch (_) {} };

  function fill() {
    btn.querySelector("span").textContent = T("ask.btn");
    box.querySelector("h3").textContent = T("ask.h");
    box.querySelector(".lead").textContent = T(chat ? "ask.lead2" : "ask.lead");
    ta.placeholder = T("ask.ph");
    box.querySelector(".x").setAttribute("aria-label", T("ask.close"));
    box.querySelector(".priv").textContent = T(chat ? "ask.note" : "ask.priv");
    send.textContent = T("ask.send");
    box.querySelector(".orl span").textContent = T("ask.or");
    box.querySelector(".new").textContent = T("ask.new");
    const chips = box.querySelector(".chips"); chips.innerHTML = "";
    ["ask.s1", "ask.s2", "ask.s3"].forEach(k => { const b = document.createElement("button"); b.type = "button"; b.textContent = T(k); b.addEventListener("click", () => { ta.value = b.textContent; if (chat) ask(); else ta.focus(); }); chips.appendChild(b); });
  }
  function bubble(cls, text) { const d = document.createElement("div"); d.className = "msg " + cls; d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
  function render() {
    log.innerHTML = ""; hist.forEach(m => bubble(m.role === "user" ? "u" : "a", m.content));
    box.classList.toggle("has", hist.length > 0);
    box.querySelector(".chips").hidden = chat && hist.length > 0;
  }
  async function ask() {
    const q = ta.value.trim(); if (busy) return;
    if (!q) { ta.focus(); ok.textContent = T("ask.empty"); return; }
    ok.textContent = ""; busy = true; send.disabled = true; ta.value = "";
    hist.push({ role: "user", content: q }); render();
    const w = bubble("a w", T("ask.wait"));
    let reply = "", cls = "a";
    try {
      const r = await fetch("/api/chat/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: hist.slice(-8), lang: window.i18n ? i18n.lang : "", page: location.pathname }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.reply) reply = j.reply;
      else if (r.ok && j.refused) { reply = T("ask.refused"); cls = "e"; }
      else { reply = T(r.status === 429 ? "ask.busy" : "ask.err"); cls = "e"; }
    } catch (_) { reply = T("ask.err"); cls = "e"; }
    w.remove();
    if (cls === "a") { hist.push({ role: "assistant", content: reply }); save(); render(); }
    else { hist.pop(); ta.value = q; save(); render(); bubble("a e", reply); }
    busy = false; send.disabled = false; ta.focus();
  }
  function setChat(on) {
    chat = on; box.classList.toggle("chat", on);
    if (on) row.prepend(ta); else box.querySelector(".lead").after(ta);
    fill(); render();
  }
  (window.i18n ? i18n.ready : Promise.resolve()).then(fill);
  if (/^https?:$/.test(location.protocol)) fetch("/api/chat/").then(r => r.ok ? r.json() : null).then(j => { if (j && j.enabled) setChat(true); }).catch(() => {});
  send.addEventListener("click", ask);
  ta.addEventListener("keydown", e => { if (chat && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(); } });
  box.querySelector(".new").addEventListener("click", () => { hist = []; save(); render(); ta.focus(); });

  function prompt(q) {
    const lang = window.i18n ? i18n.name : "English";
    return `I'm on Ascent (https://ascent-type1.vercel.app), a free, open project that explains, in plain words, what stands between humanity and a "Type I civilization": a world with cheap, clean, abundant energy for everyone. Today humanity uses about 19 trillion watts, about 1/500 of Type I; the main barriers are human (cooperation, scattered knowledge, wasted attention, safety), not physics. The site has a barrier map, small missions anyone can do, a 3D globe and an essay.
I'm looking at this page: ${document.title} (${location.origin + location.pathname}).
Please answer my question simply, for someone with no science background, in ${lang}. If useful, point me to a part of the Ascent site or a mission I could do.

My question: ${q}`;
  }
  box.querySelector(".go").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    const q = (ta.value.trim() || (hist.filter(m => m.role === "user").at(-1) || {}).content || "").trim();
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
  const open = v => { box.hidden = !v; btn.setAttribute("aria-expanded", String(v)); if (v) { ok.textContent = ""; log.scrollTop = log.scrollHeight; ta.focus(); } };
  btn.addEventListener("click", () => open(box.hidden));
  box.querySelector(".x").addEventListener("click", () => { open(false); btn.focus(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) { open(false); btn.focus(); } });
})();
