/* ---------- Auto-update: reload if a newer version is published ----------
   When publishing changes, bump SITE_VERSION here, "version" in version.json,
   and the ?v= numbers on styles.css / script.js in index.html. */
const SITE_VERSION = 7;
(async () => {
  try {
    const res = await fetch("version.json", { cache: "no-store" });
    const { version } = await res.json();
    const key = "mbachaat-refreshed-to";
    if (version !== SITE_VERSION && sessionStorage.getItem(key) !== String(version)) {
      sessionStorage.setItem(key, String(version));
      await fetch(location.href, { cache: "reload" });
      location.reload();
    }
  } catch (err) { /* offline or local file - ignore */ }
})();
/* ================= Settings - edit these ================= */
// WhatsApp number that receives orders: country code + number, digits only.
const WHATSAPP_NUMBER = "919876543210";

// Menu: prices are in Indian rupees.
const MENU = [
  { id: "pani-puri", name: "Pani Puri", price: 40, serving: "6 puris", tag: "", img: "images/pani-puri.jpg",
    desc: "Crispy puris filled with spiced potato and chickpeas, served with tangy pudina pani and sweet chutney." },
  { id: "sev-puri", name: "Sev Puri", price: 50, serving: "6 puris", tag: "\u2B50 Bestseller", img: "images/sev-puri.jpg",
    desc: "Flat crispy puris topped with potato, onion, green and tamarind chutneys and a heap of fine sev." },
  { id: "bhel-puri", name: "Bhel Puri", price: 50, serving: "6 puris", tag: "", img: "images/bhel-puri.jpg",
    desc: "Puffed rice tossed with onion, tomato, peanuts, sev and chutneys, served with crispy puris." },
  { id: "nacho-chaat", name: "Nacho Chaat", price: 100, serving: "1 plate", tag: "Must Try", img: "images/nacho-chaat.jpg",
    desc: "Crunchy nachos loaded with chole, curd, chutneys, onion, sev and pomegranate. Desi meets Mexican!" },
  // Drinks (no spice level)
  { id: "kokam-sharbat", name: "Kokam Sharbat", price: 30, serving: "1 glass", tag: "Cooling", img: "images/kokam-sharbat.jpg", drink: true,
    desc: "Chilled Konkan-style kokam cooler with a pinch of jeera and black salt. Sweet, tangy and refreshing." },
  { id: "lemonade", name: "Fresh Lemonade", price: 30, serving: "1 glass", tag: "", img: "images/lemonade.jpg", drink: true,
    desc: "Freshly squeezed lemons with mint and a hint of chaat masala, served ice-cold." },
];
const DELIVERY_FEE = 5; // rupees, added only for delivery orders
const SPICE_LEVELS = ["Mild", "Medium", "Teekha"];
const MAX_QTY = 20;
/* ========================================================= */

const rupees = (n) => "\u20B9" + n.toLocaleString("en-IN");
const $ = (id) => document.getElementById(id);
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- Cart state (saved in the browser) ---------- */
let cart = [];
try { cart = JSON.parse(localStorage.getItem("mbaCart")) || []; } catch (e) { cart = []; }
cart = cart.filter((l) => MENU.some((m) => m.id === l.id)); // drop items no longer on the menu
const saveCart = () => localStorage.setItem("mbaCart", JSON.stringify(cart));
const dishOf = (id) => MENU.find((m) => m.id === id);
const cartCount = () => cart.reduce((n, l) => n + l.qty, 0);
const cartTotal = () => cart.reduce((n, l) => n + l.qty * dishOf(l.id).price, 0);

function addToCart(id, qty, spice) {
  const existing = cart.find((l) => l.id === id && l.spice === spice);
  if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + qty);
  else cart.push({ id, qty, spice, note: "" });
  saveCart();
  renderCart();
}

/* ---------- Menu cards ---------- */
function renderMenu() {
  const cardHtml = (d) => `
    <article class="dish" data-id="${d.id}">
      <div class="dish-img">
        <img src="${d.img}" alt="${d.name}" loading="lazy" />
        ${d.tag ? `<span class="dish-tag">${d.tag}</span>` : ""}
      </div>
      <div class="dish-body">
        <div class="dish-head"><h3>${d.name}</h3><span class="price">${rupees(d.price)}</span></div>
        <p class="serving">${d.serving}</p>
        <p class="desc">${d.desc}</p>
        ${d.drink ? "" : `<div class="spice" role="radiogroup" aria-label="Spice level">
          <span>Spice:</span>
          ${SPICE_LEVELS.map((s) => `<button type="button" class="chip${s === "Medium" ? " active" : ""}" data-spice="${s}" aria-pressed="${s === "Medium"}">${s === "Teekha" ? "Teekha &#127798;&#65039;" : s}</button>`).join("")}
        </div>`}
        <div class="dish-actions">
          <div class="qty" aria-label="Quantity">
            <button type="button" data-step="-1" aria-label="Decrease quantity">&minus;</button>
            <span class="qty-val">1</span>
            <button type="button" data-step="1" aria-label="Increase quantity">+</button>
          </div>
          <button type="button" class="btn btn-outline add-btn">Add to Cart</button>
        </div>
        <button type="button" class="btn btn-block buy-btn">&#9889; Order Now &middot; <span class="buy-total">${rupees(d.price)}</span></button>
      </div>
    </article>`;
  $("menuGrid").innerHTML = MENU.filter((d) => !d.drink).map(cardHtml).join("");
  $("drinksGrid").innerHTML = MENU.filter((d) => d.drink).map(cardHtml).join("");

  document.querySelectorAll(".dish").forEach((card) => {
    const dish = dishOf(card.dataset.id);
    const qtyEl = card.querySelector(".qty-val");
    const buyTotal = card.querySelector(".buy-total");
    const getQty = () => parseInt(qtyEl.textContent, 10);
    const getSpice = () => (dish.drink ? null : card.querySelector(".chip.active").dataset.spice);

    card.querySelectorAll(".qty button").forEach((b) =>
      b.addEventListener("click", () => {
        const q = Math.min(MAX_QTY, Math.max(1, getQty() + Number(b.dataset.step)));
        qtyEl.textContent = q;
        buyTotal.textContent = rupees(q * dish.price);
      })
    );
    card.querySelectorAll(".chip").forEach((chip) =>
      chip.addEventListener("click", () => {
        card.querySelectorAll(".chip").forEach((c) => { c.classList.remove("active"); c.setAttribute("aria-pressed", "false"); });
        chip.classList.add("active");
        chip.setAttribute("aria-pressed", "true");
      })
    );
    const resetCard = () => { qtyEl.textContent = 1; buyTotal.textContent = rupees(dish.price); };

    card.querySelector(".add-btn").addEventListener("click", () => {
      addToCart(dish.id, getQty(), getSpice());
      showToast(`Added ${getQty()} \u00D7 ${dish.name} to cart`);
      bumpCart();
      resetCard();
    });
    // One-click purchase: add and jump straight to checkout
    card.querySelector(".buy-btn").addEventListener("click", () => {
      addToCart(dish.id, getQty(), getSpice());
      resetCard();
      openDrawer("checkout");
    });
  });
}

/* ---------- Cart drawer ---------- */
function renderCart() {
  const count = cartCount();
  const total = cartTotal();
  $("cartCount").textContent = count;
  $("cartTotal").textContent = rupees(total);
  updateCheckoutTotals();
  $("cartBar").hidden = count === 0 || drawer.classList.contains("open");
  $("cartBarText").textContent = `${count} item${count === 1 ? "" : "s"} \u00B7 ${rupees(total)}`;
  $("cartEmpty").hidden = count > 0;
  $("cartFoot").hidden = count === 0;

  $("cartItems").innerHTML = cart.map((l, i) => {
    const d = dishOf(l.id);
    return `
      <div class="cart-line" data-index="${i}">
        <img src="${d.img}" alt="" />
        <div>
          <h4>${d.name}</h4>
          <p class="meta">${d.serving}${l.spice ? ` &middot; ${l.spice} spice` : ""} &middot; ${rupees(d.price)} each</p>
          <div class="line-controls">
            <div class="qty small">
              <button type="button" data-step="-1" aria-label="Decrease">&minus;</button>
              <span>${l.qty}</span>
              <button type="button" data-step="1" aria-label="Increase">+</button>
            </div>
          </div>
        </div>
        <div class="line-right">
          <span class="line-total">${rupees(l.qty * d.price)}</span>
          <button type="button" class="remove">Remove</button>
        </div>
        <input class="note" type="text" maxlength="120" placeholder="Extra requirements for this item (optional)" value="${escapeHtml(l.note || "")}" />
      </div>`;
  }).join("");

  $("cartItems").querySelectorAll(".cart-line").forEach((row) => {
    const line = cart[Number(row.dataset.index)];
    row.querySelectorAll(".qty button").forEach((b) =>
      b.addEventListener("click", () => {
        line.qty += Number(b.dataset.step);
        if (line.qty < 1) cart.splice(cart.indexOf(line), 1);
        else line.qty = Math.min(MAX_QTY, line.qty);
        saveCart(); renderCart();
      })
    );
    row.querySelector(".remove").addEventListener("click", () => { cart.splice(cart.indexOf(line), 1); saveCart(); renderCart(); });
    row.querySelector(".note").addEventListener("input", (e) => { line.note = e.target.value; saveCart(); });
  });

  renderSummary();
}

function renderSummary() {
  $("summary").innerHTML = cart.map((l) => {
    const d = dishOf(l.id);
    return `<div><span>${l.qty} \u00D7 ${d.name}${l.spice ? ` <small>(${l.spice})</small>` : ""}</span><b>${rupees(l.qty * d.price)}</b></div>` +
      (l.note ? `<div class="sum-note">&ldquo;${escapeHtml(l.note)}&rdquo;</div>` : "");
  }).join("");
}

const drawer = $("drawer");
const overlay = $("overlay");
const views = { cart: $("cartView"), checkout: $("checkoutView"), done: $("doneView") };
const titles = { cart: "Your Cart", checkout: "Checkout", done: "Thank You!" };

function showView(name) {
  Object.entries(views).forEach(([k, el]) => (el.hidden = k !== name));
  $("drawerTitle").textContent = titles[name];
  if (name === "checkout") renderSchedule();
}
function openDrawer(view = "cart") {
  if (view === "checkout" && cart.length === 0) view = "cart";
  renderCart();
  showView(view);
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  overlay.hidden = false;
  document.body.classList.add("no-scroll");
  $("cartBar").hidden = true;
  if (view === "checkout") setTimeout(() => $("custName").focus(), 300);
}
function closeDrawer() {
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  overlay.hidden = true;
  document.body.classList.remove("no-scroll");
  renderCart();
}

$("cartBtn").addEventListener("click", () => openDrawer("cart"));
$("cartBar").addEventListener("click", () => openDrawer("cart"));
$("closeDrawer").addEventListener("click", closeDrawer);
overlay.addEventListener("click", closeDrawer);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer.classList.contains("open")) closeDrawer(); });
document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => {
  closeDrawer();
  document.getElementById("menu").scrollIntoView({ behavior: "smooth" });
}));
$("toCheckout").addEventListener("click", () => { renderSummary(); showView("checkout"); });
$("backToCart").addEventListener("click", () => showView("cart"));

/* ---------- Checkout ---------- */
const form = $("checkoutView");
const addressField = $("addressField");
form.querySelectorAll('input[name="orderType"]').forEach((r) =>
  r.addEventListener("change", () => { addressField.hidden = r.value === "Pickup" && r.checked; updateCheckoutTotals(); })
);

// Delivery charge applies only to delivery orders
function deliveryFee() {
  const t = document.querySelector('input[name="orderType"]:checked');
  return t && t.value === "Delivery" && cart.length ? DELIVERY_FEE : 0;
}
function updateCheckoutTotals() {
  const sub = cartTotal(), fee = deliveryFee();
  $("subTotal").textContent = rupees(sub);
  $("deliveryRow").hidden = fee === 0;
  $("deliveryFee").textContent = rupees(fee);
  $("checkoutTotal").textContent = rupees(sub + fee);
}

/* ---------- Schedule: pick a date + time slot (pre-orders) ---------- */
const BOOK_DAYS = 7;          // how many days ahead customers can order
const PREP_HOURS = 2;         // minimum notice for a same-day order
let pickedDate = null;        // "YYYY-MM-DD"
let pickedSlot = null;        // start hour, e.g. 18 or 12.5

const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function fmtHour(h) {
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  const ap = hh >= 12 ? "PM" : "AM", h12 = hh % 12 || 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${ap}`;
}
// One-hour slots inside opening hours; same-day slots need PREP_HOURS notice
function slotsFor(date) {
  const [open, close] = HOURS[date.getDay()];
  const now = new Date();
  const isToday = dateKey(date) === dateKey(now);
  const earliest = now.getHours() + now.getMinutes() / 60 + PREP_HOURS;
  const out = [];
  for (let h = open; h < close; h += 1) {
    if (isToday && h < earliest) continue;
    out.push({ start: h, end: Math.min(h + 1, close) });
  }
  return out;
}
function upcomingDays() {
  const days = [];
  const base = new Date(); base.setHours(0, 0, 0, 0);
  for (let i = 0; i < BOOK_DAYS; i++) {
    const d = new Date(base); d.setDate(base.getDate() + i);
    days.push({ d, i, slots: slotsFor(d) });
  }
  return days;
}
function renderSchedule() {
  const days = upcomingDays();
  if (!days.some((x) => dateKey(x.d) === pickedDate && x.slots.length)) {
    pickedDate = null; pickedSlot = null;
  }
  $("dateStrip").innerHTML = days.map(({ d, i, slots }) => {
    const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-IN", { weekday: "short" });
    const full = !slots.length;
    return `<button type="button" class="date-chip${dateKey(d) === pickedDate ? " active" : ""}" data-date="${dateKey(d)}" ${full ? "disabled" : ""} role="radio" aria-checked="${dateKey(d) === pickedDate}">
      <small>${label}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString("en-IN", { month: "short" })}</small>${full ? `<em>${i === 0 ? "Too late" : "Closed"}</em>` : ""}
    </button>`;
  }).join("");
  renderSlots();
}
function renderSlots() {
  const grid = $("slotGrid");
  if (!pickedDate) { grid.innerHTML = `<p class="slot-hint">&#128070; Pick a date to see time slots</p>`; return; }
  const [y, m, dd] = pickedDate.split("-").map(Number);
  const slots = slotsFor(new Date(y, m - 1, dd));
  grid.innerHTML = slots.map((s) =>
    `<button type="button" class="slot-chip${s.start === pickedSlot ? " active" : ""}" data-slot="${s.start}" role="radio" aria-checked="${s.start === pickedSlot}">${fmtHour(s.start)} &ndash; ${fmtHour(s.end)}</button>`
  ).join("");
}
function scheduleText() {
  if (!pickedDate || pickedSlot === null) return "";
  const [y, m, dd] = pickedDate.split("-").map(Number);
  const d = new Date(y, m - 1, dd);
  const s = slotsFor(d).find((x) => x.start === pickedSlot);
  if (!s) return "";
  const day = d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric" });
  return `${day}, ${fmtHour(s.start)} - ${fmtHour(s.end)}`;
}
$("dateStrip").addEventListener("click", (e) => {
  const b = e.target.closest(".date-chip");
  if (!b || b.disabled) return;
  pickedDate = b.dataset.date; pickedSlot = null;
  renderSchedule();
});
$("slotGrid").addEventListener("click", (e) => {
  const b = e.target.closest(".slot-chip");
  if (!b) return;
  pickedSlot = Number(b.dataset.slot);
  setInvalid("dateStrip", false);
  renderSlots();
});

function setInvalid(id, bad) { $(id).closest(".field").classList.toggle("invalid", bad); return bad; }
const cleanPhone = (v) => v.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (cart.length === 0) { showView("cart"); return; }
  const name = $("custName").value.trim();
  const phone = cleanPhone($("custPhone").value);
  const orderType = form.querySelector('input[name="orderType"]:checked').value;
  const address = $("custAddress").value.trim();
  const payment = form.querySelector('input[name="payment"]:checked').value;
  const notes = $("orderNotes").value.trim();

  const errors = [
    setInvalid("custName", !name),
    setInvalid("custPhone", !/^[6-9]\d{9}$/.test(phone)),
    setInvalid("custAddress", orderType === "Delivery" && !address),
  ];
  const when = scheduleText();
  const badWhen = setInvalid("dateStrip", !when);
  if (errors.some(Boolean) || badWhen) {
    const first = form.querySelector(".field.invalid");
    first.scrollIntoView({ behavior: "smooth", block: "center" });
    const input = first.querySelector("input, textarea");
    if (input) input.focus({ preventScroll: true });
    return;
  }

  const orderId = "MCA-" + Date.now().toString().slice(-6);
  const lines = cart.map((l, i) => {
    const d = dishOf(l.id);
    return `${i + 1}. ${d.name} (${d.serving}) x ${l.qty} = ${rupees(l.qty * d.price)}${l.spice ? `\n   Spice: ${l.spice}` : ""}${l.note ? `\n   Note: ${l.note}` : ""}`;
  });
  const message = [
    `*New Order - MCA Chaat*`,
    `Order ID: ${orderId}`,
    `*${orderType === "Delivery" ? "Deliver" : "Pickup"} on: ${when}*`,
    ``,
    ...lines,
    ``,
    `Items: ${rupees(cartTotal())}`,
    orderType === "Delivery" ? `Delivery charge: ${rupees(DELIVERY_FEE)}` : null,
    `*Total to pay: ${rupees(cartTotal() + deliveryFee())}*`,
    notes ? `Extra requirements: ${notes}` : null,
    ``,
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Order type: ${orderType}`,
    orderType === "Delivery" ? `Address: ${address}` : null,
    `Payment: ${payment}`,
  ].filter((x) => x !== null).join("\n");

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener");

  $("orderId").textContent = orderId;
  $("resendLink").href = url;
  $("doneWhen").textContent = `\u{1F4C5} ${orderType === "Delivery" ? "Delivery" : "Pickup"}: ${when}`;
  pickedDate = null; pickedSlot = null;
  cart = [];
  saveCart();
  form.reset();
  addressField.hidden = false;
  renderCart();
  showView("done");
});
["custName", "custPhone", "custAddress"].forEach((id) => $(id).addEventListener("input", () => setInvalid(id, false)));

/* ---------- Little extras ---------- */
let toastTimer;
function showToast(text) {
  const t = $("toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
}
function bumpCart() {
  const b = $("cartBtn");
  b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
}

// Header shadow + mobile nav
window.addEventListener("scroll", () => $("header").classList.toggle("scrolled", window.scrollY > 40));
$("navToggle").addEventListener("click", () => $("navLinks").classList.toggle("open"));
$("navLinks").querySelectorAll("a").forEach((a) => a.addEventListener("click", () => $("navLinks").classList.remove("open")));

// Open / closed indicator (24h clock; 0 = Sunday)
const HOURS = { 0: [12, 23.5], 6: [12, 23.5], 1: [16, 23], 2: [16, 23], 3: [16, 23], 4: [16, 23], 5: [16, 23] };
const now = new Date();
const [openH, closeH] = HOURS[now.getDay()];
const hr = now.getHours() + now.getMinutes() / 60;
const isOpen = hr >= openH && hr < closeH;
$("openStatus").textContent = isOpen ? "\u25CF Taking orders now" : "\u25CF Closed now - you can still place an order for later";
$("openStatus").classList.add(isOpen ? "open" : "closed");
$("year").textContent = now.getFullYear();

// About section: use the video if one has been added, otherwise keep the slideshow
const aboutVideo = $("aboutVideo");
aboutVideo.addEventListener("playing", () => { aboutVideo.classList.add("ready"); $("aboutSlides").hidden = true; });

renderMenu();
renderCart();
