# openscad-wasm-bench

Build recipe for the OpenSCAD WebAssembly engine used by the Tapscad app (corresponding source for the binaries it ships).

It builds the upstream [openscad-wasm](https://github.com/openscad/openscad-wasm) recipe, pinned to commit
`dc2ff913b4193b1ebfef863da3f7e84f8fbc1e11` (which pins OpenSCAD itself to `04834adb1ba3c9a6e4160747c91cbadbce9c37b3`
and every dependency to an exact version), with these changes only, all in `.github/workflows/build.yml`:

* `variant=control`: no change to the compiler flags (except GMP is downloaded from `ftp.gnu.org`).
* `variant=wasmeh`: C/C++ exceptions are compiled as native WebAssembly exceptions (`-fwasm-exceptions`)
  instead of JavaScript-emulated ones (`-fexceptions`). This changes `Dockerfile.base`, the boost flags in the
  upstream `Makefile`, and OpenSCAD's `CMakeLists.txt` (`-fexceptions` -> `-fwasm-exceptions`, and the line
  `-sDISABLE_EXCEPTION_CATCHING=0` is removed, which is not compatible with wasm exceptions).
* `variant=wasmeh-mimalloc`: as `wasmeh`, plus `-sMALLOC=mimalloc` when linking.

OpenSCAD and the other components keep their own licenses (OpenSCAD: GPL-2.0-or-later). No other source changes.
