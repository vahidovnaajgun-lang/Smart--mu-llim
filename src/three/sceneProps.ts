import * as THREE from 'three';
import type { PropFocusId, SceneId } from '../data/videoScript';
import {
  createSoccerTexture,
  createWarningChartTexture,
} from './textures';

export interface ScenePropsSystem {
  root: THREE.Group;
  interactables: THREE.Object3D[];
  update: (
    time: number,
    delta: number,
    sceneId: SceneId,
    propFocus: PropFocusId,
  ) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _tmpVec = new THREE.Vector3();

export function createSceneProps(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): ScenePropsSystem {
  const root = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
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

  const registerInteractable = (obj: THREE.Object3D, focusId: PropFocusId) => {
    obj.userData.propFocus = focusId;
    obj.traverse((child) => {
      child.layers.enable(1);
      child.userData.propFocus = focusId;
    });
    interactables.push(obj);
  };

  // ============================================================================
  // 1. HEALTHY PROPS (Scenes 1 & 2)
  // ============================================================================
  const healthyContainer = new THREE.Group();
  root.add(healthyContainer);

  // --- A. Food + Water Group (Apple, Carrot, Water Bottle) ---
  const foodGroup = new THREE.Group();
  foodGroup.position.set(-1.75, 1.35, 0.35);
  healthyContainer.add(foodGroup);

  // Glossy Red Apple
  const appleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xef4444,
      roughness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    }),
  );
  const appleGeo = trackGeo(new THREE.SphereGeometry(0.24, 28, 24));
  const appleMesh = new THREE.Mesh(appleGeo, appleMat);
  appleMesh.scale.set(1.05, 0.94, 1.05);
  appleMesh.position.set(-0.28, 0.14, 0.08);
  appleMesh.castShadow = true;
  foodGroup.add(appleMesh);

  const stemMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
  );
  const stemGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.025, 0.12, 10));
  const appleStem = new THREE.Mesh(stemGeo, stemMat);
  appleStem.position.set(-0.28, 0.38, 0.08);
  foodGroup.add(appleStem);

  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 }),
  );
  const appleLeafGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.08));
  const appleLeaf = new THREE.Mesh(appleLeafGeo, leafMat);
  appleLeaf.position.set(-0.2, 0.4, 0.08);
  appleLeaf.rotation.z = 0.4;
  foodGroup.add(appleLeaf);

  // Orange Carrot (LatheGeometry)
  const carrotMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }),
  );
  const carrotGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.44, 20));
  const carrot = new THREE.Mesh(carrotGeo, carrotMat);
  carrot.rotation.z = Math.PI * 0.88;
  carrot.position.set(0.24, -0.14, 0.12);
  carrot.castShadow = true;
  foodGroup.add(carrot);

  const carrotTopGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.16, 12));
  const carrotTop = new THREE.Mesh(carrotTopGeo, leafMat);
  carrotTop.rotation.z = -Math.PI * 0.12;
  carrotTop.position.set(0.34, 0.1, 0.12);
  foodGroup.add(carrotTop);

  // Pure Water Bottle (LatheGeometry + Inner Blue Water)
  const bottlePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.14, 0.34),
    new THREE.Vector2(0.07, 0.45),
    new THREE.Vector2(0.07, 0.54),
  ];
  const bottleGeo = trackGeo(new THREE.LatheGeometry(bottlePts, 24));
  const bottleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.88,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 1,
      ior: 1.45,
      thickness: 0.3,
    }),
  );
  const bottle = new THREE.Mesh(bottleGeo, bottleMat);
  bottle.position.set(0.06, -0.16, -0.16);
  foodGroup.add(bottle);

  const waterGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.25, 20));
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.3,
      roughness: 0.15,
    }),
  );
  const waterCore = new THREE.Mesh(waterGeo, waterMat);
  waterCore.position.set(0.06, -0.02, -0.16);
  foodGroup.add(waterCore);

  const capGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 20));
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 }),
  );
  const bottleCap = new THREE.Mesh(capGeo, capMat);
  bottleCap.position.set(0.06, 0.4, -0.16);
  foodGroup.add(bottleCap);

  registerInteractable(foodGroup, 'food');

  // --- B. Sports Group (Soccer Ball + Dumbbell) ---
  const sportGroup = new THREE.Group();
  sportGroup.position.set(1.75, 1.4, 0.35);
  healthyContainer.add(sportGroup);

  const soccerTex = trackTex(createSoccerTexture(maxAnisotropy));
  const ballGeo = trackGeo(new THREE.SphereGeometry(0.28, 32, 24));
  const ballMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: soccerTex,
      roughness: 0.35,
      metalness: 0.05,
    }),
  );
  const soccerBall = new THREE.Mesh(ballGeo, ballMat);
  soccerBall.position.set(-0.1, 0.14, 0.06);
  soccerBall.castShadow = true;
  sportGroup.add(soccerBall);

  // Cobalt-blue Dumbbell
  const dumbbellGroup = new THREE.Group();
  dumbbellGroup.position.set(0.22, -0.22, -0.08);
  dumbbellGroup.rotation.z = 0.38;
  sportGroup.add(dumbbellGroup);

  const barGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 16));
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2 }),
  );
  const bar = new THREE.Mesh(barGeo, chromeMat);
  bar.rotation.z = Math.PI / 2;
  dumbbellGroup.add(bar);

  const weightGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 20));
  const weightL = new THREE.Mesh(weightGeo, capMat);
  weightL.rotation.z = Math.PI / 2;
  weightL.position.x = -0.18;
  const weightR = new THREE.Mesh(weightGeo, capMat);
  weightR.rotation.z = Math.PI / 2;
  weightR.position.x = 0.18;
  dumbbellGroup.add(weightL, weightR);

  registerInteractable(sportGroup, 'sport');

  // --- C. Sleep & Hygiene Group (Golden Crescent Moon + Soft Cloud) ---
  const sleepGroup = new THREE.Group();
  sleepGroup.position.set(0, 2.65, -0.5);
  healthyContainer.add(sleepGroup);

  const moonShape = new THREE.Shape();
  moonShape.absarc(0, 0, 0.28, -Math.PI * 0.45, Math.PI * 0.45, false);
  moonShape.absarc(0.12, 0, 0.22, Math.PI * 0.4, -Math.PI * 0.4, true);
  const moonGeo = trackGeo(
    new THREE.ExtrudeGeometry(moonShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 3,
    }),
  );
  moonGeo.center();
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.45,
    }),
  );
  const moon = new THREE.Mesh(moonGeo, goldMat);
  moon.rotation.z = -0.35;
  moon.castShadow = true;
  sleepGroup.add(moon);

  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.55 }),
  );
  const puffGeo = trackGeo(new THREE.SphereGeometry(0.12, 18, 16));
  const p1 = new THREE.Mesh(puffGeo, cloudMat);
  p1.position.set(-0.22, -0.18, 0.06);
  const p2 = new THREE.Mesh(puffGeo, cloudMat);
  p2.position.set(-0.08, -0.14, 0.06);
  p2.scale.setScalar(1.18);
  const p3 = new THREE.Mesh(puffGeo, cloudMat);
  p3.position.set(0.07, -0.19, 0.06);
  sleepGroup.add(p1, p2, p3);

  registerInteractable(sleepGroup, 'sleep');

  // --- Sparkle Glow Halo Ring (Highlights active healthy prop in Scene 2) ---
  const sparkleHaloGeo = trackGeo(new THREE.TorusGeometry(0.55, 0.026, 12, 48));
  const sparkleHaloMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.8,
      transparent: true,
      opacity: 0,
    }),
  );
  const sparkleHalo = new THREE.Mesh(sparkleHaloGeo, sparkleHaloMat);
  healthyContainer.add(sparkleHalo);

  // ============================================================================
  // 2. WARNING EDUCATIONAL 3D GRAPHICS (Scene 3)
  // ============================================================================
  const warningContainer = new THREE.Group();
  root.add(warningContainer);

  const amberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    }),
  );
  const darkSlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.6,
    }),
  );

  // --- A. Screen Time + Eye Strain Group ---
  const screenWarnGroup = new THREE.Group();
  screenWarnGroup.position.set(1.65, 1.55, 0.25);
  warningContainer.add(screenWarnGroup);

  const phoneBodyGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.84, 0.06));
  const phoneBody = new THREE.Mesh(phoneBodyGeo, darkSlateMat);
  phoneBody.rotation.y = -0.35;
  phoneBody.castShadow = true;
  screenWarnGroup.add(phoneBody);

  const phoneScreenGeo = trackGeo(new THREE.PlaneGeometry(0.4, 0.72));
  const phoneScreenMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
  );
  const phoneScreen = new THREE.Mesh(phoneScreenGeo, phoneScreenMat);
  phoneScreen.position.z = 0.033;
  phoneBody.add(phoneScreen);

  const chartScreenTex = trackTex(
    createWarningChartTexture(
      'EKRAN YORĞUNLUĞU',
      'GÖZ & ENERJİ SƏVİYYƏSİ: -45%',
      0.38,
      '#F59E0B',
      maxAnisotropy,
    ),
  );
  const chartGeo = trackGeo(new THREE.PlaneGeometry(1.15, 0.72));
  const chartScreen = new THREE.Mesh(
    chartGeo,
    trackMat(new THREE.MeshBasicMaterial({ map: chartScreenTex })),
  );
  chartScreen.position.set(0.15, 0.62, -0.08);
  chartScreen.rotation.y = -0.22;
  screenWarnGroup.add(chartScreen);

  registerInteractable(screenWarnGroup, 'screen');

  // --- B. Fast-Food Burger + Immunity Drop Group ---
  const fastfoodWarnGroup = new THREE.Group();
  fastfoodWarnGroup.position.set(-1.65, 1.48, 0.35);
  warningContainer.add(fastfoodWarnGroup);

  const bunMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 }),
  );
  const pattyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
  );
  const cheeseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
  );

  const bunBottomGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.22, 0.1, 24));
  const bunBottom = new THREE.Mesh(bunBottomGeo, bunMat);
  bunBottom.position.y = -0.14;
  const pattyGeo = trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 0.09, 24));
  const patty = new THREE.Mesh(pattyGeo, pattyMat);
  patty.position.y = -0.04;
  const cheeseGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.03, 0.42));
  const cheese = new THREE.Mesh(cheeseGeo, cheeseMat);
  cheese.position.y = 0.02;
  cheese.rotation.y = 0.4;
  const bunTopGeo = trackGeo(
    new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
  );
  const bunTop = new THREE.Mesh(bunTopGeo, bunMat);
  bunTop.position.y = 0.05;
  fastfoodWarnGroup.add(bunBottom, patty, cheese, bunTop);

  const chartFoodTex = trackTex(
    createWarningChartTexture(
      'ZƏRƏRLİ QİDALAR',
      'İMMUN MÜDAFİƏSİ: ZƏİFLƏYİR',
      0.32,
      '#EF4444',
      maxAnisotropy,
    ),
  );
  const chartFood = new THREE.Mesh(
    chartGeo,
    trackMat(new THREE.MeshBasicMaterial({ map: chartFoodTex })),
  );
  chartFood.position.set(-0.08, 0.65, -0.05);
  chartFood.rotation.y = 0.25;
  fastfoodWarnGroup.add(chartFood);

  registerInteractable(fastfoodWarnGroup, 'fastfood');

  // --- C. Physical Inactivity Strength Meter Group ---
  const inactivityGroup = new THREE.Group();
  inactivityGroup.position.set(1.65, 1.5, 0.25);
  warningContainer.add(inactivityGroup);

  const gaugeFrameGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.72, 0.1));
  const gaugeFrame = new THREE.Mesh(gaugeFrameGeo, darkSlateMat);
  gaugeFrame.position.set(0.35, -0.05, 0);
  inactivityGroup.add(gaugeFrame);

  const gaugeFillGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.24, 0.11));
  const gaugeFill = new THREE.Mesh(gaugeFillGeo, amberMat);
  gaugeFill.position.set(0.35, -0.24, 0.01);
  inactivityGroup.add(gaugeFill);

  const chartInactivityTex = trackTex(
    createWarningChartTexture(
      'HƏRƏKƏTSİZLİK',
      'SÜMÜK VƏ ƏZƏLƏ GÜCÜ: AŞAĞI',
      0.28,
      '#F97316',
      maxAnisotropy,
    ),
  );
  const chartInactivity = new THREE.Mesh(
    chartGeo,
    trackMat(new THREE.MeshBasicMaterial({ map: chartInactivityTex })),
  );
  chartInactivity.position.set(-0.18, 0.58, 0);
  chartInactivity.rotation.y = -0.22;
  inactivityGroup.add(chartInactivity);

  registerInteractable(inactivityGroup, 'inactivity');

  // ============================================================================
  // 3. CELEBRATION VICTORY STARS (Scene 4 — InstancedMesh)
  // ============================================================================
  const starShape = new THREE.Shape();
  const outerR = 0.13;
  const innerR = 0.055;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();

  const starGeo = trackGeo(
    new THREE.ExtrudeGeometry(starShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    }),
  );
  starGeo.center();

  const starMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.75,
    }),
  );

  const STAR_COUNT = 42;
  const starsMesh = new THREE.InstancedMesh(starGeo, starMat, STAR_COUNT);
  starsMesh.frustumCulled = false;
  root.add(starsMesh);

  const starSeeds = Array.from({ length: STAR_COUNT }, (_, i) => ({
    radius: 1.4 + (i % 5) * 0.42,
    angleOffset: (i / STAR_COUNT) * Math.PI * 2,
    heightBase: 0.6 + ((i * 37) % 24) * 0.11,
    speed: 0.55 + (i % 4) * 0.18,
    phase: i * 0.7,
    baseScale: 0.65 + (i % 3) * 0.28,
  }));

  // Initialize instance matrices once and compute bounding sphere
  for (let i = 0; i < STAR_COUNT; i++) {
    _dummy.position.set(0, 1.5, 0);
    _dummy.scale.setScalar(0.001);
    _dummy.updateMatrix();
    starsMesh.setMatrixAt(i, _dummy.matrix);
  }
  starsMesh.instanceMatrix.needsUpdate = true;
  starsMesh.computeBoundingSphere();

  let healthyScale = 1;
  let warningScale = 0;
  let starVisibility = 0;

  const update = (
    time: number,
    delta: number,
    sceneId: SceneId,
    propFocus: PropFocusId,
  ) => {
    const dt = Math.min(delta, 0.1);
    const showHealthy = sceneId === 'intro' || sceneId === 'rules' || sceneId === 'finale';
    const showWarning = sceneId === 'warning';
    const showStars = sceneId === 'finale';

    healthyScale = THREE.MathUtils.damp(healthyScale, showHealthy ? 1 : 0, 7, dt);
    warningScale = THREE.MathUtils.damp(warningScale, showWarning ? 1 : 0, 7, dt);
    starVisibility = THREE.MathUtils.damp(starVisibility, showStars ? 1 : 0, 6, dt);

    healthyContainer.visible = healthyScale > 0.02;
    warningContainer.visible = warningScale > 0.02;
    starsMesh.visible = starVisibility > 0.02;

    if (healthyContainer.visible) {
      // Orbit gently in Scene 2, calmer float in Scene 1/4
      const orbitOffset = sceneId === 'rules' ? time * 0.35 : 0;

      const placeOrbit = (
        grp: THREE.Group,
        baseAngle: number,
        radius: number,
        baseY: number,
        focused: boolean,
      ) => {
        const a = baseAngle + orbitOffset;
        const targetX = Math.cos(a) * radius;
        const targetZ = Math.sin(a) * radius * 0.55 + 0.15;
        const bob = Math.sin(time * 2.2 + baseAngle) * 0.1;
        grp.position.x = THREE.MathUtils.damp(grp.position.x, targetX, 6, dt);
        grp.position.z = THREE.MathUtils.damp(grp.position.z, targetZ, 6, dt);
        grp.position.y = THREE.MathUtils.damp(grp.position.y, baseY + bob, 6, dt);
        grp.rotation.y = Math.sin(time * 1.1 + baseAngle) * 0.35;
        const s = healthyScale * (focused ? 1.24 : 0.94);
        grp.scale.setScalar(THREE.MathUtils.damp(grp.scale.x, s, 8, dt));
      };

      placeOrbit(foodGroup, Math.PI * 0.95, 1.85, 1.4, propFocus === 'food');
      placeOrbit(sportGroup, Math.PI * 0.05, 1.85, 1.4, propFocus === 'sport');
      placeOrbit(sleepGroup, Math.PI * 1.5, 1.25, 2.55, propFocus === 'sleep');

      soccerBall.rotation.y = time * 1.2;
      soccerBall.rotation.x = time * 0.7;

      // Sparkle halo follows focused healthy prop in Scene 2
      const focusTarget =
        propFocus === 'food'
          ? foodGroup
          : propFocus === 'sport'
            ? sportGroup
            : propFocus === 'sleep'
              ? sleepGroup
              : null;
      if (focusTarget && sceneId === 'rules') {
        focusTarget.getWorldPosition(_tmpVec);
        sparkleHalo.position.copy(_tmpVec);
        sparkleHalo.rotation.y = time * 2.2;
        sparkleHalo.rotation.x = Math.sin(time * 1.8) * 0.35;
        sparkleHaloMat.opacity = 0.65 + Math.sin(time * 8) * 0.25;
        const hs = 1 + Math.sin(time * 6) * 0.08;
        sparkleHalo.scale.setScalar(hs);
      } else {
        sparkleHaloMat.opacity = THREE.MathUtils.damp(sparkleHaloMat.opacity, 0, 10, dt);
      }
    }

    if (warningContainer.visible) {
      const updateWarnGroup = (grp: THREE.Group, isFocused: boolean, yBase: number) => {
        const s = warningScale * (isFocused ? 1.08 : 0.78);
        grp.scale.setScalar(THREE.MathUtils.damp(grp.scale.x, s, 8, dt));
        grp.position.y = yBase + Math.sin(time * 2.1) * 0.06;
      };

      screenWarnGroup.visible =
        propFocus === 'screen' || propFocus === 'none' || propFocus === 'fastfood' || propFocus === 'inactivity';
      // Emphasize the specific active warning graphic
      updateWarnGroup(screenWarnGroup, propFocus === 'screen', 1.5);
      updateWarnGroup(fastfoodWarnGroup, propFocus === 'fastfood', 1.48);
      updateWarnGroup(
        inactivityGroup,
        propFocus === 'inactivity',
        propFocus === 'inactivity' ? 1.58 : 0.82,
      );

      // Keep screenWarnGroup and inactivityGroup cleanly separated when both visible
      inactivityGroup.visible = propFocus === 'inactivity';
      screenWarnGroup.visible = propFocus !== 'inactivity';
    }

    if (starsMesh.visible) {
      for (let i = 0; i < STAR_COUNT; i++) {
        const seed = starSeeds[i];
        const a = seed.angleOffset + time * seed.speed;
        const y = seed.heightBase + Math.sin(time * 2.4 + seed.phase) * 0.22;
        _dummy.position.set(
          Math.cos(a) * seed.radius,
          y,
          Math.sin(a) * seed.radius * 0.65,
        );
        _dummy.rotation.set(time * 1.4 + seed.phase, time * 2.1, 0);
        const twinkle = 0.72 + 0.35 * Math.sin(time * 5.5 + seed.phase);
        _dummy.scale.setScalar(seed.baseScale * starVisibility * twinkle);
        _dummy.updateMatrix();
        starsMesh.setMatrixAt(i, _dummy.matrix);
      }
      starsMesh.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    root,
    interactables,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
