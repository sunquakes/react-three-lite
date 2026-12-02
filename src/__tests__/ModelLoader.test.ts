import { afterEach, describe, expect, it, vi } from 'vitest'
import fileLoader, { GLTFLoader } from '../utils/ModelLoader'

interface FakeResponse {
  ok: boolean
  status: number
  statusText: string
  headers: { get: (name: string) => string | null }
  body: {
    getReader: () => {
      read: () => Promise<{ done: boolean; value?: Uint8Array }>
    }
  }
}

function fakeResponse(body: string, contentType = 'model/gltf-binary', status = 200): FakeResponse {
  const bytes = new TextEncoder().encode(body)
  let sent = false
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: 'OK',
    headers: {
      get: (name: string) => {
        if (name === 'content-type') return contentType
        if (name === 'content-length') return String(bytes.length)
        return null
      }
    },
    body: {
      getReader: () => ({
        read: async () => {
          if (sent) return { done: true }
          sent = true
          return { done: false, value: bytes }
        }
      })
    }
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fileLoader', () => {
  it('rejects when the request fails instead of staying pending forever', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')))

    await expect(fileLoader('/missing.glb', false)).rejects.toThrow('network down')
  })

  it('rejects when the server answers with an HTML page', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fakeResponse('<!DOCTYPE html>', 'text/html')))

    await expect(fileLoader('/spa-route.glb', false)).rejects.toThrow(/HTML/)
  })
})

describe('GLTFLoader', () => {
  it('rejects when the downloaded buffer is not a valid glTF', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fakeResponse('not a glb')))

    await expect(GLTFLoader('/broken.glb', false)).rejects.toThrow()
  })
})
