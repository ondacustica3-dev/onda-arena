import * as THREE from 'three';

const COLORS = {
  suono: 0x8fd4ff, fuoco: 0xff6a2a, vento: 0xd8ffe8, acqua: 0x3aa0ff, fulmine: 0xffe56a,
  ghiaccio: 0xb9f6ff, terra: 0xc47a3a, luce: 0xfff6d0, ombra: 0x8a74e8, veleno: 0x7dff6a,
  bullet: 0xf2efe6, bomb: 0xff9a3c, arrow: 0xe6d2a2,
};

function mat(color, opacity = 0.9) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

export function createFx(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const live = new Map();
  const ones = [];

  function spawn(kind, x, y, opts = {}) {
    const color = COLORS[kind] || 0xffffff;
    let mesh;
    if (kind === 'suono') mesh = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 18), mat(color));
    else if (kind === 'fulmine' || kind === 'luce') mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 1.4, 6), mat(color));
    else if (kind === 'terra') mesh = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.1, 7), mat(color, 0.85));
    else if (kind === 'vento') mesh = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), mat(color, 0.45));
    else if (kind === 'ghiaccio') mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mat(color));
    else if (kind === 'ombra') mesh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), mat(0x24143a, 0.7));
    else if (kind === 'arrow') mesh = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.35, 6), mat(color, 1));
    else if (kind === 'bomb') mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat(color, 1));
    else mesh = new THREE.Mesh(new THREE.SphereGeometry(opts.r || 0.16, 10, 8), mat(color, 0.95));
    mesh.position.set(x, y, 0);
    if (kind === 'terra') mesh.position.y = 0.55;
    if (kind === 'fulmine' || kind === 'luce') mesh.rotation.z = Math.PI / 2;
    root.add(mesh);
    return mesh;
  }

  return {
    sync(projectiles) {
      const seen = new Set();
      for (const p of projectiles || []) {
        seen.add(p.id);
        let mesh = live.get(p.id);
        const element = p.element || p.spec?.element || '';
        const weapon = p.weapon || p.spec?.weapon || '';
        const kind = element || (p.explode ? 'bomb' : (weapon === 'arco' ? 'arrow' : 'bullet'));
        if (!mesh) {
          mesh = spawn(kind, p.x, p.y, { r: Math.max(0.08, (p.r || 0.12) * 1.4) });
          mesh.userData.kind = kind;
          live.set(p.id, mesh);
        }
        mesh.position.set(p.x, p.y, 0);
        if (kind === 'suono') mesh.scale.setScalar(1 + (mesh.userData.age = (mesh.userData.age || 0) + 0.08));
      }
      for (const [id, mesh] of live) {
        if (!seen.has(id)) {
          root.remove(mesh);
          mesh.geometry.dispose();
          mesh.material.dispose();
          live.delete(id);
        }
      }
    },
    burst(e) {
      if (!e) return;
      let kind = e.element || '';
      if (e.t === 'explode') kind = 'fuoco';
      if (e.t === 'hit' || e.t === 'parry' || e.t === 'block' || e.t === 'explode' || e.t === 'blink') {
        const k = e.t === 'parry' ? 'luce' : e.t === 'blink' ? 'ombra' : (kind || 'bullet');
        const mesh = spawn(k, e.x || 0, e.y || 1.1, { r: e.t === 'explode' ? 0.45 : 0.18 });
        ones.push({ mesh, life: e.t === 'explode' ? 22 : 12, max: e.t === 'explode' ? 22 : 12, base: e.t === 'explode' ? (e.r || 1) : 0.4 });
      }
      if (e.t === 'land' && e.force > 0.35) {
        const mesh = spawn('vento', 0, 0.1);
        mesh.position.set(0, 0.05, 0);
        ones.push({ mesh, life: 10, max: 10, base: 0.3 + e.force, follow: e.who });
      }
    },
    placeLanding(who, x) {
      for (const o of ones) if (o.follow === who) o.mesh.position.x = x;
    },
    tick() {
      for (let i = ones.length - 1; i >= 0; i--) {
        const o = ones[i];
        o.life--;
        const k = 1 - o.life / o.max;
        o.mesh.scale.setScalar(o.base * (1 + k * 2.2));
        o.mesh.material.opacity = (1 - k) * 0.85;
        if (o.life <= 0) {
          root.remove(o.mesh);
          o.mesh.geometry.dispose();
          o.mesh.material.dispose();
          ones.splice(i, 1);
        }
      }
    },
  };
}
