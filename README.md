# Ecommerce Growth Diagnostic Tool

Original project by Aswan Alhamdani — [AswanAlhamdani.com](https://aswanalhamdani.com/) · [ORCID iD](https://orcid.org/0009-0004-0637-9135)

[![DOI 10.5281/zenodo.25810254](https://zenodo.org/badge/DOI/10.5281/zenodo.25810254.svg)](https://doi.org/10.5281/zenodo.25810254)

**Ecommerce Growth Series by Aswan Alhamdani · Issue 01**

What happens if you cover shipping for every buyer and get 24 more orders? Change the fee and order count to compare what you collect, what you spend, and what you keep. The tool also checks funnel drop-off, device conversion, ad efficiency and break-even volume.

![Coffee shop shipping comparison](dashboard.png)

## Try it

Extract the ZIP and open **index.html** in a modern browser. Start with the coffee example. Change shipping to $2 while keeping 144 orders, then try $1.99. Use Reset demo to return to free shipping. Edit the other panels to use your own monthly totals. Export report saves the inputs and calculations as JSON. Reloading restores the example.

No installation, tracking, network requests or store credentials. The export includes your cost figures. Keep it private.

## Run from a terminal

Use Node 22.13+ from this directory. No dependencies are needed.

```sh
node --test
node cli.js coffee.json
node build.js
```

The CLI also accepts JSON on stdin. A valid run prints JSON and exits 0. Invalid input returns 2. To rerun an exported report, pass the contents of its inputsUSD object to diagnose. The input file coffee.json shows the flat format.

## What to enter

All fields are required. Use whole counts and nonnegative USD amounts with up to two decimal places, with optional correctly grouped US thousands separators. Maximum per field is 1,000,000. Use one month, one currency and a common date range.

| Fields | Definition |
| --- | --- |
| sessions, carts, checkouts, orders | Closed funnel of sessions that reached each step in sequence. Count one purchase per completed session. At least one session required. |
| mobileSessions, mobileOrders | Mobile subset. Desktop/other is the remainder. Zero both to leave both device rates unavailable. |
| basket, fee | Average merchandise revenue after discounts excluding tax, plus shipping collected separately. |
| product, postage, handling, processing | Per-order inventory cost, carrier charge, packing and labor, payment fees. Use representative averages. |
| ads, customers, fixed | Monthly ads, first-time buyers attributed to those ads, monthly fixed costs excluding ads. |
| target, newFee | Hypothetical monthly orders and shipping charged per order. Try 0 for free shipping. |

## Reading the results

The shared model returns money in cents, rates as fractions and counts as integers. A missing denominator returns null. centsPerSession is the monthly balance divided by sessions and can include fractional cents. Displayed ratios are rounded. Input dollars convert to cents once.

- Per-order contribution equals basket plus shipping collected minus all four per-order costs. Monthly balance equals contribution times orders minus ads and fixed costs.
- Break-even orders cover ads and fixed costs. Match orders equal the current contribution divided by the new contribution per order, rounded up. If the goal is already nonpositive, zero orders meet it. If the goal is positive and the unit contribution is zero or below, the target is unreachable.
- When a target exceeds the number of sessions, the dashboard flags it as above traffic. The minimum fee at the chosen order count rounds up to the next cent when needed and cannot be negative. At zero orders it is undefined.
- Cart abandonment counts cart sessions without a purchase, including checkout exits. Checkout abandonment uses only checkout starts. Avoid adding the percentages together.
- Ad spend per new paid buyer requires positive spend and attributed customers. Keep actual spend in the model even if you must enter zero for unavailable buyer counts. The blended sales multiple uses all merchandise sales, including organic. Neither measures customer lifetime value.

## Coffee example

A fictional store gets 8,000 sessions, 560 sessions with cart additions, 240 checkout starts and 120 completed sessions. Product sales are $54 per order. Freight collected is $6. Costs total $36 per box. Ads plus overhead are $2,200. Free shipping at 144 orders changes the monthly balance from $680 to $392. It takes 123 orders to cover costs and 160 to match the original month.

The example uses a [three-bag coffee offer](https://piratesandpearlscoffee.com/products/3-bags-delivered-once-a-month) as a $54 monthly subscription price reference. All store performance, terms and expenses are hypothetical. This tool holds traffic, basket size, costs and ad spend steady. It cannot predict demand, attribute the cause of lost sales or calculate accounting profit. Use it to choose an experiment.

## Contributing changes locally

Edit model.js for calculations, ui.js and layout.html for presentation, or coffee.json for the example. Run the build and tests above. The included GitHub Actions workflow checks Node 22 and 24 and verifies index.html matches its sources. The dashboard and CLI share the same diagnose function.

## License

Original code and documentation are covered by the [Aswan Alhamdani Visible Attribution License 1.0](LICENSE). Keep the linked credit visible in modified and hosted versions. Versions through 1.1.0 retain their [MIT terms](LICENSE-MIT-previous.txt).
