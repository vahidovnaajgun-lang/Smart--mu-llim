import * as THREE from 'three';
import type { SceneId, PropFocusId } from '../data/videoScript';
import { createFaceScreenController, type FaceMood } from './textures';

export interface DrBotRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightThumb: THREE.Mesh;
  rightFingers: THREE.Mesh;
  coreMaterial: THREE.MeshStandardMaterial;
  beaconMaterial: THREE.MeshStandardMaterial;
  hoverRing: THREE.Mesh;
  faceController: ReturnType<typeof createFaceScreenController>;
  updatePose: (
    time: number,
    delta: number,
    sceneId: SceneId,
    propFocus: PropFocusId,
    isSpeaking: boolean,
  ) => void;
  dispose: () => void;
}

const _targetColor = new THREE.Color();

export function createDrBot(maxAnisotropy: number): DrBotRig {
  const root = new THREE.Group();
  root.name = 'DrBotRoot';

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.25;
  root.add(bodyGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Materials — high contrast glossy white ceramic vs metallic cobalt blue & chrome joints
  const ceramicWhite = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
      metalness: 0.06,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }),
  );

  const medicalBlue = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.28,
      metalness: 0.48,
    }),
  );

  const darkJoint = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.65,
    }),
  );

  const brushedChrome = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.92,
    }),
  );

  const coreMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );

  const beaconMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.8,
      roughness: 0.18,
      metalness: 0.12,
    }),
  );
  const _beaconOffColor = new THREE.Color(0x1e293b);
  const _beaconActiveColor = new THREE.Color();

  // 1. Hovering Thruster Base + Glow Ring (bottom-center grounded)
  const baseConeGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.22, 32));
  const baseCone = new THREE.Mesh(baseConeGeo, darkJoint);
  baseCone.position.y = 0.24;
  baseCone.castShadow = true;
  bodyGroup.add(baseCone);

  const hoverRingGeo = trackGeo(new THREE.TorusGeometry(0.3, 0.032, 16, 48));
  const hoverRing = new THREE.Mesh(hoverRingGeo, coreMaterial);
  hoverRing.rotation.x = Math.PI / 2;
  hoverRing.position.y = 0.12;
  bodyGroup.add(hoverRing);

  // 2. Sculpted Torso via LatheGeometry
  const torsoProfile = [
    new THREE.Vector2(0.01, 0.34),
    new THREE.Vector2(0.3, 0.36),
    new THREE.Vector2(0.45, 0.56),
    new THREE.Vector2(0.52, 0.95),
    new THREE.Vector2(0.48, 1.32),
    new THREE.Vector2(0.34, 1.46),
    new THREE.Vector2(0.01, 1.48),
  ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoProfile, 40));
  const torso = new THREE.Mesh(torsoGeo, ceramicWhite);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // 3. Cobalt Blue Chest Armor Collar & Belt Accent
  const chestPlateGeo = trackGeo(
    new THREE.CylinderGeometry(0.51, 0.47, 0.36, 36, 1, false, -0.85, 1.7),
  );
  const chestPlate = new THREE.Mesh(chestPlateGeo, medicalBlue);
  chestPlate.position.set(0, 1.12, 0.03);
  chestPlate.castShadow = true;
  bodyGroup.add(chestPlate);

  const beltGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.045, 16, 48));
  const belt = new THREE.Mesh(beltGeo, medicalBlue);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.62;
  bodyGroup.add(belt);

  // 4. Glowing Medical Core Emblem + Cross on Chest
  const coreRingGeo = trackGeo(new THREE.TorusGeometry(0.14, 0.025, 16, 36));
  const coreRing = new THREE.Mesh(coreRingGeo, coreMaterial);
  coreRing.position.set(0, 1.06, 0.51);
  bodyGroup.add(coreRing);

  const crossMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );
  const crossVGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.16, 0.03));
  const crossHGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.055, 0.03));
  const crossV = new THREE.Mesh(crossVGeo, crossMat);
  const crossH = new THREE.Mesh(crossHGeo, crossMat);
  crossV.position.set(0, 1.06, 0.52);
  crossH.position.set(0, 1.06, 0.52);
  bodyGroup.add(crossV, crossH);

  // 5. Medical Stethoscope around Dr. Bot's neck (TubeGeometry + Chrome Disc)
  const stethCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 1.46, -0.02),
    new THREE.Vector3(-0.34, 1.38, 0.22),
    new THREE.Vector3(-0.24, 1.04, 0.46),
    new THREE.Vector3(0.12, 0.92, 0.5),
    new THREE.Vector3(0.28, 1.24, 0.36),
    new THREE.Vector3(0.24, 1.46, -0.02),
  ]);
  const stethGeo = trackGeo(new THREE.TubeGeometry(stethCurve, 44, 0.024, 12, false));
  const stethTube = new THREE.Mesh(stethGeo, darkJoint);
  stethTube.castShadow = true;
  bodyGroup.add(stethTube);

  const stethBellGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.035, 24));
  const stethBell = new THREE.Mesh(stethBellGeo, brushedChrome);
  stethBell.rotation.x = Math.PI / 2;
  stethBell.position.set(0.16, 0.92, 0.51);
  bodyGroup.add(stethBell);

  // 6. Neck Column
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 0.18, 24));
  const neck = new THREE.Mesh(neckGeo, darkJoint);
  neck.position.y = 1.52;
  bodyGroup.add(neck);

  // 7. Articulated Head Group + Digital Display Visor
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.62, 0);
  bodyGroup.add(headGroup);

  // Rounded capsule-like head shell
  const headShellGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.62, 0.62, 6, 6, 6));
  // Soften box vertices slightly into a sleek rounded robot helmet
  const posAttr = headShellGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const len = Math.sqrt(x * x + y * y + z * z) || 1;
    const factor = 0.72 + 0.28 * (0.48 / Math.max(0.2, len));
    posAttr.setXYZ(i, x * factor, y * factor, z * factor);
  }
  headShellGeo.computeVertexNormals();
  const headShell = new THREE.Mesh(headShellGeo, ceramicWhite);
  headShell.position.y = 0.28;
  headShell.scale.set(1, 1, 0.82);
  headShell.castShadow = true;
  headGroup.add(headShell);

  // Dark Glass Visor Bezel (protruding cleanly in front of headShell)
  const bezelGeo = trackGeo(new THREE.BoxGeometry(0.74, 0.44, 0.08));
  const bezel = new THREE.Mesh(bezelGeo, darkJoint);
  bezel.position.set(0, 0.28, 0.305);
  headGroup.add(bezel);

  // Digital Face Screen Backdrop (Dynamic CanvasTexture)
  const faceController = createFaceScreenController(maxAnisotropy);
  const screenMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: faceController.texture,
    }),
  );
  const screenGeo = trackGeo(new THREE.PlaneGeometry(0.68, 0.38));
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.set(0, 0.28, 0.348);
  headGroup.add(screenMesh);

  // 3D Expressive Eyes (Large Glowing Sclera/Iris + Clear Dark Pupils + White Catchlights)
  const eyeGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      metalness: 0.05,
    }),
  );
  const darkPupilMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x06101f }),
  );
  const catchlightMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );

  const eyeGroupL = new THREE.Group();
  eyeGroupL.position.set(-0.15, 0.325, 0.354);
  const eyeGroupR = new THREE.Group();
  eyeGroupR.position.set(0.15, 0.325, 0.354);
  headGroup.add(eyeGroupL, eyeGroupR);

  const eyeDiscGeo = trackGeo(new THREE.SphereGeometry(0.068, 24, 24));
  const eyeLeft = new THREE.Mesh(eyeDiscGeo, eyeGlowMat);
  eyeLeft.scale.set(0.95, 1.08, 0.25);
  const eyeRight = new THREE.Mesh(eyeDiscGeo, eyeGlowMat);
  eyeRight.scale.set(0.95, 1.08, 0.25);

  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.036, 20, 20));
  const pupilL = new THREE.Mesh(pupilGeo, darkPupilMat);
  pupilL.position.set(0, -0.004, 0.015);
  pupilL.scale.set(1, 1.05, 0.35);
  const pupilR = new THREE.Mesh(pupilGeo, darkPupilMat);
  pupilR.position.set(0, -0.004, 0.015);
  pupilR.scale.set(1, 1.05, 0.35);

  const catchGeo = trackGeo(new THREE.SphereGeometry(0.014, 12, 12));
  const catchL = new THREE.Mesh(catchGeo, catchlightMat);
  catchL.position.set(-0.016, 0.018, 0.026);
  catchL.scale.set(1, 1, 0.4);
  const catchR = new THREE.Mesh(catchGeo, catchlightMat);
  catchR.position.set(-0.016, 0.018, 0.026);
  catchR.scale.set(1, 1, 0.4);

  const browGeo = trackGeo(new THREE.CapsuleGeometry(0.012, 0.085, 6, 12));
  const browL = new THREE.Mesh(browGeo, eyeGlowMat);
  browL.rotation.z = Math.PI / 2;
  browL.position.set(0, 0.095, 0.012);
  const browR = new THREE.Mesh(browGeo, eyeGlowMat);
  browR.rotation.z = Math.PI / 2;
  browR.position.set(0, 0.095, 0.012);

  eyeGroupL.add(eyeLeft, pupilL, catchL, browL);
  eyeGroupR.add(eyeRight, pupilR, catchR, browR);

  // 3D Expressive Mouth (Clear Smile Arc + Animated Open Talking Mouth)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.17, 0.356);
  headGroup.add(mouthGroup);

  const smileGeo = trackGeo(
    new THREE.TorusGeometry(0.075, 0.016, 12, 28, Math.PI * 0.78),
  );
  const smileMesh = new THREE.Mesh(smileGeo, eyeGlowMat);
  smileMesh.rotation.z = Math.PI * 1.11;
  smileMesh.position.y = 0.042;
  mouthGroup.add(smileMesh);

  // Open speaking mouth (glowing lip ring + dark mouth interior + upper tooth highlight)
  const talkingMouthGroup = new THREE.Group();
  mouthGroup.add(talkingMouthGroup);

  const mouthCavityGeo = trackGeo(new THREE.CircleGeometry(0.056, 24));
  const mouthCavity = new THREE.Mesh(mouthCavityGeo, darkPupilMat);
  mouthCavity.scale.set(1.25, 0.85, 1);
  mouthCavity.position.z = 0.002;
  talkingMouthGroup.add(mouthCavity);

  const mouthLipGeo = trackGeo(new THREE.TorusGeometry(0.058, 0.012, 12, 28));
  const mouthLip = new THREE.Mesh(mouthLipGeo, eyeGlowMat);
  mouthLip.scale.set(1.25, 0.85, 0.6);
  mouthLip.position.z = 0.004;
  talkingMouthGroup.add(mouthLip);

  const teethGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.016, 0.006));
  const teethMesh = new THREE.Mesh(teethGeo, catchlightMat);
  teethMesh.position.set(0, 0.025, 0.006);
  talkingMouthGroup.add(teethMesh);

  // Ear-pod Domes & Medical Headband Trim
  const earGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 24));
  const leftEar = new THREE.Mesh(earGeo, medicalBlue);
  leftEar.rotation.z = Math.PI / 2;
  leftEar.position.set(-0.44, 0.28, 0);
  const rightEar = new THREE.Mesh(earGeo, medicalBlue);
  rightEar.rotation.z = Math.PI / 2;
  rightEar.position.set(0.44, 0.28, 0);
  headGroup.add(leftEar, rightEar);

  // Top Sensor Beacon Antenna
  const stemGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.035, 0.16, 16));
  const stem = new THREE.Mesh(stemGeo, brushedChrome);
  stem.position.set(0, 0.64, -0.02);
  const beaconGeo = trackGeo(new THREE.SphereGeometry(0.065, 20, 20));
  const beacon = new THREE.Mesh(beaconGeo, beaconMaterial);
  beacon.position.set(0, 0.74, -0.02);
  headGroup.add(stem, beacon);

  // 8. Articulated Arms (Left & Right)
  const buildArm = (isRight: boolean) => {
    const sign = isRight ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sign * 0.56, 1.24, 0);
    bodyGroup.add(shoulder);

    const shoulderBallGeo = trackGeo(new THREE.SphereGeometry(0.13, 20, 20));
    const shoulderBall = new THREE.Mesh(shoulderBallGeo, medicalBlue);
    shoulderBall.castShadow = true;
    shoulder.add(shoulderBall);

    const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.09, 0.24, 8, 16));
    const upperArm = new THREE.Mesh(upperArmGeo, ceramicWhite);
    upperArm.position.set(0, -0.2, 0);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.4, 0);
    shoulder.add(elbow);

    const elbowJointGeo = trackGeo(new THREE.SphereGeometry(0.085, 16, 16));
    const elbowJoint = new THREE.Mesh(elbowJointGeo, darkJoint);
    elbow.add(elbowJoint);

    const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.085, 0.22, 8, 16));
    const forearm = new THREE.Mesh(forearmGeo, ceramicWhite);
    forearm.position.set(0, -0.18, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 20));
    const cuff = new THREE.Mesh(cuffGeo, medicalBlue);
    cuff.position.set(0, -0.32, 0);
    elbow.add(cuff);

    // Palm + Thumb + Fingers Block
    const palmGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.1));
    const palm = new THREE.Mesh(palmGeo, ceramicWhite);
    palm.position.set(0, -0.4, 0.01);
    palm.castShadow = true;
    elbow.add(palm);

    const fingersGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.08, 6, 12));
    const fingers = new THREE.Mesh(fingersGeo, ceramicWhite);
    fingers.position.set(0, -0.49, 0.02);
    elbow.add(fingers);

    const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.034, 0.09, 6, 12));
    const thumb = new THREE.Mesh(thumbGeo, medicalBlue);
    thumb.position.set(-sign * 0.085, -0.37, 0.04);
    thumb.rotation.z = sign * 0.65;
    elbow.add(thumb);

    return { shoulder, elbow, thumb, fingers };
  };

  const leftArm = buildArm(false);
  const rightArm = buildArm(true);

  // Target pose variables smoothly damped each frame
  let blinkTimer = 0;

  const updatePose = (
    time: number,
    delta: number,
    sceneId: SceneId,
    propFocus: PropFocusId,
    isSpeaking: boolean,
  ) => {
    const dt = Math.min(delta, 0.1);

    // Gentle hover bob + hover ring spin
    const hoverY = Math.sin(time * 2.4) * 0.055;
    bodyGroup.position.y = THREE.MathUtils.damp(
      bodyGroup.position.y,
      0.24 + hoverY,
      8,
      dt,
    );
    hoverRing.rotation.z = time * 1.4;

    // Color mood shift (Blue -> Amber Warning -> Bright Cyan)
    const isWarning = sceneId === 'warning';
    _targetColor.setHex(isWarning ? 0xf59e0b : 0x38bdf8);
    coreMaterial.color.lerp(_targetColor, 1 - Math.exp(-6 * dt));
    coreMaterial.emissive.lerp(_targetColor, 1 - Math.exp(-6 * dt));
    eyeGlowMat.color.lerp(_targetColor, 1 - Math.exp(-6 * dt));
    eyeGlowMat.emissive.lerp(_targetColor, 1 - Math.exp(-6 * dt));

    // Head antenna beacon: clear on/off blink cycle (faster alert blink in warning mode)
    const blinkPeriod = isWarning ? 0.72 : 1.15;
    const phase = (time % blinkPeriod) / blinkPeriod;
    const beaconLit = phase < 0.52 ? Math.sin((phase / 0.52) * Math.PI) : 0;
    const smoothBeacon = beaconLit > 0.15 ? 1 : beaconLit / 0.15;
    _beaconActiveColor.copy(_beaconOffColor).lerp(_targetColor, smoothBeacon);
    beaconMaterial.color.lerp(_beaconActiveColor, 1 - Math.exp(-18 * dt));
    beaconMaterial.emissive.lerp(_targetColor, 1 - Math.exp(-10 * dt));
    beaconMaterial.emissiveIntensity = THREE.MathUtils.damp(
      beaconMaterial.emissiveIntensity,
      0.04 + smoothBeacon * (isWarning ? 2.5 : 2.1),
      18,
      dt,
    );
    beacon.scale.setScalar(0.95 + smoothBeacon * 0.12);

    // Blink cycle every ~3.6 seconds
    blinkTimer = time % 3.8;
    const blinkAmount =
      blinkTimer > 3.65 ? Math.sin(((blinkTimer - 3.65) / 0.15) * Math.PI) : 0;

    const faceMood: FaceMood =
      sceneId === 'finale'
        ? 'proud'
        : sceneId === 'warning'
          ? 'warning'
          : sceneId === 'rules'
            ? 'excited'
            : 'happy';
    faceController.update(time, faceMood, isSpeaking, Math.max(0, blinkAmount));

    // Animate 3D Eyes, Brows & Mouth
    const eyeScaleY = Math.max(0.1, 1 - Math.max(0, blinkAmount) * 0.9);
    const moodSquish = sceneId === 'finale' ? 0.58 : sceneId === 'rules' ? 1.08 : 1.0;
    eyeGroupL.scale.y = THREE.MathUtils.damp(eyeGroupL.scale.y, eyeScaleY * moodSquish, 14, dt);
    eyeGroupR.scale.y = THREE.MathUtils.damp(eyeGroupR.scale.y, eyeScaleY * moodSquish, 14, dt);

    const targetBrowLRot =
      sceneId === 'warning' ? Math.PI / 2 - 0.28 : Math.PI / 2 + 0.08;
    const targetBrowRRot =
      sceneId === 'warning' ? Math.PI / 2 + 0.28 : Math.PI / 2 - 0.08;
    browL.rotation.z = THREE.MathUtils.damp(browL.rotation.z, targetBrowLRot, 10, dt);
    browR.rotation.z = THREE.MathUtils.damp(browR.rotation.z, targetBrowRRot, 10, dt);

    // 3D Mouth: rhythmic talking open/close mouth when speaking, warm smile when paused
    if (isSpeaking) {
      smileMesh.visible = false;
      talkingMouthGroup.visible = true;
      const talkOpen =
        0.38 +
        0.68 * Math.abs(Math.sin(time * 9.5) * Math.cos(time * 3.7 + 0.4));
      talkingMouthGroup.scale.y = THREE.MathUtils.damp(
        talkingMouthGroup.scale.y,
        talkOpen,
        18,
        dt,
      );
      talkingMouthGroup.scale.x = THREE.MathUtils.damp(
        talkingMouthGroup.scale.x,
        1.05 - talkOpen * 0.14,
        14,
        dt,
      );
    } else {
      smileMesh.visible = true;
      talkingMouthGroup.visible = false;
      const targetSmileRotX = isWarning ? Math.PI : 0;
      const targetSmileY = isWarning ? -0.02 : 0.042;
      smileMesh.rotation.x = THREE.MathUtils.damp(
        smileMesh.rotation.x,
        targetSmileRotX,
        10,
        dt,
      );
      smileMesh.position.y = THREE.MathUtils.damp(
        smileMesh.position.y,
        targetSmileY,
        10,
        dt,
      );
    }

    // Target body / head / arm rotations per scene
    let targetBodyRotY = Math.sin(time * 0.9) * 0.08;
    let targetHeadRotX = isSpeaking ? Math.sin(time * 6) * 0.035 : 0;
    let targetHeadRotY = Math.sin(time * 1.1) * 0.07;
    let targetHeadRotZ = Math.sin(time * 1.5) * 0.03;

    // Left arm defaults
    let lShoulderX = -0.15 + Math.sin(time * 2.2) * 0.08;
    let lShoulderZ = -0.18;
    let lElbowX = -0.35;

    // Right arm defaults
    let rShoulderX = -0.15 - Math.sin(time * 2.2) * 0.08;
    let rShoulderZ = 0.18;
    let rElbowX = -0.35;
    let rThumbRotZ = 0.65;
    let rThumbPosY = -0.37;
    let rFingersScaleY = 1;

    if (sceneId === 'intro') {
      // Friendly waving gesture with right arm!
      rShoulderX = -0.65;
      rShoulderZ = 1.95 + Math.sin(time * 6.2) * 0.28;
      rElbowX = -0.65;
      lShoulderX = -0.2;
      lShoulderZ = -0.25;
      lElbowX = -0.45 + Math.sin(time * 3) * 0.08;
      targetHeadRotZ = 0.06;
    } else if (sceneId === 'rules') {
      // Joyful 360 spin during rules showcase + pointing toward active prop!
      targetBodyRotY = Math.sin(time * 0.65) * 0.55;
      if (propFocus === 'food') {
        targetBodyRotY = -0.38;
        lShoulderX = -0.85;
        lShoulderZ = -0.75;
        lElbowX = -0.4;
      } else if (propFocus === 'sport') {
        targetBodyRotY = 0.38;
        rShoulderX = -0.95;
        rShoulderZ = 0.78;
        rElbowX = -0.35;
      } else if (propFocus === 'sleep') {
        targetBodyRotY = 0.05;
        rShoulderX = -0.65;
        rShoulderZ = 0.5;
        lShoulderX = -0.65;
        lShoulderZ = -0.5;
      }
    } else if (sceneId === 'warning') {
      // Caring serious posture — gestures with both hands toward the 3D warning chart
      targetHeadRotX = 0.07;
      targetBodyRotY = -0.18;
      rShoulderX = -0.68 + Math.sin(time * 3.5) * 0.1;
      rShoulderZ = 0.42;
      rElbowX = -0.75;
      lShoulderX = -0.52;
      lShoulderZ = -0.28;
      lElbowX = -0.82;
    } else if (sceneId === 'finale') {
      // Big "Əla!" Thumbs-Up victory pose!
      targetBodyRotY = 0.12;
      targetHeadRotZ = -0.04;
      rShoulderX = -1.15;
      rShoulderZ = 0.48;
      rElbowX = -0.85;
      rThumbRotZ = 0.05;
      rThumbPosY = -0.3;
      rFingersScaleY = 0.6;
      lShoulderX = -0.25;
      lShoulderZ = -0.38 + Math.sin(time * 4) * 0.1;
      lElbowX = -0.55;
    }

    const k = 7.5;
    bodyGroup.rotation.y = THREE.MathUtils.damp(
      bodyGroup.rotation.y,
      targetBodyRotY,
      k,
      dt,
    );
    headGroup.rotation.x = THREE.MathUtils.damp(
      headGroup.rotation.x,
      targetHeadRotX,
      k,
      dt,
    );
    headGroup.rotation.y = THREE.MathUtils.damp(
      headGroup.rotation.y,
      targetHeadRotY,
      k,
      dt,
    );
    headGroup.rotation.z = THREE.MathUtils.damp(
      headGroup.rotation.z,
      targetHeadRotZ,
      k,
      dt,
    );

    leftArm.shoulder.rotation.x = THREE.MathUtils.damp(
      leftArm.shoulder.rotation.x,
      lShoulderX,
      k,
      dt,
    );
    leftArm.shoulder.rotation.z = THREE.MathUtils.damp(
      leftArm.shoulder.rotation.z,
      lShoulderZ,
      k,
      dt,
    );
    leftArm.elbow.rotation.x = THREE.MathUtils.damp(
      leftArm.elbow.rotation.x,
      lElbowX,
      k,
      dt,
    );

    rightArm.shoulder.rotation.x = THREE.MathUtils.damp(
      rightArm.shoulder.rotation.x,
      rShoulderX,
      k,
      dt,
    );
    rightArm.shoulder.rotation.z = THREE.MathUtils.damp(
      rightArm.shoulder.rotation.z,
      rShoulderZ,
      k,
      dt,
    );
    rightArm.elbow.rotation.x = THREE.MathUtils.damp(
      rightArm.elbow.rotation.x,
      rElbowX,
      k,
      dt,
    );
    rightArm.thumb.rotation.z = THREE.MathUtils.damp(
      rightArm.thumb.rotation.z,
      rThumbRotZ,
      k,
      dt,
    );
    rightArm.thumb.position.y = THREE.MathUtils.damp(
      rightArm.thumb.position.y,
      rThumbPosY,
      k,
      dt,
    );
    rightArm.fingers.scale.y = THREE.MathUtils.damp(
      rightArm.fingers.scale.y,
      rFingersScaleY,
      k,
      dt,
    );
  };

  return {
    root,
    bodyGroup,
    headGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightThumb: rightArm.thumb,
    rightFingers: rightArm.fingers,
    coreMaterial,
    beaconMaterial,
    hoverRing,
    faceController,
    updatePose,
    dispose: () => {
      faceController.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
