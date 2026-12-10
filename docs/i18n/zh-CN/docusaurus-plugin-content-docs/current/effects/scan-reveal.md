---
lang: zh-CN
title: 扫描透视
---

import Tabs from '@theme/Tabs'
import TabItem from '@theme/TabItem'
import ScanReveal from '@site/src/components/effects/ScanReveal'

## 类型

类

为已加载的静态模型添加科幻扫描效果。模型被拆成共享同一个扫描平面的三层：

- **实体层** —— 原始网格，裁剪后只保留扫描尚未到达的部分。
- **点云层** —— 从模型表面采样的点，只显示在扫描平面后方。
- **边线层** —— 线框边缘，同样只显示在扫描平面后方。

实体层的切口处有一条青色发光带，点云与边线在平面经过时会被提亮。扫描会自动往返扫动，也可以通过 `setScan()` 跟随鼠标。

模型会被烘焙进特效：`ScanReveal` 会克隆几何体并压平到自己的坐标系中，原始模型不会被修改，构造完成后即可丢弃。

## 默认用法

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

  // 卸载时清理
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

鼠标控制：

```tsx
const handlePointerMove = (event) => {
  const rect = event.currentTarget.getBoundingClientRect()
  scanRef.current?.setScan((event.clientX - rect.left) / rect.width)
}

const handlePointerLeave = () => {
  scanRef.current?.setAutoScan(true)
}
```

## 配置项

| 属性 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| pointCount | number | `48000` | 从模型表面采样的点数。 |
| pointSize | number | `1.6` | 点精灵的 CSS 像素尺寸。 |
| pointColor | ColorRepresentation | `0x45d6ff` | 点云颜色。 |
| edgeColor | ColorRepresentation | `0x7ff0ff` | 线框边缘颜色。 |
| edgeOpacity | number | `0.16` | 线框透明度。 |
| edgeAngle | number | `28` | 相邻面夹角超过该角度（度）时保留边线。 |
| scanColor | ColorRepresentation | `0x35e6ff` | 扫描发光带的颜色。 |
| scanGlow | number | `1.8` | 扫描发光带的强度。 |
| scanWidth | number | `1` | 扫描发光带的宽度倍率。 |
| scan | number | `0.5` | 初始扫描进度，取值 `0`-`1`。 |
| autoScan | boolean | `true` | 是否自动往返扫描。 |
| autoScanSpeed | number | `0.18` | 自动扫描速度，单位为每秒进度。 |
| smoothing | number | `14` | 扫描平面的平滑速度。 |
| showScanPlane | boolean | `true` | 是否绘制标记扫描位置的半透明平面。 |
| scanPlaneOpacity | number | `0.1` | 扫描平面的透明度。 |

## 属性

| 名称 | 类型 | 描述 |
|------|------|------|
| scan | number | 目标扫描进度，取值 `0`-`1`。 |
| scanX | number | 扫描平面当前所在的 X 坐标。 |
| scanRange | \{ min: number; max: number \} | 扫描覆盖的 X 范围，由模型包围盒加少量边距得出。 |
| autoScan | boolean | 是否自动扫描。 |
| pointCount | number | 实际采样的点数。 |
| points | THREE.Mesh | 点云层。 |
| edges | THREE.LineSegments | 线框层。 |
| scanPlane | THREE.Mesh \| null | 半透明扫描平面；`showScanPlane` 为 `false` 时为 `null`。 |
| solid | THREE.Group | 承载裁剪后实体网格的组。 |

## 方法

| 名称 | 参数 | 描述 |
|------|------|------|
| constructor | (model: THREE.Object3D, options?: ScanRevealOptions) => void | 烘焙模型并创建三层内容。该组不会自动加入场景。 |
| setScan | (progress: number) => void | 将扫描移动到 `0`-`1` 的进度并暂停自动扫描。 |
| setAutoScan | (enabled: boolean) => void | 恢复或暂停自动扫描。 |
| update | (deltaSeconds: number) => void | 自行驱动帧循环时手动推进特效。 |
| dispose | () => void | 停止帧循环并释放特效创建的所有几何体与材质。 |

## 说明

- 特效沿局部 X 轴扫描。如果模型的长边在其它轴上，请在创建 `ScanReveal` 之前旋转模型——示例中把火星车的长边转到了 X 轴。
- 实体层保留世界 X 大于等于扫描平面的部分，点云与边线层保留扫描已经经过的一侧。进度 `0` 显示完整实体模型，进度 `1` 显示完整点云。
- 模型至少需要一个带 position 属性的网格。

## 素材来源

示例中的模型为 NASA/JPL-Caltech 的 Perseverance 火星车，来自项目已有的演示素材。
