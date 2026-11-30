// Runs assets/lfa-live.js headlessly in node and prints the canon JSON (the same file the browser runs).
// Usage: node materials/lfa-node.js > node.json        node materials/lfa-node.js --selftest
var fs = require("fs"), path = require("path");
global.window = {};
global.document = undefined;
eval(fs.readFileSync(path.join(__dirname, "..", "assets", "lfa-sample.js"), "utf8"));
eval(fs.readFileSync(path.join(__dirname, "..", "assets", "lfa-live.js"), "utf8"));
var E = window.LFA_ENGINE;
if (process.argv[2] === "--selftest") {
  console.log(JSON.stringify({ clean: E.selfTest(null), planted: E.selfTest("leak") }));
} else {
  process.stdout.write(JSON.stringify(E.canon(), null, 1));
}
