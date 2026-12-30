import { readFileSync } from "node:fs";
import { diagnose } from "./model.js";
const flag = process.argv[2];
const attribution = "Original project by Aswan Alhamdani — AswanAlhamdani.com";
if (["--help", "-h", "--version", "-v"].includes(flag)) {
  console.log(attribution + "\n" + (flag === "--version" || flag === "-v" ? "1.1.1" : "Usage: node cli.js [input.json]  (or pipe JSON on stdin)"));
  process.exit(0);
}
if (process.stdin.isTTY) console.error(attribution);
try {
  console.log(
    JSON.stringify(
      diagnose(JSON.parse(readFileSync(process.argv[2] || 0, "utf8"))),
      null,
      2,
    ),
  );
} catch (e) {
  console.error(e.message);
  process.exitCode = 2;
}
