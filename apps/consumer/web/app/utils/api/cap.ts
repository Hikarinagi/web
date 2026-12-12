import capWasm from '@cap.js/wasm/browser/cap_wasm_bg.wasm?url'
import hashwxWasm from '@cap.js/wasm/browser/hashwx.wasm?url'
import pakoScript from 'pako/dist/pako_inflate.min.js?url'

const SOLVE_TIMEOUT_MS = 30_000

export async function solveCap(endpoint: string): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined
  let widget: HTMLElement | undefined
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Cap solve timed out')), SOLVE_TIMEOUT_MS)
  })
  try {
    window.CAP_CUSTOM_WASM_URL = capWasm
    window.CAP_CUSTOM_HASHWX_URL = hashwxWasm
    window.CAP_PAKO_URL = pakoScript
    const { default: Cap } = await Promise.race([import('cap-widget'), expired])
    const cap = new Cap({ apiEndpoint: endpoint })
    widget = cap.widget
    const { token } = await Promise.race([cap.solve(), expired])
    return token
  } finally {
    clearTimeout(timer)
    widget?.remove()
  }
}
