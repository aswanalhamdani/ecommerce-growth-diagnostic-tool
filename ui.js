const el = (id) => document.getElementById(id);
const money = (x) =>
  x == null
    ? "—"
    : (x / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: x % 100 ? 2 : 0,
        maximumFractionDigits: 2,
      });
const num = (x) => (x == null ? "—" : x.toLocaleString("en-US"));
const pct = (x) =>
  x == null
    ? "—"
    : x > 0 && x < 0.00005
      ? "&lt;0.01%"
      : x < 1 && x >= 0.99995
        ? "&gt;99.99%"
        : (100 * x).toFixed(2) + "%";
const perVisit = (x) =>
  Math.abs(x) >= 100
    ? money(Math.round(x))
    : x !== 0 && Math.abs(x) < 0.005
      ? (x < 0 ? "−" : "") + "&lt;0.01¢"
      : x.toFixed(2) + "¢";
const groups = [
  ["Scenario", ["target", "Expected orders"], ["newFee", "Shipping fee ($)"]],
  [
    "Monthly funnel",
    ["sessions", "Sessions"],
    ["carts", "Added to cart"],
    ["checkouts", "Began checkout"],
    ["orders", "Completed orders"],
  ],
  [
    "Per order · USD",
    ["basket", "Basket excl. shipping"],
    ["fee", "Shipping charged"],
    ["product", "Product cost"],
    ["postage", "Carrier cost"],
    ["handling", "Packing & labor"],
    ["processing", "Payment fees"],
  ],
  [
    "Monthly costs & ads",
    ["ads", "Ad spend ($)"],
    ["customers", "New buyers from ads"],
    ["fixed", "Fixed costs ($)"],
  ],
  [
    "Device split",
    ["mobileSessions", "Mobile sessions"],
    ["mobileOrders", "Mobile orders"],
  ],
];
for (const [i, [title, ...fields]] of groups.entries()) {
  const html = fields
    .map(
      ([k, label]) =>
        "<label>" +
        label +
        '<input autocomplete="off" inputmode="' +
        (amounts.includes(k) ? "decimal" : "numeric") +
        '" id="' +
        k +
        '" value="' +
        example[k] +
        '"></label>',
    )
    .join("");
  if (!i) el("offer").innerHTML = html;
  else
    el("inputs").insertAdjacentHTML(
      "beforeend",
      "<details " +
        (i === 1 && innerWidth > 760 ? "open" : "") +
        "><summary>" +
        title +
        "</summary>" +
        html +
        "</details>",
    );
}
const stat = (label, value) =>
  '<div class="stat"><span>' +
  label +
  "</span><strong>" +
  value +
  "</strong></div>";
let last;
function update() {
  const raw = Object.fromEntries(
    Object.keys(example).map((k) => [k, el(k).value]),
  );
  el("status").textContent =
    (Object.keys(raw).every((k) => String(example[k]) === raw[k])
      ? "Coffee shop demo"
      : "Custom scenario") + " · One month · USD";
  el("error").hidden = true;
  el("jump").textContent = "See results ↓";
  el("save").disabled = false;
  for (const k of Object.keys(raw)) el(k).removeAttribute("aria-invalid");
  let r;
  try {
    r = diagnose(raw);
  } catch (e) {
    last = null;
    el("report").replaceChildren();
    el("error").hidden = false;
    el("save").disabled = true;
    el("jump").textContent = "Review input error ↓";
    const k = e.message.split(" ")[0];
    const input = Object.hasOwn(raw, k) ? el(k) : null;
    if (input) input.setAttribute("aria-invalid", "true");
    el("error").textContent = input
      ? input.parentElement.textContent + e.message.slice(k.length)
      : e.message;
    return;
  }
  last = { inputsUSD: raw, resultsInCentsAndRates: r };
  const { current: a, scenario: b, delta, orderDelta, match, freeMatch } = r;
  const comparison = (key, label, fmt = money) =>
    "<tr><td>" +
    label +
    "</td><td>" +
    fmt(a[key]) +
    "</td><td>" +
    fmt(b[key]) +
    "</td></tr>";
  const threshold = (n) =>
    n === null
      ? "Unreachable"
      : num(n) +
        (n > Number(raw.sessions.replaceAll(",", ""))
          ? " (above traffic)"
          : "");
  const costTarget = (n) =>
    n === null ? "Unreachable" : n === 0 ? "0 (no overhead)" : threshold(n);
  const matchLabel = (n) =>
    a.contribution <= 0 ? "See cost warning" : threshold(n);
  const verdict =
    delta === 0
      ? "Same monthly balance"
      : money(Math.abs(delta)) +
        (delta < 0 ? " less" : " more") +
        " this month";
  const amount =
    orderDelta === 0
      ? "Same orders"
      : num(Math.abs(orderDelta)) +
        (orderDelta < 0 ? " fewer" : " more") +
        " order" +
        (Math.abs(orderDelta) === 1 ? "" : "s");
  const note =
    a.contribution <= 0
      ? "Current sales contribute zero or less. Check costs before using volume targets."
      : match === null
        ? "The offer leaves no positive contribution per order."
        : match > Number(raw.sessions.replaceAll(",", ""))
          ? "Matching the current balance would take more orders than available sessions."
          : "At this fee, " +
            num(match) +
            (match === 1 ? " order would" : " orders would") +
            " at least match your current monthly balance.";
  el("report").innerHTML = `
 <div class="hero"><small>MONTHLY IMPACT &nbsp; / &nbsp; SCENARIO VS CURRENT</small>
 <h2 aria-live="polite">${amount}. <span class="${delta < 0 ? "money" : "up"}">${verdict}.</span></h2><p>${note}</p>
 <div class="stats">${[
   ["CURRENT", money(a.balance), "left this month"],
   ["SCENARIO", money(b.balance), "left this month"],
   ["CONVERSION", pct(b.conversion), "from " + pct(a.conversion)],
 ]
   .map(
     ([k, v, t]) =>
       "<div><small>" +
       k +
       "</small><b>" +
       v +
       "</b><span>" +
       t +
       "</span></div>",
   )
   .join("")}</div></div>
 <section><h2>Where the money goes</h2>
 <table><thead><tr><th>Monthly view</th><th>Current</th><th>Scenario</th></tr></thead><tbody>
 ${comparison("orders", "Orders", num)}${comparison("merchandise", "Product sales")}${comparison("receipts", "Sales + shipping")}${comparison("unit", "Left per order")}${comparison("contribution", "Before ads & fixed costs")}${comparison("breakEven", "Break-even orders", costTarget)}${comparison("centsPerSession", "Balance per session", perVisit)}${comparison("balance", "After ads & fixed costs")}
 </tbody></table><p>Each order leaves the sale and shipping collected minus product, carrier, packing and payment costs. Then subtract monthly ads and fixed costs. Only the costs you enter are included.</p></section>
 <div class="two"><section><h2>Shipping targets</h2>
 ${stat("Orders to match at this fee", matchLabel(match))}${stat("Orders to match with free shipping", matchLabel(freeMatch))}${stat("Free shipping balance at " + num(b.orders) + " orders", money(r.free.balance))}${stat("Minimum fee to match at " + num(b.orders) + " orders", a.contribution <= 0 ? "See cost warning" : money(r.minimumFee))}
 <p>Break-even covers costs. Matching preserves your current balance. “Above traffic” means more than one order per session would be needed. A dash means the figure is unavailable.</p></section>
 <section><h2>Current shopping funnel</h2>
 ${r.funnel.map((v, i) => '<div class="step"><b>' + ["Sessions", "Added to cart", "Started checkout", "Purchased"][i] + "</b><span>" + num(v.count) + " · " + pct(v.share) + '</span></div><div class="track"><i style="width:' + 100 * v.share + '%"></i></div>').join("")}
 <p>Share of all sessions. ${num(r.funnel[2].lost)} carts stopped before checkout. ${num(r.funnel[3].lost)} checkouts ended without a purchase.</p></section></div>
 <div class="two"><section><h2>Conversion by device</h2>${stat("Mobile", pct(r.mobile))}${stat("Desktop / other", pct(r.other))}${stat("Cart abandonment", pct(r.cartLoss))}${stat("Checkout abandonment", pct(r.checkoutLoss))}<p>Abandonment uses all carts or checkout starts, respectively, across both device groups.</p></section>
 <section><h2>Advertising efficiency</h2>${stat("Ad spend per new paid buyer", money(r.cac))}${stat("Product sales ÷ ad spend", r.blended === null ? "—" : r.blended.toFixed(2) + "×")}${stat("Current contribution per order", money(a.unit))}<p>The sales ratio includes every channel. Compare the acquisition cost with one order’s contribution before ads and fixed costs.</p></section></div>
 <section><h2>What I’d check next</h2><ol>${r.tips.map((t) => "<li>" + t + "</li>").join("")}</ol><p>These are ideas to test. The funnel alone can’t explain why someone left.</p></section>`;
}
document.addEventListener("input", update);
el("jump").onclick = () => {
  el("results").focus({ preventScroll: true });
  el("results").scrollIntoView({ block: "start" });
};
el("reset").onclick = () => {
  for (const k in example) el(k).value = example[k];
  update();
};
el("free").onclick = () => {
  el("newFee").value = 0;
  update();
};
el("same").onclick = () => {
  el("newFee").value = el("fee").value;
  update();
};
el("save").onclick = () => {
  if (!last) return;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(last, null, 2)], { type: "application/json" }),
  );
  link.download = "growth-report.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
};
update();
