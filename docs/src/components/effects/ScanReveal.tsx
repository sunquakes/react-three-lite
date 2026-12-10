import { useRef, useEffect } from 'react'
import type { PointerEvent } from 'react'
import * as THREE from 'three'
import { Scene, ScanReveal, GLTFLoaderAsync, fitCameraToBox } from 'react-three-lite'
import type { SceneComponents } from 'react-three-lite'

interface ScanRevealProps {
  rendererType?: 'webgpu' | 'webgl'
}

export default function ScanRevealComponent({ rendererType }: ScanRevealProps) {
  const scanRef = useRef<ScanReveal | null>(null)
  const cancelledRef = useRef(false)

  const handleCreated = async (scene: THREE.Scene, components: SceneComponents) => {
    const { camera, controls } = components
    const model = await GLTFLoaderAsync('/models/perseverance-draco.glb', true)
    if (cancelledRef.current) return

    // The rover is longer along Z in this asset; turn it so the scan plane runs
    // front to back along the X axis the effect sweeps over.
    model.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(model)
    const size = new THREE.Vector3()
    box.getSize(size)
    if (size.z > size.x) {
      model.rotation.y = Math.PI / 2
      model.updateMatrixWorld(true)
      box.setFromObject(model)
    }

    const scan = new ScanReveal(model, {
      pointCount: 52000,
      pointSize: 1.5,
      autoScanSpeed: 0.16,
      scanGlow: 2.1
    })
    scanRef.current = scan
    scene.add(scan)

    fitCameraToBox(camera, box, {
      elevation: Math.PI / 7,
      azimuth: Math.PI / 4.6,
      padding: 1.35,
      controls
    })
  }

  // Sweeping the pointer across the canvas drives the scan; leaving the
  // canvas hands control back to the automatic sweep.
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    scanRef.current?.setScan((event.clientX - rect.left) / rect.width)
  }

  const handlePointerLeave = () => {
    scanRef.current?.setAutoScan(true)
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelledRef.current = true
      scanRef.current?.dispose()
      scanRef.current = null
    }
  }, [])

  return (
    <div
      style={{ marginTop: '10px', marginBottom: '16px', width: '100%', height: '300px' }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <Scene rendererType={rendererType} bgColor="rgb(40, 42, 54)" style={{ width: '100%', height: '100%' }} onCreated={handleCreated} />
    </div>
  )
}
