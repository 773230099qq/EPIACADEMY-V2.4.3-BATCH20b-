// Regenerates the extracted module/shim from the shipped v5 HTML so tests run from the repo.
// Run from platform-fixed-v5/tests/: node extract_v5.mjs
import fs from "node:fs";
import path from "node:path";
const html = fs.readFileSync(path.resolve(import.meta.dirname, "../EPIACADEMY-Platform-Fixed-v5.html"), "utf8");
const re = /<script([^>]*)>([^]*?)<\/script>/g;
let m, found = 0;
while ((m = re.exec(html)) !== null) {
  const attrs = m[1], body = m[2];
  if (body.includes("epiacademy.v1")) { fs.writeFileSync("edited_shim_v5.js", body); found++; }
  else if (attrs.includes("module") && body.includes("LS1DATA")) { fs.writeFileSync("edited_module_v5.mjs", body); found++; }
}
if (found !== 2) throw new Error("extraction failed: found " + found);
console.log("extracted edited_module_v5.mjs + edited_shim_v5.js");
