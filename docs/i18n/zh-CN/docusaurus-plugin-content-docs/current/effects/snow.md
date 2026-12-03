---
title: 雪效果
---

## 类型

组件

import Tabs from '@theme/Tabs'
import TabItem from '@theme/TabItem'
import SnowComponent from '@site/src/components/effects/Snow'

## 默认用法

下面的每个示例都可以用 **WebGPU**（默认）或 **WebGL** 渲染器查看 —— 切换标签页进行对比。

<Tabs groupId="renderer">
  <TabItem value="webgpu" label="WebGPU" default>
    <SnowComponent />

    ```tsx
    import { useRef } from 'react'
    import { Scene, Snow } from 'react-three-lite'
    import type { SnowHandle } from 'react-three-lite'
    import * as THREE from 'three'

    export default function App() {
      const snowRef = useRef<SnowHandle | null>(null)

      const handleCreated = (scene: THREE.Scene) => {
        const ground = new THREE.Mesh(
          new THREE.PlaneGeometry(10, 10),
          new THREE.MeshStandardMaterial({ color: '#39404f', roughness: 1 })
        )
        ground.rotation.x = -Math.PI / 2
        ground.position.y = -1.4
        scene.add(ground)
      }

      return (
        <>
          <Scene bgColor="rgb(40, 42, 54)" style={{ width: '100%', height: '300px' }} onCreated={handleCreated}>
            <Snow
              count={2000}
              speed={0.5}
              color={0xffffff}
              range={16}
              height={14}
              accumulate
              accumulationThickness={0.12}
              accumulationDuration={6}
              onReady={(controls) => {
                snowRef.current = controls
              }}
            />
          </Scene>
          <button onClick={() => snowRef.current?.toggle()}>停止下雪 / 重新下雪</button>
        </>
      )
    }
    ```
  </TabItem>
  <TabItem value="webgl" label="WebGL">
    <SnowComponent rendererType="webgl" />

    ```tsx
    import { useRef } from 'react'
    import { Scene, Snow } from 'react-three-lite'
    import type { SnowHandle } from 'react-three-lite'
    import * as THREE from 'three'

    export default function App() {
      const snowRef = useRef<SnowHandle | null>(null)

      const handleCreated = (scene: THREE.Scene) => {
        const ground = new THREE.Mesh(
          new THREE.PlaneGeometry(10, 10),
          new THREE.MeshStandardMaterial({ color: '#39404f', roughness: 1 })
        )
        ground.rotation.x = -Math.PI / 2
        ground.position.y = -1.4
        scene.add(ground)
      }

      return (
        <>
          <Scene
            bgColor="rgb(40, 42, 54)"
            rendererType="webgl"
            style={{ width: '100%', height: '300px' }}
            onCreated={handleCreated}
          >
            <Snow
              count={2000}
              speed={0.5}
              color={0xffffff}
              range={16}
              height={14}
              accumulate
              accumulationThickness={0.12}
              accumulationDuration={6}
              onReady={(controls) => {
                snowRef.current = controls
              }}
            />
          </Scene>
          <button onClick={() => snowRef.current?.toggle()}>停止下雪 / 重新下雪</button>
        </>
      )
    }
    ```
  </TabItem>
</Tabs>

## 积雪

设置 `accumulate` 后，雪会落在场景中朝上的表面上。每个可积雪的网格都会生成一层沿法线外扩的雪壳，从水平顶面开始逐渐覆盖到更陡的斜面，并在 `accumulationDuration` 秒后达到 `accumulationThickness` 的厚度。只有在雪花恢复到满密度后，积雪才开始堆积。

- 自动识别场景中的所有网格，包括之后才加载的模型和瓦片。
- 可通过 `accumulationTargets` 限定只在指定对象上积雪。
- 背面（天空盒）、透明、实例化和蒙皮网格会被跳过。

## 停止下雪

`Snow` 通过 `onReady` 暴露手动控制方法。调用 `stop()` 后，雪花会在 `stopFadeDuration` 秒内逐渐减少 —— 每片雪花依次消失，而不是整体一起变淡 —— 待雪花完全停歇后，积雪再在 `meltDuration` 秒内慢慢融化，直至完全消失。`start()` 会以同样的节奏让雪花逐渐变多，待雪花恢复到满密度后积雪才开始重新堆积，`toggle()` 则在两者之间切换。上方的示例会自动循环这个开始与结束的过程。

```tsx
import { useRef } from 'react'
import { Scene, Snow } from 'react-three-lite'
import type { SnowHandle } from 'react-three-lite'

export default function App() {
  const snowRef = useRef<SnowHandle | null>(null)

  return (
    <Scene bgColor="rgb(40, 42, 54)" style={{ width: '100%', height: '300px' }}>
      <Snow
        accumulate
        onReady={(controls) => {
          snowRef.current = controls
        }}
      />
      <button onClick={() => snowRef.current?.toggle()}>停止下雪 / 重新下雪</button>
    </Scene>
  )
}
```

### 方法

| 名称 | 参数 | 说明 |
|------|------|------|
| stop | () => void | 让雪花逐渐减少，完全停下后融化积雪 |
| start | () => void | 重新下雪，并让积雪重新堆积 |
| toggle | () => void | 在停止与重新下雪之间切换 |
| stopped | boolean（只读） | 是否已停止下雪且尚未重新开始 |

## 属性

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| count | number | 3000 | 雪花数量 |
| color | string \| number \| Color | 0xffffff | 雪花颜色 |
| speed | number | 0.5 | 下落速度倍率 |
| range | number | 20 | 水平分布范围 |
| height | number | 15 | 下落高度范围 |
| windX | number | 0.2 | X轴风力 |
| windZ | number | 0.1 | Z轴风力 |
| turbulence | number | 0.8 | 风场扰动强度，设为 0 时退化为均匀漂移 |
| opacity | number | 0.9 | 雪花不透明度 |
| size | number | 1 | 雪花大小倍率 |
| accumulate | boolean | false | 是否在场景网格上积雪 |
| accumulationTargets | Object3D \| Object3D[] | – | 积雪目标对象，省略时自动作用于所有可积雪网格 |
| accumulationThickness | number | 0.1 | 积雪最大厚度（世界单位） |
| accumulationDuration | number | 6 | 积雪达到最大厚度所需的秒数 |
| accumulationColor | string \| number \| Color | 0xffffff | 积雪颜色 |
| stopFadeDuration | number | 3 | 调用 `stop()` 后雪花消失、或调用 `start()` 后雪花变多所需的秒数 |
| meltDuration | number | 6 | 雪停后积雪完全融化所需的秒数 |
| onReady | (controls: SnowHandle) => void | – | 获取 `stop()` / `start()` / `toggle()` 手动控制方法 |
