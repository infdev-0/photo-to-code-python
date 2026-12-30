// node check.js runtime.js animation.js data.json
const fs = require('fs');
const [runtime, animation, dataFile] = process.argv.slice(2);
const noop = () => {};
const context = () => new Proxy({isPointInPath: () => false}, {
  get: (o, k) => k in o ? o[k] : noop, set: (o, k, v) => (o[k] = v, true)
});
const element = () => ({width: 400, height: 400, style: {}, getContext: context,
  addEventListener: noop, getBoundingClientRect: () => ({left: 0, top: 0, width: 400})});
const canvas = element();
global.document = {getElementById: () => canvas, createElement: element, body: {style: {}}};
global.innerWidth = global.innerHeight = 400;
global.addEventListener = noop;
global.requestAnimationFrame = noop;
global.Path2D = class {};
const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
data.animation = null; data.idle = false; data.effects = [];
(0, eval)(fs.readFileSync(runtime, 'utf8') + '\n' + fs.readFileSync(animation, 'utf8') +
  '\nPTC.start(' + JSON.stringify(data) + ')');
const {env, P, seek} = globalThis.__ptc;
let busy = true, sec = 0;
for (let i = 0; i < 1200 && busy; i++) {
  sec += 1 / 60;
  busy = seek(sec);
  for (const p of P)
    if (![p.x, p.y, p.alpha, p.scale].every(Number.isFinite)) throw new Error('non-number at ' + sec);
}
if (busy) throw new Error('never comes to rest (guard idle motion with env.idle)');
const off = P.filter(p => Math.hypot(p.x - p.hx, p.y - p.hy) > 0.5).length;
if (off) throw new Error(off + ' particles do not finish at home');
console.log(`ok: rests after ${sec.toFixed(2)}s, ${P.length} particles at home`);
