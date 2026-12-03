import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Scene, Rain } from 'react-three-lite'
import type { RainHandle, SceneComponents } from 'react-three-lite'

interface RainProps {
  rendererType?: 'webgpu' | 'webgl'
}

export default function RainComponent({ rendererType }: RainProps) {
  const rainRef = useRef<RainHandle | null>(null)

  const handleCreated = (scene: THREE.Scene, components: SceneComponents) => {
    const { camera } = components
    if (!camera) return
    camera.position.set(0, 0, 4)
    camera.lookAt(0, 0, 0)
  }

  // Loop the start/stop cycle so the build-up and thin-out are always visible:
  // 2s fade-in, 2s of full rain, 2s fade-out, 2s of no rain, then repeat.
  // Cleanup on unmount
  useEffect(() => {
    const timer = setInterval(() => {
      rainRef.current?.toggle()
    }, 4000)

    return () => {
      clearInterval(timer)
      rainRef.current = null
    }
  }, [])

  return (
    <Scene
      rendererType={rendererType}
      onCreated={handleCreated}
      bgColor="rgb(40, 42, 54)"
      style={{ marginTop: '10px', marginBottom: '16px', width: '100%', height: '300px' }}
    >
      <Rain
        count={3000}
        speed={0.8}
        color={0x87ceeb}
        range={30}
        height={20}
        onReady={(controls) => {
          rainRef.current = controls
        }}
      />
    </Scene>
  )
}
