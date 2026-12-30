import { readFileSync } from "node:fs";
import { diagnose } from "./model.js";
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
