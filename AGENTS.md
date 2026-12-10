# React Three Lite - Agent Guidelines

## Project Overview

React Three Lite (R3L) is a lightweight React component library built on Three.js for seamless 3D web experiences.

- **Repository**: https://github.com/sunquakes/react-three-lite
- **Documentation**: https://r3l.sunquakes.com
- **License**: Apache-2.0

## Tech Stack

- **Framework**: React 18+ with TypeScript
- **3D Engine**: Three.js (>=0.172.0)
- **Build Tool**: Vite
- **Testing**: Vitest
- **Package Manager**: pnpm (preferred)

## Project Structure

```
src/
├── components/          # React components
│   ├── Scene.tsx        # Core 3D scene container
│   ├── Bloom.tsx        # Post-processing bloom effect
│   ├── Rain.tsx         # Rain particle effect
│   ├── Snow.tsx         # Snow particle effect
│   ├── GLTFLoader.tsx   # GLTF model loader component
│   ├── FBXLoader.tsx    # FBX model loader component
│   └── OBJLoader.tsx    # OBJ model loader component
├── context/
│   └── SceneContext.tsx # React context for scene sharing
├── meshes/              # Custom 3D mesh classes
│   ├── WaveCircleMesh.ts
│   └── FlowLineMesh.ts
├── utils/               # Utility classes and functions
│   ├── Camera.ts        # Camera setup
│   ├── Light.ts         # Lighting setup
│   ├── Renderer.ts      # WebGL renderer
│   ├── Scene.ts         # Scene initialization
│   ├── SkyBox.ts        # Skybox implementation
│   ├── Popup.ts         # 3D popup positioning
│   ├── Movable.ts       # Movable element controller
│   ├── Animation.ts     # Animation controller
│   ├── Controls.ts      # OrbitControls setup
│   ├── ModelLoader.ts   # Async model loaders
│   └── UUID.ts          # UUID generation
├── enums/
│   └── AxisType.ts
└── index.ts             # Public API exports
```

## Key Components

### Scene
The core component that initializes and manages the Three.js scene, camera, renderer, lights, and controls.

### Rain / Snow
Particle effects using custom GLSL shaders with `Points` and `ShaderMaterial`:
- **Rain**: Vertical streaks with wind distortion
- **Snow**: Hexagonal snowflakes with swaying motion, uses Canvas-generated texture

### Model Loaders
Components for loading 3D models (GLTF, FBX, OBJ) with caching support via IndexedDB.

## Development Guidelines

### Code Style
- TypeScript strict mode enabled
- Use functional components with hooks
- Follow existing naming conventions (PascalCase for components, camelCase for utilities)

### Three.js Import Convention
**ALWAYS use namespace import for Three.js**: `import * as THREE from 'three'`

- **DO NOT** use named imports like `import { Scene, WebGLRenderer } from 'three'`
- **DO NOT** mix named imports with namespace imports
- Access types via `THREE.` prefix (e.g., `THREE.Scene`, `THREE.WebGLRenderer`, `THREE.Object3D`)
- This ensures consistency across all files and avoids duplicate imports

**Good:**
```ts
import * as THREE from 'three'

const scene = new THREE.Scene()
const renderer = new THREE.WebGLRenderer()
```

**Bad:**
```ts
import { Scene, WebGLRenderer } from 'three'
import * as THREE from 'three'  // Don't mix both
```

### Adding New Components
1. Create component in `src/components/`
2. Export from `src/index.ts`
3. Add documentation in `docs/guide/`
4. Add demo component in `docs/src/components/`
5. Update `docs/sidebars.js`
6. Add i18n labels in `docs/i18n/*/docusaurus-plugin-content-docs/current.json`
7. Update the AI skill in `.agents/skills/react-three-lite/SKILL.md` and its two docs pages (see below)
8. Update the Features list in `README.md` and `README_ZH.md` (see below)

**README stays current (Mandatory)**: `README.md` and `README_ZH.md` are the front door for users browsing the repository, so they must never lag behind the exported API:

- A feature added, renamed, removed, or whose behaviour changed (component, class, utility, loader, effect, GIS helper) requires a matching Features entry in **both** READMEs in the same change, plus any install/usage snippet it affects.
- The two languages stay in sync — a feature listed in one README and missing from the other is considered incomplete.
- Describe the user-visible result, not the implementation, and keep the existing `**Name** — short description` bullet format.
- Internal refactors with no user-visible change need no README edit.

**The AI skill, the AI docs page and the library are one contract**: `.agents/skills/react-three-lite/SKILL.md` is what users install, `docs/guide/ai.md` plus `docs/i18n/zh-CN/docusaurus-plugin-content-docs/current/ai.md` are the install page, and `docs/scripts/pack-skill.js` packages the skill into `docs/static/skills/react-three-lite.zip` on every docs build. These rules apply to every edit:

- **A user-visible library change updates the skill in the same commit.** A new, renamed or removed feature, a changed prop/option/default, a changed required setup, or changed renderer/cleanup/texture/tone-mapping behaviour means editing `SKILL.md` (API inventory, rules, common tasks) before the commit lands. Purely editorial changes need no skill edit.
- **`src/index.ts` is the inventory source.** Every name in the skill's Components / Classes / Functions lists must exist in `src/index.ts`, and every new public export must be added to the matching list rather than described only in prose.
- **The skill links only to pages that exist.** Adding, renaming or removing a docs page requires updating "Look before you write" in the skill; `docs:build` throws on broken links, so a stale URL fails the build.
- **Never hand-edit or commit the archive.** `docs/static/skills/*.zip` is generated and gitignored. The packer fails the build when `SKILL.md` frontmatter is missing, malformed, BOM-prefixed, or when `name` does not match the skill directory.
- **The install page and the archive move together.** If the skill directory name or download path changes, update `docs/scripts/pack-skill.js`, `docs/guide/ai.md` and the Chinese AI page in the same change; otherwise the documented download 404s.
- **Validate with `pnpm --dir docs run docs:build`.** It must pass for `en` and `zh-CN`, and it re-packs the zip, so it is the single check covering the skill, the install page and the archive.

**Dual Renderer Support (Mandatory)**: Every new feature (component, mesh, utility, effect, loader, etc.) MUST support BOTH renderers — `webgpu` (default, `WebGPURenderer`) and `webgl` (classic `THREE.WebGLRenderer` with `WebGLNodesHandler`). The scene renders differently per renderer, so a feature that works on one backend but not the other is considered broken:

- Library code in `src/` must branch on `renderer.isWebGPURenderer === true` where the implementation differs between backends (e.g. Bloom: `RenderPipeline` + TSL on WebGPU, `EffectComposer` + `UnrealBloomPass` on WebGL).
- The demo component in `docs/src/components/` MUST accept a `rendererType?: 'webgpu' | 'webgl'` prop and forward it to `<Scene rendererType={rendererType}>`.
- The demo MUST be displayed as a Tabs block with one `TabItem` per renderer in BOTH the English and Chinese docs (see the `## Default Usage` section below). The WebGPU tab is marked `default`. Since `webgpu` is the Scene default, the WebGPU tab may omit the prop (`<Xxx />`), while the WebGL tab MUST pass `rendererType="webgl"`.
- Do NOT add debug probes, `window` globals, or `console` output to demo components.

**Resource Cleanup on Unmount**: When adding new components, meshes, utilities, or any feature that allocates Three.js resources (geometries, materials, textures, shaders, event listeners, animation frames, etc.), you MUST implement proper cleanup in the `useEffect` return function to prevent memory leaks:

```tsx
useEffect(() => {
  // Initialize resources
  const geometry = new THREE.BufferGeometry()
  const material = new THREE.ShaderMaterial({ ... })
  const mesh = new THREE.Points(geometry, material)
  scene.add(mesh)

  // Cleanup on unmount
  return () => {
    scene.remove(mesh)
    geometry.dispose()
    material.dispose()
    // Dispose textures, cancel animation frames, remove event listeners, etc.
  }
}, [])
```

**Note on Demo Components**: When creating demo components for visual effects:
- Use `export default function App()` format (not arrow functions)
- Accept a `rendererType?: 'webgpu' | 'webgl'` prop and forward it to `<Scene rendererType={rendererType}>` so the demo can be shown under both renderers
- Import from `react-three-lite` directly (not relative paths like `../../..`)
- Import THREE: `import * as THREE from 'three'` (not `import type`, needs runtime access)
- Use `onCreated` callback on `<Scene>` to initialize effects (not `useScene()` hook)
- Set camera position in `handleCreated`: `camera.position.set(0, 0, 4)`
- Use `camera.lookAt(0, 0, 0)` to ensure proper orientation
- **Default Scene background color: `bgColor="rgb(40, 42, 54)"`** — use this for all demo Scenes by default.
- **Reuse the bundled demo models**: when a demo needs a 3D model, prefer the existing Perseverance Mars rover at `/models/perseverance-draco.glb` (Draco-compressed) over adding a new asset, and keep its NASA/JPL-Caltech credit in the docs. Only add a new model file when the effect genuinely cannot be demonstrated on the rover.
- Set demo container style: `style={{ marginTop: '10px', marginBottom: '16px', width: '100%', height: '300px' }}`
- Add cleanup in `useEffect` return function and set refs to `null`
- Use `// Cleanup on unmount` comment before useEffect

**Note on Documentation Code Examples**: 
- Use `function App()` for code examples in documentation (NOT `XxxComponent`)
- Import demo components in docs using the feature name WITHOUT `Component` suffix (e.g., `import SkyBox from '@site/src/components/SkyBox'`, NOT `import SkyBoxComponent`)
- For multiple demos in one doc, use `App`, `AppOptions`, `AppCustom`, etc.
- The JSX usage tag should match the import name (e.g., `<SkyBox />`, `<App />`)

Example structure:
```tsx
import { useRef, useEffect } from 'react'
import * as THREE from 'three'
import { Scene, YourEffect } from 'react-three-lite'
import type { SceneComponents } from 'react-three-lite'

export default function App() {
  const effectRef = useRef<YourEffect | null>(null)

  const handleCreated = (scene: THREE.Scene, components: SceneComponents) => {
    const { camera } = components
    camera.position.set(0, 0, 4)
    camera.lookAt(0, 0, 0)

    effectRef.current = new YourEffect(...)
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      effectRef.current?.dispose()
      effectRef.current = null
    }
  }, [])

  return (
    <Scene bgColor="rgb(40, 42, 54)" style={{ marginTop: '10px', marginBottom: '16px', width: '100%', height: '300px' }} onCreated={handleCreated} />
  )
}
```

### Global Parameters
Scene-wide environment values live on one bus, `globalParameterBus` (a `ParameterBus` instance), instead of being threaded through individual props.

- Any value that more than one effect has to agree on (currently only `sunDirection`) MUST live on the bus. Never add a `sunDirection`, `lightAzimuth`, `lightElevation` or similar light-direction prop, option, constructor argument or `<Scene>` prop to a new component, class, mesh or loader.
- Effect-local settings stay props: wind and drop counts on `Rain` / `Snow`, `intensity` / `radius` on `Bloom`, palette and speed on `NebulaGalaxy`, and the time-of-day preset on `SandyBeach` (its preset cross-fades the whole look, so it is not a static global).
- Read the value when the effect is created, then subscribe so runtime changes apply without re-rendering React:

```ts
const sunVector = globalParameterBus.get('sunDirection').clone().normalize()
const uSunDirection = uniform(sunVector)
const unsubscribeSunDirection = globalParameterBus.subscribe('sunDirection', (direction) => {
  uSunDirection.value.copy(direction).normalize()
})
```

- Always keep the unsubscribe function and call it in cleanup, before disposing geometry, materials or textures: `useEffect` return for components, `dispose()` for classes. Set the stored function to `null` in classes so a double dispose is harmless.
- `get` returns the live stored value. Do not mutate it; call `set`, which clones and normalizes vectors and notifies every subscriber.
- When the value also drives CPU work, forward it there in the subscription instead of caching a second copy, and flag any derived texture with `needsUpdate = true`.
- The default is `(-0.78, 0.2, -0.6)`. A demo that needs a different look calls `globalParameterBus.set('sunDirection', new THREE.Vector3(...))` once in `handleCreated`, before creating the effect.
- Adding a new global parameter means extending `GlobalParameters` and `createDefaults()` in `src/utils/ParameterBus.ts` (no new exports are needed), and updating `docs/guide/effects/global-parameters.md`, its Chinese page, `.agents/skills/react-three-lite/SKILL.md`, both READMEs and the unit tests.

### Shader Development
- Use `ShaderMaterial` with custom vertex/fragment shaders
- Pass time-based animation via `uTime` uniform
- Use `AdditiveBlending` for particle effects
- Set `transparent: true` and `depthWrite: false`
- Shaders MUST run on BOTH renderers: write them with three.js TSL (`three/tsl`) instead of raw GLSL so `WebGLNodesHandler` can compile them to GLSL for the classic `WebGLRenderer`. Verify against both renderers before finishing
- For `NodeMaterial`, always return a `vec4` from the vertex node (it maps to `gl_Position` on the WebGL path)

### Particle Effect Development Workflow
When creating particle effects like Rain or Snow, follow this workflow:

**1. Create Base Component**
- Copy existing particle component (Rain or Snow) as template
- Rename and adjust props interface

**2. Implement Vertex Shader**
- Set up time-based position animation
- Configure `gl_PointSize` with distance attenuation
- Pass varyings to fragment shader

**3. Implement Fragment Shader**
- Choose shape approach:
  - Procedural: distance fields with `gl_PointCoord`
  - Texture-based: `sampler2D` with generated texture
- Apply opacity and alpha discard

**4. Generate Texture (if needed)**
- Create canvas element
- Draw shape with 2D API
- Convert to `CanvasTexture`
- Pass as uniform

**5. Create Demo Component**
- Set front-facing camera: `camera.position.set(0, 0, 4)`
- Use `camera.lookAt(0, 0, 0)` to ensure proper orientation
- Default Scene background color: `bgColor="rgb(40, 42, 54)"` — use it for all demos by default
- Adjust camera distance for visibility
- Set demo container style: `style={{ marginTop: '10px', marginBottom: '16px', width: '100%', height: '300px' }}`

**6. Iterative Visual Tuning**
- Adjust shape in fragment shader
- Tune size in vertex shader
- Refine colors and opacity
- Verify against demo with contrasting background

**7. Add Documentation**
- Write English guide page in `docs/guide/`
- Write Chinese guide page in `docs/i18n/zh-CN/docusaurus-plugin-content-docs/current/`
- Update sidebar and i18n labels

> **Note**: Steps 5 and 7 are required for all new features (components, meshes, utilities, etc.), not just particle effects.

### Testing
```bash
pnpm test:unit    # Run unit tests
pnpm lint         # Run ESLint
pnpm format       # Format with Prettier
```

### Building
```bash
pnpm build        # Build for production
```

### Pull Requests

- Land work through a pull request into `main`; do not commit directly to `main`.
- A pull request is not finished when it is merged: its head branch must also be
  gone. Pass `--delete-branch` to `gh pr merge` so the remote branch is removed
  in the same step, then prune and delete the local copy
  (`git fetch --prune`, `git branch -d <branch>`).
- Never leave a merged temporary branch behind on the remote or in the local
  checkout. This applies to every short-lived branch; long-lived branches such as
  `develop` are kept.

### Versioning

Determine the next version from the latest released tag before preparing a
release. Tags and changelog headings both use the `x.y.z` form with no `v`
prefix, matching the `version` in `package.json` and the `*.*.*` trigger of
`.github/workflows/create-release.yml`.

1. **Find the latest tag.** Run `git fetch --tags origin` and then
   `git ls-remote --tags origin | sed 's#.*refs/tags/##' | grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1`.
   Use `ls-remote` rather than `git describe` because sandbox checkouts are
   often shallow and cannot walk back to older tags and because the workflow is
   driven by the pushed tag, not by local history.

2. **Choose the bump.** Increment the patch (`x.y.z+1`) for fixes, refactors and
   documentation; the minor (`x.y+1.0`) for new features; the major (`x+1.0.0`)
   for breaking changes to the public API.

3. **Use it consistently.** Feed the resulting `x.y.z` into the Releasing steps
   below so `package.json`, the `CHANGELOG.md` heading, and the git tag all carry
   the same version.

### Releasing

When the user defines a release version (`x.y.z`) or asks for the next version,
execute these steps in this exact order. Do not stop halfway and do not reorder
them:

1. **Add the changelog entry.** Update `CHANGELOG.md`: rename the
   `## [Unreleased]` heading to `## [x.y.z] - YYYY-MM-DD`, keep the accumulated
   sections (do not use the placeholder the release script injects), and add a
   fresh empty `## [Unreleased]` heading on top. Set the same version in
   `package.json` so `package.json` and `CHANGELOG.md` stay in sync.
2. **Commit and push to `develop`.** Commit the release preparation as
   `chore: release version x.y.z` and push it (`git push origin develop`).
3. **Create and merge the pull request to `main`.** The `gh` CLI is installed and
   authenticated as `sunquakes`. Because the sandbox forbids writes to the
   default config directory, set `$env:GH_CONFIG_DIR = "$env:TEMP\gh-config"`
   before calling it. Then run
   `gh pr create --base main --head develop --title "chore: release version x.y.z" --body "..."`
   and merge the new PR with `gh pr merge <number> --merge`.
4. **Create the tag on `main`.** After the PR is merged, switch to `main`, pull,
   and create a lightweight tag `x.y.z` on the merge commit
   (`git tag x.y.z`). Stash unrelated local edits first if `git pull` refuses to
   run.
5. **Push the tag to the remote.** `git push origin x.y.z` - this is the last
   step because pushing the tag triggers the `Create Release` workflow (GitHub
   Release, NPM publish, docs deploy). Verify that the workflow run completes.

Never create or push a release tag before the code is merged to `main`, never
tag from `develop`, and never run `pnpm publish` manually.

## Common Patterns

### Scene Context Usage
Components inside `<Scene>` can access the Three.js scene via `useScene()` hook:

```tsx
import { useScene } from 'react-three-lite'

const MyComponent = () => {
  const { scene, sceneComponents, addBeforeFrame } = useScene()
  // Access scene, camera, renderer, etc.
}
```

### Adding Frame Callbacks
Use `addBeforeFrame` for per-frame updates:

```tsx
const animate = () => {
  // Update uniforms, positions, etc.
}

useEffect(() => {
  addBeforeFrame?.(animate)
}, [])
```

### Iterative Visual Tuning Workflow
When fine-tuning visual effects, expect multiple iteration cycles between these steps:

1. **Shape adjustment** -> 2. **Size tuning** -> 3. **Color refinement** -> 4. **Camera positioning** -> 5. **Visual verification**

Repeat until visual effect meets requirements.

## Documentation Structure

```
docs/
├── guide/                    # English documentation
│   ├── effects/
│   │   ├── bloom.md
│   │   ├── rain.md
│   │   └── snow.md
│   ├── meshes/
│   └── ...
├── i18n/zh-CN/docusaurus-plugin-content-docs/current/  # Chinese documentation
│   ├── effects/              # Note: NOT under guide/
│   │   ├── bloom.md
│   │   ├── rain.md
│   │   └── snow.md
│   ├── meshes/
│   └── ...
└── src/components/           # Demo components
    └── effects/
        ├── Rain.tsx
        └── Snow.tsx
```

**Important**: Chinese docs for effects are placed directly under `current/effects/`, not `current/guide/effects/`.

Run docs locally:
```bash
cd docs
pnpm start
```

## Documentation Format

All documentation pages MUST follow this structure:

### English Docs (`docs/guide/`)

```markdown
---
id: <component-name>
lang: en-US
title: <Component Name>
---

import <ComponentName> from '@site/src/components/<ComponentName>'

## Type

<Component | Class>

## Default Usage

Every example is displayed with the WebGPU / WebGL renderer Tabs:

```markdown
import Tabs from '@theme/Tabs'
import TabItem from '@theme/TabItem'
import <ComponentName> from '@site/src/components/<ComponentName>'

<Tabs groupId="renderer">
  <TabItem value="webgpu" label="WebGPU" default>
    <<ComponentName> />
  </TabItem>
  <TabItem value="webgl" label="WebGL">
    <<ComponentName> rendererType="webgl" />
  </TabItem>
</Tabs>
```

```tsx
import { Scene, <ComponentName> } from 'react-three-lite'
import { useRef, useEffect } from 'react'
import type { SceneComponents } from 'react-three-lite'
import type * as THREE from 'three'

function <ComponentName>Component({ rendererType }: { rendererType?: 'webgpu' | 'webgl' }) {
  const effectRef = useRef<...>(null)

  const handleCreated = (scene: THREE.Scene, components: SceneComponents) => {
    const { camera } = components
    camera.position.set(0, 0, 4)
    camera.lookAt(0, 0, 0)

    // Initialize effect here
  }

  useEffect(() => {
    return () => {
      effectRef.current?.dispose()
      effectRef.current = null
    }
  }, [])

  return (
    <Scene rendererType={rendererType} bgColor="rgb(40, 42, 54)" style={{ marginTop: '10px', width: '100%', height: '300px' }} onCreated={handleCreated} />
  )
}
```

## Options (if applicable)

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| name | type | default | Description |

## Props (for components)

| Name | Type | Default | Description |
|------|------|---------|-------------|
| name | type | default | Description |

## Methods (for classes)

| Name | Parameters | Description |
|------|------------|-------------|
| constructor | (param1: type, param2?: type) => void | Constructor description |
| methodName | (param: type) => returnType | Method description |

## Events (for components)

| Name | Parameters | Description |
|------|------------|-------------|
| onEvent | (params) => void | Description |
```

### Chinese Docs (`docs/i18n/zh-CN/docusaurus-plugin-content-docs/current/`)

```markdown
---
lang: zh-CN
title: <组件名称>
---

import <ComponentName> from '@site/src/components/<ComponentName>'

## 类型

<组件 | 类>

## 默认用法

<<ComponentName> />

```tsx
// same code as English version
```

## 配置项（如适用）

| 属性 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| name | type | default | 描述 |

## 方法（如适用）

| 名称 | 参数 | 描述 |
|------|------|------|
| constructor | (param1: type, param2?: type) => void | 构造函数描述 |
| methodName | (param: type) => returnType | 方法描述 |
```

### Key Rules
- English docs use `id`, `lang: en-US`, and `title` in frontmatter
- Chinese docs use only `lang: zh-CN` and `title` (no `id`)
- Always import demo component with `@site/src/components/` alias
- Code examples should use `style={{ marginTop: '10px', width: '100%', height: '300px' }}` for Scene containers
- Options/Props tables use consistent column names
- Chinese docs for effects go under `current/effects/`, not `current/guide/effects/`
- Every demo MUST be wrapped in `<Tabs groupId="renderer">` with `webgpu`/`webgl` `TabItem`s (WebGPU marked `default`) in BOTH English and Chinese docs
- The WebGPU tab may omit `rendererType` (it is the Scene default); the WebGL tab MUST pass `rendererType="webgl"` to `<Scene>`
