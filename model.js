// Input dollars become whole cents once. All monetary results are cents.
const counts = [
  "sessions",
  "carts",
  "checkouts",
  "orders",
  "mobileSessions",
  "mobileOrders",
  "customers",
  "target",
];
const amounts = [
  "basket",
  "fee",
  "product",
  "postage",
  "handling",
  "processing",
  "ads",
  "fixed",
  "newFee",
];
function parse(value, key, money) {
  let s =
    typeof value === "string" || typeof value === "number"
      ? String(value).trim()
      : "";
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) s = s.replaceAll(",", "");
  if (money && s.startsWith(".")) s = "0" + s;
  if (
    !["string", "number"].includes(typeof value) ||
    !(money ? /^\d+(\.\d{1,2})?$/ : /^\d+$/).test(s) ||
    Number(s) > 1000000
  )
    throw Error(
      key +
        " must be " +
        (money ? "a USD amount with up to two decimals" : "a whole count") +
        " between 0 and 1,000,000.",
    );
  return money ? Math.round(Number(s) * 100) : Number(s);
}
const rate = (n, d) => (d ? n / d : null);
function required(goal, unit) {
  if (goal <= 0) return 0;
  return unit > 0 ? Math.ceil(goal / unit) : null;
}
export function diagnose(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    throw Error("Provide one set of monthly inputs.");
  const input = {};
  for (const k of [...counts, ...amounts])
    input[k] = parse(raw[k], k, amounts.includes(k));
  const {
    sessions,
    carts,
    checkouts,
    orders,
    mobileSessions,
    mobileOrders,
    customers,
    target,
    basket,
    product,
    postage,
    handling,
    processing,
    fee,
    newFee,
    ads,
    fixed,
  } = input;
  if (!sessions) throw Error("Enter at least one session.");
  if (carts > sessions || checkouts > carts || orders > checkouts)
    throw Error(
      "Use one closed funnel. Sessions ≥ carts ≥ checkouts ≥ orders.",
    );
  if (target > sessions) throw Error("Scenario orders cannot exceed sessions.");
  if (
    mobileSessions > sessions ||
    mobileOrders > mobileSessions ||
    mobileOrders > orders ||
    orders - mobileOrders > sessions - mobileSessions
  )
    throw Error(
      "Check mobile counts. Each device group needs at least one session per order.",
    );
  if (customers > orders)
    throw Error("Ad-attributed new buyers cannot exceed completed orders.");
  const costs = product + postage + handling + processing;
  function plan(n, shipping) {
    const unit = basket + shipping - costs;
    const contribution = unit * n;
    return {
      orders: n,
      conversion: n / sessions,
      unit,
      merchandise: basket * n,
      receipts: (basket + shipping) * n,
      contribution,
      balance: contribution - ads - fixed,
      centsPerSession: (contribution - ads - fixed) / sessions,
      breakEven: required(ads + fixed, unit),
    };
  }
  const current = plan(orders, fee),
    scenario = plan(target, newFee),
    free = plan(target, 0);
  const match = required(current.contribution, scenario.unit);
  const mobile = rate(mobileOrders, mobileSessions),
    other = mobileSessions
      ? rate(orders - mobileOrders, sessions - mobileSessions)
      : null;
  const steps = [sessions, carts, checkouts, orders];
  const funnel = steps.map((count, i) => ({
    count,
    share: count / sessions,
    lost: i ? steps[i - 1] - count : null,
    retained: i ? rate(count, steps[i - 1]) : null,
  }));
  const tips = [];
  if (current.unit <= 0)
    tips.push(
      "Check costs first. A sale leaves no positive contribution to cover ads or overhead.",
    );
  if (!orders)
    tips.push(
      "Verify purchase tracking and complete a test checkout before drawing conclusions.",
    );
  if (scenario.unit < 0)
    tips.push(
      "This offer loses money on every box before ads or overhead. Review the fee or product costs before seeking more orders.",
    );
  else if (scenario.unit === 0)
    tips.push(
      "Each order contributes zero. More volume cannot cover any monthly spending.",
    );
  else if (scenario.breakEven > sessions)
    tips.push(
      "Break-even requires more orders than available sessions. Review spending or improve the amount left per order.",
    );
  if (newFee < fee && scenario.balance < current.balance && scenario.unit > 0)
    tips.push(
      "The proposed offer leaves less money. Try showing delivery costs earlier at the current fee before subsidizing shipping.",
    );
  if (scenario.unit > 0 && match <= sessions && match > checkouts)
    tips.push(
      "Matching this month requires more orders than current checkout starts. Test whether more shoppers will reach checkout.",
    );
  if (target > checkouts)
    tips.push(
      "This scenario needs more checkout starts than you recorded. It assumes earlier steps improve too.",
    );
  if (carts > orders && carts - checkouts >= checkouts - orders)
    tips.push(
      "Review the cart first. Check delivery estimates, unexpected fees and the visibility of the checkout button.",
    );
  else if (checkouts > orders)
    tips.push(
      "Walk through checkout. Test address entry, delivery options and payment errors.",
    );
  else if (sessions > carts)
    tips.push(
      "Inspect the product page. Test whether price, delivery timing and the add-to-cart button are clear.",
    );
  if (mobile !== null && other !== null && mobile !== other)
    tips.push(
      "Try the same purchase on " +
        (mobile < other ? "mobile" : "a non-mobile device") +
        ". Compare traffic sources before blaming the layout.",
    );
  if (!ads && customers)
    tips.push(
      "Check paid buyer counts. With zero ad spend, paid acquisition cost is unavailable.",
    );
  if (ads && (!customers || ads > current.unit * customers))
    tips.push(
      "Check ad attribution and first-order contribution before increasing spend. Repeat purchases are outside this model.",
    );
  if (!tips.length)
    tips.push(
      "Compare another full month and verify costs before scaling the offer.",
    );
  return {
    current,
    scenario,
    free,
    match,
    freeMatch: required(current.contribution, free.unit),
    delta: scenario.balance - current.balance,
    orderDelta: target - orders,
    minimumFee: target
      ? Math.max(0, Math.ceil(current.contribution / target) - basket + costs)
      : null,
    funnel,
    cartLoss: rate(carts - orders, carts),
    checkoutLoss: rate(checkouts - orders, checkouts),
    mobile,
    other,
    cac: ads && customers ? Math.round(ads / customers) : null,
    blended: rate(current.merchandise, ads),
    tips,
  };
}
