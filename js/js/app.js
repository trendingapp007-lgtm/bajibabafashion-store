/* BajiBaba Fashion - screens, routing and interactions.
   Plain ES5 JavaScript with no dependencies, so it also runs on older Android System WebView versions. */
(function () {
  "use strict";

  var CFG = window.BB_CONFIG;
  var CATALOG = window.BBCatalog.normalize(window.BB_CATALOG);
  var CATS = CATALOG.categories, PRODUCTS = CATALOG.products;
  CATALOG.problems.forEach(function (p) {
    if (window.console) console[p.level === "error" ? "error" : "warn"]("[catalogue] " + (p.id ? p.id + ": " : "") + p.message);
  });

  // ------------------------------------------------------------------ storage + store
  function pickStorage() {
    try {
      var s = window.localStorage, k = "__bb_probe";
      s.setItem(k, "1"); s.removeItem(k); return s;
    } catch (e) {
      var mem = {};
      return { getItem: function (k) { return k in mem ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); } };
    }
  }
  var store = window.BBStore.createStore({ storage: pickStorage(), products: PRODUCTS, config: CFG });

  // ------------------------------------------------------------------ small helpers
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var money = store.fmt;
  function onSale(p) { return p.mrp > p.price; }
  function pct(p) { return Math.round((p.mrp - p.price) * 100 / p.mrp); }
  function cat(id) { return CATS.filter(function (c) { return c.id === id; })[0]; }
  function availableSizes(p) { return p.inStock === false ? [] : p.sizes.filter(function (s) { return p.soldOut.indexOf(s) === -1; }); }
  function soldOutAll(p) { return availableSizes(p).length === 0; }
  var ANY_SALE = PRODUCTS.some(onSale);
  var SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "Free Size"];
  function sizeRank(s) { var i = SIZE_ORDER.indexOf(s); return i === -1 ? 50 + (parseFloat(s) || 0) : i; }
  function deliveryNote() {
    if (CFG.deliveryNote) return CFG.deliveryNote;
    var fee = CFG.deliveryFee, free = CFG.freeDeliveryAbove;
    if (typeof fee !== "number") return "Delivery charges and timelines are confirmed by our team on WhatsApp before you pay.";
    if (fee === 0) return "Free delivery. Timelines are confirmed by our team on WhatsApp.";
    return "Delivery: " + money(fee) + (typeof free === "number" ? ", free on orders of " + money(free) + " or more" : "") + ". Timelines are confirmed on WhatsApp.";
  }

  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    more: '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="14" y2="17"/>',
    search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/>',
    back: '<polyline points="15 18 9 12 15 6"/>',
    chevron: '<polyline points="9 18 15 12 9 6"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    chat: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    mail: '<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    info: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><line x1="12" y1="8" x2="12" y2="8.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/>',
    ruler: '<path d="M3 17 17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    filter: '<line x1="4" y1="6" x2="20" y2="6"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="10" y1="18" x2="14" y2="18"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><line x1="7.5" y1="7.5" x2="7.51" y2="7.5"/>'
  };
  function ic(name, cls) {
    return '<svg class="ic ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + "</svg>";
  }
  var LOGO = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M34 78V30H50a11.5 11.5 0 0 1 0 23H34M34 53H52a12.5 12.5 0 0 1 0 25H34" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="66" cy="27" r="3.6" fill="currentColor" opacity=".65"/></svg>';

  // a missing or broken product photo shows the branded placeholder instead of a broken-image icon
  document.addEventListener("error", function (ev) {
    var t = ev.target;
    if (t && t.tagName === "IMG" && !t.getAttribute("data-fb")) { t.setAttribute("data-fb", "1"); t.src = window.BBCatalog.PLACEHOLDER_IMG; }
  }, true);

  // ------------------------------------------------------------------ WhatsApp
  var IN_APP = /BajiBabaApp|; wv\)/.test(navigator.userAgent);   // our own marker (added by MainActivity.kt) or the generic Android WebView token
  function openWhatsApp(text, readyUrl) {
    var url = readyUrl || store.whatsappUrl(text);
    if (IN_APP) window.location.href = url;          // MainActivity hands this link to the WhatsApp app
    else window.open(url, "_blank", "noopener");     // desktop / browser preview
  }
  function waNotice() {
    var st = store.whatsappStatus();
    if (st === "ok") return "";
    return '<div class="notice">' + (st === "missing"
      ? "WhatsApp number is not set yet, so customers will be asked to pick a contact. Set <b>whatsappNumber</b> in <code>assets/www/js/config.js</code>."
      : "The WhatsApp number in <code>config.js</code> does not look valid (it needs 8 to 15 digits including the country code).") + "</div>";
  }
  function devBanner() {
    if (!CFG.developerMode) return "";
    var out = "";
    if (store.whatsappStatus() !== "ok") out += "<li>WhatsApp number is " + store.whatsappStatus() + " (config.js).</li>";
    CATALOG.problems.forEach(function (p) { out += "<li><b>" + esc(p.level) + "</b> " + (p.id ? esc(p.id) + ": " : "") + esc(p.message) + "</li>"; });
    return out ? '<div class="notice"><b>Setup check (developerMode is on)</b><ul style="margin:6px 0 0;padding-left:18px">' + out + "</ul></div>" : "";
  }

  // ------------------------------------------------------------------ toast + sheet + viewer
  var toastTimer;
  function toast(msg, actionLabel, actionHref) {
    var el = $("#toast");
    el.innerHTML = '<div class="t"><span>' + esc(msg) + "</span>" + (actionLabel ? '<a href="' + actionHref + '">' + esc(actionLabel) + "</a>" : "") + "</div>";
    var t = $(".t", el);
    requestAnimationFrame(function () { t.classList.add("show"); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }

  var ui = { sheetOpen: false, viewerOpen: false, sel: {}, sort: "featured", filt: {}, dirForward: false, depth: 0, sheetSize: null, sheetPid: null, q: "", listKey: "" };
  function openSheet(html) {
    var r = $("#sheet-root");
    r.innerHTML = '<div class="backdrop" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true" tabindex="-1"><div class="grab"></div>' + html + "</div>";
    r.classList.add("open"); ui.sheetOpen = true;
    requestAnimationFrame(function () { requestAnimationFrame(function () { r.classList.add("show"); }); });
  }
  function closeSheet() {
    var r = $("#sheet-root");
    if (!ui.sheetOpen) return;
    ui.sheetOpen = false; r.classList.remove("show");
    setTimeout(function () { if (!ui.sheetOpen) { r.classList.remove("open"); r.innerHTML = ""; } }, 260);
  }
  function openViewer(p, index) {
    var v = document.createElement("div");
    v.id = "viewer"; v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true"); v.setAttribute("aria-label", p.name + " photos");
    v.innerHTML = '<button class="viewer-x" data-act="close-viewer" aria-label="Close photos">' + ic("close") + "</button>" +
      '<div class="viewer-track">' + p.img.map(function (s) { return '<div class="viewer-slide"><img src="' + s + '" alt="' + esc(p.name) + '"></div>'; }).join("") + "</div>" +
      (p.img.length > 1 ? '<div class="viewer-count" aria-hidden="true">' + (index + 1) + " / " + p.img.length + "</div>" : "");
    document.body.appendChild(v); ui.viewerOpen = true;
    var tr = $(".viewer-track", v); tr.scrollLeft = index * tr.clientWidth;
    tr.addEventListener("scroll", function () {
      var c = $(".viewer-count", v); if (c) c.textContent = (Math.round(tr.scrollLeft / tr.clientWidth) + 1) + " / " + p.img.length;
    }, { passive: true });
  }
  function closeViewer() {
    var v = $("#viewer"); if (v && v.parentNode) v.parentNode.removeChild(v);
    ui.viewerOpen = false;
  }

  // ------------------------------------------------------------------ shared components
  function priceHtml(p) {
    if (!onSale(p)) return '<div class="price"><b>' + money(p.price) + "</b></div>";
    return '<div class="price"><b>' + money(p.price) + "</b><s>" + money(p.mrp) + '</s><span class="off">' + pct(p) + "% off</span></div>";
  }
  function heartBtn(p, cls) {
    var on = store.isWished(p.id);
    return '<button class="' + (cls || "heart") + (on ? " on" : "") + '" data-act="wish" data-id="' + p.id + '" aria-pressed="' + on + '" aria-label="' + (on ? "Remove from wishlist" : "Add to wishlist") + ": " + esc(p.name) + '">' + ic("heart") + "</button>";
  }
  function card(p) {
    var out = soldOutAll(p);
    return '<article class="card"><div class="media">' +
      '<a class="card-img' + (out ? " is-out" : "") + '" href="#/p/' + p.id + '" data-fwd aria-label="' + esc(p.name) + '"><img src="' + p.img[0] + '" alt="' + esc(p.name) + '" loading="lazy" width="600" height="800">' +
      (out ? '<span class="tag out">Sold out</span>' : p.isNew ? '<span class="tag">New</span>' : "") + "</a>" +
      heartBtn(p) +
      (out ? "" : '<button class="quick" data-act="quick" data-id="' + p.id + '" aria-label="Add ' + esc(p.name) + ' to cart">' + ic("bag") + "</button>") + "</div>" +
      '<a class="card-name" href="#/p/' + p.id + '" data-fwd>' + esc(p.name) + "</a>" + priceHtml(p) + "</article>";
  }
  function grid(list) { return '<div class="grid">' + list.map(card).join("") + "</div>"; }
  function scroller(list) { return '<div class="scroller">' + list.map(card).join("") + "</div>"; }
  function section(title, inner, linkHref, linkText) {
    return '<section class="sec"><div class="sec-head"><h2 class="h2">' + title + "</h2>" + (linkHref ? '<a class="link" href="' + linkHref + '" data-fwd>' + linkText + "</a>" : "") + "</div>" + inner + "</section>";
  }
  function emptyState(iconName, title, text, btnText, href) {
    return '<div class="empty"><div class="art">' + ic(iconName) + '</div><h2 class="h2">' + title + "</h2><p>" + text + '</p><a class="btn" href="' + href + '" data-tab>' + btnText + "</a></div>";
  }
  function newProducts() { return PRODUCTS.filter(function (p) { return p.isNew; }); }

  // ---- listing helpers (sorting + filtering)
  function sortList(list, mode) {
    var l = list.slice();
    if (mode === "low") l.sort(function (a, b) { return a.price - b.price; });
    else if (mode === "high") l.sort(function (a, b) { return b.price - a.price; });
    else if (mode === "new") l.sort(function (a, b) { return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0); });
    else if (mode === "off") l.sort(function (a, b) { return (onSale(b) ? pct(b) : 0) - (onSale(a) ? pct(a) : 0); });
    return l;
  }
  function getF(key) { return ui.filt[key] || (ui.filt[key] = { sizes: [], sale: false, stock: false }); }
  function filterCount(f) { return f.sizes.length + (f.sale ? 1 : 0) + (f.stock ? 1 : 0); }
  function applyFilters(list, f) {
    return list.filter(function (p) {
      if (f.sale && !onSale(p)) return false;
      if (f.stock && soldOutAll(p)) return false;
      if (f.sizes.length) {
        var av = availableSizes(p);
        if (!f.sizes.some(function (s) { return av.indexOf(s) !== -1; })) return false;
      }
      return true;
    });
  }
  function baseList(key) {
    return PRODUCTS.filter(function (p) {
      if (key === "all") return true;
      if (key === "new") return p.isNew;
      if (key === "sale") return onSale(p);
      return p.cat === key;
    });
  }
  function toolbar(total, shown, f) {
    var n = filterCount(f);
    return '<div class="toolbar"><span class="muted small">' + (n ? shown + " of " + total : total) + (total === 1 ? " style" : " styles") + "</span>" +
      '<div class="tools"><button class="filter-btn' + (n ? " on" : "") + '" data-act="open-filter" aria-label="Filter' + (n ? ", " + n + " active" : "") + '">' + ic("filter") + "Filter" + (n ? '<span class="count">' + n + "</span>" : "") + "</button>" +
      '<label class="sr" for="sort">Sort by</label><select id="sort" class="select" data-act="sort">' +
      [["featured", "Featured"], ["new", "New first"], ["off", "Biggest discount"], ["low", "Price: low to high"], ["high", "Price: high to low"]].map(function (o) {
        return '<option value="' + o[0] + '"' + (ui.sort === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
      }).join("") + "</select></div></div>";
  }

  // ------------------------------------------------------------------ screens
  var SCREENS = {
    home: function () {
      var news = newProducts(), pop = PRODUCTS.filter(function (p) { return p.popular; }).slice(0, 6);
      var art = (news.length >= 2 ? news : PRODUCTS).slice(0, 2);
      var offers = PRODUCTS.filter(onSale).sort(function (a, b) { return pct(b) - pct(a); }).slice(0, 8);
      var recent = store.recent().slice(0, 8);
      return {
        tab: "home", bar: "brand", title: "Home",
        html:
          (CFG.announcement ? '<div class="announce">' + esc(CFG.announcement) + "</div>" : "") + devBanner() +
          '<section class="hero"><h1>' + esc(CFG.heroTitle).replace(/\n/g, "<br>") + "</h1><p>" + esc(CFG.heroText) + "</p>" +
          '<a class="btn" href="' + (news.length ? "#/new" : "#/all") + '" data-fwd>' + esc(CFG.heroButton) + "</a>" +
          '<div class="hero-art"><a class="arch lg" href="#/p/' + art[0].id + '" data-fwd aria-label="' + esc(art[0].name) + '"><img src="' + art[0].img[0] + '" alt=""></a>' +
          (art[1] ? '<a class="arch sm" href="#/p/' + art[1].id + '" data-fwd aria-label="' + esc(art[1].name) + '"><img src="' + art[1].img[0] + '" alt=""></a>' : "") + "</div></section>" +
          '<section class="sec"><div class="sec-head"><h2 class="h2">Shop by category</h2></div><div class="cats">' +
          CATS.map(function (c) {
            return '<a class="cat" href="#/c/' + c.id + '" data-fwd><div class="arch"><img src="' + c.img + '" alt="" loading="lazy"></div><div class="n">' + esc(c.name) + '</div><div class="b">' + esc(c.blurb) + "</div></a>";
          }).join("") + "</div></section>" +
          (news.length ? section("New arrivals", scroller(news), "#/new", "See all") : "") +
          (offers.length ? section("On offer", scroller(offers), "#/sale", "See all") : "") +
          '<div class="wa-strip"><div class="ic-wrap">' + ic("chat") + '</div><div><h3>Order on WhatsApp</h3><p>Pick your styles, review your cart, then send your order to our team in one tap.</p></div></div>' +
          (pop.length ? section("Popular picks", grid(pop), "#/all", "Shop all") : "") +
          (recent.length ? section("Recently viewed", scroller(recent)) : "")
      };
    },

    shop: function () {
      var news = newProducts(), used = CATS.map(function (c) { return c.img; });
      function pick(list) {   // a different photo for each row where possible
        for (var i = 0; i < list.length; i++) { if (used.indexOf(list[i].img[0]) === -1) { used.push(list[i].img[0]); return list[i].img[0]; } }
        return list[0].img[0];
      }
      function row(href, imgSrc, title, sub) {
        return '<a class="cat-row" href="' + href + '" data-fwd><div class="arch"><img src="' + imgSrc + '" alt=""></div><div class="t"><div class="h3">' + title + '</div><div class="muted small">' + sub + "</div></div>" + ic("chevron") + "</a>";
      }
      return {
        tab: "shop", bar: "title", title: "Shop",
        html: '<div class="page-head"><h1 class="h1">Categories</h1><p>Find your next favourite.</p></div><div class="pad" style="margin-top:14px">' +
          row("#/all", pick(PRODUCTS.slice().reverse()), "All Products", PRODUCTS.length + " styles") +
          (news.length ? row("#/new", pick(news), "New Arrivals", news.length + " fresh styles") : "") +
          (ANY_SALE ? row("#/sale", pick(PRODUCTS.filter(onSale)), "On Offer", PRODUCTS.filter(onSale).length + " styles on sale") : "") +
          CATS.map(function (c) {
            var n = baseList(c.id).length;
            return row("#/c/" + c.id, c.img, esc(c.name), esc(c.blurb) + (c.blurb ? " &middot; " : "") + n + (n === 1 ? " style" : " styles"));
          }).join("") + "</div>"
      };
    },

    list: function (key) {
      var c = cat(key), titles = { all: "All Products", "new": "New Arrivals", sale: "On Offer" };
      if (!titles[key] && !c) return SCREENS.notfound();
      if (key === "sale" && !ANY_SALE) return SCREENS.notfound();
      var title = titles[key] || c.name;
      var sub = key === "all" ? "Everything in our collection." : key === "new" ? "Just landed in our collection." : key === "sale" ? "Styles at a special price." : c.blurb;
      var base = baseList(key), f = getF(key), shown = sortList(applyFilters(base, f), ui.sort);
      ui.listKey = key;
      function chip(href, label, cur) { return '<a class="chip" href="' + href + '" data-tab aria-current="' + cur + '">' + esc(label) + "</a>"; }
      var chips = '<div class="chips" role="navigation" aria-label="Categories">' + chip("#/all", "All", key === "all") + chip("#/new", "New", key === "new") +
        (ANY_SALE ? chip("#/sale", "Offers", key === "sale") : "") + CATS.map(function (x) { return chip("#/c/" + x.id, x.short, x.id === key); }).join("") + "</div>";
      return {
        tab: "shop", bar: "inner", title: title,
        html: '<div class="page-head"><h1 class="h1">' + esc(title) + "</h1>" + (sub ? "<p>" + esc(sub) + "</p>" : "") + "</div>" +
          '<div style="margin-top:12px">' + chips + "</div>" + toolbar(base.length, shown.length, f) +
          '<div class="pad">' + (shown.length ? grid(shown) :
            '<div class="empty" style="padding:36px 12px"><h2 class="h3">No styles match your filters</h2><p>' + (base.length ? "Try removing a filter." : "Nothing here yet. Check back soon.") + "</p>" +
            (filterCount(f) ? '<button class="btn soft" style="display:inline-flex;width:auto" data-act="f-clear-page">Clear filters</button>' : "") + "</div>") + "</div>"
      };
    },

    product: function (id) {
      var p = store.product(id);
      if (!p) return SCREENS.notfound();
      store.viewed(p.id);
      var c = cat(p.cat), sel = ui.sel[p.id], out = soldOutAll(p);
      if (sel && !store.isSizeAvailable(p.id, sel)) sel = ui.sel[p.id] = null;
      if (!sel && availableSizes(p).length === 1) sel = ui.sel[p.id] = availableSizes(p)[0];
      var similar = PRODUCTS.filter(function (x) { return x.cat === p.cat && x.id !== p.id; }).slice(0, 4);
      var recent = store.recent(p.id).slice(0, 6);
      var ask = "Hello " + CFG.brand + "! I have a question about \"" + p.name + "\" [" + p.id.toUpperCase() + "] (" + money(p.price) + ").";
      return {
        tab: "shop", bar: "inner", title: p.name, noTabs: true, onMount: function () {
          var tr = $(".gal-track"), dots = $$(".dots i");
          if (tr) tr.addEventListener("scroll", function () {
            var i = Math.round(tr.scrollLeft / tr.clientWidth);
            dots.forEach(function (d, k) { d.classList.toggle("on", k === i); });
          }, { passive: true });
        },
        html:
          '<div class="gallery"><div class="gal-track">' + p.img.map(function (s, i) {
            return '<img src="' + s + '" alt="' + esc(p.name) + (i ? " - view " + (i + 1) : "") + '" width="600" height="800" data-act="zoom" data-i="' + i + '" tabindex="0">';
          }).join("") + "</div>" +
          (p.img.length > 1 ? '<div class="dots">' + p.img.map(function (_, i) { return '<i class="' + (i === 0 ? "on" : "") + '"></i>'; }).join("") + "</div>" : "") + heartBtn(p) +
          (out ? '<span class="tag out" style="left:12px;top:12px">Sold out</span>' : "") + "</div>" +
          '<div class="pd"><a class="crumb" href="#/c/' + p.cat + '" data-fwd>' + esc(c.name) + "</a><h1>" + esc(p.name) + "</h1>" + priceHtml(p) +
          (onSale(p) ? '<p class="save-line">You save ' + money(p.mrp - p.price) + "</p>" : "") +
          '<p class="small muted" style="margin-top:4px">Inclusive of taxes. ' + esc(deliveryNote()) + "</p>" +
          (p.desc ? '<p class="desc">' + esc(p.desc) + "</p>" : "") +
          (out ? '<div class="info" style="margin:16px 0 0">This style is sold out right now. Ask us on WhatsApp if it will be back.</div>' :
            '<div class="lbl"><span>Select size</span></div><div class="sizes" id="sizes" role="radiogroup" aria-label="Size">' + sizeChips(p, sel) + "</div>" +
            '<div class="size-err" id="size-err" hidden>Choose a size to continue.</div>' +
            (p.sizes.length === 1 && p.sizes[0] === "Free Size" ? '<p class="small muted" style="margin-top:10px">One size fits all.</p>' : sizeGuide())) +
          '<dl class="spec">' + (p.fabric ? "<div><dt>Fabric</dt><dd>" + esc(p.fabric) + "</dd></div>" : "") + "<div><dt>Care</dt><dd>" + esc(p.care) + "</dd></div><div><dt>Category</dt><dd>" + esc(c.name) + "</dd></div><div><dt>Product code</dt><dd>" + esc(p.id.toUpperCase()) + "</dd></div></dl>" +
          '<button class="ask" data-act="wa-text" data-text="' + esc(ask) + '">' + ic("chat") + "Ask about this style on WhatsApp</button></div>" +
          (similar.length ? section("You may also like", scroller(similar)) : "") +
          (recent.length ? section("Recently viewed", scroller(recent)) : "") +
          '<div class="action-bar">' + heartBtn(p, "heart-sq") +
          '<button class="btn" data-act="add-main" data-id="' + p.id + '"' + (out ? " disabled" : "") + ">" + ic("bag") + (out ? "Sold out" : "Add to cart") + "</button></div>"
      };
    },

    wishlist: function () {
      var list = store.wishlist();
      return {
        tab: "wishlist", bar: "title", title: "Wishlist",
        html: '<div class="page-head"><h1 class="h1">Wishlist</h1>' + (list.length ? "<p>" + list.length + (list.length === 1 ? " saved style" : " saved styles") + "</p>" : "") + "</div>" +
          (list.length ? '<div class="pad" style="margin-top:14px">' + grid(list) + "</div>" :
            emptyState("heart", "Nothing saved yet", "Tap the heart on any style to keep it here.", "Browse styles", "#/shop"))
      };
    },

    cart: function () {
      var lines = store.lines(), t = store.totals();
      if (!lines.length) return { tab: "cart", bar: "title", title: "Cart", html: '<div class="page-head"><h1 class="h1">Your cart</h1></div>' + emptyState("bag", "Your cart is empty", "Add a style you love and it will wait for you here.", "Start shopping", "#/shop") };
      return {
        tab: "cart", bar: "title", title: "Cart",
        html: '<div class="page-head"><h1 class="h1">Your cart</h1><p>' + lines.length + (lines.length === 1 ? " item" : " items") + "</p></div>" +
          (t.unavailable ? '<div class="notice">' + t.unavailable + (t.unavailable === 1 ? " item is" : " items are") + " no longer available. Remove " + (t.unavailable === 1 ? "it" : "them") + ' to continue. <button class="link" data-act="remove-unavail" style="padding:0 0 0 6px">Remove now</button></div>' : "") +
          '<div class="pad">' + lines.map(function (l) {
            var wished = store.isWished(l.product.id);
            return '<div class="line-item' + (l.available ? "" : " off") + '"><a class="th" href="#/p/' + l.product.id + '" data-fwd aria-label="' + esc(l.product.name) + '"><img src="' + l.product.img[0] + '" alt=""></a><div class="bd">' +
              '<a class="nm" href="#/p/' + l.product.id + '" data-fwd>' + esc(l.product.name) + '</a><div class="meta">Size: ' + esc(l.size) + " &middot; " + money(l.product.price) + " each" + (l.available ? "" : ' &middot; <b class="bad">Not available</b>') + "</div>" +
              (wished ? "" : '<button class="later" data-act="save-later" data-key="' + esc(l.key) + '">Save for later</button>') +
              '<div class="row"><div class="stepper" role="group" aria-label="Quantity">' +
              '<button data-act="dec" data-key="' + esc(l.key) + '" aria-label="Decrease quantity"' + (l.qty <= 1 || !l.available ? " disabled" : "") + ">" + ic("minus") + '</button><output aria-live="polite">' + l.qty + "</output>" +
              '<button data-act="inc" data-key="' + esc(l.key) + '" aria-label="Increase quantity"' + (l.qty >= store.MAX_QTY || !l.available ? " disabled" : "") + ">" + ic("plus") + "</button></div>" +
              "<b>" + money(l.lineTotal) + '</b><button class="rm" data-act="remove" data-key="' + esc(l.key) + '" aria-label="Remove ' + esc(l.product.name) + ' from cart">' + ic("trash") + "</button></div></div></div>";
          }).join("") + "</div>" +
          (t.count ? totalsBlock(t) + '<p class="note">' + esc(deliveryNote()) + "</p>" : "") +
          '<div class="pad stack" style="margin-top:18px">' + (t.count && !t.unavailable ? '<a class="btn" href="#/summary" data-fwd>Review order</a>' : '<button class="btn" disabled>Review order</button>') +
          '<button class="btn line" data-act="ask-clear">Clear cart</button></div>'
      };
    },

    summary: function () {
      var lines = store.lines().filter(function (l) { return l.available; }), t = store.totals(), c = store.customer();
      if (!lines.length) return { tab: "cart", bar: "inner", title: "Order summary", html: emptyState("bag", "No items to review", "Add something to your cart first.", "Start shopping", "#/shop") };
      return {
        tab: "cart", bar: "inner", title: "Order summary", noTabs: true,
        html: '<div class="page-head"><h1 class="h1">Order summary</h1><p>Check your items, add delivery details, then send your order on WhatsApp.</p></div>' +
          (t.unavailable ? '<div class="notice">Some items in your cart are no longer available and are not included here. <a class="link" href="#/cart" data-tab>Review cart</a></div>' : "") +
          '<div class="pad" style="margin-top:12px">' + lines.map(function (l) {
            return '<div class="mini"><div class="th"><img src="' + l.product.img[0] + '" alt=""></div><div class="nm">' + esc(l.product.name) + "<span>Size " + esc(l.size) + " &middot; Qty " + l.qty + "</span></div><b>" + money(l.lineTotal) + "</b></div>";
          }).join("") + "</div>" + totalsBlock(t) +
          '<div class="sec"><h2 class="h3" style="margin-bottom:12px">Delivery details</h2>' +
          field("cust-name", "Full name", "text", c.name, 'autocomplete="name"') +
          field("cust-phone", "Phone number (optional)", "tel", c.phone, 'autocomplete="tel" inputmode="tel"') +
          '<div class="field"><label for="cust-address">Delivery address</label><textarea id="cust-address" autocomplete="street-address" placeholder="House no, street, area, city, state, pincode">' + esc(c.address) + '</textarea><div class="e" id="e-cust-address" hidden></div></div>' +
          '<div class="field"><label for="cust-note">Note for our team (optional)</label><textarea id="cust-note" placeholder="Anything we should know?" style="min-height:64px">' + esc(c.note) + "</textarea></div>" +
          '<details class="preview"><summary>Preview your WhatsApp message</summary><pre id="preview">' + esc(store.buildOrderMessage(c)) + "</pre></details></div>" +
          waNotice() +
          '<div class="info"><b>No payment is taken in this app.</b> Your order is sent as a WhatsApp message. Our team confirms availability, delivery and payment details with you there.</div>' +
          '<div class="pad stack" style="margin-top:18px"><button class="btn wa" data-act="send-order">' + ic("chat") + 'Send order on WhatsApp</button><button class="btn line" data-act="copy-order">' + ic("copy") + "Copy order text</button></div>"
      };
    },

    support: function () {
      function a(title, sub, text) { return '<button class="act" data-act="wa-text" data-text="' + esc(text) + '"><span class="ic-wrap">' + ic("chat") + "</span><span><b>" + title + "</b><span>" + sub + "</span></span></button>"; }
      return {
        tab: "more", bar: "inner", title: "WhatsApp support",
        html: '<div class="page-head"><h1 class="h1">WhatsApp support</h1><p>Chat with our team for orders, sizes and product questions.</p></div>' + waNotice() +
          '<div class="pad" style="margin-top:18px">' +
          a("Help with my order", "Questions about an order you are placing", "Hello " + CFG.brand + "! I need help with my order.") +
          a("Size and fit help", "Not sure which size to pick? Ask us", "Hello " + CFG.brand + "! Can you help me choose the right size?") +
          a("Ask about a product", "Fabric, colour, availability", "Hello " + CFG.brand + "! I have a question about a product.") +
          "</div>" + (CFG.hours ? '<p class="note">Support hours: ' + esc(CFG.hours) + "</p>" : "") +
          '<div class="info">Ready to order? Add styles to your cart and use <b>Send order on WhatsApp</b> on the order summary.</div>'
      };
    },

    about: function () {
      return {
        tab: "more", bar: "inner", title: "About us",
        html: '<div class="page-head"><h1 class="h1">About ' + esc(CFG.brand) + '</h1></div><div class="prose">' +
          "<p>" + esc(CFG.brand) + " is a women's fashion label for everyday and occasion wear: kurtis and kurti sets, sarees, dresses and co-ord sets in colours and prints you will want to wear again.</p>" +
          "<p>We keep shopping simple. Browse the collection, choose your size, and place your order directly with our team on WhatsApp, so you can ask questions before you buy.</p>" +
          '<h2>How ordering works</h2><ul class="steps"><li><span>Browse styles and save favourites to your wishlist.</span></li><li><span>Pick a size and add styles to your cart.</span></li><li><span>Review your order and enter your delivery details.</span></li><li><span>Send the order to us on WhatsApp. Our team confirms availability, delivery and payment with you.</span></li></ul>' +
          "<p>No payment is taken inside the app.</p></div>" +
          '<div class="pad" style="margin-top:12px"><a class="btn soft" href="#/contact" data-fwd>Contact us</a></div>'
      };
    },

    contact: function () {
      var rows = "", num = store.whatsappNumber();
      if (num) rows += '<div class="r">' + ic("chat") + "<div>+" + esc(num) + "<small>WhatsApp</small></div></div>";
      if (CFG.phone) rows += '<a href="tel:' + esc(CFG.phone.replace(/[^\d+]/g, "")) + '">' + ic("phone") + "<div>" + esc(CFG.phone) + "<small>Call us</small></div></a>";
      if (CFG.email) rows += '<a href="mailto:' + esc(CFG.email) + '">' + ic("mail") + "<div>" + esc(CFG.email) + "<small>Email us</small></div></a>";
      if (CFG.address) rows += '<div class="r">' + ic("pin") + "<div>" + esc(CFG.address) + "<small>Address</small></div></div>";
      if (CFG.hours) rows += '<div class="r">' + ic("clock") + "<div>" + esc(CFG.hours) + "<small>Support hours</small></div></div>";
      return {
        tab: "more", bar: "inner", title: "Contact us",
        html: '<div class="page-head"><h1 class="h1">Contact us</h1><p>The quickest way to reach us is WhatsApp.</p></div>' + waNotice() +
          '<div class="pad stack" style="margin-top:18px"><button class="btn wa" data-act="wa-text" data-text="Hello ' + esc(CFG.brand) + '!">' + ic("chat") + "Chat on WhatsApp</button></div>" +
          (rows ? '<div class="pad rows" style="margin-top:14px">' + rows + "</div>" : "")
      };
    },

    privacy: function () {
      return {
        tab: "more", bar: "inner", title: "Privacy Policy",
        html: '<div class="page-head"><h1 class="h1">Privacy Policy</h1><p class="small">Last updated: ' + esc(CFG.lastUpdated) + '</p></div><div class="prose">' +
          "<p>" + esc(CFG.brand) + " respects your privacy. This app is designed to collect as little as possible.</p>" +
          "<h2>What stays on your phone</h2><p>Your cart, wishlist, recently viewed styles and the delivery details you type (name, phone, address, note) are saved only on your device so you do not have to enter them again. We do not receive this information unless you send it to us yourself.</p>" +
          "<h2>What we do not do</h2><ul><li>There are no accounts or sign-ups.</li><li>The app does not take payments or store card or bank details.</li><li>The app has no advertising and no analytics or tracking tools.</li><li>The app does not ask for access to your contacts, location, camera or files.</li></ul>" +
          "<h2>When you order on WhatsApp</h2><p>When you tap <b>Send order on WhatsApp</b>, the app opens WhatsApp with a message containing your order and delivery details. The message is sent to us by you, through WhatsApp, and WhatsApp's own privacy policy applies to it. We use these details only to confirm, prepare and deliver your order and to answer your questions.</p>" +
          "<h2>Removing your data</h2><p>You can clear your cart or remove wishlist items at any time in the app. To remove everything, clear the app's storage in Android Settings or uninstall the app. You can also ask us on WhatsApp to delete messages you have sent us.</p>" +
          "<h2>Children</h2><p>This app is intended for adults shopping for fashion and is not directed at children.</p>" +
          "<h2>Changes</h2><p>If this policy changes, the updated version will be included in a new version of the app.</p>" +
          "<h2>Contact</h2><p>Questions about privacy? Message us on WhatsApp from the Contact screen.</p></div>"
      };
    },

    terms: function () {
      return {
        tab: "more", bar: "inner", title: "Terms & Conditions",
        html: '<div class="page-head"><h1 class="h1">Terms &amp; Conditions</h1><p class="small">Last updated: ' + esc(CFG.lastUpdated) + '</p></div><div class="prose">' +
          "<p>By using the " + esc(CFG.brand) + " app you agree to these terms.</p>" +
          "<h2>Products and images</h2><p>We try to show colours and prints accurately, but screens differ, so the product may look slightly different in person. Fabric and size details are provided as a guide.</p>" +
          "<h2>Prices and availability</h2><p>Prices are in Indian rupees and may change. Availability is not guaranteed until our team confirms it with you.</p>" +
          "<h2>Placing an order</h2><p>Sending your cart on WhatsApp is an order request, not a confirmed order. An order is confirmed only when our team confirms it with you on WhatsApp. We may decline or cancel an order, for example if an item is out of stock, and will tell you if so.</p>" +
          "<h2>Payment</h2><p>No payment is taken inside the app. Our team will share the available payment options with you on WhatsApp.</p>" +
          "<h2>Delivery</h2><p>" + esc(deliveryNote()) + "</p>" +
          "<h2>Returns and exchanges</h2><p>" + esc(CFG.returnPolicy) + "</p>" +
          "<h2>Use of the app</h2><p>Please use the app lawfully and do not attempt to interfere with its operation. The app, brand name, logo and content belong to " + esc(CFG.brand) + ".</p>" +
          "<h2>Liability</h2><p>The app is provided as is. To the extent permitted by law, we are not liable for indirect losses arising from its use.</p>" +
          "<h2>Changes</h2><p>We may update these terms. The version included in the latest app release applies.</p></div>"
      };
    },

    more: function () {
      function m(href, icon, label) { return '<a href="' + href + '" data-fwd>' + ic(icon) + '<span class="grow">' + label + "</span>" + ic("chevron") + "</a>"; }
      return {
        tab: "more", bar: "title", title: "More",
        html: '<div class="page-head"><h1 class="h1">More</h1></div><div class="menu" style="margin-top:12px;border-top:1px solid var(--line)">' +
          m("#/all", "grid", "All products") + (newProducts().length ? m("#/new", "sparkle", "New arrivals") : "") + (ANY_SALE ? m("#/sale", "tag", "On offer") : "") +
          m("#/support", "chat", "WhatsApp order support") + m("#/about", "info", "About us") + m("#/contact", "phone", "Contact us") +
          m("#/privacy", "shield", "Privacy policy") + m("#/terms", "file", "Terms &amp; conditions") + "</div>" +
          '<p class="note" style="text-align:center;margin-top:24px">' + esc(CFG.brand) + " &middot; Version " + esc(CFG.appVersion) + "</p>"
      };
    },

    search: function () {
      return {
        tab: "shop", bar: "inner", title: "Search", focusSearch: true,
        html: '<h1 class="sr">Search</h1><div class="search-box">' + ic("search") + '<label class="sr" for="q">Search styles</label><input id="q" type="search" placeholder="Search kurtis, sarees, dresses…" value="' + esc(ui.q) + '" autocomplete="off" enterkeyhint="search"></div>' +
          '<div id="results" class="pad">' + searchResults(ui.q) + "</div>"
      };
    },

    notfound: function () {
      return { tab: "home", bar: "inner", title: "Not found", html: emptyState("info", "We couldn't find that page", "It may have moved. Head back to the collection.", "Go to home", "#/home") };
    }
  };

  function searchHits(q) {
    q = q.trim().toLowerCase();
    if (!q) return null;
    var words = q.split(/\s+/);
    return PRODUCTS.filter(function (p) {
      var hay = (p.name + " " + p.fabric + " " + p.desc + " " + p.id + " " + cat(p.cat).name).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) !== -1; });
    });
  }
  function searchResults(q) {
    var res = searchHits(q);
    if (!res) return '<p class="muted" style="margin-top:20px">Type a style, fabric or category.</p>';
    if (!res.length) return '<p class="muted" style="margin-top:20px">No styles match "' + esc(q.trim()) + '". Try a different word, or ask us on WhatsApp.</p>';
    return '<p class="muted small" style="margin:6px 0 14px">' + res.length + (res.length === 1 ? " style" : " styles") + "</p>" + grid(res);
  }
  function field(id, label, type, val, attrs) {
    return '<div class="field"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + type + '" value="' + esc(val) + '" ' + (attrs || "") + '><div class="e" id="e-' + id + '" hidden></div></div>';
  }
  function totalsBlock(t) {
    var delivery = t.delivery === null ? "Confirmed on WhatsApp" : t.delivery === 0 ? (t.deliveryFree ? "Free" : money(0)) : money(t.delivery);
    return '<div class="totals"><div class="r"><span>' + (t.savings > 0 ? "Total MRP" : "Subtotal") + " (" + t.count + (t.count === 1 ? " item" : " items") + ")</span><span>" + money(t.mrpTotal) + "</span></div>" +
      (t.savings > 0 ? '<div class="r save"><span>Discount</span><span>- ' + money(t.savings) + "</span></div>" : "") +
      '<div class="r"><span>Delivery</span><span>' + delivery + "</span></div>" +
      '<div class="r grand"><span>Total</span><span>' + money(t.total) + "</span></div></div>";
  }
  function sizeChips(p, sel) {
    return p.sizes.map(function (s) {
      var out = p.soldOut.indexOf(s) !== -1;
      return '<button class="size" role="radio" data-act="pick-size" data-size="' + esc(s) + '" aria-checked="' + (sel === s) + '"' + (out ? ' disabled aria-label="' + esc(s) + ', sold out"' : "") + ">" + esc(s) + "</button>";
    }).join("");
  }
  function sizeGuide() {
    var rows = [["XS", 32, 26, 35], ["S", 34, 28, 37], ["M", 36, 30, 39], ["L", 38, 32, 41], ["XL", 40, 34, 43], ["XXL", 42, 36, 45]];
    return '<details class="guide"><summary>' + ic("ruler") + 'Size guide</summary><table><thead><tr><th>Size</th><th>Bust</th><th>Waist</th><th>Hip</th></tr></thead><tbody>' +
      rows.map(function (r) { return "<tr><td><b>" + r[0] + "</b></td><td>" + r[1] + '"</td><td>' + r[2] + '"</td><td>' + r[3] + '"</td></tr>'; }).join("") +
      '</tbody></table><p class="small muted" style="margin-bottom:10px">Body measurements in inches. If you are between sizes or unsure, ask us on WhatsApp.</p></details>';
  }

  // ------------------------------------------------------------------ router
  var ROUTES = [
    [/^$|^home$/, function () { return SCREENS.home(); }],
    [/^shop$/, function () { return SCREENS.shop(); }],
    [/^(new|all|sale)$/, function (m) { return SCREENS.list(m[1]); }],
    [/^c\/([\w-]+)$/, function (m) { return SCREENS.list(m[1]); }],
    [/^p\/([\w-]+)$/, function (m) { return SCREENS.product(m[1]); }],
    [/^wishlist$/, function () { return SCREENS.wishlist(); }],
    [/^cart$/, function () { return SCREENS.cart(); }],
    [/^summary$/, function () { return SCREENS.summary(); }],
    [/^support$/, function () { return SCREENS.support(); }],
    [/^about$/, function () { return SCREENS.about(); }],
    [/^contact$/, function () { return SCREENS.contact(); }],
    [/^privacy$/, function () { return SCREENS.privacy(); }],
    [/^terms$/, function () { return SCREENS.terms(); }],
    [/^more$/, function () { return SCREENS.more(); }],
    [/^search$/, function () { return SCREENS.search(); }]
  ];
  var TABS = [["home", "Home", "home", "#/home"], ["shop", "Shop", "grid", "#/shop"], ["wishlist", "Wishlist", "heart", "#/wishlist"], ["cart", "Cart", "bag", "#/cart"], ["more", "More", "more", "#/more"]];
  var TAB_ROOTS = ["home", "shop", "wishlist", "cart", "more"];

  function currentPath() { return (location.hash || "").replace(/^#\/?/, "").replace(/\/$/, ""); }
  function resolve() {
    var path = currentPath();
    for (var i = 0; i < ROUTES.length; i++) {
      var m = path.match(ROUTES[i][0]);
      if (m) return { path: path, screen: ROUTES[i][1](m) };
    }
    return { path: path, screen: SCREENS.notfound() };
  }

  function renderBar(s) {
    var bagBtn = '<a class="icon-btn" href="#/cart" data-tab aria-label="Cart">' + ic("bag") + '<span class="badge" data-badge="cart"></span></a>';
    var html;
    if (s.bar === "brand") {
      html = '<div class="bar"><a class="brand grow" href="#/home" data-tab aria-label="' + esc(CFG.brand) + ' home">' + LOGO + '<span class="w">BajiBaba</span><span class="f">Fashion</span></a>' +
        '<a class="icon-btn" href="#/search" data-fwd aria-label="Search">' + ic("search") + "</a>" +
        '<a class="icon-btn" href="#/wishlist" data-tab aria-label="Wishlist">' + ic("heart") + '<span class="badge" data-badge="wish"></span></a>' + bagBtn + "</div>";
    } else if (s.bar === "title") {
      html = '<div class="bar"><span class="bar-title grow" style="padding-left:4px">' + esc(s.title) + "</span>" +
        '<a class="icon-btn" href="#/search" data-fwd aria-label="Search">' + ic("search") + "</a>" + (s.tab === "cart" ? "" : bagBtn) + "</div>";
    } else {
      html = '<div class="bar"><button class="icon-btn" data-act="back" aria-label="Go back">' + ic("back") + '</button><span class="bar-title grow">' + esc(s.title) + "</span>" +
        (s.tab === "cart" ? "" : bagBtn) + "</div>";
    }
    $("#appbar").innerHTML = html;
  }
  function renderTabs(active) {
    $("#tabbar").innerHTML = TABS.map(function (t) {
      return '<a class="tab" href="' + t[3] + '" data-tab' + (t[0] === active ? ' aria-current="page"' : "") + '><span class="pill">' + ic(t[2]) +
        (t[0] === "cart" ? '<span class="badge" data-badge="cart"></span>' : t[0] === "wishlist" ? '<span class="badge" data-badge="wish"></span>' : "") + "</span><span>" + t[1] + "</span></a>";
    }).join("");
  }
  function updateBadges() {
    var c = store.cartCount(), w = store.wishCount();
    $$("[data-badge]").forEach(function (b) {
      var n = b.getAttribute("data-badge") === "cart" ? c : w;
      b.textContent = n > 99 ? "99+" : n; b.hidden = !n;
    });
  }

  var lastPath = null;
  function render(anim) {
    var r = resolve(), s = r.screen, view = $("#view");
    var y = window.pageYOffset || 0;
    document.title = s.title + " | " + CFG.brand;
    document.body.classList.toggle("no-tabs", !!s.noTabs);
    renderBar(s); renderTabs(s.tab);
    view.className = "";
    view.innerHTML = s.html;
    if (anim !== false) {
      void view.offsetWidth;
      var isTab = TAB_ROOTS.indexOf(r.path || "home") !== -1;
      view.className = lastPath === null ? "" : ui.dirForward ? "enter-fwd" : (isTab ? "enter-tab" : "enter-back");
      window.scrollTo(0, 0);
    } else { window.scrollTo(0, y); }
    ui.dirForward = false; lastPath = r.path;
    updateBadges();
    var cur = $('.chips [aria-current="true"]');
    if (cur) cur.parentNode.scrollLeft = Math.max(0, cur.offsetLeft - 24);
    if (s.onMount) s.onMount();
    if (s.focusSearch && anim !== false) { var q = $("#q"); if (q) q.focus(); }
  }

  function go(hash, replace) {
    if (replace) { ui.dirForward = false; location.replace(hash); } else { ui.dirForward = true; ui.depth++; location.hash = hash; }
  }
  window.addEventListener("hashchange", function () { closeSheet(); closeViewer(); render(); });
  window.addEventListener("popstate", function () { if (ui.depth > 0 && !ui.dirForward) ui.depth--; });

  // ------------------------------------------------------------------ actions
  function sizeSheet(pid) {
    var p = store.product(pid); if (!p) return;
    var avail = availableSizes(p);
    ui.sheetPid = pid; ui.sheetSize = ui.sel[pid] || (avail.length === 1 ? avail[0] : null);
    openSheet('<div class="sheet-head"><div class="th"><img src="' + p.img[0] + '" alt=""></div><div class="nm">' + esc(p.name) + priceHtml(p) + '</div><button class="icon-btn" data-act="close-sheet" aria-label="Close">' + ic("close") + "</button></div>" +
      '<div class="lbl"><span>Select size</span></div><div class="sizes" id="sheet-sizes" role="radiogroup" aria-label="Size">' + sizeChips(p, ui.sheetSize) + "</div>" +
      '<div class="size-err" id="sheet-err" hidden>Choose a size to continue.</div>' +
      (p.sizes.length === 1 && p.sizes[0] === "Free Size" ? "" : sizeGuide()) +
      '<div style="margin-top:18px"><button class="btn" data-act="sheet-add">' + ic("bag") + "Add to cart</button></div>");
  }
  function listSizes(base) {
    var sizes = [];
    base.forEach(function (p) { p.sizes.forEach(function (s) { if (sizes.indexOf(s) === -1) sizes.push(s); }); });
    return sizes.sort(function (a, b) { return sizeRank(a) - sizeRank(b); });
  }
  function filterSheet() {
    var base = baseList(ui.listKey);
    openSheet('<div class="sheet-head"><h2 class="h2" style="flex:1">Filter</h2><button class="icon-btn" data-act="close-sheet" aria-label="Close">' + ic("close") + "</button></div>" +
      '<div id="filter-body">' + filterBody(listSizes(base), getF(ui.listKey), base) + "</div>");
  }
  function filterBody(sizes, f, base) {
    var n = applyFilters(base, f).length;
    return '<div class="lbl"><span>Size</span></div><div class="sizes">' + sizes.map(function (s) {
      return '<button class="size" data-act="f-size" data-size="' + esc(s) + '" aria-pressed="' + (f.sizes.indexOf(s) !== -1) + '">' + esc(s) + "</button>";
    }).join("") + "</div>" +
      '<div class="lbl"><span>Show only</span></div><div class="stack">' +
      '<button class="toggle" data-act="f-sale" role="switch" aria-checked="' + f.sale + '"><span>On sale</span><i></i></button>' +
      '<button class="toggle" data-act="f-stock" role="switch" aria-checked="' + f.stock + '"><span>In stock</span><i></i></button></div>' +
      '<div class="stack" style="margin-top:20px"><button class="btn" data-act="close-sheet"' + (n ? "" : " disabled") + ">Show " + n + (n === 1 ? " style" : " styles") + '</button><button class="btn line" data-act="f-clear">Clear all</button></div>';
  }
  function refreshFilterSheet() {
    var base = baseList(ui.listKey), el = $("#filter-body");
    if (el) el.innerHTML = filterBody(listSizes(base), getF(ui.listKey), base);
    render(false);   // the listing behind the sheet updates live
  }
  function addToCart(pid, size, fromSheet) {
    try {
      store.addToCart(pid, size, 1);
    } catch (e) {
      var err = $(fromSheet ? "#sheet-err" : "#size-err"), box = $(fromSheet ? "#sheet-sizes" : "#sizes");
      if (err) err.hidden = false;
      if (box) box.classList.add("err");
      return false;
    }
    ui.sel[pid] = size;
    if (fromSheet) closeSheet();
    toast("Added to cart (" + size + ")", "View cart", "#/cart");
    return true;
  }
  function confirmClear() {
    openSheet('<h2 class="h2" style="margin-bottom:6px">Clear your cart?</h2><p class="muted" style="margin-bottom:18px">All items will be removed. Your wishlist stays as it is.</p>' +
      '<div class="stack"><button class="btn" data-act="clear-yes">Clear cart</button><button class="btn line" data-act="close-sheet">Keep items</button></div>');
  }
  function readForm() {
    return { name: ($("#cust-name") || {}).value || "", phone: ($("#cust-phone") || {}).value || "", address: ($("#cust-address") || {}).value || "", note: ($("#cust-note") || {}).value || "" };
  }
  function showErr(id, msg) {
    var inp = $("#" + id), e = $("#e-" + id);
    if (inp) inp.setAttribute("aria-invalid", msg ? "true" : "false");
    if (e) { e.hidden = !msg; e.textContent = msg || ""; }
  }
  function validateOrder() {
    var c = readForm(), bad = null, digits = c.phone.replace(/\D/g, "");
    showErr("cust-name", ""); showErr("cust-phone", ""); showErr("cust-address", "");
    if (c.name.trim().length < 2) { showErr("cust-name", "Enter your name."); bad = bad || "cust-name"; }
    if (c.phone.trim() && (digits.length < 7 || digits.length > 15)) { showErr("cust-phone", "Enter a valid phone number, or leave it blank."); bad = bad || "cust-phone"; }
    if (c.address.trim().length < 10) { showErr("cust-address", "Enter your full delivery address."); bad = bad || "cust-address"; }
    if (bad) { var el = $("#" + bad); el.focus(); if (el.scrollIntoView) el.scrollIntoView(false); return null; }
    return c;
  }
  function copyText(text) {
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0;top:0";
      document.body.appendChild(ta); ta.select(); var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta); return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
    }
    return Promise.resolve(fallback());
  }

  document.addEventListener("click", function (ev) {
    var a = ev.target.closest("a[href^='#']");
    if (a && !ev.defaultPrevented) {
      if (a.hasAttribute("data-tab")) { ev.preventDefault(); if (location.hash !== a.getAttribute("href")) go(a.getAttribute("href"), true); else window.scrollTo(0, 0); return; }
      if (a.getAttribute("href") !== (location.hash || "#/home")) { ui.dirForward = true; ui.depth++; }
    }
    var t = ev.target.closest("[data-act]"); if (!t) return;
    var act = t.getAttribute("data-act"), id = t.getAttribute("data-id"), key = t.getAttribute("data-key");
    switch (act) {
      case "wish": {
        var on = store.toggleWish(id);
        $$('[data-act="wish"][data-id="' + id + '"]').forEach(function (b) {
          b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
          b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
        });
        updateBadges();
        toast(on ? "Saved to wishlist" : "Removed from wishlist", on ? "View" : "", "#/wishlist");
        if (currentPath() === "wishlist" && !on) setTimeout(function () { render(false); }, 220);
        break;
      }
      case "quick": sizeSheet(id); break;
      case "zoom": { var pz = store.product(currentPath().replace(/^p\//, "")); if (pz) openViewer(pz, parseInt(t.getAttribute("data-i"), 10) || 0); break; }
      case "close-viewer": closeViewer(); break;
      case "pick-size": {
        var size = t.getAttribute("data-size"), inSheet = !!t.closest(".sheet");
        if (inSheet) ui.sheetSize = size; else ui.sel[$(".action-bar [data-act=add-main]").getAttribute("data-id")] = size;
        var group = t.parentNode;
        $$(".size", group).forEach(function (b) { b.setAttribute("aria-checked", b === t ? "true" : "false"); });
        group.classList.remove("err");
        var er = $(inSheet ? "#sheet-err" : "#size-err"); if (er) er.hidden = true;
        break;
      }
      case "add-main": {
        var sel = ui.sel[id];
        if (!sel) sizeSheet(id); else addToCart(id, sel, false);
        break;
      }
      case "sheet-add":
        if (!ui.sheetSize) { var e1 = $("#sheet-err"); if (e1) e1.hidden = false; $("#sheet-sizes").classList.add("err"); }
        else addToCart(ui.sheetPid, ui.sheetSize, true);
        break;
      case "close-sheet": closeSheet(); break;
      case "open-filter": filterSheet(); break;
      case "f-size": {
        var f1 = getF(ui.listKey), s1 = t.getAttribute("data-size"), i1 = f1.sizes.indexOf(s1);
        if (i1 === -1) f1.sizes.push(s1); else f1.sizes.splice(i1, 1);
        refreshFilterSheet(); break;
      }
      case "f-sale": getF(ui.listKey).sale = !getF(ui.listKey).sale; refreshFilterSheet(); break;
      case "f-stock": getF(ui.listKey).stock = !getF(ui.listKey).stock; refreshFilterSheet(); break;
      case "f-clear": ui.filt[ui.listKey] = { sizes: [], sale: false, stock: false }; refreshFilterSheet(); break;
      case "f-clear-page": ui.filt[ui.listKey] = { sizes: [], sale: false, stock: false }; render(false); break;
      case "inc": case "dec": {
        var line = store.lines().filter(function (l) { return l.key === key; })[0];
        if (line) { store.setQty(key, line.qty + (act === "inc" ? 1 : -1)); render(false); }
        break;
      }
      case "remove": store.remove(key); render(false); toast("Removed from cart"); break;
      case "remove-unavail": store.removeUnavailable(); render(false); toast("Unavailable items removed"); break;
      case "save-later": {
        var ln = store.lines().filter(function (l) { return l.key === key; })[0];
        if (ln) { if (!store.isWished(ln.product.id)) store.toggleWish(ln.product.id); store.remove(key); render(false); toast("Saved to wishlist", "View", "#/wishlist"); }
        break;
      }
      case "ask-clear": confirmClear(); break;
      case "clear-yes": store.clearCart(); closeSheet(); render(false); toast("Cart cleared"); break;
      case "back": if (ui.depth > 0) history.back(); else go("#/home", true); break;
      case "sort": break;
      case "wa-text": openWhatsApp(t.getAttribute("data-text")); break;
      case "send-order": {
        var c = validateOrder(); if (!c) break;
        store.saveCustomer(c);
        var prep = store.prepareOrder(c);
        if (prep.mode === "paste") {   // very large order: copy the full text, open the chat with a short greeting
          copyText(prep.text).then(function (done) {
            toast(done ? "Order copied. Paste it into the WhatsApp chat." : "Order is long. Use Copy order text, then paste it in WhatsApp.");
            setTimeout(function () { openWhatsApp(null, prep.url); }, 700);
          });
        } else {
          openWhatsApp(null, prep.url);
          toast("Opening WhatsApp. Your cart stays saved until you clear it.");
        }
        break;
      }
      case "copy-order": {
        var c2 = readForm(); store.saveCustomer(c2);
        copyText(store.buildOrderMessage(c2)).then(function (ok) { toast(ok ? "Order text copied" : "Could not copy. Use the preview to copy it."); });
        break;
      }
    }
  });
  // keyboard: Enter/Space on a gallery photo opens the viewer; Escape closes overlays
  document.addEventListener("keydown", function (ev) {
    if ((ev.key === "Enter" || ev.key === " ") && ev.target.getAttribute && ev.target.getAttribute("data-act") === "zoom") { ev.preventDefault(); ev.target.click(); }
    if (ev.key === "Escape") { if (ui.viewerOpen) closeViewer(); else if (ui.sheetOpen) closeSheet(); }
  });

  document.addEventListener("change", function (ev) {
    if (ev.target.id === "sort") { ui.sort = ev.target.value; render(false); }
  });
  document.addEventListener("input", function (ev) {
    var id = ev.target.id;
    if (id === "q") {
      ui.q = ev.target.value; $("#results").innerHTML = searchResults(ui.q);
    } else if (/^cust-/.test(id)) {
      var c = readForm(); store.saveCustomer(c);
      var pv = $("#preview"); if (pv) pv.textContent = store.buildOrderMessage(c);
      if (ev.target.getAttribute("aria-invalid") === "true") showErr(id, "");
    }
  });

  // hardware back button (called from MainActivity.kt)
  window.BB = {
    handleBack: function () {
      if (ui.viewerOpen) { closeViewer(); return true; }
      if (ui.sheetOpen) { closeSheet(); return true; }
      var sp = $("#splash"); if (sp && !sp.classList.contains("hide")) return true;
      var p = currentPath();
      // On another main tab with nothing behind it, go Home first instead of leaving the app.
      if (ui.depth === 0 && TAB_ROOTS.indexOf(p) !== -1 && p !== "home") { go("#/home", true); return true; }
      return false; // otherwise the Android side goes back in history, or closes the app from Home
    }
  };

  store.onChange(updateBadges);

  // ------------------------------------------------------------------ start
  if (!location.hash) location.replace("#/home");
  render();
  setTimeout(function () {
    var sp = $("#splash"); if (!sp) return;
    sp.classList.add("hide");
    setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 600);
  }, 1500);
})();
