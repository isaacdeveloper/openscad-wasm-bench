// Runs one .scad file with a given engine build (openscad.js + openscad.wasm) in Node and prints the time.
//   node bench/run.mjs <engine-dir> <file.scad> <BOSL2-dir>
// <BOSL2-dir> is a checkout of https://github.com/BelfrySCAD/BOSL2 (tag v2.0.788); only *.scad files are copied.
// Needs Node >= 22 (legacy WebAssembly exceptions) and no other dependency.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [engine, file, bosl] = process.argv.slice(2).map((p) => p && resolve(p));
if (!engine || !file) { console.error('usage: node run.mjs <engine-dir> <file.scad> [BOSL2-dir]'); process.exit(2); }

const { default: OpenSCAD } = await import(pathToFileURL(join(engine, 'openscad.js')));
const wasm = readFileSync(join(engine, 'openscad.wasm'));
const out = [];
const m = await OpenSCAD({
  noInitialRun: true,
  print: (s) => out.push(s),
  printErr: (s) => out.push(s),
  // the same way the app instantiates it: the module is compiled by the caller
  instantiateWasm(imports, ok) { WebAssembly.instantiate(wasm, imports).then((r) => ok(r.instance, r.module)); return {}; },
  preRun: [(mod) => (mod.ENV.OPENSCADPATH = '/libraries')],
});

if (bosl) {
  const walk = (dir, rel = '') => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) { if (f !== '.git' && f !== 'tests') walk(p, `${rel}/${f}`); continue; }
      if (!f.endsWith('.scad')) continue;
      m.FS.mkdirTree(`/libraries/BOSL2${rel}`);
      m.FS.writeFile(`/libraries/BOSL2${rel}/${f}`, readFileSync(p));
    }
  };
  walk(bosl);
}
m.FS.writeFile('/a.scad', readFileSync(file));

const t0 = performance.now();
let rc;
try { rc = m.callMain(['/a.scad', '-o', '/o.3mf', '--backend=manifold']); } catch (e) { rc = String(e).slice(0, 100); }
const s = ((performance.now() - t0) / 1000).toFixed(1);
const facets = out.find((l) => /Facets:/.test(l))?.trim() ?? '';
console.log(`rc=${rc}  ${s} s  ${facets}`);
for (const l of out) if (/^(ERROR|WARNING)/.test(l)) console.log(l);
