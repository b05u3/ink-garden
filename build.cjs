const fs = require("node:fs");
const esbuild = require("esbuild");
const assert = require("node:assert/strict");
const manifest = require("./manifest.json");
assert.equal(manifest.version, require("./package.json").version);
assert.equal(
  require("./versions.json")[manifest.version],
  manifest.minAppVersion,
);
const deps = [
  "three",
  "diff",
  "buffer",
  "base64-js",
  "ieee754",
  "@noble/hashes",
];
const notices = deps
  .map(
    (pkg) =>
      pkg +
      "\n" +
      fs
        .readFileSync("node_modules/" + pkg + "/LICENSE", "utf8")
        .trim()
        .replaceAll("*/", "* /"),
  )
  .join("\n\n");
const result = esbuild.buildSync({
  entryPoints: ["src/index.js"],
  bundle: true,
  format: "cjs",
  platform: "browser",
  target: "es2022",
  supported: { "template-literal": false },
  minify: true,
  legalComments: "eof",
  write: false,
  external: ["obsidian", "@codemirror/view", "fs", "os", "child_process"],
  footer: { js: "/*! Third-party licenses\n" + notices + "\n*/" },
});
const code = result.outputFiles[0].text;
new Function("module", "require", code);
fs.writeFileSync("main.js", code);
console.log(
  "Ink Garden " +
    manifest.version +
    " · " +
    Math.round(Buffer.byteLength(code) / 1024) +
    " KiB",
);
