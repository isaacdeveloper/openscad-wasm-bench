# openscad-wasm-bench

**OpenSCAD in WebAssembly, 2–4× faster, by changing two compiler options.**

The official [openscad-wasm](https://github.com/openscad/openscad-wasm) recipe compiles C++ exceptions with
`-fexceptions`, i.e. emulated in JavaScript. OpenSCAD's interpreter (and libraries such as
[BOSL2](https://github.com/BelfrySCAD/BOSL2)) spend a large part of their time going in and out of that JavaScript
layer. Compiling the same code with **native WebAssembly exceptions (`-fwasm-exceptions`)**, plus Emscripten's
**mimalloc** allocator, gives the same output in a fraction of the time.

| BOSL2 trefoil (`bench/trefoil.scad`), Node 22, i9-9900KF | time | speed-up |
|---|---:|---:|
| `control` – upstream recipe, unchanged | 27.4 s | 1× |
| `wasmeh` – native wasm exceptions | 7.9 s | 3.5× |
| `wasmeh-mimalloc` – native wasm exceptions + mimalloc | **7.3 s** | **3.8×** |

Same mesh (41 486 facets in all three), same warnings and errors, ~15 % smaller binary, much less call stack needed.
Full numbers, method and caveats: [docs/RESULTS.md](docs/RESULTS.md).

This repository is the **build recipe and the corresponding source** of the engine shipped in the
[Tapscad](https://github.com/isaacdeveloper/tapscad) Android/iOS app. It contains no OpenSCAD code of its own: a GitHub
Actions workflow clones the upstream recipe at a pinned commit, applies a handful of `sed` edits and builds it.

## What changes

Only build options. Details and the exact `sed` lines in [docs/CHANGES.md](docs/CHANGES.md).

| Variant | Exceptions | Allocator |
|---|---|---|
| `control` | `-fexceptions` (JS-emulated, upstream default) | dlmalloc (default) |
| `wasmeh` | `-fwasm-exceptions` (native) | dlmalloc |
| `wasmeh-mimalloc` | `-fwasm-exceptions` (native) | `-sMALLOC=mimalloc` |

## Compatibility

Native exceptions use the *legacy* WebAssembly exception-handling encoding (`try` / `catch_all`), which is what
Emscripten emits by default:

| Runtime | Minimum |
|---|---|
| Chrome / Edge / Android WebView | 95 |
| Safari / iOS WKWebView | 15.2 |
| Firefox | 100 |
| Node.js | tested on 22.14 |

Older runtimes cannot load the module at all, so ship the classic build next to it and pick one at start-up:

```js
// smallest module with try/catch_all: validates only if the engine has native wasm exceptions
const PRUEBA_EH = new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,8,1,6,0,6,64,25,11,11]);
const nativeExceptions = WebAssembly.validate(PRUEBA_EH);
```

Tapscad does exactly this (`src/render/client.ts`): it loads the fast build when the check passes and falls back to
the classic build if it does not, or if the fast one fails to load.

## Get the binaries

Run the workflow (**Actions → build → Run workflow**), optionally with
`variants` = `["wasmeh-mimalloc"]`. Each variant uploads an artifact with `openscad.js` and `openscad.wasm`.
A full build takes roughly 20–30 minutes on a free runner; on public repositories Actions minutes are free.

The tag [`motor-eh-2026-12-17`](https://github.com/isaacdeveloper/openscad-wasm-bench/tree/motor-eh-2026-12-17)
is the exact state used for the binaries shipped in Tapscad 1.5.3.

## Reproduce the measurements

```sh
git clone --depth 1 --branch v2.0.788 https://github.com/BelfrySCAD/BOSL2.git
node bench/run.mjs <artifact-dir> bench/trefoil.scad BOSL2
```

`bench/run.mjs` has no dependencies. See [docs/RESULTS.md](docs/RESULTS.md) for how to profile it too.

## Using the binaries in your own app

* `openscad.js` is an ES module (`export default OpenSCAD`). Pass `instantiateWasm` if you compile the
  `WebAssembly.Module` yourself (e.g. once on the main thread and then post it to workers).
* Exported runtime: `ENV`, `ERRNO_CODES`, `FS`, `PATH`, `callMain`. Set `ENV.OPENSCADPATH` in `preRun` to find libraries.
* Use a new instance per render (`callMain` ends the runtime: `EXIT_RUNTIME=1`).
* `--backend=manifold` is the fast path; 3MF export (`-o out.3mf`) keeps `color()`.

## Status and limits

* Measured in Node on a PC and on an Android emulator (WebView 124). **Not measured yet** on real phones or on
  iOS/Safari; see the open points in [docs/RESULTS.md](docs/RESULTS.md).
* Upstream's Makefile rewrites Boost's `-fwasm-exceptions` back to `-fexceptions`. I did not find the
  reason; in these tests the whole dependency stack and the models below built and ran correctly with native
  exceptions. If you know of a case that breaks, please open an issue.

## Licence

* OpenSCAD and the other components keep their own licences (OpenSCAD:
  GPL-2.0-or-later; the combined binary is distributed under GPL-3.0). Their C++ sources are not modified; only build
  options and one `CMakeLists.txt` line pair are. See [docs/LICENSE-NOTES.md](docs/LICENSE-NOTES.md)
  for the component list, exact versions and where to get their source.
* The workflow and scripts in this repository: MIT, see [LICENSE](LICENSE).
