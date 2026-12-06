// Regenerates the extracted module/shim from the shipped v6 HTML so tests run from the repo.
// Run from platform-fixed-v6/tests/: node extract_v6.mjs
import fs from "node:fs";
import path from "node:path";
const html = fs.readFileSync(path.resolve(import.meta.dirname, "../EPIACADEMY-Platform-Fixed-v6.html"), "utf8");
const re = /<script([^>]*)>([^]*?)<\/script>/g;
let m, found = 0;
while ((m = re.exec(html)) !== null) {
  const attrs = m[1], body = m[2];
  if (body.includes("epiacademy.v1")) { fs.writeFileSync("edited_shim_v6.js", body); found++; }
  else if (attrs.includes("module") && body.includes("LS1DATA")) { fs.writeFileSync("edited_module_v6.mjs", body); found++; }
}
if (found !== 2) throw new Error("extraction failed: found " + found);
console.log("extracted edited_module_v6.mjs + edited_shim_v6.js");
