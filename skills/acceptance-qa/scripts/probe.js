#!/usr/bin/env node
// Runs a snippet in real Chrome and prints whatever it passes to qaReport(...). Use for layout facts a screenshot hides.
//
// node probe.js --page <file.html> --snippet <file> [--device 390x844 | --window 1280x900]
// Built-in checks to call inside the snippet:
//   qaReport(qaOverflow('#root'))                      elements sticking out past the root's right edge
//   qaReport(await qaEndMark('.scroll', '.bottom-bar'))  is the last content fully visible above the fixed bar?
const fs = require('fs');
const path = require('path');
const { args, injectPage, deviceHost, chrome, fileUrl, workDir } = require('./lib');

const a = args(process.argv.slice(2));
if (!a.page || !a.snippet) { console.error('need --page and --snippet'); process.exit(2); }
const dir = workDir(null);
const page = injectPage(a.page, fs.readFileSync(a.snippet, 'utf8'), path.join(dir, 'probe.page.html'));
let url = fileUrl(page), win = a.window || '1280x900';
if (a.device) {
  const { w, h } = deviceHost(url, a.device, path.join(dir, 'probe.host.html'));
  url = fileUrl(path.join(dir, 'probe.host.html'));
  win = `${Math.max(w, 600)}x${h}`;
}
const dom = chrome([`--window-size=${win.replace('x', ',')}`, '--dump-dom'], url);
const m = dom.match(/<pre id="QA_OUT">([\s\S]*?)<\/pre>/);
console.log(m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&') : 'NO REPORT (snippet never called qaReport, or the page threw before it)');
