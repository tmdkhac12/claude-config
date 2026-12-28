#!/usr/bin/env node
// Real-Chrome screenshots of a local HTML page, after fonts load, optionally at several scroll offsets, stitched side by side.
//
// node shoot.js --page <file.html> --out <dir/name> [options]
//   --device 390x844     render inside an iframe of that size (true mobile layout); default: full window
//   --window 1280x900    window size when --device is not given
//   --snippet <file>     JS run first (await allowed): drive the UI with clk/typ/chg/wait, see lib.js HELPERS
//   --offsets 0,700,99999  one shot per scrollTop value; omit for a single shot
//   --scroller <css>     element to scroll (default: the page)
//   --after <file>       JS run after each scroll (e.g. open a sheet, await qaEndMark(...))
//   --clip x,y,w,h       crop each shot to this box (defaults to the device box)
//   --url <http...>      screenshot a live URL instead of --page (no snippet injection possible)
// Output: <out>.png (stitched) plus <out>_<i>.png per offset.
const fs = require('fs');
const path = require('path');
const { args, injectPage, deviceHost, chrome, fileUrl, workDir } = require('./lib');

const a = args(process.argv.slice(2));
if ((!a.page && !a.url) || !a.out) { console.error('need --page|--url and --out'); process.exit(2); }
const dir = workDir(a.out);
const name = path.basename(a.out);
const read = f => (f ? fs.readFileSync(f, 'utf8') : '');
const snip = read(a.snippet), after = read(a.after);
const offs = a.offsets ? String(a.offsets).split(',').map(Number) : [null];
const scrollJs = o => (o == null ? '' : `scroller(${JSON.stringify(a.scroller || '')}||null).scrollTop=${o};`);

const pngs = offs.map((o, i) => {
  let target;
  if (a.url) target = a.url;
  else {
    const body = `${snip}\nawait wait(200);${scrollJs(o)}\nawait wait(150);${after}\nawait wait(150);`;
    target = fileUrl(injectPage(a.page, body, path.join(dir, `${name}_${i}.page.html`)));
  }
  let url = target, win = a.window || '1280x900', clip = a.clip;
  if (a.device) {
    const { w, h } = deviceHost(target, a.device, path.join(dir, `${name}_${i}.host.html`));
    url = fileUrl(path.join(dir, `${name}_${i}.host.html`));
    win = `${Math.max(w, 600)}x${h}`;
    clip = clip || `0,0,${w},${h}`;
  }
  const png = path.join(dir, `${name}_${i}.png`);
  chrome([`--window-size=${win.replace('x', ',')}`, `--screenshot=${png}`], url);
  return { png, clip };
});

const needStitch = pngs.length > 1 || pngs[0].clip;
const final = path.join(dir, `${name}.png`);
if (!needStitch) fs.copyFileSync(pngs[0].png, final);
else {
  const boxes = pngs.map(p => { const [x, y, w, h] = (p.clip || '0,0,1280,900').split(',').map(Number); return { ...p, x, y, w, h }; });
  const W = boxes.reduce((s, b) => s + b.w + 8, 0), H = Math.max(...boxes.map(b => b.h));
  const comp = path.join(dir, `${name}.stitch.html`);
  fs.writeFileSync(comp, `<html><body style="margin:0;display:flex;gap:8px;background:#ddd">${boxes.map(b =>
    `<div style="width:${b.w}px;height:${b.h}px;overflow:hidden;flex:none;background:#fff"><img src="${fileUrl(b.png)}" style="margin-left:-${b.x}px;margin-top:-${b.y}px"></div>`).join('')}</body></html>`);
  chrome([`--window-size=${Math.max(W, 600)},${H}`, `--screenshot=${final}`], fileUrl(comp), { budget: 3000 });
}
console.log(final);
