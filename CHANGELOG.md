## [Unreleased]

### Added

- Add the `ScanReveal` class: a sci-fi reveal that splits a loaded model into a clipped solid layer, a sampled point cloud and a wireframe layer behind one moving scan plane, with a glowing band at the cut. The scan sweeps back and forth automatically, `setScan()` and `setAutoScan()` hand control to the pointer, and the model is baked into the effect so the source is never modified. Every geometry, material and frame loop is released by `dispose()`.
- Add the `InstancePool` class: a template-based instance pool that clones models into the scene on demand, hides and recycles released clones instead of destroying them, and drives every active clone from a per-frame state list through `sync`, writing position, yaw and scale or delegating to a custom transform. It is entity-agnostic, so the same pool suits vehicles, pedestrians or props, and templates are released through `disposeModel` by default.
- Add gradual start and stop to `Rain`: the rain builds up from nothing when it appears, and `onReady` exposes `stop()`, `start()`, `toggle()` and a read-only `stopped` so it can thin out again. Drops appear and disappear one by one instead of the whole field dimming at once; `startFadeDuration` and `stopFadeDuration` set both ramp speeds in seconds, and the demo loops the start/stop cycle.
- Add a manual snow stop to `Snow`: `onReady` exposes `stop()`, `start()`, `toggle()` and a read-only `stopped`, which thins the flakes out over `stopFadeDuration` seconds and then melts the accumulated layer over `meltDuration` seconds until nothing is left. The snowfall also eases in over the same duration on mount and restart, and accumulation only begins once the flakes have reached full density. Both durations are configurable, the demo loops the start/stop cycle on its own, and the bilingual docs show a manual button.
- Add `setColor()` to `FlowLineMesh` for runtime recolouring without rebuilding geometry or material: pass RGB or RGBA, alpha is kept when omitted, and the arrow defaults to the line RGB. An optional `duration` (seconds) eases from the currently displayed colour to the new one on the mesh's own frame loop, and a later call interrupts the tween from the mid-transition colour. The WebGPU sRGB pre-correction stays internal, so callers write the same colour on both backends, and the arrow texture is now a white mask tinted by the uniform so the arrow recolours too.

## [0.9.1] - 2026-12-02

### Fixed

- Fix model loads hanging forever when a request or parse fails. `ModelLoader` now settles the promise on every path, falls back to a plain fetch when `indexedDB` is unavailable, and rejects when the GLTF parser reports an error, while `GLTFLoader` catches the failure and logs it instead of leaving an unhandled rejection and a stuck loading state.
- Fix the `<Scene>` `onFrame` prop being declared but never invoked; it now runs once per frame after the before-frame callbacks and before the scene is rendered, so parent updates land in the same frame.
- Fix the optional Meshlet drawing pipeline import breaking application builds on three releases older than r187 by marking the specifier with `@vite-ignore`, so it falls back to the standard pipeline instead of failing the bundle.

## [0.9.0] - 2026-11-12

### Added

- Add a `shape` prop to `Water`: pass a convex `[x, z]` outline in world units or a `THREE.BufferGeometry` such as `ConvexGeometry`, and the surface follows it instead of the square patch, giving lakes and shorelines a real edge. Boundary vertices are sampled from the outline and interior vertices scale it towards the centre, so the wave shader and both planar captures are unchanged; `size` is ignored and `segments` becomes the boundary budget.
- Add a bilingual irregular lake demo for the new `Water` option, plus unit tests for the shaped surface geometry.
- Add the `NebulaGalaxy` class: a four-armed spiral galaxy built from additive billboard particles (arms, core and dust) plus a procedural haze plane and distant background stars. Drag tilts the disc, wheel or pinch zooms it within limits, and a click sends a light wave from the core; the internal loop drives the spin, tilt, zoom and palette transitions so no per-frame code is required. `setPalette()`, `setSpeed()`, `setPaused()` and `pulse()` control it at runtime, and reduced-motion preferences disable the idle rotation and click wave by default.
- Add WebGPU / WebGL demos and bilingual (English and Chinese) documentation for the new effect, plus unit tests for the star distribution, timeline, pointer interaction, uniform color handling and resource cleanup.
- Add the `TextFireworks` class: a sentence is sampled from an offscreen canvas into particles, lifted into four staggered colour bursts from left to right, then pulled back onto the original glyphs. A delayed, dimmer copy of the same particles forms the trail, and `setText()` / `launch()` resample and replay the effect.
- Add the `layoutText` and `sampleTextParticles` utilities that measure, wrap, shrink and sample text for the particle cloud.
- Add WebGPU / WebGL demos and bilingual (English and Chinese) documentation for the new effect, plus unit tests for the text sampling utilities, the particle timeline and the public API surface.
- Add snow accumulation to the `Snow` component: enabling `accumulate` gives every eligible scene mesh a normal-displaced snow shell that grows from flat tops down to steeper slopes over `accumulationDuration` seconds and then stays at `accumulationThickness`. `accumulationTargets` restricts it to chosen objects, late-loaded models are picked up automatically, and the cover material is written in TSL so the WebGPU and WebGL renderers share it.
- Extend the `Snow` demo and bilingual documentation with a scene of snow-covered ground, rocks and blocks, and add unit tests for the accumulation targets, growth timeline and cleanup.
- Add height-map collision to the `Rain` component: drops sample a grayscale `heightMap` in the vertex shader and stop at the displaced surface instead of falling through it. `heightMapSize`, `heightMapAmplitude` and `groundHeight` map the texture onto world space, the sampling matches a plane's UVs so terrain displaced by the same image lines up with the impacts, and wind drift is corrected by re-sampling the landing point.
- Add landing splashes to `Rain`: every impact draws an expanding ripple flush with the surface, sharing the drop geometry. `splash`, `splashColor`, `splashSize` and `splashDuration` tune or disable it.
- Add a collision demo plus bilingual documentation for the new rain options, and unit tests for the ground resolution and splash window.
- Add the `ParameterBus` class and the `globalParameterBus` instance: a process-wide store for scene-wide environment parameters that effects read when they are created and subscribe to for live updates.

### Changed

- Move the sun direction out of the individual effects. `SkyDome`, `Water`, `WaterPool` and `HeightFog` no longer accept `sunDirection`, and `HeightFog` no longer accepts `lightAzimuth` / `lightElevation`. Set `globalParameterBus.set('sunDirection', ...)` once instead and every effect follows it.
- Add a bilingual `Global Parameters` documentation page, link the affected effect pages to it, and cover the bus and the live light updates with unit tests.
- Enable three's GPU-driven `MeshletDrawingPipeline` by default on the WebGPU renderer when the installed three ships it (r187+). Geometries are split into meshlets with a chain of simplified levels of detail, and hidden clusters are culled on the GPU. Objects and materials the pipeline does not support keep using the standard pipeline, and the WebGL backend is unaffected. The module is loaded lazily, so the minimum supported three version is unchanged (`>= 0.180`) and older releases simply keep the standard pipeline.
- `WaterPool` no longer draws a bottom. The basin is only traced by the water shader, so the pool is a water surface with no geometry under it, and a container placed around the pool no longer has a dark disc poking through.
- `WaterPool` no longer paints a caustic net on the basin. The traced floor is a plain lit color, and the simulation no longer builds a caustic map, so the per-frame CPU cost is lower.
- `WaterPool` now defaults to an irregular cube outline instead of the square tub: the water surface is a skewed quadrilateral with four sides of different lengths. Pass `shape="box"` to get the old square, or a custom outline as before.
- `WaterPool` no longer accepts floating `boxes`. The `boxes` prop and the `WaterPoolBoxConfig` type are gone, the water shader stops ray tracing boxes on the surface, the basin has no box shadows, and `WaterPoolSimulation` drops `moveBox`. Only the water surface and the dragged ripples remain interactive.
- `WaterPool` now draws the water only. The `sky` prop is gone and the component no longer adds a procedural sky dome or sun behind the pool, so add `SkyDome` to the scene for the sky and the sun; the water still traces its own sky for reflections.
- Rescale the `WaterPool` demo so the tub no longer dominates the frame and the water sits inside its opening instead of a much larger vessel.

## [0.8.0] - 2026-10-29

### Added

- Add the `SkyDome` class: a gradient sky dome whose four color bands rise from the horizon to the zenith, plus a halo and a sun disc placed along a configurable sun direction. Written in TSL, so the classic `WebGLRenderer` compiles it through `WebGLNodesHandler` as well.
- Add the `RadarSweep` class: a ground pulse that expands outward and trails a weaker echo band behind its crest, with noise details. A `heightAt` sampler displaces the ring onto the terrain so the pulse follows the ground, and setting `period` makes the sweep animate itself without per-frame code.
- Add the `SignalWave` class: a billboarded arc that travels along a world-space bearing, fading in as it leaves the origin and widening as it goes. `travel` drives position, scale and life from its own clock, and `count` / `phase` stagger several pulses.
- Add the `GlowSprite` class: a camera-facing halo sprite backed by a generated radial-gradient canvas texture, with an optional breathing pulse.
- Add unit tests for `SkyDome`, `RadarSweep`, `SignalWave` and `GlowSprite`, and extend the public API surface guard test with the four new exports.
- Add WebGPU / WebGL demos and bilingual (English and Chinese) documentation for the four new effects.
- Add a full-screen demo page at `/demo` (linked from the navbar and from a Live Demo banner on the home page) showing a complete Mars base scene assembled from the library's components, with bilingual captions and asset credits.

### Fixed

- Fix `Movable` swallowing the idle gap after a completed move: the animation now resets its clock sample when it finishes, and a non-positive remaining duration completes in a single step instead of over-shooting the target.
- Fix `GLTFLoader` failing with `RangeError: Invalid typed array length` for models that reference external resources. Relative `.bin` and texture URIs are now resolved against the model's own directory instead of the page URL.

## [0.7.0] - 2026-10-21

### Added

- Add the `Water` component: a displaced plane driven by a 14 wave directional spectrum that is shared with a CPU sampler, so the waterline test follows the surface the shader renders. Shading covers Fresnel reflectance, GGX sun glitter, foam ribbons, depth based water colors, planar reflection and refraction, and an eased transition when the camera crosses the surface.
- Capture planar reflections and refractions explicitly on the WebGL backend, while WebGPU resolves both through the `reflector()` and `viewportSharedTexture()` nodes. Captures are sized from the drawing buffer and skipped while the camera is underwater.
- Add the `HeightFog` component: a screen-space exponential fog layer whose density falls off with world height, with flowing noise and directional inscattering towards a configurable light azimuth and elevation.
- Add the `Fireworks` class: one shader-driven shell that launches a streak and bursts into gravity-bent ribbon trails, with options for burst height, scale, color, timing and trail geometry resolution.
- Add WebGPU / WebGL demos and bilingual (English and Chinese) documentation for the three new effects, and extend the public API surface guard test with the new exports.
- Add unit tests for the wave spectrum sampler, the procedural noise map, the water material graph and the WebGL mirror camera projection.

## [0.6.0] - 2026-10-08

### Added

- Add GIS support with a geographic coordinate reference system. Geographic coordinates (`lng`, `lat`, `alt`) are normalized to WGS84, projected onto a local tangent plane and recentered around a configurable origin, preventing the float32 precision jitter that raw Web Mercator coordinates (around 1.3e7 metres) would cause.
- Add datum conversion between WGS84, GCJ02 and BD09 (`toWGS84`, `fromWGS84`, `convertDatum`, `wgs84ToGcj02`, `gcj02ToWgs84`, `gcj02ToBd09`, `bd09ToGcj02`), with a fixed-point GCJ02 inverse.
- Add projection helpers: recentered Web Mercator (`mercatorProject`, `mercatorUnproject`, `mercatorCRS`) and an equirectangular local tangent plane (`createLocalPlane`).
- Add the `GeoReference` class (and the `createGeoReference` factory) for geographic-to-local conversion, with `toLocal`, `toGeo`, `setPosition` and `distance` methods. ENU axes map east to `+X`, north to `-Z` and up to `+Y`.
- Add `origin`, `crs`, `datum`, `axes` and `geo` props to `<Scene>`. The scene always owns a `GeoReference` (the WGS84 default at `0,0` is a no-op), exposed as `components.geo` in `onCreated` and as `geo` on the `useScene()` context. Omitting the new props keeps the previous behavior unchanged.
- Add the `GeoObject` component to declaratively anchor any `THREE.Object3D` at a geographic coordinate, with per-object datum override and in-place position updates when the coordinate changes.
- Add the `GeoJsonLayer` component for rendering GeoJSON `Point`, `LineString`, `Polygon` (including holes), `MultiPoint`, `MultiLineString`, `MultiPolygon`, `Feature` and `FeatureCollection` data, with base and per-feature styles and datum conversion.
- Add unit tests for datum conversion, projections, `GeoReference` and GeoJSON flattening, and extend the public API surface guard test with the new GIS exports.
- Add WebGPU / WebGL demo components and bilingual (English and Chinese) documentation for the GIS features.
- Allow the `gridHelper` prop of `<Scene>` to accept a `GridHelperOptions` config object (`size`, `divisions`, `colorCenterLine`, `colorGrid`, `y`), so callers can customise the built-in grid without constructing a `THREE.GridHelper` themselves. Passing a `THREE.GridHelper` instance remains supported, and the scene owns disposal of the grid in both cases.
- Add the `TileLayer` component to project standard XYZ / slippy-map raster tiles (256 px, Web Mercator) onto the geographic ground plane. The layer fills the bounding rectangle of a set of coverage points, lazy-loads tile images with `{z}`/`{x}`/`{y}`/`{s}` URL templates, fades tiles in as they arrive and disposes every geometry, material and texture on unmount. Tile selection is datum-neutral and each tile corner is placed through the `GeoReference` in the imagery datum, so GCJ02 sources such as AMap stay seamless. A `maxTiles` safety cap prevents accidental mass requests, and `onReady` / `onTileError` report lifecycle events.
- Add slippy-map tile math utilities: `TILE_SIZE`, `lngLatToTile`, `tileToLngLatBounds`, `tileToCorners`, `selectTiles` and `tileUrl`.
- Add WebGPU / WebGL demo and bilingual documentation for `TileLayer`.

## [0.5.0] - 2026-08-27

This release migrates the library from a WebGL-only implementation to a dual-renderer architecture built on Three.js TSL, with `WebGPURenderer` as the new default.

### Breaking Changes

- Default to `WebGPURenderer` from `three/webgpu` instead of `THREE.WebGLRenderer`. Set `rendererType="webgl"` on `<Scene>` to keep the previous backend. Renderer creation is now asynchronous, because `WebGPURenderer` requires `await renderer.init()` before its first frame.
- Rewrite every shader with TSL (`three/tsl`) and `NodeMaterial`, replacing the previous `ShaderMaterial` and raw GLSL implementations. Shader code passed into Rain, Snow, SweepLight, WaveCircleMesh or FlowLineMesh from outside the library no longer applies.
- Replace `WebGLRenderer` with the `R3LRenderer` type across the public surface, including the `renderer` prop of `<Scene>`, the `renderer` value on the scene context, and the `renderer` argument of the `onFrame` / `onBeforeFrame` / `onAfterFrame` callbacks. `R3LRenderer` covers both backends.
- Change the default light from a single `AmbientLight` to a `THREE.Group` holding an `AmbientLight` plus a `DirectionalLight`, required for PBR materials to show surface detail. The `light` prop and `sceneComponents.light` are therefore typed as `THREE.Object3D` rather than `THREE.Light`. `LightGradient` accepts both a single light and a group.
- Publish ESM only: drop the UMD build and the `require` entry from `exports`. three has not shipped a UMD bundle since r160, so the `THREE` global the UMD output depended on never existed at runtime.
- Raise the `three` peer dependency from `>=0.172.0` to `>=0.180.0`, matching the WebGPU renderer and TSL APIs actually used by the library.

### Added

- Add a `rendererType` prop to `<Scene>`, accepting `'webgpu'` (default) or `'webgl'`. The WebGL path attaches three's official `WebGLNodesHandler` so TSL shaders compile to GLSL and run on a genuine WebGL context.
- Export the `RendererType` and `R3LRenderer` types.
- Expose the active renderer as `scene.userData.renderer`, so custom meshes added to a scene can detect the backend at runtime and adapt to rendering differences.
- Add a default PBR environment: the scene now generates an IBL environment map through `PMREMGenerator` so `MeshStandardMaterial` and `MeshPhysicalMaterial` are lit without an explicit skybox.
- Add material normalization to the model loaders: tag base color and emissive textures as sRGB, clamp fully mirror-like metal/roughness combinations, and upgrade legacy `MeshLambertMaterial` / `MeshPhongMaterial` to `MeshStandardMaterial` so they receive environment lighting.
- Add normal smoothing for loaded models: re-weld shared vertices and recompute vertex normals for geometry that arrives with faceted or missing normals, so curved surfaces such as cylinders render smoothly.
- Add `disposeModel()` and `disposeDRACOLoader()` helpers to release model GPU resources and terminate the shared DRACO worker pool.
- Add `SkyBox.dispose()` to release the skybox cube render target.
- Add dual-renderer WebGPU / WebGL tabs to every example in the English and Chinese documentation.
- Add FBX debugging scripts for inspecting raw nodes, materials and textures.
- Add the first unit test suite, covering resource disposal, the WebGPU and WebGL color correction paths, Movable and ModelRotator timing math, Animation clip handling and UUID generation.
- Add a public API surface guard test that fails whenever an export is added, removed or renamed, so the API cannot drift silently before it is frozen at 1.0.0.
- Add a `test` script for single-run test execution in CI, and a `typecheck` script for standalone type checking.

### Changed

- Import Three.js from `three/webgpu` where class identity matters. `three` and `three/webgpu` are separate builds with distinct class identities, so lights constructed from `three` were never matched by `LightsNode.setupNodeLights` and silently had no effect on rendering.
- Rebuild the Rain and Snow particle systems on indexed quad geometry with clip-space billboarding, replacing `Points` and `gl_PointSize`, which has no TSL equivalent that behaves identically on both backends.
- Apply WebGPU color pre-correction in Rain, Snow, SweepLight, WaveCircleMesh and FlowLineMesh. Custom TSL materials pass through a linear-to-sRGB conversion on the WebGPU output that WebGL does not perform, so colors are corrected up front to keep both backends visually identical.
- Render bloom through `RenderPipeline` and the TSL `bloom()` node on WebGPU, while keeping `EffectComposer` with `UnrealBloomPass` on WebGL.
- Tune the default lighting for PBR: add a `HemisphereLight` for sky and ground bounce, and keep the ambient intensity low so PBR surfaces are not blown out now that an environment map also contributes light.
- Load model textures through a dedicated `LoadingManager` and resolve the loader promise only once every texture request has settled. `TextureLoader.load()` inside `MTLLoader` and `FBXLoader` is fire-and-forget, so inspecting textures right after parsing revealed nothing about their state.
- Deduplicate the identical cleanup logic in the GLTF, FBX and OBJ loader components into the shared `disposeModel()` helper.
- Exclude test files from the generated type declarations so they never reach the published package.
- Declare `pnpm` as the package manager and correct the `repository` URL format in `package.json`.

### Fixed

- Fix CSS2D labels rendering vertically mirrored on WebGPU. `WebGPURenderer` flips the clip-space Y axis, which invalidates the WebGL-based element placement formula in the upstream `CSS2DRenderer`, so label positions are now recomputed for the WebGPU coordinate system.
- Fix models rendering untextured on WebGPU. The backend binds a placeholder for textures whose image has not decoded yet and then skips further uploads while the version is unchanged, so texture versions are now bumped once the images arrive.
- Fix texture flicker on the first rendered frame after a model finishes loading.
- Fix FBX models appearing too dark by using white as the base color when a material carries a texture.
- Fix OBJ models rendering as a black screen by waiting for all textures before resolving, matching the FBX loader, and fix the OBJ loader mixing geometry with wireframe output.
- Fix `PMREMGenerator` selection: the node-based generator in `three/webgpu` requires `renderer.hasInitialized()`, which only `WebGPURenderer` provides, so the legacy generator from `three` is used on WebGL.
- Fix bloom failing to render when the container has a zero size during initial layout, by observing container resizes and updating the post-processing composer.
- Fix the camera aspect ratio becoming `Infinity` or `NaN` for a scene mounted inside a zero-size container, such as a hidden tab.
- Fix visible gaps and dark seams in the FlowLineMesh arrow texture by disabling mipmaps, switching to nearest filtering and blending two samples across the UV wrap seam.
- Externalize three subpath imports (`three/webgpu`, `three/tsl`, `three/addons/*`, `three/examples/jsm/*`) and `three-stdlib`. They were previously bundled, shipping a second copy of three and breaking class identity checks such as `LightsNode` failing to recognize light instances.
- Dispose material textures when unloading models. Only geometries and materials were released before, leaking the dominant share of a model's VRAM.
- Fix the arrow texture leak in FlowLineMesh.
- Remove the `'added'` event listener and detach from the parent in `WaveCircleMesh.dispose()` and `FlowLineMesh.dispose()`.
- Fix the skybox rendering black on WebGPU by tagging the cube texture as `SRGBColorSpace`.
- Fix `release:patch` / `release:minor` / `release:major`, which always failed because the version argument was validated against a strict semver pattern that rejected the bump keywords.
- Declare Node globals for `scripts/` and config files in the ESLint config, fixing 45 spurious `no-undef` errors that left `pnpm lint` permanently failing.

---

## [0.4.0] - 2026-08-11

### Added

- Add Callout annotation component with leader line (straight/broken shapes), anchor dot, React-rendered label, and `autoAnchor` mode that slides the connection point along the label's bottom edge based on camera direction.
- Add ModelRotator utility class for automatic model rotation with configurable speed, axis, and easing.
- Add LightGradient effect class for dynamic lighting gradient animation with `dispose()` method.
- Add Callout documentation with examples in English and Chinese.
- Add ModelRotator documentation with examples in English and Chinese.
- Add LightGradient documentation with examples in English and Chinese.
- Add Three.js namespace import convention guidelines to AGENTS.md.
- Add unified demo scene background color standard (`#1a1a2e`) to AGENTS.md.

### Changed

- Unify Three.js import convention to namespace import (`import * as THREE from 'three'`) across all source files.
- Migrate ESLint configuration from `.eslintrc.cjs` to flat config `eslint.config.js`.
- Unify all documentation example scene background colors to `#1a1a2e`.
- Refactor documentation component naming: remove `Component` suffix, unify to `App` naming format.
- Refactor mesh resource cleanup logic with stricter type-safe handling.
- Update dependency versions (@types/react, @types/three, eslint, etc.).

### Fixed

- Fix mesh material attribute cleanup and dispose calls with proper type assertions.

---

## [0.3.0] - 2026-06-06

### Added

- Add SweepLight effect component for model sweep light animation.
- Add sweep light configuration options (color, speed, width, intensity, direction, loop).
- Add sweep light methods (play, pause, stop, dispose).
- Add sweep light documentation with examples in English and Chinese.

### Changed

- Update SweepLight document examples and configuration items.
- Fix the usage example code of SweepLight in the documentation.
- Add `id` field to English documentation frontmatter for Docusaurus compatibility.
- Update Scene container style in documentation examples with consistent dimensions.
- Refactor Methods section in documentation to use table format.

---

## [0.2.0] - 2026-05-30

### Added

- Add Rain Drop effect component with configurable parameters (count, speed, color).
- Add Snowflake Particle effect component with customizable settings.
- Add Draco compression model loading support via DRACOLoader integration.
- Add `useDraco` and `dracoDecoderPath` props for GLTF/FBX/OBJ loaders.

### Changed

- Improve resource cleanup logic for rain, snow, loaders, and Bloom components.
- Refactor `addBeforeFrame`/`addAfterFrame` to return deregistration functions.
- Fix frame callback leakage issues and memory release process.
- Update documentation site configuration with SEO optimization and last update time display.
- Optimize CI workflow to inject version number from package.json into documentation.
- Update document URLs, badges, and dynamic version fetch logic.
- Flatten zh-CN docs directory structure to match Docusaurus conventions.
- Improve Chinese translations for flow-line, popup, and scene documentation.
- Add `gridHelper` prop documentation for Scene component.
- Adjust raindrop vertex shader parameters and default colors.
- Optimize scene background color and particle default parameters.

### Fixed

- Fix window resize dimension retrieval logic.
- Fix Scene component and utility class resource destruction for complete memory release.

---

## [0.1.0] - 2026-05-30

### Added

- Add Scene component for 3D scene rendering.
- Add SkyBox component for skybox background.
- Add GLTFLoader component and function for loading GLTF models.
- Add FBXLoader component and function for loading FBX models.
- Add OBJLoader component and function for loading OBJ models.
- Add Popup component for interactive popup dialogs.
- Add MovableElement component for draggable elements.
- Add Animation component for model animation playback.
- Add WaveCircleMesh class for wave circle mesh visualization.
- Add FlowLineMesh class for animated flow line visualization.
- Add Bloom effect component for glow post-processing.
- Add grid helper and axes helper support.
- Add background color and background image support.
- Add comprehensive documentation with Chinese and English translations.
