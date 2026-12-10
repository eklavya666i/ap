// Builds PROOF from app.html and js/NN-name.js (run in number order). Follows Math 6's build.
//   ../index.html, ../sw.js, ../manifest.webmanifest   installable web app (GitHub Pages): Home Screen, offline
//   PROOF.html   single offline file (fonts embedded, no network); also the Claude artifact preview
// Run make_icons.py first if the icons in proof/ are missing.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const here = f => path.join(__dirname, f), root = f => path.join(__dirname, "..", f);
const FONTS = here("node_modules/@fontsource-variable");
if (!fs.existsSync(FONTS)) throw new Error("fonts missing: run npm install in src/");

function embeddedFonts() {
  const pick = (cssFile, family, keep) => {
    const css = fs.readFileSync(`${FONTS}/${cssFile}`, "utf8");
    return [...css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face\s*{[^}]*})/g)]
      .filter(m => keep.includes(m[1]))
      .map(m => m[2]
        .replace(/font-family: '[^']+'/, `font-family: '${family}'`)
        .replace(/url\(\.\/files\/([\w.-]+)\) format\('woff2-variations'\)/, (_, f) =>
          `url(data:font/woff2;base64,${fs.readFileSync(`${FONTS}/${cssFile.split("/")[0]}/files/${f}`).toString("base64")}) format('woff2')`));
  };
  const faces = [
    ...pick("space-grotesk/wght.css", "Space Grotesk", ["space-grotesk-latin-wght-normal"]),
    ...pick("jetbrains-mono/wght.css", "JetBrains Mono", ["jetbrains-mono-latin-wght-normal"])
  ];
  if (faces.length !== 2) throw new Error("expected 2 font faces, got " + faces.length);
  return `<style>/* Space Grotesk and JetBrains Mono, SIL Open Font License 1.1 (openfontlicense.org) */\n${faces.join("\n")}</style>`;
}

const DESC = "Confidence by doing: launch the thing you're avoiding, keep receipts, play lines you believe on repeat, and practice toward big events. Works offline.";
const APP_HEAD = `<meta name="description" content="${DESC}">
<meta name="format-detection" content="telephone=no">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="PROOF">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#0e0f0c">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">`;

const ICONS = ["icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];
const MANIFEST = JSON.stringify({
  name: "PROOF", short_name: "PROOF", description: DESC,
  id: "./", start_url: "./", scope: "./", display: "standalone", orientation: "any",
  background_color: "#0e0f0c", theme_color: "#0e0f0c", lang: "en", categories: ["productivity", "lifestyle"],
  icons: [
    {src: "icon-192.png", sizes: "192x192", type: "image/png"},
    {src: "icon-512.png", sizes: "512x512", type: "image/png"},
    {src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable"}
  ]
}, null, 1);

const appFiles = fs.readdirSync(here("js")).filter(f => /^\d\d-[\w-]+\.js$/.test(f)).sort();
const base = fs.readFileSync(here("app.html"), "utf8")
  .replace("/*__APP__*/", () => appFiles.map(f => `// ===== js/${f}\n` + fs.readFileSync(here("js/" + f), "utf8")).join("\n"));
if (base.includes("/*__APP__*/")) throw new Error("placeholder left");

const fonts = embeddedFonts();
const off = base.replace("<!--__HEAD__-->\n", "").replace("<!--__FONTS__-->", () => fonts).replace("/*__OFFLINE__*/false", "/*__OFFLINE__*/true");
const app = base.replace("<!--__HEAD__-->", () => APP_HEAD).replace("<!--__FONTS__-->", () => fonts)
  .replace("/*__OFFLINE__*/false", "/*__OFFLINE__*/true").replace("/*__PWA__*/false", "/*__PWA__*/true");
if (!off.includes("/*__OFFLINE__*/true") || !app.includes("/*__PWA__*/true") || off.includes("/*__PWA__*/true")) throw new Error("flags not set");

for (const f of ICONS) if (!fs.existsSync(root(f))) throw new Error(`${f} missing: run python3 make_icons.py`);
const h = crypto.createHash("sha256").update(app).update(MANIFEST);
for (const f of ICONS) h.update(fs.readFileSync(root(f)));
const version = h.digest("hex").slice(0, 12);
const sw = fs.readFileSync(here("sw.template.js"), "utf8")
  .replace("__VERSION__", version)
  .replace("__FILES__", JSON.stringify(["./", "index.html", "manifest.webmanifest", ...ICONS]));

fs.writeFileSync(here("PROOF.html"), off);
fs.writeFileSync(root("index.html"), app);
fs.writeFileSync(root("manifest.webmanifest"), MANIFEST + "\n");
fs.writeFileSync(root("sw.js"), sw);
const kb = s => (Buffer.byteLength(s) / 1024).toFixed(0) + " KB";
console.log(`app ${kb(app)} (cache proof-${version}, ${appFiles.length} app files); single file ${kb(off)}`);
