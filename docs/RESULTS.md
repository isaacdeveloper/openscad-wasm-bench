# Results

All times are wall-clock for `callMain` only (module already compiled), `--backend=manifold`, 3MF output.
Node 22.14 on Windows 11, Intel i9-9900KF, one process, no other load. Engine builds come from
[this workflow](../.github/workflows/build.yml), tag `motor-eh-2026-12-17`.

## Timings

| Model | `control` | `wasmeh` | `wasmeh-mimalloc` | best speed-up |
|---|---:|---:|---:|---:|
| BOSL2 trefoil, 3 × `stroke()` (`bench/trefoil.scad`) | 27.4 s | 7.9 s | 7.3 s | 3.8× |
| One `stroke()` of the trefoil | 13.5 s | – | 3.5 s | 3.9× |
| Large model, 133 k facets (private) | 10.1 s | – | 4.4 s | 2.3× |
| BOSL2 gear (private) | 1.1 s | – | 0.5 s | 2.2× |
| `spur_gear(mod=2, teeth=40)` (`bench/spur_gear.scad`) | 1.1 s | – | 0.4 s | 2.8× |
| `include <BOSL2/std.scad>` + `cube(5)` | 0.3 s | – | 0.2 s | 1.5× |
| Android emulator (WebView 124), trefoil, in the app | 31.0 – 31.7 s | – | 10.9 s | 2.9× |

`–` = not run. "Private" models are not in this repository. Two runs per cell for the trefoil (agree within 0.1–0.2 s);
single runs for the rest.

## Same output

* Trefoil: 41 486 facets in all three builds.
* Errors and warnings are identical, with the same return code, for `assert(false)` (rc 0, ERROR line), a syntax
  error (rc 1) and a call to an unknown function (WARNING).
* The 3MF export path (lib3mf) works in all variants.

## Binary size and memory

| | `control` | `wasmeh` | `wasmeh-mimalloc` |
|---|---:|---:|---:|
| `openscad.wasm` | 11 101 006 B | 9 341 088 B | 9 401 236 B |
| WebAssembly memory size after the trefoil | 120 MB | 100 MB | 118 MB |

## Call stack

Smallest `node --stack-size` that renders one `stroke()` of the trefoil:

| | `control` | `wasmeh-mimalloc` |
|---|---|---|
| 150 KB | `RangeError: Maximum call stack size exceeded` | ok |
| 250 KB | `RangeError` | ok |
| 400 KB | ok | ok |

WebKit gives workers much less stack than the main thread, so this matters on iOS.

## Where the time went (profile of `control`)

`node --cpu-prof` of the 30.7 s trefoil run (profiling adds ~10 % overhead):

| | self time |
|---|---:|
| WebAssembly functions | 17.0 s |
| `invoke_*` trampolines (JS) | 5.7 s |
| `getWasmTableEntry` – the JS→wasm call they make | 5.9 s |
| `wasm-to-js` import stubs | 3.8 s |

With `-fexceptions` every call that may throw (including destructors during unwinding) goes
wasm → JS `invoke_*` → wasm. Native exceptions remove those hops. Inside the fast build the trefoil spends about
1.4 s on geometry (Manifold) and ~6 s evaluating the code, so the interpreter is still the bulk of the time.

## Other things tried

| Idea | Result |
|---|---|
| `wasm-opt -O3 --converge` on the unmodified binary | 10 997 184 → 10 989 653 B (−0.07 %); not worth it, the binary is already `-O3` |
| Threads (pthreads) | Not built. At best they speed up the ~1.4 s of geometry, and need cross-origin isolation (COOP/COEP) that I did not test in Android WebView or WKWebView |
| Splitting the trefoil into its 3 independent top-level parts | 3.5 s, 3.6 s and 0.4 s sequentially (sum 7.5 s) → ~3.7 s if run in parallel workers, at the cost of one engine instance (34–66 MB) per worker |

## Not measured / open points

* **Real phones, tablets and iOS/Safari**: only Node and the Android emulator were run. The relative gain on those
  devices is not known; WebKit's handling of JS-emulated exceptions may make it larger or smaller.
* **Facets differ from the older official build** (41 486 vs 52 932 on the trefoil) because this recipe pins a newer
  OpenSCAD (2026.12.17, commit `04834adb`) than the 2026.10.31 binary I compared against. The `control` and fast
  builds agree with each other. I did not compare the two shapes visually.
* **Why upstream pins `-fexceptions` for Boost**: unknown.
* BOSL2 v2.0.791 behaves the same as v2.0.788 on the trefoil with the older engine (measured earlier, not re-run here).

## How to reproduce

```sh
git clone --depth 1 --branch v2.0.788 https://github.com/BelfrySCAD/BOSL2.git
# download the artifacts of the workflow run (control, wasmeh, wasmeh-mimalloc), each with openscad.js and openscad.wasm
for v in control wasmeh wasmeh-mimalloc; do node bench/run.mjs art-$v bench/trefoil.scad BOSL2; done

# profile
node --cpu-prof --cpu-prof-dir=prof bench/run.mjs art-control bench/trefoil.scad BOSL2
```
