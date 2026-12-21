/* COUKOO LB on Shopify: the store's behaviour. The demo store's app.js, moved onto Shopify: the cart is Shopify's
   own (the Ajax Cart API, with the cart drawer and the cart page re-rendered by Shopify after every change), search
   suggestions come from Shopify's predictive search, filters and sort from its storefront filtering, and the product
   page picks the variant from the product's own data. Saved items and Recently viewed stay on the visitor's device
   (localStorage), drawn with the theme's own product card (/products/<handle>?view=card). The motion is the demo's:
   one orchestrated moment (the hero's ring), everything else answers the visitor, none of it under reduced motion. */
(() => {
  "use strict";
  const CK = window.CK || {};
  const R = (CK.root || "/").replace(/\/$/, "");
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = t => String(t).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const desk = () => matchMedia("(min-width:1024px)").matches;
  const icon = (n, c = "ic") => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const parse = html => new DOMParser().parseFromString(html, "text/html");

  // ---------- money, in the store's own format (Settings > General) ----------
  function money(cents) {
    const fmt = CK.money || "${{amount}}";
    const n = (Number(cents) || 0) / 100;
    const group = (x, d, th, dec) => {
      const [i, f] = x.toFixed(d).split(".");
      return i.replace(/\B(?=(\d{3})+(?!\d))/g, th) + (f ? dec + f : "");
    };
    return fmt.replace(/\{\{\s*(\w+)\s*\}\}/, (_, k) => ({
      amount: group(n, 2, ",", "."), amount_no_decimals: group(n, 0, ",", "."),
      amount_with_comma_separator: group(n, 2, ".", ","), amount_no_decimals_with_comma_separator: group(n, 0, ".", ","),
      amount_with_apostrophe_separator: group(n, 2, "'", "."), amount_with_space_separator: group(n, 2, " ", ",")
    }[k] ?? group(n, 2, ",", "."))).replace(/<[^>]*>/g, "");
  }

  // ---------- saved on this device ----------
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem("ck-" + k)) ?? d; } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem("ck-" + k, JSON.stringify(v)); } catch (e) {} }
  };
  let wish = store.get("wish", []), recent = store.get("recent", []);

  // ---------- live region and toast ----------
  const live = $("#live");
  const say = t => { if (live) { live.textContent = ""; setTimeout(() => (live.textContent = t), 30); } };
  let toastTimer;
  function toast(msg, action) {
    const t = $("#toast"); if (!t) return;
    $("p", t).textContent = msg;
    $(".btn", t).hidden = !action;
    t.classList.add("is-on"); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-on"), 4200);
    say(msg);
  }
  $("#toast .btn")?.addEventListener("click", () => { $("#toast").classList.remove("is-on"); openDrawer("cart"); });

  // ---------- drawers and sheets (dialogs) ----------
  let lastFocus = null, openId = null;
  const focusables = el => $$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea,[tabindex]:not([tabindex="-1"])', el)
    .filter(x => x.offsetParent !== null || x === document.activeElement);
  function openDrawer(id, from) {
    const d = document.getElementById(id); if (!d) return false;
    if (openId && openId !== id) closeDrawer(true);
    if (id === "filters" && desk()) return true;
    lastFocus = from || document.activeElement; openId = id;
    $("#toast")?.classList.remove("is-on");
    if (id === "sort" && desk() && from) { const b = from.getBoundingClientRect(); d.style.top = b.bottom + 8 + "px"; d.style.left = b.left + "px"; }
    d.classList.add("is-open"); d.setAttribute("aria-hidden", "false");
    $$(`[aria-controls="${id}"]`).forEach(b => b.setAttribute("aria-expanded", "true"));
    if (!(id === "sort" && desk())) document.documentElement.style.overflow = "hidden";
    const f = $("[data-autofocus]", d) || focusables($(".panel", d))[0];
    setTimeout(() => f && f.focus({preventScroll: true}), reduce ? 0 : 60);
    return true;
  }
  function closeDrawer(silent) {
    if (!openId) return;
    const d = document.getElementById(openId);
    d.classList.remove("is-open"); d.setAttribute("aria-hidden", "true");
    $$(`[aria-controls="${openId}"]`).forEach(b => b.setAttribute("aria-expanded", "false"));
    document.documentElement.style.overflow = "";
    openId = null;
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus({preventScroll: true});
  }
  document.addEventListener("click", e => {
    const o = e.target.closest("[data-open]");
    // the header's cart is a link to the cart page: it opens the drawer instead when there is one
    if (o) { if (openDrawer(o.dataset.open, o)) e.preventDefault(); return; }
    if (e.target.closest("[data-close]") || e.target.classList.contains("scrim")) { closeDrawer(); return; }
    if (openId === "sort" && desk() && !e.target.closest("#sort")) closeDrawer(true);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { if (openId) closeDrawer(); closeMega(); closeSuggest(); }
    if (e.key === "Tab" && openId && !(openId === "sort" && desk())) {
      const els = focusables($(`#${openId} .panel`)); if (!els.length) return;
      const first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  $$(".acc-btn").forEach(b => b.tagName === "BUTTON" && b.addEventListener("click", () => {
    const open = b.getAttribute("aria-expanded") === "true";
    b.setAttribute("aria-expanded", String(!open)); document.getElementById(b.getAttribute("aria-controls")).hidden = open;
  }));

  // ---------- header: tuck on phones while scrolling down ----------
  const hd = $("#hd");
  let lastY = scrollY, ticking = false;
  addEventListener("scroll", () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      if (hd && !desk()) hd.classList.toggle("is-tucked", y > 160 && y > lastY && !hd.contains(document.activeElement));
      lastY = y; ticking = false;
      if (openId === "sort" && desk()) closeDrawer(true);
      stickyBuy();
    });
  }, {passive: true});

  // ---------- mega menu (desktop) ----------
  let megaTimer, megaOpen = null;
  function openMega(id) {
    clearTimeout(megaTimer);
    if (megaOpen === id) return;
    closeMega();
    const m = document.getElementById("mega-" + id); if (!m) return;
    m.classList.add("is-open"); megaOpen = id;
    $$("[data-mega]").forEach(t => t.setAttribute("aria-expanded", String(t.dataset.mega === id)));
  }
  function closeMega() {
    if (!megaOpen) return;
    $(`#mega-${megaOpen}`)?.classList.remove("is-open"); megaOpen = null;
    $$("[data-mega]").forEach(t => t.setAttribute("aria-expanded", "false"));
  }
  $$("[data-mega]").forEach(t => {
    const id = t.dataset.mega;
    t.addEventListener("mouseenter", () => { clearTimeout(megaTimer); megaTimer = setTimeout(() => openMega(id), megaOpen ? 0 : 140); });
    t.addEventListener("mouseleave", () => { clearTimeout(megaTimer); megaTimer = setTimeout(closeMega, 260); });
    t.addEventListener("click", e => { if (t.tagName === "BUTTON") { e.preventDefault(); megaOpen === id ? closeMega() : openMega(id); } });
    t.addEventListener("keydown", e => { if (e.key === "ArrowDown") { e.preventDefault(); openMega(id); focusables($("#mega-" + id))[0]?.focus(); } });
  });
  $$(".mega").forEach(m => {
    m.addEventListener("mouseenter", () => clearTimeout(megaTimer));
    m.addEventListener("mouseleave", () => { megaTimer = setTimeout(closeMega, 260); });
    m.addEventListener("focusout", e => { if (!m.contains(e.relatedTarget) && !e.relatedTarget?.closest?.("[data-mega]")) closeMega(); });
  });

  // ---------- search: Shopify's predictive search as you type ----------
  const sForm = $("#search"), sIn = $("#q"), sBox = $("#suggest");
  let sIdx = -1, sTimer, sCtrl;
  const mark = (t, q) => {
    const i = t.toLowerCase().indexOf(q.toLowerCase());
    return i < 0 ? esc(t) : esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + q.length)) + "</mark>" + esc(t.slice(i + q.length));
  };
  const thumb = (src, cls = "pm") => src ? `<div class="${cls}"><img src="${esc(src)}${src.includes("?") ? "&" : "?"}width=96" alt="" width="44" height="44" loading="lazy"></div>`
    : `<div class="${cls} pm-stand">${icon("bag")}</div>`;
  function closeSuggest() { if (!sBox) return; sBox.classList.remove("is-open"); sIn?.setAttribute("aria-expanded", "false"); sIdx = -1; }
  async function suggest() {
    const q = sIn.value.trim();
    if (!q) { closeSuggest(); return; }
    sCtrl?.abort(); sCtrl = new AbortController();
    let r;
    try {
      const u = `${CK.suggest || R + "/search/suggest"}.json?q=${encodeURIComponent(q)}&resources[type]=product,collection&resources[limit]=6&resources[options][unavailable_products]=last`;
      r = (await (await fetch(u, {signal: sCtrl.signal})).json()).resources.results;
    } catch (e) { return; }
    if (sIn.value.trim() !== q) return;
    const ps = r.products || [], cs = (r.collections || []).slice(0, 3);
    let h = "";
    if (cs.length) h += `<p class="sg-h">Categories</p>` + cs.map((c, i) =>
      `<a class="sg-item" role="option" id="sg-c-${i}" href="${esc(c.url)}">${thumb(c.featured_image?.url, "dm")}<span class="sg-t">${mark(c.title, q)}</span></a>`).join("");
    if (ps.length) h += `<p class="sg-h">Products</p>` + ps.map((p, i) =>
      `<a class="sg-item" role="option" id="sg-p-${i}" href="${esc(p.url)}">${thumb(p.featured_image?.url || p.image)}<span class="sg-t">${mark(p.title, q)}${p.type ? `<small>${esc(p.type)}</small>` : ""}</span>`
      + `<span class="sg-p">${p.price_min !== p.price_max ? "From " : ""}${money(Math.round(parseFloat(p.price_min ?? p.price) * 100))}</span></a>`).join("");
    if (!ps.length && !cs.length) h = `<p class="sg-none">Nothing matches “${esc(q)}”. Try a shorter word, or browse the departments.</p>`;
    else h += `<a class="sg-all" href="${CK.search}?type=product&options%5Bprefix%5D=last&q=${encodeURIComponent(q)}">See all results for “${esc(q)}”${icon("chev-r")}</a>`;
    sBox.innerHTML = h; sBox.classList.add("is-open"); sIn.setAttribute("aria-expanded", "true"); sIdx = -1;
  }
  if (sIn && sBox) {
    sIn.addEventListener("input", () => { clearTimeout(sTimer); sTimer = setTimeout(suggest, 180); });
    sIn.addEventListener("focus", () => sIn.value.trim() && suggest());
    sIn.addEventListener("keydown", e => {
      const items = $$(".sg-item, .sg-all", sBox);
      if (!sBox.classList.contains("is-open") || !items.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        sIdx = (sIdx + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items.forEach((it, i) => it.setAttribute("aria-selected", String(i === sIdx)));
        items[sIdx].scrollIntoView({block: "nearest"});
        sIn.setAttribute("aria-activedescendant", items[sIdx].id || "");
      } else if (e.key === "Enter" && sIdx >= 0) { e.preventDefault(); items[sIdx].click(); }
    });
    document.addEventListener("click", e => { if (!e.target.closest("#search")) closeSuggest(); });
  }
  $$("[data-focus-search]").forEach(b => b.addEventListener("click", e => {
    e.preventDefault(); hd?.classList.remove("is-tucked"); scrollTo({top: 0, behavior: reduce ? "auto" : "smooth"}); sIn?.focus();
  }));

  // ---------- counts ----------
  function counts(n) {
    if (n !== undefined) {
      $$("[data-cart-count]").forEach(b => { b.textContent = n || ""; b.dataset.n = n; });
      $$("[data-cart-label]").forEach(b => b.setAttribute("aria-label", `Cart, ${n} item${n === 1 ? "" : "s"}`));
    }
    $$("[data-wish-count]").forEach(b => { b.textContent = wish.length || ""; b.dataset.n = wish.length; });
  }
  const bump = () => $$("[data-cart-count]").forEach(b => { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); });

  // ---------- cart: Shopify's own, re-rendered by Shopify after each change ----------
  const cartPage = () => $("[data-cart-page]");
  const cartSections = () => ["cart-drawer"].concat(cartPage() ? [cartPage().dataset.cartPage] : []);
  function applyCart(sections) {
    if (!sections) return;
    const dr = sections["cart-drawer"] && $("#cart-inner", parse(sections["cart-drawer"]));
    if (dr) { $("#cart-inner").replaceWith(dr); counts(+dr.dataset.count || 0); }
    const cp = cartPage(), cs = cp && sections[cp.dataset.cartPage];
    const fresh = cs && $("[data-cart-page]", parse(cs));
    if (fresh) { cp.replaceWith(fresh); stickyBuy(); }
  }
  async function cartPost(url, body) {
    const res = await fetch(url, {method: "POST", headers: {"Content-Type": "application/json", Accept: "application/json"},
      body: JSON.stringify({...body, sections: cartSections(), sections_url: location.pathname})});
    const data = await res.json();
    if (!res.ok || data.status) throw new Error(data.description || data.message || "That didn't work. Try again.");
    return data;
  }
  async function addItems(items, how = "drawer", label = "") {
    try {
      const data = await cartPost(`${CK.cartAdd}.js`, {items});
      applyCart(data.sections); bump();
      const msg = label ? `Added ${label} to your cart` : "Added to your cart";
      if (how === "drawer") { openDrawer("cart"); say(msg); }
      else if (how === "toast") toast(msg, true);
      else say(msg);
      return true;
    } catch (err) { toast(err.message); return false; }
  }
  async function changeLine(key, q) {
    const holder = $(`[data-key="${CSS.escape(key)}"]`, openId === "cart" ? $("#cart") : document);
    holder?.classList.add("is-busy");
    try {
      const data = await cartPost(`${CK.cartChange}.js`, {id: key, quantity: q});
      applyCart(data.sections);
      say(q ? `Quantity ${q}` : "Removed from your cart");
      const again = $(`[data-key="${CSS.escape(key)}"] .qty output`) || $(openId === "cart" ? "#cart .panel-hd .icon-btn" : "#cart-page h1, #main");
      again?.focus?.({preventScroll: true});
    } catch (err) { holder?.classList.remove("is-busy"); toast(err.message); }
  }
  document.addEventListener("click", e => {
    const line = e.target.closest("[data-line]");
    if (line) { e.preventDefault(); changeLine(line.dataset.line, Math.max(0, Math.min(999, +line.dataset.qty))); return; }
    const add = e.target.closest("[data-add]");
    if (add) { e.preventDefault(); addItems([{id: +add.dataset.add, quantity: 1}], add.dataset.how || "toast", add.dataset.title || ""); }
  });
  let noteTimer;
  document.addEventListener("input", e => {
    if (!e.target.matches("[data-cart-note]")) return;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => fetch(`${R}/cart/update.js`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({note: e.target.value})}), 500);
  });

  // ---------- product cards fetched by handle (Saved items, Recently viewed) ----------
  const cardCache = new Map();
  const cardFor = h => cardCache.get(h) || cardCache.set(h, fetch(`${R}/products/${encodeURIComponent(h)}?view=card`)
    .then(r => r.ok ? r.text() : "").then(t => t.includes('class="card"') ? t.trim() : "").catch(() => "")).get(h);
  const markWish = (root = document) => $$("[data-wish]", root).forEach(b => b.setAttribute("aria-pressed", String(wish.includes(b.dataset.wish))));

  // ---------- saved items ----------
  function toggleWish(b) {
    const h = b.dataset.wish, on = !wish.includes(h);
    const name = (b.getAttribute("aria-label") || "").replace(/^Save /, "") || "the item";
    wish = on ? [h, ...wish] : wish.filter(x => x !== h);
    store.set("wish", wish); counts(); markWish();
    toast(on ? `Saved ${name}` : `Removed ${name} from saved items`);
    renderWishPage();
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-wish]"); if (b) { e.preventDefault(); toggleWish(b); } });
  async function renderWishPage() {
    const el = $("[data-wish-page]"); if (!el) return;
    const cards = (await Promise.all(wish.map(cardFor))).filter(Boolean);
    el.innerHTML = cards.length ? `<div class="grid">${cards.join("")}</div>`
      : `<div class="empty"><svg class="bot" viewBox="0 0 64 64" aria-hidden="true"><use href="#bot-mini"/></svg><h2>Nothing saved yet</h2>
<p>Tap the heart on any product to keep it here for later.</p><a class="btn btn-dark" href="${R}/collections/all">Browse all products</a></div>`;
    markWish(el);
  }

  // ---------- recently viewed ----------
  function renderRecent() {
    $$("[data-recent]").forEach(sec => {
      const list = recent.filter(h => h !== CK.product).slice(0, 10);
      if (!list.length) return;
      const fill = async () => {
        const cards = (await Promise.all(list.map(cardFor))).filter(Boolean);
        if (!cards.length) return;
        $(".row", sec).innerHTML = cards.join(""); sec.hidden = false; markWish(sec); rowNav(sec);
      };
      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); fill(); } }, {rootMargin: "400px 0px"});
        io.observe(sec.parentElement || sec);
      } else fill();
    });
  }

  // ---------- horizontal rows: arrows on desktop ----------
  function rowNav(sec) {
    const row = $(".row", sec), prev = $("[data-prev]", sec), next = $("[data-next]", sec);
    if (!row || !prev) return;
    const upd = () => { prev.disabled = row.scrollLeft < 4; next.disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4; };
    prev.onclick = () => row.scrollBy({left: -row.clientWidth * .9, behavior: reduce ? "auto" : "smooth"});
    next.onclick = () => row.scrollBy({left: row.clientWidth * .9, behavior: reduce ? "auto" : "smooth"});
    row.addEventListener("scroll", upd, {passive: true}); upd();
  }
  $$(".row-wrap").forEach(rowNav);

  // ---------- the buy bar on phones, and the WhatsApp button stepping aside ----------
  function stickyBuy() {
    const sb = $("#sticky-buy"), main = $("#buy-main");
    let on = false;
    if (sb && main) {
      const r = main.getBoundingClientRect();
      on = !desk() && (r.bottom < 0 || ("below" in main.dataset && r.top > innerHeight - 140));
      sb.classList.toggle("is-on", on); sb.setAttribute("aria-hidden", String(!on));
      $$("a,button", sb).forEach(x => (x.tabIndex = on ? 0 : -1));
    }
    const ft = $(".ft"), fab = $(".wa-fab"); if (!fab) return;
    const away = on || (ft && ft.getBoundingClientRect().top < innerHeight - 40);
    fab.classList.toggle("is-away", !!away); fab.toggleAttribute("inert", !!away); fab.setAttribute("aria-hidden", String(!!away));
  }

  // ---------- product page: the variant from the options ----------
  function initPDP() {
    const data = $("[data-product-json]"), form = $("#buy-form");
    if (!data || !form) return;
    const p = JSON.parse(data.textContent);
    recent = [p.handle, ...recent.filter(h => h !== p.handle)].slice(0, 12); store.set("recent", recent);
    const idIn = $("[data-variant-id]", form), addBtn = $("[data-add-main]", form), buyNow = $("#buy-now"), stickyAdd = $("#sticky-add");
    let v = p.variants.find(x => x.id === +idIn.value) || p.variants[0];
    const sel = v.options.slice();
    const track = $(".g-track");
    const slides = track ? $$(".g-slide", track) : [];
    const go = i => track && slides[i] && track.scrollTo({left: slides[i].offsetLeft - track.offsetLeft, behavior: reduce ? "auto" : "smooth"});
    function update(fromUser) {
      v = p.variants.find(x => x.options.every((o, i) => o === sel[i])) || null;
      const ok = !!(v && v.available);
      $$("[data-price]").forEach(el => (el.innerHTML = v ? money(v.price) + (v.compare_at_price > v.price ? ` <s class="was">${money(v.compare_at_price)}</s>` : "") : "Unavailable"));
      $$("[data-sku]").forEach(el => { el.textContent = v?.sku || ""; el.parentElement.hidden = !v?.sku && el.parentElement.tagName === "SPAN"; });
      p.options.forEach((_, i) => { const l = $(`#opt-${i}-val`); if (l) l.textContent = sel[i]; });
      $$('input[type="radio"][data-opt]', form).forEach(r => {
        r.checked = sel[+r.dataset.opt] === r.value;
        // a value that makes no variant with the other choices, or none in stock, is struck through
        const test = sel.slice(); test[+r.dataset.opt] = r.value;
        const m = p.variants.find(x => x.options.every((o, i) => o === test[i]));
        r.closest(".ov")?.classList.toggle("is-out", !m || !m.available);
      });
      if (v) idIn.value = v.id;
      [addBtn, buyNow, stickyAdd].forEach(b => b && (b.disabled = !ok));
      const lab = $("[data-add-label]", form); if (lab) lab.textContent = !v ? "Unavailable" : ok ? "Add to cart" : "Sold out";
      if (fromUser && v) {
        try { history.replaceState(null, "", `${location.pathname}?variant=${v.id}`); } catch (e) {}
        const mi = v.featured_media && slides.findIndex(s => +s.dataset.mediaId === v.featured_media.id);
        if (mi >= 0) go(mi);
      }
      fbtUpdate();
    }
    form.addEventListener("change", e => {
      const r = e.target.closest("[data-opt]"); if (!r) return;
      sel[+r.dataset.opt] = r.value; update(true);
    });
    const qOut = $("#qty-out"), qIn = $("[data-qty-in]", form);
    $$("[data-pq]", form).forEach(b => b.addEventListener("click", () => {
      const n = Math.max(1, Math.min(99, (+qIn.value || 1) + +b.dataset.pq)); qIn.value = n; qOut.textContent = n;
      $('[data-pq="-1"]', form).disabled = n <= 1;
    }));
    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (!v || !v.available) return;
      const now = e.submitter && e.submitter.id === "buy-now";
      const ok = await addItems([{id: v.id, quantity: +qIn.value || 1}], now ? "none" : "drawer", p.title);
      if (ok && now) location.href = `${R}/checkout`;
    });
    stickyAdd?.addEventListener("click", () => v && addItems([{id: v.id, quantity: 1}], "drawer", p.title));
    if (track) {
      const dots = $$(".g-dot"), thumbs = $$(".g-thumbs button");
      dots.concat(thumbs).forEach(b => b.addEventListener("click", () => go(+b.dataset.i)));
      track.addEventListener("scroll", () => {
        const i = Math.round(track.scrollLeft / track.clientWidth);
        dots.concat(thumbs).forEach(b => b.setAttribute("aria-current", String(+b.dataset.i === i)));
      }, {passive: true});
    }
    // "Pairs well with": this item follows the chosen variant
    function fbtUpdate() {
      const fbt = $("#fbt"); if (!fbt) return;
      const mine = $("input[type=checkbox]", fbt);
      if (mine && v) { mine.dataset.v = v.id; mine.dataset.p = v.price; }
      const boxes = $$("input[type=checkbox]:checked", fbt);
      $("#fbt-total").textContent = money(boxes.reduce((a, b) => a + +b.dataset.p, 0));
      const btn = $("#fbt-add");
      btn.textContent = boxes.length > 1 ? `Add ${boxes.length} to cart` : boxes.length ? "Add to cart" : "Choose an item";
      btn.disabled = !boxes.length || (mine?.checked && !(v && v.available));
    }
    document.addEventListener("change", e => { if (e.target.closest("#fbt")) fbtUpdate(); });
    document.addEventListener("click", e => {
      if (!e.target.closest("#fbt-add")) return;
      const items = $$("#fbt input[type=checkbox]:checked").map(b => ({id: +b.dataset.v, quantity: 1}));
      if (items.length) addItems(items, "drawer");
    });
    window.CK.fbtUpdate = fbtUpdate;
    update(false);
  }

  // ---------- recommendations (Shopify's, from the Search & Discovery app) ----------
  function initRecs() {
    $$("[data-recs]").forEach(sec => {
      const load = async () => {
        try {
          const html = await (await fetch(sec.dataset.url)).text();
          const fresh = $("[data-recs-body]", parse(html)), body = $("[data-recs-body]", sec);
          if (!fresh || !body || !fresh.querySelector(".card, .fbt-item")) return;
          body.innerHTML = fresh.innerHTML; sec.hidden = false;
          markWish(sec); if (sec.classList.contains("row-wrap")) rowNav(sec);
          window.CK.fbtUpdate && window.CK.fbtUpdate();
        } catch (e) {}
      };
      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); load(); } }, {rootMargin: "600px 0px"});
        io.observe(sec);
      } else load();
    });
  }

  // ---------- collections and search: Shopify's filters and sort, in place ----------
  function initListing() {
    const box = $("[data-listing]"), form = $("[data-facets]");
    if (!box || !form) return;
    const sid = box.dataset.listing;
    let timer, ctrl;
    const query = () => {
      const fd = new FormData(form), ps = new URLSearchParams();
      for (const [k, val] of fd) if (String(val).trim() !== "") ps.append(k, val);
      return ps.toString();
    };
    async function apply(push = true) {
      const qs = query(), url = `${location.pathname}?${qs}`;
      const active = document.activeElement, key = active && (active.id || (active.name ? `${active.name}=${active.value}` : ""));
      ctrl?.abort(); ctrl = new AbortController();
      box.classList.add("is-loading");
      try {
        const html = await (await fetch(`${url}${qs ? "&" : ""}section_id=${encodeURIComponent(sid)}`, {signal: ctrl.signal})).text();
        const doc = parse(html);
        $$("[data-swap]").forEach(el => { const n = $(`[data-swap="${el.dataset.swap}"]`, doc); if (n) el.innerHTML = n.innerHTML; });
        if (push) history.replaceState(null, "", url);
        markWish(box);
        if (key && active !== document.activeElement) {
          const back = document.getElementById(key) || $$("input", form).find(i => `${i.name}=${i.value}` === key);
          back?.focus({preventScroll: true});
        }
        say($('[data-swap="count"]')?.textContent || "Results updated");
      } catch (e) { if (e.name !== "AbortError") location.href = url; }
      box.classList.remove("is-loading");
    }
    form.addEventListener("change", e => { clearTimeout(timer); timer = setTimeout(apply, e.target.type === "number" ? 600 : 0); });
    form.addEventListener("input", e => { if (e.target.type === "number") { clearTimeout(timer); timer = setTimeout(apply, 700); } });
    form.addEventListener("submit", e => { e.preventDefault(); clearTimeout(timer); apply(); closeDrawer(); });
    document.addEventListener("change", e => { if (e.target.matches("[data-sort]")) { apply(); closeDrawer(); } });
    // chips that remove a filter: in place too
    box.addEventListener("click", e => {
      const a = e.target.closest('[data-swap="active"] a, [data-swap="pager"] a'); if (!a) return;
      e.preventDefault();
      const u = new URL(a.href, location.href);
      history.replaceState(null, "", u.pathname + u.search);
      // rebuild the form from the link's address, then fetch
      $$("input", form).forEach(i => {
        if (i.type === "checkbox" || i.type === "radio") i.checked = u.searchParams.getAll(i.name).includes(i.value);
        else if (i.type === "number") i.value = u.searchParams.get(i.name) || "";
      });
      $$("[data-sort]").forEach(r => (r.checked = (u.searchParams.get("sort_by") || "") === r.value));
      const page = u.searchParams.get("page");
      const qs = query() + (page ? `&page=${page}` : "");
      fetch(`${u.pathname}?${qs}&section_id=${encodeURIComponent(sid)}`).then(r => r.text()).then(html => {
        const doc = parse(html);
        $$("[data-swap]").forEach(el => { const n = $(`[data-swap="${el.dataset.swap}"]`, doc); if (n) el.innerHTML = n.innerHTML; });
        markWish(box);
        if (page) box.scrollIntoView({behavior: reduce ? "auto" : "smooth"});
      }).catch(() => (location.href = a.href));
    });
  }

  // ---------- WhatsApp: opens WhatsApp with the visitor's message ----------
  $$("[data-wa]").forEach(b => b.addEventListener("click", () => {
    const t = b.dataset.wa, ta = $("#wa-text");
    if (ta) ta.value = t ? `Hello, I have a question about the ${t}.` : "Hello, I have a question.";
  }));
  $("#wa-go")?.addEventListener("click", () => {
    if (!CK.wa) return;
    window.open(`https://wa.me/${CK.wa}?text=${encodeURIComponent($("#wa-text")?.value || "")}`, "_blank", "noopener");
    closeDrawer();
  });

  // ---------- small things on account pages ----------
  $$("select[data-default]").forEach(s => { if (s.dataset.default) s.value = s.dataset.default; });
  $$("[data-confirm]").forEach(b => b.closest("form")?.addEventListener("submit", e => { if (!confirm(b.dataset.confirm)) e.preventDefault(); }));

  // ---------- tabs (our picks) ----------
  $$('[role="tablist"]').forEach(list => {
    const tabs = $$('[role="tab"]', list);
    const show = t => tabs.forEach(x => {
      const on = x === t; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1;
      const p = document.getElementById(x.getAttribute("aria-controls")); if (p) p.hidden = !on;
    });
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => show(t));
      t.addEventListener("keydown", e => {
        let j = {ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1}[e.key];
        if (j === undefined) return;
        e.preventDefault(); j = (j + tabs.length) % tabs.length; tabs[j].focus(); show(tabs[j]);
      });
    });
  });

  // ---------- the home hero: the products orbit the robot ----------
  // The page's one orchestrated moment. The ring's geometry comes from the stylesheet's custom properties (--ox, --oy,
  // --rx, --ry, --sz), read through a hidden probe so this and the still arrangement never disagree. The robot appears
  // (0.8 s), the products glide out of it into the ring one after another (1.1 s each, 50 ms apart), and the ring turns
  // slowly, one turn a minute. It comes to rest under the mouse or keyboard focus. Transforms and opacity only, and only
  // while the hero is on screen.
  function orbit() {
    const ho = $("[data-orbit]");
    if (!ho) return;
    const hero = ho.closest(".hero"), bot = $(".ho-bot", ho), bi = $(".ho-bi", ho);
    const items = $$(".ho-o", ho).map((li, i) => ({li, i, z: 0, h: 0}));
    const n = items.length;
    const probe = document.createElement("i"), probe2 = document.createElement("i");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;left:var(--ox);top:var(--oy);width:var(--rx);height:var(--ry)";
    probe2.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:var(--sz);height:1px";
    ho.append(probe, probe2);
    let cx = 0, cy = 0, rx = 0, ry = 0, sz = 0, tilt = -8;
    const geo = () => {
      cx = probe.offsetLeft; cy = probe.offsetTop; rx = probe.offsetWidth; ry = probe.offsetHeight; sz = probe2.offsetWidth;
      tilt = parseFloat(getComputedStyle(hero).getPropertyValue("--tilt")) || -8;
    };
    geo();
    let rs = 0;
    addEventListener("resize", () => { if (!rs) rs = requestAnimationFrame(() => { rs = 0; geo(); if (!on) frame(performance.now()); }); }, {passive: true});
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => x * x * (3 - 2 * x), ease = x => 1 - Math.pow(1 - x, 3);
    const TURN = Math.PI * 2 / 60;
    let ang = 0, spd = 1, hov = -1, foc = -1, t0 = null, last = 0, raf = 0, on = false, botIn = -1;
    const frame = now => {
      raf = 0;
      if (t0 === null) { t0 = now; last = now; }
      const dt = Math.min(now - last, 60) / 1000, el = (now - t0) / 1000;
      last = now;
      const hot = foc >= 0 ? foc : hov;
      spd += ((hot >= 0 ? 0 : 1) - spd) * Math.min(1, dt * 3);
      ang += TURN * spd * dt;
      const th = tilt * Math.PI / 180, ct = Math.cos(th), sn = Math.sin(th);
      for (const o of items) {
        const k0 = ease(clamp((el - .2 - o.i * .05) / 1.1));
        o.h += ((o.i === hot ? 1 : 0) - o.h) * Math.min(1, dt * 10);
        const a = ang + o.i * Math.PI * 2 / n + Math.PI / 2;
        const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
        const depth = Math.sin(a), k = (depth + 1) / 2;
        const x = cx + (ex * ct - ey * sn) * k0, y = cy + (ex * sn + ey * ct) * k0;
        const s = (.6 + .5 * k) * (1 + .1 * o.h) * (.3 + .7 * k0);
        o.li.style.transform = `translate3d(${(x - sz / 2).toFixed(1)}px,${(y - sz / 2).toFixed(1)}px,0) scale(${s.toFixed(3)})`;
        o.li.style.opacity = ((.25 + .75 * smooth(k)) * clamp(k0 * 1.5)).toFixed(3);
        const z = depth > 0 ? 3 : 1;
        if (z !== o.z) { o.z = z; o.li.style.zIndex = z; }
      }
      const b = ease(clamp(el / .8));
      bot.style.transform = `translate3d(${cx.toFixed(1)}px,${(cy + (1 - b) * 18).toFixed(1)}px,0) translate(-50%,-50%) scale(${(.94 + .06 * b).toFixed(3)})`;
      if (b !== botIn) { botIn = b; bi.style.opacity = b.toFixed(3); }
      if (on) raf = requestAnimationFrame(frame);
    };
    const run = yes => {
      if (yes === on) return;
      on = yes;
      if (yes) { last = performance.now(); raf = raf || requestAnimationFrame(frame); }
      else {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        const now = performance.now();
        if (now - t0 < 2000) { t0 = now - 2000; frame(now); }
      }
    };
    items.forEach(o => {
      const a = $("a", o.li);
      o.li.addEventListener("pointerenter", () => { hov = o.i; });
      o.li.addEventListener("pointerleave", () => { if (hov === o.i) hov = -1; });
      a?.addEventListener("focus", () => { foc = o.i; });
      a?.addEventListener("blur", () => { if (foc === o.i) foc = -1; });
    });
    frame(performance.now());
    if ("IntersectionObserver" in window) new IntersectionObserver(es => run(es[es.length - 1].isIntersecting)).observe(hero);
    else run(true);
  }

  // ---------- a department's picture crossfades to its scene in use ----------
  // Loaded only where it will be seen: on a department's page once the banner's own picture is in, shown once a moment
  // later; on the home page's tiles, with a mouse, as the tiles come near, shown while the mouse is on a tile or it has
  // keyboard focus. Phones keep the scene at rest on the tiles.
  function departments() {
    const loader = host => {
      let ready = null;
      return () => ready || (ready = new Promise(res => {
        const im = new Image();
        im.alt = ""; im.decoding = "async"; im.sizes = host.dataset.sizes; im.srcset = host.dataset.srcset; im.src = host.dataset.src;
        host.appendChild(im);
        im.decode ? im.decode().then(() => res(true), () => res(false)) : (im.onload = () => res(true), im.onerror = () => res(false));
      }));
    };
    const ban = $(".coll-hero"), bu = ban && $(".dm-use", ban);
    if (bu) {
      const load = loader(bu), rest = $(".ch-media .dm:not(.dm-use) img", ban);
      const go = () => load().then(ok => { if (ok) setTimeout(() => ban.classList.add("is-use"), 700); });
      rest && !rest.complete ? rest.addEventListener("load", go, {once: true}) : go();
    }
    if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    $$("[data-tile]").forEach(el => {
      const host = $(".dm-use", el);
      if (!host) return;
      const load = loader(host);
      let want = false;
      const show = () => { want = true; load().then(ok => { if (ok && want) el.classList.add("is-use"); }); };
      const hide = () => { want = false; el.classList.remove("is-use"); };
      el.addEventListener("pointerenter", show); el.addEventListener("pointerleave", hide);
      el.addEventListener("focus", show); el.addEventListener("blur", hide);
      if ("IntersectionObserver" in window) {
        const pre = new IntersectionObserver(es => { if (es.some(en => en.isIntersecting)) { load(); pre.disconnect(); } }, {rootMargin: "50% 0px"});
        pre.observe(el);
      }
    });
  }

  // ---------- motion: none of it under reduced motion ----------
  if (!reduce) {
    document.documentElement.classList.add("js-motion");
    try { orbit(); departments(); }
    catch (err) { document.documentElement.classList.remove("js-motion"); }
  }

  // ---------- start ----------
  markWish(); counts();
  if (CK.page === "product") initPDP();
  initRecs(); initListing(); renderWishPage(); renderRecent();
  stickyBuy();
  // the theme editor re-renders sections in place: set them up again
  document.addEventListener("shopify:section:load", () => { markWish(); $$(".row-wrap").forEach(rowNav); });
})();
