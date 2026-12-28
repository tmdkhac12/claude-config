// Shared helpers for shoot.js and probe.js: Chrome lookup, arg parsing, page injection, device iframe host.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

function args(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      o[k] = v;
    }
  }
  return o;
}

function findChrome() {
  const c = [
    process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const hit = c.find(p => fs.existsSync(p));
  if (!hit) throw new Error('Chrome not found; set CHROME=/path/to/chrome');
  return hit;
}

const fileUrl = p => 'file:///' + path.resolve(p).replace(/\\/g, '/').replace(/^\//, '');

// Functions available to every snippet.
const HELPERS = `
const _ev=(el,t)=>el.dispatchEvent(new Event(t,{bubbles:true}));
const $q=s=>document.querySelector(s);
const typ=(s,v)=>{const e=$q(s);e.value=v;_ev(e,'input');};
const chg=(s,v)=>{const e=$q(s);e.value=v;_ev(e,'change');};
const clk=s=>{const e=$q(s);if(!e)throw new Error('no element '+s);e.click();};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const scroller=s=>s?$q(s):document.scrollingElement;
const qaReport=x=>{const t=typeof x==='string'?x:JSON.stringify(x,null,2);if(window.parent!==window)parent.postMessage({qa:t},'*');else{const p=document.createElement('pre');p.id='QA_OUT';p.textContent=t;document.body.appendChild(p);}};
// Elements whose right edge sticks out past the root's right edge (horizontal overflow).
const qaOverflow=(rootSel)=>{const root=rootSel?$q(rootSel):document.documentElement;const R=root.getBoundingClientRect().right;const rows=[];root.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.width>0&&r.right>R+1){const p=e.parentElement.getBoundingClientRect();if(p.right<=R+1)rows.push((e.id?'#'+e.id:'')+'.'+String(e.className).trim().replace(/\\s+/g,'.')+' <'+e.tagName.toLowerCase()+'> right='+Math.round(r.right)+' > '+Math.round(R));}});return rows.length?rows.join('\\n'):'OK no overflow';};
// Appends a marker at the end of the scroll content, scrolls to the bottom, checks the marker is fully visible above the fixed bar.
const qaEndMark=async(scrollSel,barSel)=>{const sc=scroller(scrollSel);const host=sc===document.scrollingElement?document.body:sc;const m=document.createElement('div');m.textContent='END MARKER';m.style.cssText='height:24px;background:red;color:#fff;font:12px sans-serif';host.appendChild(m);await wait(100);sc.scrollTop=1e7;await wait(250);const mb=m.getBoundingClientRect().bottom;const lim=barSel&&$q(barSel)?$q(barSel).getBoundingClientRect().top:(sc===document.scrollingElement?innerHeight:sc.getBoundingClientRect().bottom);return mb<=lim+1?'OK end visible':'HIDDEN: last content ends '+Math.round(mb-lim)+'px under the bar';};
`;

// Writes a copy of the page with the snippet injected before </body>. A <base> tag keeps relative assets working.
function injectPage(page, body, outFile, css = '') {
  const src = path.resolve(page);
  let html = fs.readFileSync(src, 'utf8');
  const base = `<base href="${fileUrl(path.dirname(src))}/">`;
  html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + base) : base + html;
  const run = `window.addEventListener('load',()=>setTimeout(async()=>{try{await document.fonts.ready;\n${body}\n}catch(e){qaReport('ERR '+e.message);document.body.insertAdjacentHTML('afterbegin','<h1 style="position:fixed;top:0;z-index:99999;background:red;color:#fff">QA ERR '+e.message+'</h1>')}},400));`;
  const tail = `<style>*{caret-color:transparent!important}${css}</style><script>${HELPERS}\n${run}</script>`;
  html = /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, () => tail + '</body>') : html + tail;
  fs.writeFileSync(outFile, html);
  return outFile;
}

// Host page that shows the target inside an iframe of the device size (Chrome headless cannot shrink the window below ~500px).
function deviceHost(targetUrl, device, outFile) {
  const [w, h] = device.split('x').map(Number);
  fs.writeFileSync(outFile, `<!doctype html><html><body style="margin:0;background:#fff">
<iframe src="${targetUrl}" style="border:0;width:${w}px;height:${h}px;display:block"></iframe>
<script>addEventListener('message',e=>{if(e.data&&e.data.qa!=null){const p=document.createElement('pre');p.id='QA_OUT';p.textContent=e.data.qa;document.body.appendChild(p);}});</script>
</body></html>`);
  return { w, h };
}

function chrome(extra, url, opts = {}) {
  return execFileSync(findChrome(), ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--virtual-time-budget=${opts.budget || 8000}`, ...extra, url],
    { encoding: 'utf8', timeout: 90000, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
}

function workDir(out) {
  const d = out ? path.dirname(path.resolve(out)) : fs.mkdtempSync(path.join(os.tmpdir(), 'qa-'));
  fs.mkdirSync(d, { recursive: true });
  return d;
}

module.exports = { args, injectPage, deviceHost, chrome, fileUrl, workDir };
