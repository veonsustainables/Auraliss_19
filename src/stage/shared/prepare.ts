/** Gets shaders ready before something is drawn for the first time, so that the page never stands still for it. */
import type { Camera, Material, Mesh, Object3D, Scene, WebGLRenderer, WebGLRenderTarget } from 'three';

const used = new WeakSet<object>();
/** What is slow about the first use of a shader is over after this. */
const use = (renderer: WebGLRenderer) => { for (const p of renderer.info.programs ?? []) if (!used.has(p)) { used.add(p); p.getUniforms(); } };
/** A quiet moment: nobody has scrolled for a while. */
const quiet = async () => { let y; do { y = scrollY; await new Promise((next) => setTimeout(next, 450)); } while (y !== scrollY); };
const breath = () => new Promise<void>((next) => { requestAnimationFrame(() => setTimeout(next, 0)); setTimeout(next, 120); });

/**
 * `thing` is about to be drawn as a part of `scene`, into the buffer `into`. Resolves when everything that can be seen of it is ready.
 *
 * Chrome and Safari do it in the background and say when it is done. Firefox does it the moment a shader is used, about a fifth of a second for each,
 * and all of them in a row would stop the page for seconds. So there they come one by one with a pause after each, and what is hidden for now (glasses, coats) follows later, while nobody scrolls.
 */
export async function prepare(renderer: WebGLRenderer, thing: Object3D, scene: Scene, camera: Camera, into: WebGLRenderTarget | null): Promise<void> {
  const to = <T>(job: () => T) => { const before = renderer.getRenderTarget(); renderer.setRenderTarget(into); const result = job(); renderer.setRenderTarget(before); return result; };
  if (renderer.getContext().getExtension('KHR_parallel_shader_compile')) {
    await to(() => renderer.compileAsync(thing, camera, scene)).catch(() => {});
    use(renderer);
    return;
  }
  const seen: Mesh[] = [], hidden: Mesh[] = [], known = new Set<Material | Material[]>();
  const walk = (o: Object3D, visible: boolean) => {
    const m = (o as Mesh).material;
    if (m && !known.has(m)) { known.add(m); (visible && o.visible ? seen : hidden).push(o as Mesh); }
    o.children.forEach((c) => walk(c, visible && o.visible));
  };
  walk(thing, true);
  const one = async (mesh: Mesh) => { to(() => renderer.compile(mesh.clone(false), camera, scene)); use(renderer); await breath(); };
  for (const mesh of seen) await one(mesh);
  void (async () => { for (const mesh of hidden) { await quiet(); await one(mesh); } })().catch(() => {});
}
