import * as THREE from 'three';
import { ARENA_BY_ID } from '/shared/content.js';

const GROUND = /* glsl */ `
precision highp float;
varying vec3 vW;
uniform vec3 uColor;
uniform float uKind;
uniform vec3 uFog;
uniform vec3 uCam;
void main() {
  vec3 col = uColor;
  if (uKind < 0.5) {
    float plank = step(0.92, fract(vW.z * 1.6));
    float grain = 0.85 + 0.15 * sin(vW.x * 28.0 + vW.z * 3.0);
    float board = 0.75 + 0.25 * sin(floor(vW.z * 1.6) * 4.2);
    col *= grain * board;
    col = mix(col, col * 0.62, plank);
  } else if (uKind < 1.5) {
    float wet = 0.35 + 0.65 * pow(abs(sin(vW.x * 6.0) * sin(vW.z * 4.0)), 2.0);
    col *= 0.45 + wet * 0.35;
    col += vec3(0.05, 0.12, 0.2) * wet;
  } else {
    float crack = smoothstep(0.02, 0.0, abs(sin(vW.x * 3.4) * sin(vW.z * 2.2)) - 0.92);
    col *= 0.75 + 0.25 * sin(vW.x * 9.0 + vW.z * 7.0);
    col = mix(col, col * 0.45, crack);
  }
  float fade = smoothstep(2.0, 14.0, length(vW.xz - uCam.xz));
  col = mix(col, uFog, fade * 0.85);
  gl_FragColor = vec4(col, 1.0);
}
`;

const GROUND_VERT = /* glsl */ `
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export function createArena(scene) {
  const groundMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#4a3022') },
      uKind: { value: 0 },
      uFog: { value: new THREE.Color('#2a1c16') },
      uCam: { value: new THREE.Vector3() },
    },
    vertexShader: GROUND_VERT,
    fragmentShader: GROUND,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 54), groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 14.6),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
  );
  backdrop.material.fog = false;
  backdrop.position.set(0, 4.2, -6.4);
  scene.add(backdrop);

  const props = new THREE.Group();
  scene.add(props);

  const rainGeo = new THREE.BufferGeometry();
  const rainN = 500;
  const rainPos = new Float32Array(rainN * 3);
  for (let i = 0; i < rainN; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 16;
    rainPos[i * 3 + 1] = Math.random() * 7;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 4;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({
    color: 0xb7d4ee, size: 0.035, transparent: true, opacity: 0.45, depthWrite: false,
  }));
  rain.visible = false;
  scene.add(rain);

  const dustGeo = new THREE.BufferGeometry();
  const dustN = 80;
  const dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 12;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 3.2;
    dustPos[i * 3 + 2] = -1 + Math.random() * 2;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xffd2a2, size: 0.03, transparent: true, opacity: 0.35, depthWrite: false,
  }));
  scene.add(dust);

  const loader = new THREE.TextureLoader();
  let current = 'dojo';
  const textures = {};

  function set(id) {
    const arena = ARENA_BY_ID[id] || ARENA_BY_ID.dojo;
    current = arena.id;
    groundMat.uniforms.uColor.value.set(arena.ground);
    groundMat.uniforms.uFog.value.set(arena.fog);
    groundMat.uniforms.uKind.value = arena.surface === 'wood' ? 0 : arena.surface === 'wet' ? 1 : 2;
    scene.background = new THREE.Color(arena.sky);
    scene.fog = new THREE.Fog(arena.fog, 18, 42);
    if (!backdrop.material.map) backdrop.material.color.set(arena.sky);
    rain.visible = false;
    dust.visible = true;
    dust.material.color.set(arena.id === 'cava' ? '#f0d2a0' : '#fff4d2');
    dust.material.opacity = 0.22;
    clearProps();
    if (arena.id === 'dojo') addDojo();
    else if (arena.id === 'tetto') addRoof();
    else addQuarry();
    const apply = (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.offset.set(0, arena.crop * 0.45);
      tex.repeat.set(1, 1 - arena.crop * 0.45);
      backdrop.material.color.set(0xffffff);
      backdrop.material.map = tex;
      backdrop.material.fog = false;
      backdrop.material.needsUpdate = true;
    };
    if (textures[arena.id]) apply(textures[arena.id]);
    else loader.load(arena.backdrop, (tex) => { textures[arena.id] = tex; if (current === arena.id) apply(tex); });
    return arena;
  }

  function clearProps() {
    for (const c of [...props.children]) {
      props.remove(c);
      c.traverse?.((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material && o.material.dispose && !o.material.map) o.material.dispose();
      });
    }
  }

  function addDojo() {
    for (const x of [-6.3, 6.3]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 2.6, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xd7b98a, roughness: 0.78 }),
      );
      post.position.set(x, 1.3, -4.4);
      props.add(post);
    }
  }
  function addRoof() {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.42, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xe4ddd4, roughness: 0.9 }),
    );
    wall.position.set(0, 0.21, -2.8);
    props.add(wall);
  }
  function addQuarry() {
    for (const [x, z, s] of [[-5.4, -2.4, 0.7], [5.6, -2.1, 0.95], [-4.6, -3.4, 0.45]]) {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(s, 0),
        new THREE.MeshStandardMaterial({ color: 0xe6c48a, roughness: 0.92 }),
      );
      rock.position.set(x, s * 0.45, z);
      rock.rotation.set(0.4, 0.6, 0.2);
      props.add(rock);
    }
  }

  return {
    set,
    sync(cam) {
      groundMat.uniforms.uCam.value.copy(cam.position);
      backdrop.position.x = cam.position.x * 0.62;
      props.position.x = cam.position.x * 0.82;
      if (rain.visible) {
        const arr = rain.geometry.attributes.position.array;
        for (let i = 0; i < rainN; i++) {
          arr[i * 3 + 1] -= 0.18;
          if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 7;
        }
        rain.geometry.attributes.position.needsUpdate = true;
        rain.position.x = cam.position.x;
      }
      if (dust.visible) dust.position.x = cam.position.x * 0.9;
    },
  };
}
