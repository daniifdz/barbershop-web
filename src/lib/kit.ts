/**
 * The design kit's motion scripts live in public/assets, unchanged, and work on the DOM.
 * Only the landing page loads them, after React has drawn it.
 */
interface Motion {
  refresh: () => void
}
interface Moments {
  mountAll: (root: ParentNode) => Promise<unknown>
  unmountAll: (root: ParentNode) => void
}

const load = <T>(path: string): Promise<T> =>
  import(/* @vite-ignore */ new URL(path, window.location.origin).href).then((module) => module.default as T)

let motionLoaded = false

export function startMotion(root: HTMLElement): () => void {
  if (import.meta.env.MODE === 'test') return () => {}
  let stopped = false
  let moments: Moments | undefined
  // The moments script mounts on import by itself unless told not to.
  Object.assign(window, { __momentsManual: true })

  void (async () => {
    const [motion, loaded] = await Promise.all([load<Motion>('/assets/motion/motion.js'), load<Moments>('/assets/moments/moments.js')])
    if (stopped) return
    moments = loaded
    // The first import runs init() by itself; later visits need a refresh for the new markup.
    if (motionLoaded) motion.refresh()
    motionLoaded = true
    await moments.mountAll(root)
    document.documentElement.dataset.ready = '1'
  })().catch((error) => {
    // Motion is decoration: the page reads the same without it.
    console.warn('motion kit not loaded', error)
    document.documentElement.classList.add('m-enter-done', 'mo-safe')
  })

  return () => {
    stopped = true
    moments?.unmountAll(root)
  }
}
