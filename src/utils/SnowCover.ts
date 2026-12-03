import * as THREE from 'three'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import {
  Fn,
  clamp,
  mix,
  mx_noise_float,
  normalLocal,
  normalWorld,
  positionLocal,
  positionWorld,
  smoothstep,
  uniform,
  vec3
} from 'three/tsl'

export interface SnowCoverOptions {
  scene: THREE.Scene
  /** Restrict accumulation to these objects instead of every mesh in the scene. */
  targets?: THREE.Object3D | THREE.Object3D[]
  /** Maximum layer thickness in world units. Defaults to `0.1`. */
  thickness?: number
  /** Seconds the layer needs to reach full thickness. Defaults to `6`. */
  duration?: number
  /** Seconds a full layer needs to melt completely. Defaults to `duration`. */
  meltDuration?: number
  /** Layer color. Defaults to `0xffffff`. */
  color?: string | number | THREE.Color
  renderer?: { isWebGPURenderer?: boolean } | null
}

/** Growth direction of the layer: `1` grows, `0` holds, `-1` melts. */
export type SnowCoverDirection = 1 | 0 | -1

const DEFAULT_THICKNESS = 0.1
const DEFAULT_DURATION = 6
// Late-loaded meshes (GLTF / FBX models, tiles) join an auto-detected cover
// from the next scan, so the shell never misses them.
const SCAN_INTERVAL = 0.5

/**
 * Snow accumulation on the upward-facing surfaces of scene meshes.
 *
 * For every eligible mesh a shell is added as a child, sharing the source
 * geometry but rendered with a dedicated cover material. The shell is pushed
 * out along the normal by the current layer thickness and hidden where the
 * surface does not face up, so the snow grows from flat tops down to steeper
 * slopes and then stops at the configured thickness.
 */
export class SnowCover {
  readonly material: MeshBasicNodeMaterial
  private readonly scene: THREE.Scene
  private readonly targets: THREE.Object3D[] | null
  private readonly duration: number
  private readonly meltDuration: number
  private readonly progress: ReturnType<typeof createSnowCoverMaterial>['progress']
  private readonly shells = new Map<THREE.Mesh, THREE.Mesh>()
  private direction: SnowCoverDirection = 1
  private melted = false
  private scanElapsed = 0
  private disposed = false

  constructor({
    scene,
    targets,
    thickness = DEFAULT_THICKNESS,
    duration = DEFAULT_DURATION,
    meltDuration = duration,
    color = 0xffffff,
    renderer
  }: SnowCoverOptions) {
    this.scene = scene
    this.targets = targets ? (Array.isArray(targets) ? targets : [targets]) : null
    this.duration = Math.max(duration, 0.001)
    this.meltDuration = Math.max(meltDuration, 0.001)
    const { material, progress } = createSnowCoverMaterial(thickness, color, renderer)
    this.material = material
    this.progress = progress
    this.refreshTargets()
  }

  /** Accumulation progress in the `0..1` range. */
  get value(): number {
    return this.progress.value as number
  }

  /** Whether the layer has melted away and every shell was removed. */
  get isMelted(): boolean {
    return this.melted
  }

  /**
   * Sets whether the layer grows (`1`), holds (`0`) or melts (`-1`).
   * Growing again after a full melt re-attaches the shells.
   */
  setDirection(direction: SnowCoverDirection) {
    if (this.disposed || this.direction === direction) return
    this.direction = direction
    if (direction > 0 && this.melted) {
      this.melted = false
      this.scanElapsed = 0
      this.refreshTargets()
    }
  }

  /** Advances the layer by `delta` seconds and picks up late-loaded meshes. */
  update(delta: number) {
    if (this.disposed) return

    const progress = this.progress.value as number
    if (this.direction > 0) {
      if (progress < 1) {
        this.progress.value = Math.min(1, progress + delta / this.duration)
      }
    } else if (this.direction < 0) {
      const next = Math.max(0, progress - delta / this.meltDuration)
      this.progress.value = next
      if (next === 0 && !this.melted) this.removeShells()
    }

    if (!this.targets && this.direction > 0 && !this.melted) {
      this.scanElapsed += delta
      if (this.scanElapsed >= SCAN_INTERVAL) {
        this.scanElapsed = 0
        this.refreshTargets()
      }
    }
  }

  /** Removes every shell while leaving the source geometries untouched. */
  dispose() {
    if (this.disposed) return
    this.disposed = true

    this.removeShells()
    this.material.dispose()
  }

  private removeShells() {
    this.melted = true
    this.shells.forEach((shell) => shell.parent?.remove(shell))
    this.shells.clear()
  }

  private refreshTargets() {
    if (this.targets) {
      this.targets.forEach((target) => target.traverse((object) => this.attach(object)))
      return
    }

    this.scene.traverse((object) => this.attach(object))
  }

  private attach(object: THREE.Object3D) {
    const mesh = object as THREE.Mesh
    if (!mesh.isMesh || mesh.userData.isSnowCover || this.shells.has(mesh)) return
    if ((mesh as THREE.InstancedMesh).isInstancedMesh) return
    if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) return
    if (!mesh.visible || !mesh.geometry) return
    if (!mesh.geometry.getAttribute('normal')) return

    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    // Sky boxes render their inside and transparent surfaces have nothing for
    // the snow to settle on.
    if (materials.some((material) => !material || material.side === THREE.BackSide)) return
    if (materials.some((material) => material.transparent)) return

    const shell = new THREE.Mesh(mesh.geometry, this.material)
    shell.name = 'SnowCover'
    shell.userData.isSnowCover = true
    // Shells are visual only, so keep them out of pointer picking.
    shell.raycast = () => {}
    mesh.add(shell)
    this.shells.set(mesh, shell)
  }
}

function createSnowCoverMaterial(
  thickness: number,
  color: THREE.ColorRepresentation,
  renderer?: { isWebGPURenderer?: boolean } | null
) {
  const progress = uniform(0)
  const uThickness = uniform(thickness)
  const uColor = uniform(new THREE.Color(color))

  // Custom TSL materials go through a linear to sRGB conversion on WebGPU
  // final output (making colors brighter), while WebGL writes the raw value
  // directly, so pre-correct on WebGPU to make both backends match.
  if (renderer?.isWebGPURenderer === true) {
    const brightness = 0.86
    const { r, g, b } = uColor.value
    uColor.value.setRGB(
      Math.pow(r, 2.2) * brightness,
      Math.pow(g, 2.2) * brightness,
      Math.pow(b, 2.2) * brightness
    )
  }

  // Flat surfaces collect snow first; as the layer thickens the threshold
  // drops, so steeper slopes are covered too.
  const threshold = mix(0.99, 0.35, progress)
  const softness = 0.18

  const material = new MeshBasicNodeMaterial()
  material.name = 'SnowCover'
  material.transparent = true
  material.depthWrite = true
  material.alphaTest = 0.01
  material.side = THREE.FrontSide
  // The shell sits directly on the source surface, so bias it towards the
  // camera to avoid z-fighting where the layer is still paper thin.
  material.polygonOffset = true
  material.polygonOffsetFactor = -1
  material.polygonOffsetUnits = -1

  material.positionNode = Fn(() => {
    const coverage = smoothstep(threshold, threshold.add(softness), normalWorld.y)
    return positionLocal.add(normalLocal.mul(uThickness.mul(progress).mul(coverage)))
  })()

  material.colorNode = Fn(() => {
    const up = clamp(normalWorld.y, 0, 1)
    // Cool tint on sloped faces and bright white on horizontal ones keeps the
    // layer readable without depending on the scene's lights.
    return uColor.rgb.mul(mix(vec3(0.72, 0.78, 0.9), vec3(1), up))
  })()

  material.opacityNode = Fn(() => {
    // Noise breaks the coverage border into patches so the snow edge looks
    // organic instead of following the mesh topology.
    const grain = mx_noise_float(positionWorld.mul(1.7))
    return smoothstep(threshold, threshold.add(softness), normalWorld.y.add(grain.mul(0.25)))
  })()

  return { material, progress }
}
