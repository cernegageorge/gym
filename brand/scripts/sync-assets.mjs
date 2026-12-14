// Copies brand/assets/public/** over public/ so the logo, favicons and sharing images always come
// from the brand folder. Runs before dev and build (see package.json); safe to run any time.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const src = path.join(root, "brand", "assets", "public");
const dst = path.join(root, "public");

if (!fs.existsSync(src)) {
  console.error(`brand:sync: ${src} not found. Run it from the repo root.`);
  process.exit(1);
}

let copied = 0;
(function copy(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) copy(s, d);
    else {
      fs.copyFileSync(s, d);
      copied++;
    }
  }
})(src, dst);

console.log(`brand:sync: ${copied} brand files copied to public/`);
