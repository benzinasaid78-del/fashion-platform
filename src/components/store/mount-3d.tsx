"use client";

import { useEffect, useRef } from "react";

/**
 * Real 3D metal mounts for the clothing rack.
 *
 * One shared WebGL canvas lies over the rod. For every garment that carries a placeholder element ([data-mount3d]) a copy of the "mount" mesh of
 * /rack/hanger.glb is drawn exactly where that placeholder is (saddle top = the placeholder's top edge, saddle width = its width, sleeve end = its bottom edge),
 * lit by an environment so the chrome really reflects. The saddle tilts with the rod's slope (the placeholder's --rot variable).
 * If anything fails (no WebGL, the file is missing, three.js cannot load) nothing is drawn and onState(false) is called, so the caller keeps its flat images.
 *
 * three.js is imported on demand, so pages without the rack do not download it. Typed loosely (any) on purpose: the three typings are not needed to build.
 */

// Model units of the mount in hanger.glb: saddle top at y = 0, saddle width, the underside of the saddle where the sleeve starts, and the sleeve's end.
const SADDLE_W = 0.033333;
const SADDLE_BOTTOM = -0.0071;
const SLEEVE_END = -0.1051;
const MODEL_URL = "/rack/hanger.glb";

type Item = { mesh: any; pos: Float32Array; nor: Float32Array; f: number; rot: number };

export function MountLayer({ onState, refresh }: { onState: (ok: boolean) => void; /** change it to redraw (for example when another garment is selected) */ refresh?: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const kickRef = useRef<() => void>(() => {});

  useEffect(() => {
    const host = box.current;
    const cv = canvas.current;
    const wrap = host?.parentElement;
    if (!host || !cv || !wrap) return;
    let dead = false;
    let cleanup = () => {};

    (async () => {
      try {
        // @ts-ignore - typings are optional
        const THREE: any = await import("three");
        // @ts-ignore - typings are optional
        const { GLTFLoader }: any = await import("three/examples/jsm/loaders/GLTFLoader.js");
        // @ts-ignore - typings are optional
        const { RoomEnvironment }: any = await import("three/examples/jsm/environments/RoomEnvironment.js");
        if (dead) return;

        const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "low-power" });
        renderer.setClearColor(0x000000, 0);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.0;
        const pmrem = new THREE.PMREMGenerator(renderer);
        const scene = new THREE.Scene();
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        const sun = new THREE.DirectionalLight(0xffffff, 1.2);
        sun.position.set(-0.4, 1, 1.2);
        scene.add(sun);
        const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -2000, 2000);
        camera.position.z = 1000;

        const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
        if (dead) {
          renderer.dispose();
          return;
        }
        let src: any = null;
        gltf.scene.traverse((o: any) => {
          if (!src && o.isMesh && (o.name === "mount" || o.parent?.name === "mount" || o.name === "mount_mesh")) src = o;
        });
        if (!src) throw new Error("mount mesh not found");
        const geo0 = src.geometry;
        const p0: Float32Array = geo0.attributes.position.array.slice();
        const n0: Float32Array = geo0.attributes.normal ? geo0.attributes.normal.array.slice() : new Float32Array(p0.length);

        const items = new Map<Element, Item>();
        let w = 0;
        let h = 0;
        let running = false;
        let until = 0;

        const size = () => {
          const r = host.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          if (Math.round(r.width) === w && Math.round(r.height) === h) return;
          w = Math.round(r.width);
          h = Math.round(r.height);
          renderer.setPixelRatio(dpr);
          renderer.setSize(w, h, false);
          camera.left = 0;
          camera.right = w;
          camera.top = h;
          camera.bottom = 0;
          camera.updateProjectionMatrix();
        };

        const frame = () => {
          size();
          const hb = host.getBoundingClientRect();
          const seen = new Set<Element>();
          wrap.querySelectorAll("[data-mount3d]").forEach((el) => {
            seen.add(el);
            const r = el.getBoundingClientRect();
            let it = items.get(el);
            if (!it) {
              const geo = geo0.clone();
              const mesh = new THREE.Mesh(geo, src.material);
              mesh.frustumCulled = false;
              scene.add(mesh);
              it = { mesh, pos: new Float32Array(p0.length), nor: new Float32Array(n0.length), f: NaN, rot: NaN };
              items.set(el, it);
            }
            const inView = r.width > 0 && r.right > hb.left - 40 && r.left < hb.right + 40;
            it.mesh.visible = inView;
            if (!inView) return;
            const scale = r.width / SADDLE_W;
            const f = Math.max(0.05, (r.height / scale + SADDLE_BOTTOM) / (SADDLE_BOTTOM - SLEEVE_END));
            const deg = parseFloat(getComputedStyle(el).getPropertyValue("--rot")) || 0;
            const rot = (-deg * Math.PI) / 180; // CSS clockwise = negative about Z with y up
            if (Math.abs(f - it.f) > 1e-4 || Math.abs(rot - it.rot) > 1e-4) {
              it.f = f;
              it.rot = rot;
              const c = Math.cos(rot);
              const s = Math.sin(rot);
              const pa: Float32Array = it.mesh.geometry.attributes.position.array;
              const na: Float32Array = it.mesh.geometry.attributes.normal.array;
              for (let i = 0; i < p0.length; i += 3) {
                const x = p0[i];
                let y = p0[i + 1];
                const z = p0[i + 2];
                if (y > SADDLE_BOTTOM - 0.0004) {
                  // the saddle: tilts about its underside
                  const dy = y - SADDLE_BOTTOM;
                  pa[i] = x * c - dy * s;
                  pa[i + 1] = SADDLE_BOTTOM + x * s + dy * c;
                  pa[i + 2] = z;
                  na[i] = n0[i] * c - n0[i + 1] * s;
                  na[i + 1] = n0[i] * s + n0[i + 1] * c;
                  na[i + 2] = n0[i + 2];
                } else {
                  // the sleeve: stretched or squeezed to the length the owner chose
                  y = SADDLE_BOTTOM + (y - SADDLE_BOTTOM) * f;
                  pa[i] = x;
                  pa[i + 1] = y;
                  pa[i + 2] = z;
                  na[i] = n0[i];
                  na[i + 1] = n0[i + 1];
                  na[i + 2] = n0[i + 2];
                }
              }
              it.mesh.geometry.attributes.position.needsUpdate = true;
              it.mesh.geometry.attributes.normal.needsUpdate = true;
            }
            it.mesh.scale.setScalar(scale);
            // a slight look from above shows the saddle's curved top
            it.mesh.rotation.x = 0.4;
            it.mesh.position.set(r.left + r.width / 2 - hb.left, h - (r.top - hb.top), 0);
          });
          items.forEach((it, el) => {
            if (!seen.has(el)) {
              scene.remove(it.mesh);
              it.mesh.geometry.dispose();
              items.delete(el);
            }
          });
          renderer.render(scene, camera);
        };

        const loop = () => {
          if (dead) return;
          frame();
          if (performance.now() < until) requestAnimationFrame(loop);
          else running = false;
        };
        const kick = () => {
          until = performance.now() + 900;
          if (!running) {
            running = true;
            requestAnimationFrame(loop);
          }
        };
        kickRef.current = kick;

        const sc = wrap.querySelector("[data-rail-scroller]");
        sc?.addEventListener("scroll", kick, { passive: true });
        window.addEventListener("resize", kick);
        const mo = new MutationObserver(kick);
        mo.observe(wrap, { childList: true, subtree: true });
        const ro = new ResizeObserver(kick);
        ro.observe(host);

        cleanup = () => {
          sc?.removeEventListener("scroll", kick);
          window.removeEventListener("resize", kick);
          mo.disconnect();
          ro.disconnect();
          items.forEach((it) => it.mesh.geometry.dispose());
          renderer.dispose();
          pmrem.dispose();
        };
        kick();
        onState(true);
      } catch {
        if (!dead) onState(false);
      }
    })();

    return () => {
      dead = true;
      cleanup();
      kickRef.current = () => {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    kickRef.current?.();
  }, [refresh]);

  // same side margins and edge fade as the rail, so mounts fade out together with their garments
  return (
    <div
      ref={box}
      aria-hidden
      className="pointer-events-none absolute inset-y-0 left-4 right-4 z-[11] sm:left-10 sm:right-10 lg:left-0 lg:right-0 [mask-image:linear-gradient(to_right,transparent,#000_14%,#000_86%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,#000_14%,#000_86%,transparent)] lg:[mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] lg:[-webkit-mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)]"
    >
      <canvas ref={canvas} className="block h-full w-full" />
    </div>
  );
}
