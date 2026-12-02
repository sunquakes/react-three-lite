import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three-stdlib'
import { generateUUID } from '../utils/UUID'
import createScene from '../utils/Scene'
import CameraUtil, { GIS_CAMERA_FAR } from '../utils/Camera'
import LightUtil from '../utils/Light'
import Renderer, { RendererType } from '../utils/Renderer'
import AxesHelperUtil from '../utils/AxesHelper'
import Controls from '../utils/Controls'
import Picker, { PickCallback } from '../utils/Picker'
import { GeoReference } from '../crs/GeoReference'
import type { AxesMapping, CrsCode, DatumType, GeoPoint } from '../crs/types'
import {
  SceneContext,
  SceneComponents,
  CallbackFrame,
  SceneSlotProps,
  R3LRenderer
} from '../context/SceneContext'

export interface GridHelperOptions {
  size?: number
  divisions?: number
  colorCenterLine?: THREE.ColorRepresentation
  colorGrid?: THREE.ColorRepresentation
  y?: number
}

interface SceneProps {
  modelValue?: THREE.Scene
  renderer?: R3LRenderer
  rendererType?: RendererType
  bgColor?: string
  bgImage?: string
  camera?: THREE.PerspectiveCamera
  light?: THREE.Object3D
  axesHelper?: THREE.AxesHelper | boolean
  gridHelper?: THREE.GridHelper | GridHelperOptions | boolean
  controls?: OrbitControls
  geo?: GeoReference
  origin?: GeoPoint
  crs?: CrsCode
  datum?: DatumType
  axes?: AxesMapping
  onCreated?: (scene: THREE.Scene, components: SceneComponents) => void
  onBeforeFrame?: CallbackFrame
  onFrame?: CallbackFrame
  onAfterFrame?: CallbackFrame
  onClick?: PickCallback
  onHover?: PickCallback
  pickFilter?: (object: THREE.Object3D) => boolean
  pickRecursive?: boolean
  children?: React.ReactNode
  style?: React.CSSProperties
  className?: string
}

const SceneComponent = ({
  renderer: propRenderer,
  rendererType = 'webgpu',
  bgColor,
  bgImage,
  camera: propCamera,
  light: propLight,
  axesHelper: propAxesHelper,
  gridHelper: propGridHelper,
  controls: propControls,
  geo: propGeo,
  origin,
  crs,
  datum,
  axes,
  onCreated,
  onBeforeFrame,
  onFrame,
  onAfterFrame,
  onClick,
  onHover,
  pickFilter,
  pickRecursive = true,
  children,
  style,
  className
}: SceneProps): JSX.Element => {
  const [containerId] = useState(() => generateUUID())
  const containerRef = useRef<HTMLDivElement>(null)
  const [showSlot, setShowSlot] = useState(false)

  // Use useState instead of useRef to ensure context updates trigger re-render
  const [sceneSlotProps, setSceneSlotProps] = useState<SceneSlotProps>({})

  // Picking props are held in refs so that changing a callback does not tear
  // down and rebuild the whole scene. The refs are seeded with the first render
  // values and synced in an effect, because writing to a ref during render is
  // not allowed.
  const onClickRef = useRef<PickCallback | undefined>(onClick)
  const onHoverRef = useRef<PickCallback | undefined>(onHover)
  const pickFilterRef = useRef<((object: THREE.Object3D) => boolean) | undefined>(pickFilter)
  const pickRecursiveRef = useRef(pickRecursive)

  useEffect(() => {
    onClickRef.current = onClick
    onHoverRef.current = onHover
    pickFilterRef.current = pickFilter
    pickRecursiveRef.current = pickRecursive
  }, [onClick, onHover, pickFilter, pickRecursive])

  const pickerRef = useRef<Picker | null>(null)

  const beforeFrameChildrenRef = useRef<CallbackFrame[]>([])
  const afterFrameChildrenRef = useRef<CallbackFrame[]>([])
  const frameCallbackSetRef = useRef(false)
  const beforeFrameSetRef = useRef(false)
  const callbackFrameRef = useRef<CallbackFrame>(
    (renderer: R3LRenderer, scene: THREE.Scene, components: SceneComponents) => {
      if (frameCallbackSetRef.current) return

      const camera = components.camera
      if (camera) {
        if (beforeFrameSetRef.current) {
          const bg = scene.background
          scene.background = null
          camera.layers.set(0)
          renderer.render(scene, camera)
          scene.background = bg
        } else {
          renderer.clear()
          camera.layers.set(0)
          renderer.render(scene, camera)
        }
      }
    }
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      console.error('Scene: Container not found')
      return
    }

    let cancelled = false
    let disposeSceneFn: (() => void) | null = null
    let sceneInstance: THREE.Scene | null = null
    let currentRenderer: R3LRenderer | null = null
    let currentControls: OrbitControls | null = null
    let currentLight: THREE.Object3D | null = null
    let currentCamera: THREE.PerspectiveCamera | null = null

    const start = async () => {
      // A GeoReference always exists: when no GIS props are supplied it is the
      // default WGS84/equirectangular reference centred at (0, 0), which is a
      // no-op for every non-geographic scene.
      const geo =
        propGeo ??
        new GeoReference(origin, {
          ...(crs !== undefined ? { crs } : {}),
          ...(datum !== undefined ? { datum } : {}),
          ...(axes !== undefined ? { axes } : {})
        })

      // A scene built from any geographic prop works in local metres around a
      // geographic origin and spans kilometres, so both the default camera far
      // plane and the built-in grid need kilometre-range defaults. A scene with
      // none of these props keeps the compact generic defaults.
      const isGisScene =
        propGeo !== undefined ||
        origin !== undefined ||
        crs !== undefined ||
        datum !== undefined ||
        axes !== undefined

      currentRenderer = propRenderer || Renderer(rendererType)
      currentCamera =
        propCamera || CameraUtil(container, isGisScene ? { far: GIS_CAMERA_FAR } : undefined)
      currentLight = propLight || LightUtil()
      let currentAxesHelper: THREE.AxesHelper | undefined
      if (propAxesHelper === false) {
        currentAxesHelper = undefined
      } else if (propAxesHelper instanceof THREE.AxesHelper) {
        currentAxesHelper = propAxesHelper
      } else {
        currentAxesHelper = AxesHelperUtil()
      }
      // A GIS scene works in local metres around a geographic origin, so the
      // generic 20 m grid is far too small and its y = 0.01 plane is hidden
      // under the opaque tile quads (y = 0.05). In that case scale the
      // built-in grid to the kilometre range (50 m cells) and lift it just
      // above the map plane; non-GIS scenes keep the compact grey grid.
      const defaultGridOptions: Required<GridHelperOptions> = isGisScene
        ? {
            size: 2000,
            divisions: 40,
            colorCenterLine: 0x4a6fa5,
            colorGrid: 0x2f3e5c,
            y: 0.1
          }
        : {
            size: 20,
            divisions: 20,
            colorCenterLine: 0xbbbbbb,
            colorGrid: 0xdddddd,
            y: 0.01
          }
      let currentGridHelper: THREE.GridHelper | undefined
      if (propGridHelper === false) {
        currentGridHelper = undefined
      } else if (propGridHelper instanceof THREE.GridHelper) {
        currentGridHelper = propGridHelper
      } else {
        // A plain object customises the built-in grid (any field falls back
        // to the scene-aware defaults above); omitting the prop uses those
        // defaults, and `true` is treated the same.
        const options = propGridHelper === true ? undefined : propGridHelper
        const { size, divisions, colorCenterLine, colorGrid, y } = {
          ...defaultGridOptions,
          ...(options ?? {})
        }
        currentGridHelper = new THREE.GridHelper(size, divisions, colorCenterLine, colorGrid)
        currentGridHelper.position.y = y
      }
      currentControls = propControls || Controls(currentCamera, currentRenderer)

      const frame = (renderer: R3LRenderer, scene: THREE.Scene, components: SceneComponents) => {
        // onFrame runs before the render callback so per-frame updates made by
        // the parent (animation, transform sync, ...) are visible immediately.
        onFrame?.(renderer, scene, components)
        callbackFrameRef.current(renderer, scene, components)
      }

      const beforeFrame = (
        renderer: R3LRenderer,
        scene: THREE.Scene,
        components: SceneComponents
      ) => {
        onBeforeFrame?.(renderer, scene, components)
        beforeFrameChildrenRef.current?.forEach((beforeFrameChild) => {
          beforeFrameChild?.(renderer, scene, components)
        })
      }

      const afterFrame = (
        renderer: R3LRenderer,
        scene: THREE.Scene,
        components: SceneComponents
      ) => {
        onAfterFrame?.(renderer, scene, components)
        afterFrameChildrenRef.current?.forEach((afterFrameChild) => {
          afterFrameChild?.(renderer, scene, components)
        })
      }

      const camera = currentCamera
      const light = currentLight
      const controls = currentControls
      if (!camera || !light || !controls) {
        console.error('Scene: Failed to initialize camera, light or controls.')
        return
      }
      const sceneComponents: SceneComponents = {
        camera: camera,
        light: light,
        axesHelper: currentAxesHelper,
        gridHelper: currentGridHelper,
        controls: controls,
        geo: geo
      }

      const { scene, dispose: disposeScene } = await createScene(
        currentRenderer,
        container,
        sceneComponents,
        frame,
        beforeFrame,
        afterFrame
      )
      sceneInstance = scene
      disposeSceneFn = disposeScene

      if (cancelled) return

      if (bgImage != undefined) {
        const textureLoader = new THREE.TextureLoader()
        textureLoader.load(
          bgImage,
          (texture) => {
            console.log('Background image loaded successfully:', bgImage)
            // Background textures must be in SRGBColorSpace for correct color
            // display in both WebGL and WebGPU.
            texture.colorSpace = THREE.SRGBColorSpace
            scene.background = texture
          },
          undefined,
          (error) => {
            console.error('Failed to load background image:', bgImage, error)
            scene.background = new THREE.Color('#98F5F9') // fallback color
          }
        )
      } else if (bgColor != undefined) {
        scene.background = new THREE.Color(bgColor)
      }

      // The renderer canvas is attached by createScene, so the picker can now
      // bind its pointer listeners to it.
      const picker = new Picker(scene, camera, currentRenderer.domElement, {
        recursive: pickRecursiveRef.current,
        filter: (object) => (pickFilterRef.current ? pickFilterRef.current(object) : true)
      })
      pickerRef.current = picker

      // Update context value with useState to trigger child component re-render
      setSceneSlotProps({
        container: container,
        renderer: currentRenderer,
        scene: scene,
        sceneComponents: sceneComponents,
        geo: geo,
        picker: picker,
        setFrame: (callback: CallbackFrame) => {
          callbackFrameRef.current = callback
          frameCallbackSetRef.current = true // Mark custom frame callback as set
        },
        addBeforeFrame: (callback: CallbackFrame) => {
          beforeFrameChildrenRef.current.push(callback)
          beforeFrameSetRef.current = true
          return () => {
            const index = beforeFrameChildrenRef.current.indexOf(callback)
            if (index > -1) {
              beforeFrameChildrenRef.current.splice(index, 1)
            }
          }
        },
        addAfterFrame: (callback: CallbackFrame) => {
          afterFrameChildrenRef.current.push(callback)
          return () => {
            const index = afterFrameChildrenRef.current.indexOf(callback)
            if (index > -1) {
              afterFrameChildrenRef.current.splice(index, 1)
            }
          }
        }
      })

      onCreated?.(scene, sceneComponents)
      setShowSlot(true)
    }

    start().catch((err) => {
      console.error('Scene: Failed to initialize renderer:', err)
    })

    return () => {
      cancelled = true
      setShowSlot(false)
      setSceneSlotProps({})
      beforeFrameChildrenRef.current = []
      afterFrameChildrenRef.current = []
      frameCallbackSetRef.current = false
      beforeFrameSetRef.current = false

      pickerRef.current?.dispose()
      pickerRef.current = null

      if (disposeSceneFn) {
        disposeSceneFn()
        disposeSceneFn = null
      }
      // Cleanup background texture
      if (sceneInstance) {
        if (sceneInstance.background && 'dispose' in sceneInstance.background) {
          ;(sceneInstance.background as THREE.Texture).dispose()
        }
        // Cleanup all objects in the scene
        sceneInstance.traverse((child: THREE.Object3D) => {
          const obj = child as THREE.Object3D & {
            geometry?: THREE.BufferGeometry
            material?: THREE.Material | THREE.Material[]
          }
          if (obj.geometry) {
            obj.geometry.dispose()
          }
          if (obj.material) {
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose())
            } else {
              obj.material.dispose()
            }
          }
        })
        sceneInstance = null
      }
      currentRenderer?.dispose()
      currentControls?.dispose()
      // LightUtil may not return an object with dispose() — guard it.
      const disposableLight = currentLight as unknown as { dispose?: () => void } | null
      disposableLight?.dispose?.()
      currentCamera?.clear?.()
      currentRenderer = null
      currentControls = null
      currentLight = null
      currentCamera = null
    }
  }, [rendererType])

  // Only subscribe when a handler is actually provided, so an unused picker
  // never runs a raycast. The deps track whether a handler exists rather than
  // its identity, so swapping the callback does not resubscribe.
  const picker = sceneSlotProps.picker
  const hasClickHandler = Boolean(onClick)
  const hasHoverHandler = Boolean(onHover)

  useEffect(() => {
    if (!picker || !hasClickHandler) return
    return picker.on('click', (event) => onClickRef.current?.(event))
  }, [picker, hasClickHandler])

  useEffect(() => {
    if (!picker || !hasHoverHandler) return
    return picker.on('hover', (event) => onHoverRef.current?.(event))
  }, [picker, hasHoverHandler])

  return (
    <SceneContext.Provider value={sceneSlotProps}>
      <div
        ref={containerRef}
        id={containerId}
        className={className}
        style={{ position: 'relative', width: '100%', height: '100%', ...style }}
      >
        {showSlot ? children : null}
      </div>
    </SceneContext.Provider>
  )
}

export default SceneComponent
