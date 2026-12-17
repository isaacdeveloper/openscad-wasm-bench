# Licence notes

The binaries produced here are OpenSCAD plus libraries compiled into one WebAssembly file. As a whole they are
distributed under **GPL-3.0** (OpenSCAD is GPL-2.0-or-later; CGAL, GMP, MPFR and others bring GPL-3/LGPL-3 terms).
The C++ sources of OpenSCAD and of every library are **not modified**. The only differences from the upstream recipe
are build options, plus one edit to OpenSCAD's `CMakeLists.txt` (exception flags), all listed in
[CHANGES.md](CHANGES.md); that is everything a recipient needs to rebuild the binary.

If you redistribute a binary built here you must:

1. Keep the GPL texts and the notices of the bundled components with it.
2. Offer the corresponding source: this repository at the commit/tag you built from, plus the pinned upstream
   commits below, is that source.

## Versions in `wasmeh-mimalloc` (from `openscad --info`)

| Component | Version | Licence |
|---|---|---|
| OpenSCAD | 2026.12.17 (`04834adb1ba3c9a6e4160747c91cbadbce9c37b3`) | GPL-2.0-or-later |
| Manifold | 3.5.1 (`cc8a7f66d7d5a560da94346258c5b546af27811e`) | Apache-2.0 |
| Clipper2 | 2.0.1 (`c7f820f6a03fa91f189b866d27bf40dfe47abaa6`) | BSL-1.0 |
| CGAL | 6.0.3 | GPL-3.0-or-later / LGPL-3.0-or-later |
| GMP / MPFR | 6.3.0 / 4.2.1 | LGPL-3.0 / LGPL-3.0-or-later |
| Boost | 1.87.0 | BSL-1.0 |
| Eigen | 5.0.1 | MPL-2.0 |
| lib3mf / libzip | 2.3.2 / 1.11.4 | BSD-2-Clause / BSD-3-Clause |
| GLib (kleisauke fork) | 2.89.3 (`3994b22020c9f61121ebbc902f19cfe906dd745b`) | LGPL-2.1-or-later |
| Fontconfig / FreeType / HarfBuzz | 2.18.2 / 2.14.3 / 14.3.0 | MIT / FTL / MIT |
| libxml2, Expat, libffi, zlib, double-conversion | v2.15.3, R_2_8_2, v3.7.1, v1.3.2, v3.4.0 | MIT, MIT, MIT, Zlib, BSD-3-Clause |
| LodePNG | 20260102 | Zlib |
| mimalloc (from Emscripten 6.0.5) | `wasmeh-mimalloc` only | MIT |

Tapscad ships the full licence texts of these components in the app (Documentation and credits) and keeps the same
list in its repository.
