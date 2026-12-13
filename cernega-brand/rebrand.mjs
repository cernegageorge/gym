// Rebrands workout.cool -> Cernega. Run from the repo root:  node cernega-brand/rebrand.mjs
// Safe to run again after updates: it only changes text that still says workout.cool.
import fs from "node:fs";
import path from "node:path";

const NAME = "Cernega";
const DOMAIN = "gym.cernega.ro";
const EMAIL = "george@cernega.ro"; // change this if you want another contact address
const DONATE = "https://revolut.me/georgecernega";
const OWNER = "George Cernega";

const root = process.cwd();
if (!fs.existsSync(path.join(root, "package.json")) || !fs.existsSync(path.join(root, "src"))) {
  console.error("Run this from the workout-cool folder (the one with package.json and src).");
  process.exit(1);
}

const dirs = ["app", "src", "locales", "content", "emails"];
const extraFiles = ["public/manifest.json", "app/robots.txt"];
const exts = new Set([".ts", ".tsx", ".js", ".mjs", ".mdx", ".md", ".json"]);

const rules = [
  // links and people from the original project
  [/https:\/\/ko-fi\.com\/workoutcool[^"'\s)]*/g, DONATE],
  [/https:\/\/github\.com\/sponsors\/snouzy/gi, DONATE],
  [/https:\/\/github\.com\/Snouzy\/workout-cool[^"'\s)]*/g, `https://${DOMAIN}`],
  [/https:\/\/(twitter|x)\.com\/(workout_cool|snouzy_biceps)/g, `https://${DOMAIN}`],
  [/coolworkout6@gmail\.com/g, EMAIL],
  [/"@snouzy_biceps"/g, '""'],
  [/Mathias BRADICEANU/g, OWNER],
  [/, Strada Fagului 40F, 077010 Afumați/g, ""],
  [/https?:\/\/(www\.)?workout\.cool/g, `https://${DOMAIN}`],
  [/(hello|support)@workout\.cool/gi, EMAIL],
  [/(hello|support)@WorkoutCool\.io/g, EMAIL],
  [/WorkoutCool\.io/g, DOMAIN],
  [/Workout\.cool/g, NAME],
  [/Workout Cool/g, NAME],
  [/workout cool/g, NAME],
  [/WorkoutCool(?![A-Za-z]|\.io)/g, NAME], // leaves image names like WorkoutCoolHappy.png alone
  [/(?<![.@\/a-z])workout\.cool(?![a-z])/g, DOMAIN], // leaves com.workout.cool (app ids) alone
];

function walk(dir, out) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules") walk(p, out); }
    else if (exts.has(path.extname(e.name))) out.push(p);
  }
}

const files = [];
for (const d of dirs) walk(path.join(root, d), files);
for (const f of extraFiles) if (fs.existsSync(path.join(root, f))) files.push(path.join(root, f));

let changedFiles = 0, total = 0;
for (const f of files) {
  const before = fs.readFileSync(f, "utf8");
  let after = before, n = 0;
  for (const [re, rep] of rules) after = after.replace(re, () => { n++; return rep; });
  if (after !== before) { fs.writeFileSync(f, after); changedFiles++; total += n; }
}

// Company address (shown on legal pages)
const sc = path.join(root, "src/shared/config/site-config.ts");
if (fs.existsSync(sc)) {
  fs.writeFileSync(sc, fs.readFileSync(sc, "utf8").replace(/address: "34 avenue[^"]*"/, 'address: "Romania"'));
}

// Orange theme colour of the installed app (phone status bar)
const mr = path.join(root, "app/[locale]/manifest.json/route.ts");
if (fs.existsSync(mr)) fs.writeFileSync(mr, fs.readFileSync(mr, "utf8").replace(/theme_color: "#FF5722"/, 'theme_color: "#E2410F"'));
const mf = path.join(root, "public/manifest.json");
if (fs.existsSync(mf)) {
  const j = JSON.parse(fs.readFileSync(mf, "utf8"));
  j.theme_color = "#E2410F";
  fs.writeFileSync(mf, JSON.stringify(j, null, 2) + "\n");
}

// English only: no other languages, no language switcher
function edit(rel, pairs) {
  const f = path.join(root, rel);
  if (!fs.existsSync(f)) return;
  let t = fs.readFileSync(f, "utf8");
  for (const [from, to] of pairs) t = t.replace(from, to);
  fs.writeFileSync(f, t);
}
edit("proxy.ts", [
  [/const supportedLocales = \[[^\]]*\];/, 'const supportedLocales = ["en"];'],
  [/(if \(locale\.startsWith\("zh"\)\) \{\s*return )"zh-CN";/, '$1"en";'],
  [/locales: \["en", [^\]]*\],/, 'locales: ["en"],'],
]);
edit("locales/client.ts", [[/export const languages = \[[^\]]*\];/, 'export const languages = ["en"];']]);
edit("src/features/layout/Header.tsx", [[/\n\s*<LanguageSelector \/>/, ""]]);

// Footer: only the e-mail icon, Donate goes to Revolut
edit("src/features/layout/Footer.tsx", [
  [/const SOCIAL_LINKS = \[[\s\S]*?\n\];/, `const SOCIAL_LINKS = [\n  {\n    href: "mailto:${EMAIL}",\n    icon: Mail,\n    label: "Email",\n  },\n];`],
]);
// Donation banner and pop-up: Revolut only
edit("src/components/ui/donation-alert.tsx", [
  [/\{" "\}\s*or\{" "\}\s*<Link[\s\S]*?GitHub Sponsors\s*<\/Link>/, ""],
  [/>\s*Ko-fi\s*</, ">Revolut<"],
]);
edit("src/features/workout-session/ui/donation-modal.tsx", [
  [/\s*<iframe[\s\S]*?<\/iframe>/, ""],
  [/\s*<Button\s+className="flex-1 bg-gradient-to-r from-purple-500[\s\S]*?GitHub Sponsors\s*<\/Button>/, ""],
  [/(<Coffee [^>]*\/>)\s*Ko-fi/, "$1\n                Revolut"],
]);
edit("locales/en.ts", [
  [/discord_community: "Discord community"/, 'discord_community: "Community"'],
  [/"Community support \(discord or [^)]*\)"/, `"Support by e-mail (${EMAIL})"`],
  [/"Open discussions \(github\/discord\)"/, '"Open discussions by e-mail"'],
]);
// No release notes from the original project in the top bar
edit("src/features/layout/Header.tsx", [[/\n\s*<ReleaseNotesDialog \/>/, ""]]);
// Own About page
const about = path.join(root, "cernega-brand", "about.mdx");
if (fs.existsSync(about)) fs.copyFileSync(about, path.join(root, "content", "about", "en.mdx"));

// Allow exercise pictures from the free exercise database
const nc = path.join(root, "next.config.ts");
if (fs.existsSync(nc)) {
  const t = fs.readFileSync(nc, "utf8");
  if (!t.includes("raw.githubusercontent.com")) {
    fs.writeFileSync(nc, t.replace("remotePatterns: [", 'remotePatterns: [\n      { protocol: "https", hostname: "raw.githubusercontent.com" },'));
  }
}

// Copy logo, icons and sharing images over the old ones
const assets = path.join(root, "cernega-brand", "assets");
let copied = 0;
(function copy(src, dst) {
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) { fs.mkdirSync(d, { recursive: true }); copy(s, d); }
    else { fs.copyFileSync(s, d); copied++; }
  }
})(assets, root);

console.log(`Done: ${total} name changes in ${changedFiles} files, ${copied} images replaced.`);
