/* BajiBaba Fashion - cart, wishlist, recently viewed and order-message logic.
   Pure logic (no DOM) so it can be unit tested in Node: `node web-tests/store.test.js`. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BBStore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var KEY_CART = "bb_cart_v1", KEY_WISH = "bb_wish_v1", KEY_CUST = "bb_customer_v1", KEY_RECENT = "bb_recent_v1";
  var MAX_QTY = 10, MAX_RECENT = 12, MAX_LINK = 3000;

  /** Indian digit grouping: 1234567 -> 12,34,567 */
  function fmt(n, symbol) {
    n = Math.round(Number(n) || 0);
    var s = String(Math.abs(n)), last = s.slice(-3), rest = s.slice(0, -3);
    if (rest) last = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last;
    return (n < 0 ? "-" : "") + (symbol === undefined ? "\u20B9" : symbol) + last;
  }

  /** Turns whatever the owner typed into the digits WhatsApp needs (country code + number).
   *  "+91 98765-43210", "09876543210", "9876543210" (with defaultCountryCode "91") -> "919876543210" */
  function normalizeNumber(number, defaultCountryCode) {
    var d = String(number || "").replace(/\D/g, "");
    var cc = String(defaultCountryCode || "").replace(/\D/g, "");
    if (!d) return "";
    if (d.indexOf("00") === 0) d = d.slice(2);                         // 0091... -> 91...
    else if (d.charAt(0) === "0") d = d.replace(/^0+/, "");            // 098765... -> 98765...
    if (cc && d.length === 10) d = cc + d;                             // local 10-digit number
    return d;
  }
  /** "missing" (nothing set), "invalid" (not 8-15 digits) or "ok" */
  function whatsappStatus(number, defaultCountryCode) {
    if (!String(number || "").replace(/\D/g, "")) return "missing";
    var d = normalizeNumber(number, defaultCountryCode);
    return d.length >= 8 && d.length <= 15 ? "ok" : "invalid";
  }
  function whatsappUrl(number, text, defaultCountryCode) {
    var d = whatsappStatus(number, defaultCountryCode) === "ok" ? normalizeNumber(number, defaultCountryCode) : "";
    return "https://wa.me/" + d + "?text=" + encodeURIComponent(text || "");
  }

  function createStore(opts) {
    var storage = opts.storage, products = opts.products, cfg = opts.config || {};
    var byId = {}; products.forEach(function (p) { byId[p.id] = p; });
    var listeners = [];

    function read(key, fallback) {
      try { var raw = storage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
    }
    function write(key, val) {
      try { storage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
    }
    function emit() { listeners.forEach(function (fn) { try { fn(); } catch (e) {} }); }

    // ---- load + sanitise (survives corrupt storage, or products/sizes removed from the catalogue)
    var cart = (function () {
      var raw = read(KEY_CART, []);
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (l) {
        return l && byId[l.id] && byId[l.id].sizes.indexOf(l.size) !== -1 && isFinite(l.qty) && l.qty > 0;
      }).map(function (l) { return { id: l.id, size: l.size, qty: Math.min(MAX_QTY, Math.floor(l.qty)) }; });
    })();
    var wish = (function () {
      var raw = read(KEY_WISH, []);
      return Array.isArray(raw) ? raw.filter(function (id, i) { return byId[id] && raw.indexOf(id) === i; }) : [];
    })();
    var recent = (function () {
      var raw = read(KEY_RECENT, []);
      return Array.isArray(raw) ? raw.filter(function (id, i) { return byId[id] && raw.indexOf(id) === i; }).slice(0, MAX_RECENT) : [];
    })();
    var customer = (function () {
      var c = read(KEY_CUST, {});
      return { name: String(c.name || ""), phone: String(c.phone || ""), address: String(c.address || ""), note: String(c.note || "") };
    })();

    function lineKey(id, size) { return id + "|" + size; }
    function sizeOk(id, size) {
      var p = byId[id]; return !!p && p.inStock !== false && p.sizes.indexOf(size) !== -1 && p.soldOut.indexOf(size) === -1;
    }

    var api = {
      MAX_QTY: MAX_QTY,
      fmt: function (n) { return fmt(n, cfg.currencySymbol); },
      product: function (id) { return byId[id] || null; },
      onChange: function (fn) { listeners.push(fn); },

      // ---- cart
      lines: function () {
        return cart.map(function (l) {
          var p = byId[l.id];
          return { key: lineKey(l.id, l.size), product: p, size: l.size, qty: l.qty, lineTotal: p.price * l.qty, lineMrp: p.mrp * l.qty, available: sizeOk(l.id, l.size) };
        });
      },
      cartCount: function () { return cart.reduce(function (n, l) { return n + l.qty; }, 0); },
      /** Totals only count lines that are still available. Delivery is null when the shop confirms it on WhatsApp. */
      totals: function () {
        var t = { count: 0, subtotal: 0, mrpTotal: 0, savings: 0, unavailable: 0, delivery: null, deliveryFree: false, total: 0 };
        cart.forEach(function (l) {
          var p = byId[l.id];
          if (!sizeOk(l.id, l.size)) { t.unavailable++; return; }
          t.count += l.qty; t.subtotal += p.price * l.qty; t.mrpTotal += p.mrp * l.qty;
        });
        t.savings = t.mrpTotal - t.subtotal;
        var fee = cfg.deliveryFee, free = cfg.freeDeliveryAbove;
        if (typeof fee === "number" && fee >= 0 && t.count > 0) {
          t.delivery = (typeof free === "number" && t.subtotal >= free) ? 0 : fee;
          t.deliveryFree = t.delivery === 0 && fee > 0;
        }
        t.total = t.subtotal + (t.delivery || 0);
        return t;
      },
      isSizeAvailable: function (id, size) { return sizeOk(id, size); },
      addToCart: function (id, size, qty) {
        var p = byId[id];
        if (!p) throw new Error("Product not found");
        if (p.inStock === false) throw new Error("This product is sold out");
        if (!size) throw new Error("Please select a size");
        if (!sizeOk(id, size)) throw new Error("That size is not available");
        qty = Math.max(1, Math.floor(qty || 1));
        var key = lineKey(id, size), line = cart.filter(function (l) { return lineKey(l.id, l.size) === key; })[0];
        if (line) line.qty = Math.min(MAX_QTY, line.qty + qty);
        else cart.push({ id: id, size: size, qty: Math.min(MAX_QTY, qty) });
        write(KEY_CART, cart); emit();
      },
      setQty: function (key, qty) {
        qty = Math.floor(qty);
        if (qty <= 0) return api.remove(key);
        cart.forEach(function (l) { if (lineKey(l.id, l.size) === key) l.qty = Math.min(MAX_QTY, qty); });
        write(KEY_CART, cart); emit();
      },
      remove: function (key) {
        cart = cart.filter(function (l) { return lineKey(l.id, l.size) !== key; });
        write(KEY_CART, cart); emit();
      },
      /** Remove every line that can no longer be ordered (sold out or removed sizes). */
      removeUnavailable: function () {
        cart = cart.filter(function (l) { return sizeOk(l.id, l.size); });
        write(KEY_CART, cart); emit();
      },
      clearCart: function () { cart = []; write(KEY_CART, cart); emit(); },

      // ---- wishlist
      isWished: function (id) { return wish.indexOf(id) !== -1; },
      toggleWish: function (id) {
        if (!byId[id]) return false;
        var i = wish.indexOf(id);
        if (i === -1) wish.unshift(id); else wish.splice(i, 1);
        write(KEY_WISH, wish); emit();
        return i === -1;
      },
      wishlist: function () { return wish.map(function (id) { return byId[id]; }); },
      wishCount: function () { return wish.length; },

      // ---- recently viewed
      viewed: function (id) {
        if (!byId[id]) return;
        recent = [id].concat(recent.filter(function (x) { return x !== id; })).slice(0, MAX_RECENT);
        write(KEY_RECENT, recent);
      },
      recent: function (excludeId) {
        return recent.filter(function (id) { return id !== excludeId; }).map(function (id) { return byId[id]; });
      },

      // ---- customer details (saved so they only have to be typed once)
      customer: function () { return { name: customer.name, phone: customer.phone, address: customer.address, note: customer.note }; },
      saveCustomer: function (c) {
        ["name", "phone", "address", "note"].forEach(function (k) { if (c[k] !== undefined) customer[k] = String(c[k]); });
        write(KEY_CUST, customer);
      },

      // ---- WhatsApp
      whatsappStatus: function () { return whatsappStatus(cfg.whatsappNumber, cfg.defaultCountryCode); },
      whatsappNumber: function () { return api.whatsappStatus() === "ok" ? normalizeNumber(cfg.whatsappNumber, cfg.defaultCountryCode) : ""; },
      whatsappUrl: function (text) { return whatsappUrl(cfg.whatsappNumber, text, cfg.defaultCountryCode); },
      /** Chooses how to hand the order to WhatsApp so the link never gets too long:
       *  "full" (normal), "compact" (shorter lines) or "paste" (short greeting opens the chat and the app copies the full order).
       *  Returns { mode, url, text } where text is the full order message. */
      prepareOrder: function (c) {
        var limit = cfg.maxWhatsappLinkLength || MAX_LINK;
        var full = api.buildOrderMessage(c), u = api.whatsappUrl(full);
        if (u.length <= limit) return { mode: "full", url: u, text: full };
        var compact = api.buildOrderMessage(c, true); u = api.whatsappUrl(compact);
        if (u.length <= limit) return { mode: "compact", url: u, text: compact };
        var greeting = (cfg.orderGreeting || "Hello {brand}! I would like to place an order.").replace("{brand}", cfg.brand || "BajiBaba Fashion");
        return { mode: "paste", url: api.whatsappUrl(greeting + " (" + api.totals().count + " items - details below)"), text: full };
      },
      buildOrderMessage: function (c, compact) {
        c = c || customer;
        var t = api.totals(), out = [];
        var brand = cfg.brand || "BajiBaba Fashion";
        out.push((cfg.orderGreeting || "Hello {brand}! I would like to place an order.").replace("{brand}", brand), "", "*My order*");
        api.lines().filter(function (l) { return l.available; }).forEach(function (l, i) {
          if (compact) {   // one line per item, used only when the WhatsApp link would otherwise get very long
            out.push((i + 1) + ". " + l.product.name + " [" + l.product.id.toUpperCase() + "] " + l.size + " x" + l.qty + " " + api.fmt(l.lineTotal));
            return;
          }
          out.push((i + 1) + ". " + l.product.name + "  [" + l.product.id.toUpperCase() + "]");
          out.push("    Size: " + l.size + "  |  Qty: " + l.qty + "  |  " + api.fmt(l.lineTotal));
        });
        out.push("");
        if (t.savings > 0) out.push("Discount: -" + api.fmt(t.savings));
        if (t.delivery === null) {
          out.push("*Total: " + api.fmt(t.total) + "* (" + t.count + (t.count === 1 ? " item" : " items") + ", delivery charges not included)");
        } else {
          out.push("Items: " + api.fmt(t.subtotal) + " (" + t.count + (t.count === 1 ? " item" : " items") + ")");
          out.push("Delivery: " + (t.delivery === 0 ? "Free" : api.fmt(t.delivery)));
          out.push("*Total: " + api.fmt(t.total) + "*");
        }
        out.push("", "*Delivery details*");
        out.push("Name: " + (c.name || "-"));
        if (c.phone) out.push("Phone: " + c.phone);
        out.push("Address: " + (c.address || "-"));
        if (c.note) out.push("Note: " + c.note);
        out.push("", "Please confirm availability" + (t.delivery === null ? ", delivery charges" : "") + " and how to pay. Thank you!");
        return out.join("\n");
      }
    };
    return api;
  }

  return { createStore: createStore, fmt: fmt, whatsappUrl: whatsappUrl, normalizeNumber: normalizeNumber, whatsappStatus: whatsappStatus };
});
