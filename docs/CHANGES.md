# Exactly what the workflow changes

Base: [openscad/openscad-wasm](https://github.com/openscad/openscad-wasm) commit
`dc2ff913b4193b1ebfef863da3f7e84f8fbc1e11` (Emscripten 6.0.5, OpenSCAD pinned to `04834adb1ba3c9a6e4160747c91cbadbce9c37b3`,
every dependency pinned by that Makefile). Nothing else is patched. The edits live in the *Apply variant* step of
[.github/workflows/build.yml](../.github/workflows/build.yml).

## All variants

```sh
# gmplib.org served a corrupt archive once; use the GNU mirror
sed -i 's|https://gmplib.org/download/gmp/|https://ftp.gnu.org/gnu/gmp/|' Makefile
```

Build step: `make ENV=release EMSCRIPTEN_FLAGS="<exceptions flag> -O3" build/openscad.wasm.js`
(`-fexceptions -O3` for `control`, `-fwasm-exceptions -O3` for the others; this replaces the Makefile's own flag list,
which is `-fexceptions` plus `-O3`).

## `wasmeh` and `wasmeh-mimalloc`

```sh
# 1. every dependency (boost, CGAL, GMP, …) must use the same exception model as the final link
sed -i 's/-fexceptions/-fwasm-exceptions/g' Dockerfile.base
# 2. the upstream Makefile rewrites Boost's -fwasm-exceptions back to -fexceptions: drop that line
sed -i '/emscripten.jam/d' Makefile
# 3. OpenSCAD's own CMakeLists fixes the model and forbids the new one
make libs/openscad
sed -i 's/-fexceptions/-fwasm-exceptions/g; /-sDISABLE_EXCEPTION_CATCHING=0/d' libs/openscad/CMakeLists.txt
```

Without step 3 the last stage stops with
`em++: error: DISABLE_EXCEPTION_CATCHING=0 is not compatible with -fwasm-exceptions`.

The lines in OpenSCAD's `CMakeLists.txt` (Emscripten block) become:

```cmake
target_compile_options(OpenSCADLibInternal PUBLIC -fwasm-exceptions)
target_link_options(OpenSCADExe PUBLIC
  -fwasm-exceptions
  -sABORT_ON_WASM_EXCEPTIONS
  -sALLOW_MEMORY_GROWTH=1
  -sEXIT_RUNTIME=1
  …
```

## `wasmeh-mimalloc` only

```sh
sed -i 's/-sALLOW_MEMORY_GROWTH=1/-sALLOW_MEMORY_GROWTH=1\n    -sMALLOC=mimalloc/' libs/openscad/CMakeLists.txt
```

This links Emscripten's bundled mimalloc (MIT) instead of dlmalloc. OpenSCAD's own `USE_MIMALLOC` option is forced `OFF`
for Emscripten and is not involved.

## Updating

Change `git checkout dc2ff913…` in the workflow to move to another upstream recipe commit, and check that the three
`sed` edits still apply (the workflow prints the patched CMake block). Update the pins in your own licence list
(`openscad --info` prints every dependency version).
