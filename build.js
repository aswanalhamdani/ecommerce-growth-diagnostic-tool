import { readFileSync, writeFileSync } from "node:fs";
const read = (f) => readFileSync(f, "utf8");
const bundle =
  read("model.js").replace("export function diagnose", "function diagnose") +
  "\nconst example=" +
  JSON.stringify(JSON.parse(read("coffee.json"))).replaceAll("<", "\\u003c") +
  ";\n" +
  read("ui.js");
writeFileSync(
  "index.html",
  read("layout.html").replace("/*app*/", () => bundle),
);
