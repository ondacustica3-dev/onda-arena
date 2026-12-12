import * as THREE from 'three';
import { ARENA_BY_ID } from '/shared/content.js';
import { createLights, applyArena } from './shade.js';
import { buildActor } from './actor.js';
import { createArena } from './arena.js';
import { createFx } from './fx.js';

export function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0xc5d7ee, 1);
  const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 900;
  let ratio = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.6);
  renderer.setPixelRatio(ratio);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
  camera.position.set(0, 1.45, 12);
  const lights = createLights();
  const sun = new THREE.DirectionalLight(0xfff6e8, 2.5);
  sun.position.set(-4.2, 10, 6);
  const fillL = new THREE.DirectionalLight(0xb9d4f5, 0.8);
  fillL.position.set(6, 4.5, 5);
  const rimL = new THREE.DirectionalLight(0xfff3d8, 1.15);
  rimL.position.set(0.5, 5, -8);
  const hemi = new THREE.HemisphereLight(0xd7e8ff, 0xb08968, 0.62);
  scene.add(sun, fillL, rimL, hemi);
  const arena = createArena(scene);
  const fx = createFx(scene);
  let lookKey = '';
  let showcase = null;
  let actors = [null, null];
  let match = null;
  let arenaId = 'dojo';
  let shake = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = new THREE.Vector3();

  function resize() {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  function ensure(i, look) {
    const key = JSON.stringify(look || {});
    if (actors[i] && actors[i].key === key) return actors[i];
    if (actors[i]) {
      scene.remove(actors[i].obj.group);
      actors[i].obj.dispose();
    }
    const obj = buildActor(look, lights);
    scene.add(obj.group);
    actors[i] = { key, obj };
    return actors[i];
  }

  function setArena(id) {
    arenaId = ARENA_BY_ID[id] ? id : 'dojo';
    const a = arena.set(arenaId);
    applyArena(lights, a);
    sun.color.set(a.key);
    sun.intensity = (a.keyI || 1.4) * 1.7;
    fillL.color.set(a.fill);
    fillL.intensity = (a.fillI || 0.5) * 1.35;
    rimL.color.set(a.rim);
    rimL.intensity = (a.rimI || 0.7) * 1.25;
    hemi.color.set(a.sky);
    hemi.groundColor.set(a.ground);
    renderer.toneMappingExposure = a.expo || 1.08;
  }

  setArena('dojo');

  let fpsDrop = 0;
  let frames = 0;
  let lastFps = performance.now();

  return {
    setArena,
    setShowcase(look) {
      match = null;
      for (const a of actors) if (a) { scene.remove(a.obj.group); a.obj.dispose(); }
      actors = [null, null];
      const key = JSON.stringify(look || {});
      if (!showcase || lookKey !== key) {
        if (showcase) { scene.remove(showcase.group); showcase.dispose(); }
        showcase = buildActor(look, lights);
        scene.add(showcase.group);
        lookKey = key;
      }
    },
    setMatch(next) {
      if (showcase) { scene.remove(showcase.group); showcase.dispose(); showcase = null; lookKey = ''; }
      match = next;
    },
    clear() {
      match = null;
    },
    bump(amount) { if (!reduced) shake = Math.min(1, shake + amount); },
    poke(i, amount) { actors[i]?.obj.poke(amount); },
    project(x, y) {
      v.set(x, y, 0);
      v.project(camera);
      const w = canvas.clientWidth || innerWidth;
      const h = canvas.clientHeight || innerHeight;
      return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
    },
    frame(dt) {
      resize();
      const fighters = match?.fighters || [];
      const hFov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * Math.max(0.35, camera.aspect));
      if (showcase && !match) {
        showcase.sync(null, dt, true);
        showcase.group.rotation.y = -1.02 + Math.sin(performance.now() / 2800) * 0.18;
        const narrow = camera.aspect < 0.9;
        const zShow = THREE.MathUtils.clamp((narrow ? 1.7 : 1.15) / Math.tan(hFov / 2), 6.2, 18);
        const lookY = narrow ? 0.35 : 1.15;
        const camY = narrow ? 0.85 : 1.35;
        camera.position.x += (0 - camera.position.x) * 0.08;
        camera.position.y += (camY - camera.position.y) * 0.08;
        camera.position.z += (zShow - camera.position.z) * 0.08;
        camera.lookAt(0, lookY, 0);
      } else if (fighters.length) {
        const a = ensure(0, fighters[0].look);
        const b = ensure(1, fighters[1].look);
        a.obj.sync(fighters[0], dt, false);
        b.obj.sync(fighters[1], dt, false);
        if (match.arena && match.arena !== arenaId) setArena(match.arena);
        const mid = (fighters[0].x + fighters[1].x) / 2;
        const dist = Math.abs(fighters[0].x - fighters[1].x);
        const need = dist + 3.6;
        const z = THREE.MathUtils.clamp((need / 2) / Math.tan(hFov / 2), 7.2, 32);
        const shakeX = (Math.random() - 0.5) * shake * 0.18;
        const shakeY = (Math.random() - 0.5) * shake * 0.1;
        camera.position.x += (mid + shakeX - camera.position.x) * 0.12;
        camera.position.y += (1.42 + shakeY - camera.position.y) * 0.08;
        camera.position.z += (z - camera.position.z) * 0.06;
        camera.lookAt(camera.position.x, 1.2, 0);
        fx.sync(match.projectiles || []);
        shake *= 0.86;
      }
      lights.uCamPos.value.copy(camera.position);
      arena.sync(camera);
      fx.tick();
      renderer.render(scene, camera);
      frames++;
      const now = performance.now();
      if (now - lastFps > 1000) {
        const fps = frames * 1000 / (now - lastFps);
        frames = 0;
        lastFps = now;
        if (fps < 40) fpsDrop++;
        else fpsDrop = 0;
        if (fpsDrop > 2 && ratio > 0.9) {
          ratio = 1;
          renderer.setPixelRatio(1);
        }
      }
    },
  };
}
