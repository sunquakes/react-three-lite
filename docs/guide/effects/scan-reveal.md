---
id: scan-reveal
lang: en-US
title: Scan Reveal
---

import Tabs from '@theme/Tabs'
import TabItem from '@theme/TabItem'
import ScanReveal from '@site/src/components/effects/ScanReveal'

## Type

Class

A sci-fi scan effect for a loaded static model. The model is split into three layers that share one moving scan plane:

- **Solid layer** — the original meshes, clipped so only the part the scan has not reached is visible.
- **Point cloud** — surface points sampled from the model, visible only behind the scan plane.
- **Edge layer** — wireframe edges, also visible only behind the scan plane.

A glowing cyan band hugs the cut line on the solid layer, while the points and edges brighten as the plane passes. The scan sweeps back and forth on its own, or follows the pointer through `setScan()`.

The model is baked into the effect: `ScanReveal` clones and flattens the geometry into its own space, so the source model is never modified and can be discarded after construction.

## Default Usage

<Tabs groupId="renderer">
  <TabItem value="webgpu" label="WebGPU" default>
    <ScanReveal />
  </TabItem>
  <TabItem value="webgl" label="WebGL">
    <ScanReveal rendererType="webgl" />
  </TabItem>
</Tabs>

```tsx
import { useRef, useEffect } from 'react'
import * as THREE from 'three'
import { Scene, ScanReveal, GLTFLoaderAsync, fitCameraToBox } from 'react-three-lite'
import type { SceneComponents } from 'react-three-lite'

export default function App({ rendererType }: { rendererType?: 'webgpu' | 'webgl' }) {
  const scanRef = useRef<ScanReveal | null>(null)

  const handleCreated = async (scene: THREE.Scene, components: SceneComponents) => {
    const { camera, controls } = components
    const model = await GLTFLoaderAsync('/models/perseverance-draco.glb', true)

    model.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(model)

    const scan = new ScanReveal(model, { pointCount: 52000 })
    scene.add(scan)
    scanRef.current = scan

    fitCameraToBox(camera, box, { padding: 1.35, controls })
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      scanRef.current?.dispose()
      scanRef.current = null
    }
  }, [])

  return (
    <Scene rendererType={rendererType} bgColor="rgb(40, 42, 54)" style={{ marginTop: '10px', width: '100%', height: '300px' }} onCreated={handleCreated} />
  )
}
```

Pointer control:

```tsx
const handlePointerMove = (event) => {
  const rect = event.currentTarget.getBoundingClientRect()
  scanRef.current?.setScan((event.clientX - rect.left) / rect.width)
}

const handlePointerLeave = () => {
  scanRef.current?.setAutoScan(true)
}
```

## Options

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| pointCount | number | `48000` | Number of surface points sampled from the model. |
| pointSize | number | `1.6` | Point sprite size in CSS pixels. |
| pointColor | ColorRepresentation | `0x45d6ff` | Surface point color. |
| edgeColor | ColorRepresentation | `0x7ff0ff` | Wireframe edge color. |
| edgeOpacity | number | `0.16` | Wireframe opacity. |
| edgeAngle | number | `28` | Edges whose faces differ by more than this angle in degrees are kept. |
| scanColor | ColorRepresentation | `0x35e6ff` | Color of the glowing scan band. |
| scanGlow | number | `1.8` | Emissive strength of the scan band. |
| scanWidth | number | `1` | Width multiplier of the scan band. |
| scan | number | `0.5` | Initial scan progress in `0`-`1`. |
| autoScan | boolean | `true` | Sweep the scan plane back and forth automatically. |
| autoScanSpeed | number | `0.18` | Auto sweep speed in progress units per second. |
| smoothing | number | `14` | Smoothing speed of the scan plane. |
| showScanPlane | boolean | `true` | Draw the translucent plane that marks the scan position. |
| scanPlaneOpacity | number | `0.1` | Opacity of the scan plane. |

## Properties

| Name | Type | Description |
|------|------|-------------|
| scan | number | Requested scan progress in `0`-`1`. |
| scanX | number | X coordinate the scan plane currently sits at. |
| scanRange | \{ min: number; max: number \} | X range the scan sweeps over, derived from the model bounds plus a small margin. |
| autoScan | boolean | Whether the scan sweeps on its own. |
| pointCount | number | Number of points that were actually sampled. |
| points | THREE.Mesh | The point cloud layer. |
| edges | THREE.LineSegments | The wireframe layer. |
| scanPlane | THREE.Mesh \| null | The translucent scan plane, or `null` when `showScanPlane` is `false`. |
| solid | THREE.Group | Group holding the clipped solid meshes. |

## Methods

| Name | Parameters | Description |
|------|------------|-------------|
| constructor | (model: THREE.Object3D, options?: ScanRevealOptions) => void | Bakes the model and builds the three layers. The group is not added to a scene automatically. |
| setScan | (progress: number) => void | Move the scan to a progress in `0`-`1` and pause the automatic sweep. |
| setAutoScan | (enabled: boolean) => void | Resume or pause the automatic sweep. |
| update | (deltaSeconds: number) => void | Advance the effect manually when you drive the frame loop yourself. |
| dispose | () => void | Stop the frame loop and release every geometry and material created by the effect. |

## Notes

- The effect scans along the local X axis. If your asset is longer along another axis, rotate it before creating `ScanReveal` — the demo turns the rover so its long axis runs along X.
- The solid layer keeps world X greater than or equal to the scan plane, while the point and edge layers keep the side the scan has already passed. Progress `0` shows the full solid model and progress `1` shows the full point cloud.
- Requires a model with at least one mesh that has a position attribute.

## Attribution

The demo model is the Perseverance rover (NASA/JPL-Caltech), served from the shared demo assets.
