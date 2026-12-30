import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { diagnose } from "./model.js";
import demo from "./coffee.json" with { type: "json" };
const run = (p = {}) => diagnose({ ...demo, ...p });
test("current and proposed monthly totals", () => {
  const r = run();
  assert.deepEqual(
    [
      r.current.unit,
      r.scenario.unit,
      r.current.balance,
      r.scenario.balance,
      r.delta,
      r.orderDelta,
    ],
    [2400, 1800, 68000, 39200, -28800, 24],
  );
  assert.deepEqual(
    [
      r.current.merchandise,
      r.scenario.merchandise,
      r.current.receipts,
      r.scenario.receipts,
    ],
    [648000, 777600, 720000, 777600],
  );
});
test("funnel losses use the right base", () => {
  const r = run();
  assert.equal(r.cartLoss, 440 / 560);
  assert.equal(r.checkoutLoss, 0.5);
  assert.deepEqual(
    r.funnel.map((s) => s.lost),
    [null, 7440, 320, 120],
  );
  assert.equal(r.mobile, 60 / 5600);
  assert.equal(r.other, 60 / 2400);
  assert.equal(r.current.conversion, 0.015);
  assert.equal(r.scenario.conversion, 0.018);
});
test("blended sales and customer acquisition", () => {
  assert.equal(run().cac, 2000);
  assert.equal(run().blended, 5.4);
});
test("zero denominators are unavailable", () => {
  const r = run({
    mobileSessions: 0,
    mobileOrders: 0,
    ads: 0,
    customers: 0,
    checkouts: 0,
    carts: 0,
    orders: 0,
    target: 0,
  });
  for (const x of [
    r.cartLoss,
    r.checkoutLoss,
    r.cac,
    r.mobile,
    r.blended,
    r.minimumFee,
  ])
    assert.equal(x, null);
  assert.equal(r.current.balance, -100000);
});
test("shipping break-even and parity are different", () => {
  const r = run();
  assert.deepEqual(
    [r.current.breakEven, r.scenario.breakEven, r.match, r.freeMatch],
    [92, 123, 160, 160],
  );
  assert.equal(run({ target: 122 }).scenario.balance, -400);
  assert.equal(run({ target: 123 }).scenario.balance, 1400);
  assert.equal(run({ target: 159 }).delta, -1800);
  assert.equal(run({ target: 160 }).delta, 0);
});
test("fee in whole cents", () => {
  assert.equal(run().minimumFee, 200);
  assert.equal(run({ newFee: 2 }).delta, 0);
  assert.equal(run({ newFee: "1.99" }).delta, -144);
  assert.equal(run({ newFee: 6 }).delta, 57600);
  assert.equal(run({ target: 145 }).minimumFee, 187);
});
test("nonpositive contribution cannot cover positive cost", () => {
  for (const basket of [35, 36]) {
    const r = run({ basket });
    assert.equal(r.scenario.breakEven, null);
    assert.equal(r.match, null);
  }
});
test("no overhead or sales requires zero orders", () =>
  assert.equal(run({ ads: 0, fixed: 0, basket: 25 }).scenario.breakEven, 0));
test("no charge change and constant orders", () =>
  assert.equal(run({ target: 120, newFee: 6 }).delta, 0));
test("fee can be zero when target is above parity", () =>
  assert.equal(run({ target: 170 }).minimumFee, 0));
test("pennies stay in cents", () =>
  assert.equal(run({ basket: 54.01 }).current.balance, 68120));
test("mobile only", () =>
  assert.equal(run({ mobileSessions: 8000, mobileOrders: 120 }).other, null));
for (const [k, v] of Object.entries({
  sessions: 0,
  carts: 9000,
  checkouts: 600,
  orders: 241,
  mobileSessions: 7999,
  mobileOrders: 121,
  target: 8001,
  fee: "",
  basket: 1.001,
  handling: -1,
  customers: 121,
  fixed: Infinity,
  ads: null,
  product: "5x",
  processing: "1e2",
  postage: true,
  newFee: 1000001,
}))
  test("reject invalid " + k, () => assert.throws(() => run({ [k]: v })));
test("CLI handles stdin and invalid documents", () => {
  for (const [input, code] of [
    [JSON.stringify(demo), 0],
    ["{", 2],
    ["{}", 2],
  ]) {
    const r = spawnSync(process.execPath, ["cli.js"], { input });
    assert.equal(r.status, code);
    if (!code) assert.deepEqual(JSON.parse(r.stdout), run());
  }
});
test("skipped device split doesn't label all buyers as desktop", () => {
  const r = run({ mobileSessions: 0, mobileOrders: 0 });
  assert.equal(r.mobile, null);
  assert.equal(r.other, null);
});
test("break-even beyond traffic is flagged", () => {
  const r = run({ fixed: 500000 });
  assert.ok(r.scenario.breakEven > demo.sessions);
  assert.ok(r.tips.some((x) => x.includes("available sessions")));
});
test("loss per box even if the original store earned money", () => {
  const r = run({ basket: 35 });
  assert.equal(r.scenario.unit, -100);
  assert.ok(r.tips.some((x) => x.includes("loses money")));
});
test("no free shipping advice for an unchanged fee", () => {
  const r = run({ target: 80, newFee: 6 });
  assert.ok(!r.tips.some((x) => x.includes("subsidiz")));
});
test("cent precision on paid CAC", () =>
  assert.equal(run({ ads: 1.01, customers: 2 }).cac, 51));
test("per-session comparison includes monthly costs", () => {
  assert.equal(run().current.centsPerSession, 8.5);
  assert.equal(run().scenario.centsPerSession, 4.9);
});
test("free shipping at 161 orders beats baseline", () =>
  assert.equal(run({ target: 161 }).delta, 1800));
test("monthly totals accept common US grouping", () => {
  assert.equal(run({ ads: "1,200.00", sessions: "8,000" }).delta, -28800);
  assert.throws(() => run({ ads: "12,00" }));
});
test("decimal fee with no leading zero", () =>
  assert.equal(run({ newFee: ".50" }).scenario.unit, 1850));
test("invalid documents fail cleanly", () => {
  for (const x of [
    null,
    [],
    {},
    true,
    { ...demo, carts: [] },
    { ...demo, orders: "1.0" },
  ])
    assert.throws(() => diagnose(x));
});
test("zero target and nonzero volume", () => {
  const r = run({ target: 0 });
  assert.equal(r.minimumFee, null);
  assert.equal(r.scenario.balance, -220000);
});
test("free shipping quote, even if another fee is selected", () => {
  const r = run({ newFee: 2 });
  assert.equal(r.freeMatch, 160);
  assert.equal(r.free.balance, 39200);
});
test("no misleading dollar value for buyers without paid spend", () =>
  assert.equal(run({ ads: 0 }).cac, null));
test("extra orders required above original volume", () => {
  assert.equal(run().freeMatch - demo.orders, 40);
  assert.equal(run({ target: 145, newFee: 1.87 }).delta, 115);
  assert.equal(run({ target: 145, newFee: 1.86 }).delta, -30);
});
