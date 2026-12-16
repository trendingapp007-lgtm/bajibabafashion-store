/* BajiBaba Fashion - catalogue validation + normalisation.
   Reads the shop owner's friendly product data (js/products.js) and produces the clean structures the app uses.
   Pure logic (no DOM): tested in Node by web-tests/catalog.test.js and tools/validate_catalog.js.

   Owner-facing product fields (see products.js and PRODUCTS.md):
     id, name, category, price (regular price), salePrice (optional discount price),
     description, sizes, soldOutSizes, images, fabric, care, isNew, popular, inStock          */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BBCatalog = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var PLACEHOLDER_IMG = "img/placeholder.svg";
  var DEFAULT_CARE = "Gentle machine wash cold, dry in shade";

  function list(v) {
    if (Array.isArray(v)) return v.map(function (x) { return String(x).trim(); }).filter(Boolean);
    if (typeof v === "string") return v.split(/[;,|]/).map(function (x) { return x.trim(); }).filter(Boolean);
    return [];
  }
  function size(s) {
    if (/^free(\s*size)?$|^one\s*size$/i.test(s)) return "Free Size";
    return s.length <= 4 ? s.toUpperCase() : s;        // xs -> XS, 38 stays 38, "Free Size" handled above
  }
  function money(v) {
    if (v === "" || v === null || v === undefined) return NaN;
    if (typeof v === "number") return isFinite(v) ? Math.round(v) : NaN;
    var m = String(v).match(/\d[\d,]*(?:\.\d+)?/);          // finds 1,299 in "Rs. 1,299/-" or "\u20B91,299"
    return m ? Math.round(Number(m[0].replace(/,/g, ""))) : NaN;
  }
  function bool(v) { return v === true || /^(yes|y|true|1)$/i.test(String(v == null ? "" : v).trim()); }
  /** Image paths must be plain relative file paths inside the app (no quotes, brackets, "..", or URL schemes). */
  function safeImg(p) { return /^[A-Za-z0-9_\-\.\/ ]+$/.test(p) && p.indexOf("..") === -1 && !/^\//.test(p); }
  function slug(s) { return /^[a-z0-9][a-z0-9-]*$/.test(s); }

  /** Returns { categories, products, problems:[{level:'error'|'warning', id, message}] } */
  function normalize(raw) {
    var problems = [];
    function add(level, id, message) { problems.push({ level: level, id: id || "", message: message }); }
    raw = raw || {};
    var rawCats = Array.isArray(raw.categories) ? raw.categories : [];
    var rawProducts = Array.isArray(raw.products) ? raw.products : [];

    // ---- categories
    var cats = [], catIds = {};
    rawCats.forEach(function (c) {
      var id = String((c && c.id) || "").trim();
      if (!slug(id)) return add("error", id, "Category needs an id using lowercase letters, numbers and dashes.");
      if (catIds[id]) return add("error", id, "Duplicate category id.");
      var name = String(c.name || "").trim() || id;
      catIds[id] = true;
      var cimg = String(c.image || c.img || "").trim();
      if (cimg && !safeImg(cimg)) { add("warning", id, "category image path is not allowed, so it was ignored."); cimg = ""; }
      cats.push({ id: id, name: name, short: String(c.short || name).trim(), blurb: String(c.blurb || "").trim(), img: cimg });
    });
    if (!cats.length) add("error", "", "No categories defined.");

    // ---- products
    var seen = {}, products = [];
    rawProducts.forEach(function (r, i) {
      var id = String((r && r.id) || "").trim(), label = id || "row " + (i + 1);
      var errs = 0;
      function err(m) { add("error", label, m); errs++; }
      if (!slug(id)) err("id is required (lowercase letters, numbers, dashes), e.g. \"kurti-rose-01\".");
      else if (seen[id]) err("duplicate product id \"" + id + "\".");
      var name = String(r.name || "").trim();
      if (!name) err("name is required.");
      var category = String(r.category || "").trim();
      if (!catIds[category]) err("category \"" + category + "\" does not exist. Use one of: " + Object.keys(catIds).join(", ") + ".");
      var price = money(r.price);
      if (!(price > 0)) err("price (regular price) must be a number greater than 0.");
      if (errs) return;

      var sale = money(r.salePrice);
      var hasSaleField = !(r.salePrice === "" || r.salePrice === null || r.salePrice === undefined);
      var selling = price;
      if (hasSaleField) {
        if (!(sale > 0)) add("warning", id, "salePrice is not a valid number, so it was ignored.");
        else if (sale >= price) add("warning", id, "salePrice (" + sale + ") is not lower than price (" + price + "), so it was ignored.");
        else selling = sale;
      }

      var sizes = list(r.sizes).map(size);
      if (!sizes.length) { sizes = ["Free Size"]; add("warning", id, "no sizes given, using \"Free Size\"."); }
      sizes = sizes.filter(function (s, k) { return sizes.indexOf(s) === k; });
      var soldOut = list(r.soldOutSizes).map(size).filter(function (s) { return sizes.indexOf(s) !== -1; });
      list(r.soldOutSizes).map(size).forEach(function (s) { if (sizes.indexOf(s) === -1) add("warning", id, "soldOutSizes has \"" + s + "\" which is not in sizes."); });

      var images = list(r.images).filter(function (f) {
        if (safeImg(f)) return true;
        add("warning", id, "image path \"" + f + "\" is not allowed (use a plain file path like img/photo.jpg), so it was ignored.");
        return false;
      });
      if (!images.length) { images = [PLACEHOLDER_IMG]; add("warning", id, "no images given, a placeholder is shown."); }
      var inStock = r.inStock === undefined || r.inStock === "" ? true : bool(r.inStock);
      var desc = String(r.description || "").trim();
      if (!desc) add("warning", id, "description is empty.");

      seen[id] = true;
      products.push({
        id: id, cat: category, name: name, price: selling, mrp: price, desc: desc,
        sizes: sizes, soldOut: soldOut, inStock: inStock, img: images,
        fabric: String(r.fabric || "").trim(), care: String(r.care || "").trim() || DEFAULT_CARE,
        isNew: bool(r.isNew), popular: bool(r.popular)
      });
    });
    if (!products.length) add("error", "", "No valid products found.");

    // category cover image falls back to its first product's image
    cats.forEach(function (c) {
      if (!c.img) { var p = products.filter(function (x) { return x.cat === c.id; })[0]; c.img = p ? p.img[0] : PLACEHOLDER_IMG; }
      if (!products.some(function (x) { return x.cat === c.id; })) add("warning", c.id, "category has no products yet.");
    });
    return { categories: cats, products: products, problems: problems };
  }

  return { normalize: normalize, PLACEHOLDER_IMG: PLACEHOLDER_IMG };
});
