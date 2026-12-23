(() => {
  "use strict";
  const cfg = window.DARKPASS || {};
  const $ = (id) => document.getElementById(id);

  // ---------- analytics (never receives a password) ----------
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  if (cfg.gaId) {
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.gaId);
    document.head.appendChild(s);
    gtag("js", new Date());
    gtag("config", cfg.gaId);
  }
  const track = (name, params) => { if (cfg.gaId) gtag("event", name, params || {}); };

  // ---------- ads ----------
  if (cfg.adClient) {
    if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
      const s = document.createElement("script");
      s.async = true;
      s.crossOrigin = "anonymous";
      s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(cfg.adClient);
      document.head.appendChild(s);
    }
    document.querySelectorAll(".ad[data-ad]").forEach((el) => {
      const slot = (cfg.adSlots || {})[el.dataset.ad];
      if (!slot) return;
      const ins = document.createElement("ins");
      ins.className = "adsbygoogle";
      ins.style.display = "block";
      ins.dataset.adClient = cfg.adClient;
      ins.dataset.adSlot = slot;
      ins.dataset.adFormat = "auto";
      ins.dataset.fullWidthResponsive = "true";
      el.appendChild(ins);
      el.classList.add("on");
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* blocked */ }
    });
  }

  // ---------- randomness ----------
  /** Uniform integer in [0, n) by rejection sampling, so no value is favoured. */
  function rand(n) {
    const limit = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    do crypto.getRandomValues(buf); while (buf[0] >= limit);
    return buf[0] % n;
  }
  const pick = (s) => s[rand(s.length)];

  const SETS = {
    upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lower: "abcdefghijklmnopqrstuvwxyz",
    digits: "0123456789",
    symbols: "!@#$%^&*()-_=+[]{};:,.?/~|<>",
  };
  const LOOKALIKE = /[O0oIl1|`'";:.,]/g;

  function randomPassword(len, o) {
    const sets = ["upper", "lower", "digits", "symbols"]
      .filter((k) => o[k])
      .map((k) => (o.clear ? SETS[k].replace(LOOKALIKE, "") : SETS[k]));
    const pool = sets.join("");
    // Redraw until every chosen set appears: stays uniform over the passwords that qualify.
    for (;;) {
      let out = "";
      for (let i = 0; i < len; i++) out += pick(pool);
      if (len < sets.length || sets.every((s) => [...out].some((c) => s.includes(c)))) {
        return { text: out, bits: len * Math.log2(pool.length) };
      }
    }
  }

  function passphrase(n, o) {
    const W = window.DARKPASS_WORDS;
    let words = [];
    for (let i = 0; i < n; i++) words.push(pick(W));
    if (o.caps) words = words.map((w) => w[0].toUpperCase() + w.slice(1));
    let bits = n * Math.log2(W.length);
    if (o.num) {
      words[rand(n)] += String(rand(10));
      bits += Math.log2(10 * n);
    }
    return { text: words.join(o.sep), bits };
  }

  function pin(len) {
    let out = "";
    for (let i = 0; i < len; i++) out += pick(SETS.digits);
    return { text: out, bits: len * Math.log2(10) };
  }

  // ---------- state ----------
  const MODES = {
    random: { label: "Length", min: 8, max: 64, def: 20 },
    phrase: { label: "Words", min: 3, max: 10, def: 5 },
    pin: { label: "Digits", min: 4, max: 16, def: 6 },
  };
  const CHECKS = ["upper", "lower", "digits", "symbols", "clear", "caps", "num"];
  let state = { mode: "random", len: { random: 20, phrase: 5, pin: 6 }, upper: true, lower: true, digits: true, symbols: true, clear: false, caps: false, num: false, sep: "-" };
  try {
    const saved = JSON.parse(localStorage.getItem("settings") || "null");
    if (saved && MODES[saved.mode]) state = Object.assign(state, saved, { len: Object.assign(state.len, saved.len) });
  } catch (e) { /* first visit or storage blocked */ }
  const save = () => { try { localStorage.setItem("settings", JSON.stringify(state)); } catch (e) { /* ignore */ } };

  let wordsLoading = null;
  function loadWords() {
    if (window.DARKPASS_WORDS) return Promise.resolve();
    return (wordsLoading = wordsLoading || new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "/wordlist.js";
      s.onload = res;
      s.onerror = rej;
      document.head.appendChild(s);
    }));
  }

  const RATINGS = [[40, "Weak", "weak"], [60, "Fair", "fair"], [80, "Strong", "strong"], [Infinity, "Very strong", "vstrong"]];

  function show(r) {
    const pw = $("pw");
    pw.textContent = "";
    // Colour digits and symbols so characters are easy to tell apart.
    for (const c of r.text) {
      const span = document.createElement("span");
      span.textContent = c;
      if (state.mode !== "pin") span.className = /[0-9]/.test(c) ? "d" : /[A-Za-z ]/.test(c) ? "" : "s";
      pw.appendChild(span);
    }
    const [, word, cls] = RATINGS.find(([max]) => r.bits < max);
    $("bar").style.width = Math.min(100, (r.bits / 128) * 100) + "%";
    $("bar").className = cls;
    $("strength").textContent = `${word} · about ${Math.round(r.bits)} bits of entropy`;
    $("strength").className = "strength " + cls;
  }

  async function generate(reason) {
    const len = state.len[state.mode];
    let r;
    if (state.mode === "phrase") {
      try { await loadWords(); } catch (e) { toast("Could not load the word list. Check your connection."); return; }
      r = passphrase(len, state);
    } else if (state.mode === "pin") r = pin(len);
    else r = randomPassword(len, state);
    show(r);
    if (reason) track("generate_password", { mode: state.mode, length: len, trigger: reason });
  }

  function render() {
    const m = MODES[state.mode];
    document.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.mode === state.mode)));
    $("len-label").textContent = m.label;
    const len = $("len");
    len.min = m.min; len.max = m.max; len.value = state.len[state.mode];
    $("len-val").textContent = len.value;
    $("opts-random").hidden = state.mode !== "random";
    $("opts-phrase").hidden = state.mode !== "phrase";
    CHECKS.forEach((k) => { $(k).checked = !!state[k]; });
    $("sep").value = state.sep;
  }

  // ---------- events ----------
  document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => {
    state.mode = b.dataset.mode;
    save(); render(); generate("mode");
  }));

  $("len").addEventListener("input", (e) => {
    state.len[state.mode] = +e.target.value;
    $("len-val").textContent = e.target.value;
    generate();
  });
  $("len").addEventListener("change", () => { save(); track("generate_password", { mode: state.mode, length: state.len[state.mode], trigger: "length" }); });

  CHECKS.forEach((k) => $(k).addEventListener("change", (e) => {
    state[k] = e.target.checked;
    // A password needs at least one character set.
    if (!state.upper && !state.lower && !state.digits && !state.symbols) { state[k] = true; e.target.checked = true; toast("Keep at least one character type on."); return; }
    save(); generate("option");
  }));
  $("sep").addEventListener("change", (e) => { state.sep = e.target.value; save(); generate("option"); });

  $("regen").addEventListener("click", () => generate("button"));

  async function copy() {
    const text = $("pw").textContent;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      if (!ok) { toast("Copy failed. Select the text and copy it by hand."); return; }
    }
    const b = $("copy");
    b.textContent = "Copied ✓";
    b.classList.add("done");
    setTimeout(() => { b.textContent = "Copy"; b.classList.remove("done"); }, 1500);
    track("copy_password", { mode: state.mode, length: state.len[state.mode] });
  }
  $("copy").addEventListener("click", copy);
  $("pw").addEventListener("click", copy);

  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, select, button, summary, a")) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); generate("key"); }
    else if (e.key.toLowerCase() === "c" && !e.ctrlKey && !e.metaKey && !e.altKey) copy();
  });

  function setThemeLabel() {
    const light = document.documentElement.dataset.theme === "light";
    $("theme").textContent = light ? "☾ Dark" : "☀ Light";
    $("theme").setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
    document.querySelector('meta[name="theme-color"]').content = light ? "#f6f7f9" : "#0b0d12";
  }
  $("theme").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) { /* ignore */ }
    setThemeLabel();
    track("theme_change", { theme: next });
  });

  let toastTimer;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2500);
  }

  $("year").textContent = new Date().getFullYear();
  setThemeLabel();
  render();
  generate();
})();
