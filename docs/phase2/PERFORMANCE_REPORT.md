# Phase 2 performance and resource report

Status: structural resource controls are implemented and code-level packaging checks are available; runtime performance has not been measured on a device.

## Static asset and memory estimates

The selected local pack contains 93 semantic definitions backed by 92 distinct PNG outputs. Summing `width × height × 4` once per unique texture path gives an estimated 7,899,136 decoded bytes (about 7.53 MiB) if every selected image were decoded at once. This is a static RGBA estimate. It excludes object overhead, Skia/GPU allocations, temporary decode buffers, and any texture duplication in the native runtime.

| Resource control | Implemented bound or behavior | Limit |
| --- | --- | --- |
| Single texture decode guard | Reject/skip any texture above 16 MiB estimated decoded RGBA or the manifest dimension cap. | Estimate uses four bytes per pixel; does not measure native allocation. |
| World renderer texture reuse cache | LRU bounded to 16 entries and an estimated 64 MiB. Active map/appearance images are retained separately while in use. | Does not bound every image retained by React/Skia or the GPU. |
| Appearance editor/preview cache | Shared nearest-neighbor LRU bounded to 24 entries and an estimated 4 MiB. | Does not guarantee native memory release timing. |
| Resident simulation | Position snapshots are published at up to 30 Hz; pathfinding and simulation work are bounded. | Device frame pacing and target resident counts were not benchmarked. |
| Wall-candle environment sequence | One 48×32 sheet (6,144 estimated decoded bytes), three 16×32 frames at 100 ms each, one Premium-home instance; nearest-neighbor sampling and the world cache. | Only this sequence is implemented; the app has no vault-lock lifecycle signal. |

The wall candle is drawn only when the exact `environment.candle.wall.sheet` definition is loaded. It runs only in the LimeZu shared home. A live-camera viewport gate pauses it off-screen; AppState pauses it in the background; reduced motion holds frame zero. These gates bound scheduled work in source but do not provide measured battery, memory, or frame-time results.

## Bundle evidence

The post-candle Android JavaScript/Hermes exports passed. These are bundle sizes, not rendering benchmarks or APK sizes.

| Variant | Modules | Metro assets | Files | Total bytes | Hermes bytes | Hermes SHA-256 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Placeholder | 2,015 | 86 | 88 | 4,739,355 | 4,702,689 | `038C05D534061838D33F5D016CC2357E2CFCE0E3436C492BE4336043EB043AB5` |
| Premium | 2,107 | 178 | 180 | 5,048,548 | 4,801,875 | `23E52415FB394EA15523715518771832084C99BEB4EB6E0400DF9409531C3845` |

Independent packaging checks matched all 92 selected Premium PNG hashes, including the wall candle; none appeared in Placeholder. Premium asset validation passed at 93 definitions, 92 unique source images, and 92 generated image aliases. See [TEST_REPORT.md](../TEST_REPORT.md) for the full commands and verification limits.

## Unmeasured performance work

- No Android or iOS device/emulator was available for frame-time, memory, battery, or animation-smoothness measurements.
- No resident-count scenarios or target frame/search timings were measured.
- No GPU allocation or native texture-pressure check was performed.
- Off-screen environment visibility, foreground/background transitions, and reduced-motion behavior have focused source-level tests only; edge-touch and real device lifecycle behavior remain unverified.
- A vault-lock pause cannot be wired until the M6 vault and lock state exist. Real Credential persistence and vault security remain disabled.

See [known limitations](../KNOWN_LIMITATIONS.md) and [Phase 2 implementation status](IMPLEMENTATION_STATUS.md). Do not treat static byte estimates or JavaScript bundle exports as device-performance or security evidence.
