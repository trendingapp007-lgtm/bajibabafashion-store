/* ==========================================================================================
   BajiBaba Fashion - STORE SETTINGS  (the one file you edit to set up your shop)
   After editing, rebuild the app. Nothing else needs to change.
   ========================================================================================== */
window.BB_CONFIG = {
  brand: "BajiBaba Fashion",
  currencySymbol: "\u20B9",

  /* ---------- WHATSAPP ORDERS  (set this one number and every WhatsApp button uses it) ----------
     Type the number the way you normally write it, for example:
         "9876543210"   or   "+91 98765 43210"   or   "098765 43210"
     Customers' orders, support questions and "ask about this style" messages all go to this number.
     Leave it empty ("") and WhatsApp will ask the customer to choose a contact (not recommended for launch). */
  whatsappNumber: "+919032932964",
  defaultCountryCode: "91",            // added automatically when you type a 10-digit local number (91 = India)
  orderGreeting: "Hello {brand}! I would like to place an order.",   // first line of every order message

  /* ---------- CONTACT DETAILS (shown on the Contact screen when filled in) ---------- */
  phone: "+91 90329 32964",
  email: "support@bajibabafashion.online",
  address: "Khammam, Telangana",
  hours: "Mon - Sat: 10:00 AM - 8:00 PM",                           // e.g. "Mon-Sat, 10 am - 7 pm"

  /* ---------- DELIVERY ----------
     deliveryFee: null  -> delivery charges are confirmed with the customer on WhatsApp (default)
     deliveryFee: 80    -> Rs. 80 is added to every order
     deliveryFee: 0     -> delivery is free
     freeDeliveryAbove: 2000 -> orders of Rs. 2,000 or more get free delivery (use with a deliveryFee above 0) */
  deliveryFee: null,
  freeDeliveryAbove: null,
  deliveryNote: "",                    // leave empty for an automatic note, or write your own sentence
  returnPolicy: "Return and exchange terms are shared by our team on WhatsApp when your order is confirmed.",

  /* ---------- HOME SCREEN TEXT ---------- */
  announcement: "Order on WhatsApp: pick your styles, send your cart, we confirm the rest.",   // "" hides the strip
  heroTitle: "New season,\nnew drapes.",
  heroText: "Kurtis, sarees, dresses and co-ord sets for every occasion, ordered in a few taps on WhatsApp.",
  heroButton: "Shop new arrivals",

  /* ---------- OTHER ---------- */
  appVersion: "1.1.1",                 // shown on the More screen (keep in step with versionName in app/build.gradle.kts)
  lastUpdated: "November 2026",        // date shown on Privacy Policy and Terms
  developerMode: false                 // true = show catalogue/setup problems on the Home screen while you set up
};
