import * as THREE from 'three';
import {
  createContactShadowTexture,
  createLabFloorTexture,
  createLabWallScreenTexture,
} from './textures';

export interface LabEnvironment {
  group: THREE.Group;
  wallMaterial: THREE.MeshStandardMaterial;
  floorMaterial: THREE.MeshStandardMaterial;
  ambientGlowMaterial: THREE.MeshStandardMaterial;
  updateMood: (isWarning: boolean, delta: number, time: number) => void;
  dispose: () => void;
}

const _brightWall = new THREE.Color(0xc7d7e6);
const _warningWall = new THREE.Color(0x1f273d);
const _brightFloor = new THREE.Color(0xdbe6f0);
const _warningFloor = new THREE.Color(0x94a3b8);
const _brightGlow = new THREE.Color(0x38bdf8);
const _warningGlow = new THREE.Color(0xf59e0b);

export function createLabEnvironment(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): LabEnvironment {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // 1. Lab Floor
  const floorTex = trackTex(createLabFloorTexture(maxAnisotropy));
  const floorGeo = trackGeo(new THREE.CircleGeometry(14, 64));
  const floorMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0xdbe6f0,
      roughness: 0.48,
      metalness: 0.06,
    }),
  );
  const floor = new THREE.Mesh(floorGeo, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle recessed circular stage ring beneath Dr. Bot (offset Y = 0.015 to avoid Z-fighting)
  const stageRingGeo = trackGeo(new THREE.RingGeometry(1.18, 1.32, 64));
  const ambientGlowMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.52,
      roughness: 0.3,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const stageRing = new THREE.Mesh(stageRingGeo, ambientGlowMaterial);
  stageRing.rotation.x = -Math.PI / 2;
  stageRing.position.y = 0.015;
  group.add(stageRing);

  // 2. Contact Shadow beneath Dr. Bot
  const shadowTex = trackTex(createContactShadowTexture());
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(2.1, 2.1));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  group.add(contactShadow);

  // 3. Curved Lab Cyclorama Back Wall
  const wallGeo = trackGeo(
    new THREE.CylinderGeometry(9.2, 9.2, 6.2, 48, 1, true, Math.PI * 0.62, Math.PI * 0.76),
  );
  const wallMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc7d7e6,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.BackSide,
    }),
  );
  const wall = new THREE.Mesh(wallGeo, wallMaterial);
  wall.position.y = 3.0;
  wall.receiveShadow = true;
  group.add(wall);

  // 4. Wall-Mounted Biometric Lab Monitor Screen (back-left)
  const monitorFrameGeo = trackGeo(new THREE.BoxGeometry(2.8, 1.55, 0.12));
  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.6,
    }),
  );
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(-2.25, 2.22, -2.95);
  monitorGroup.rotation.y = 0.42;
  monitorGroup.scale.setScalar(1.2);
  group.add(monitorGroup);

  const monitorFrame = new THREE.Mesh(monitorFrameGeo, frameMat);
  monitorFrame.castShadow = true;
  monitorGroup.add(monitorFrame);

  const wallScreenTex = trackTex(createLabWallScreenTexture(maxAnisotropy));
  const wallScreenGeo = trackGeo(new THREE.PlaneGeometry(2.58, 1.32));
  const wallScreenMat = trackMat(
    new THREE.MeshBasicMaterial({ map: wallScreenTex }),
  );
  const wallScreen = new THREE.Mesh(wallScreenGeo, wallScreenMat);
  wallScreen.position.z = 0.068;
  monitorGroup.add(wallScreen);

  // 5. Modern School Lab Bench & Glass Beakers (back-right)
  const benchGroup = new THREE.Group();
  benchGroup.position.set(3.2, 0, -4.2);
  benchGroup.rotation.y = -0.35;
  group.add(benchGroup);

  const whiteCabinetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.45,
      metalness: 0.08,
    }),
  );
  const counterTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.25,
      metalness: 0.2,
    }),
  );

  const cabinetGeo = trackGeo(new THREE.BoxGeometry(2.8, 0.92, 0.95));
  const cabinet = new THREE.Mesh(cabinetGeo, whiteCabinetMat);
  cabinet.position.y = 0.46;
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  benchGroup.add(cabinet);

  const topGeo = trackGeo(new THREE.BoxGeometry(2.92, 0.08, 1.04));
  const counterTop = new THREE.Mesh(topGeo, counterTopMat);
  counterTop.position.y = 0.96;
  counterTop.castShadow = true;
  benchGroup.add(counterTop);

  // Procedural Erlenmeyer Flasks (LatheGeometry + Glass Material)
  const flaskPoints = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.18, 0.05),
    new THREE.Vector2(0.06, 0.28),
    new THREE.Vector2(0.06, 0.42),
    new THREE.Vector2(0.08, 0.44),
  ];
  const flaskGeo = trackGeo(new THREE.LatheGeometry(flaskPoints, 24));
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.0,
      transmission: isSoftwareGl ? 0 : 0.85,
      transparent: true,
      opacity: isSoftwareGl ? 0.5 : 1,
      ior: 1.5,
      thickness: 0.4,
    }),
  );

  const liquidColors = [0x22c55e, 0x38bdf8, 0xf59e0b];
  liquidColors.forEach((hex, idx) => {
    const x = -0.65 + idx * 0.55;
    const flask = new THREE.Mesh(flaskGeo, glassMat);
    flask.position.set(x, 1.0, 0.05);
    benchGroup.add(flask);

    const liqGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.16, 20));
    const liqMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.25,
        roughness: 0.2,
      }),
    );
    const liquid = new THREE.Mesh(liqGeo, liqMat);
    liquid.position.set(x, 1.09, 0.05);
    benchGroup.add(liquid);
  });

  // 6. Stylized Potted Lab Plant (back-left)
  const potGroup = new THREE.Group();
  potGroup.position.set(-4.3, 0, -2.5);
  group.add(potGroup);

  const potGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.52, 24));
  const potMesh = new THREE.Mesh(potGeo, whiteCabinetMat);
  potMesh.position.y = 0.26;
  potMesh.castShadow = true;
  potGroup.add(potMesh);

  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.55,
      metalness: 0.05,
    }),
  );
  const leafGeo = trackGeo(new THREE.CapsuleGeometry(0.08, 0.42, 6, 12));
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(Math.cos(angle) * 0.14, 0.68, Math.sin(angle) * 0.14);
    leaf.rotation.z = Math.cos(angle) * 0.45;
    leaf.rotation.x = Math.sin(angle) * 0.45;
    leaf.castShadow = true;
    potGroup.add(leaf);
  }

  const updateMood = (isWarning: boolean, delta: number, time: number) => {
    const dt = Math.min(delta, 0.1);
    const k = 4.5;
    wallMaterial.color.lerp(
      isWarning ? _warningWall : _brightWall,
      1 - Math.exp(-k * dt),
    );
    floorMaterial.color.lerp(
      isWarning ? _warningFloor : _brightFloor,
      1 - Math.exp(-k * dt),
    );
    ambientGlowMaterial.color.lerp(
      isWarning ? _warningGlow : _brightGlow,
      1 - Math.exp(-k * dt),
    );
    ambientGlowMaterial.emissive.lerp(
      isWarning ? _warningGlow : _brightGlow,
      1 - Math.exp(-k * dt),
    );
    ambientGlowMaterial.emissiveIntensity =
      0.65 + Math.sin(time * 2.5) * 0.15;
  };

  return {
    group,
    wallMaterial,
    floorMaterial,
    ambientGlowMaterial,
    updateMood,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
