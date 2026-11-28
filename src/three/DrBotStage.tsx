import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { PropFocusId, SceneId } from '../data/videoScript';
import { createDrBot } from './drBotModel';
import { createLabEnvironment } from './labEnvironment';
import { createSceneProps } from './sceneProps';

export type CameraPreset = 'stage' | 'closeup' | 'wide';

export interface DrBotStageHandle {
  captureSnapshot: () => string | null;
}

interface DrBotStageProps {
  sceneId: SceneId;
  propFocus: PropFocusId;
  isPlaying: boolean;
  isSpeaking?: boolean;
  cameraPreset: CameraPreset;
  cameraResetNonce: number;
  onSelectProp?: (prop: PropFocusId) => void;
}

const _bgBright = new THREE.Color(0xc6d6e6);
const _bgWarning = new THREE.Color(0x131a2b);
const _rimBright = new THREE.Color(0x38bdf8);
const _rimWarning = new THREE.Color(0xf59e0b);
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const DrBotStage = forwardRef<DrBotStageHandle, DrBotStageProps>(
  function DrBotStage(
    {
      sceneId,
      propFocus,
      isPlaying,
      isSpeaking,
      cameraPreset,
      cameraResetNonce,
      onSelectProp,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [contextLost, setContextLost] = useState(false);

    // Keep latest React props in refs so WebGL scene never tears down on state changes
    const stateRef = useRef({
      sceneId,
      propFocus,
      isPlaying,
      isSpeaking: isSpeaking ?? isPlaying,
      cameraPreset,
      onSelectProp,
    });
    stateRef.current = {
      sceneId,
      propFocus,
      isPlaying,
      isSpeaking: isSpeaking ?? isPlaying,
      cameraPreset,
      onSelectProp,
    };

    const cameraTransitionActiveRef = useRef(true);
    const snapshotFnRef = useRef<(() => string | null) | null>(null);

    useEffect(() => {
      cameraTransitionActiveRef.current = true;
    }, [cameraPreset, cameraResetNonce]);

    useImperativeHandle(ref, () => ({
      captureSnapshot: () =>
        snapshotFnRef.current ? snapshotFnRef.current() : null,
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.86;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
      );
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener(
        'webglcontextlost',
        handleContextLost,
      );
      renderer.domElement.addEventListener(
        'webglcontextrestored',
        handleContextRestored,
      );

      const scene = new THREE.Scene();
      scene.background = _bgBright.clone();
      scene.fog = new THREE.FogExp2(0xc6d6e6, 0.042);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.65;
      roomEnv.dispose();
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
      camera.position.set(0, 1.85, 5.1);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 1.38, 0);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.enablePan = false;
      controls.minDistance = 2.6;
      controls.maxDistance = 7.8;
      controls.minPolarAngle = Math.PI * 0.22;
      controls.maxPolarAngle = Math.PI * 0.54;
      controls.update();

      const onUserControlStart = () => {
        cameraTransitionActiveRef.current = false;
      };
      controls.addEventListener('start', onUserControlStart);

      // 3-Point Warm/Cool Studio Lighting Rig (<= 3 shadow casters, soft glare-free balance)
      const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x64748b, 0.58);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.15);
      keyLight.position.set(3.8, 6.2, 4.5);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      const d = 4.2;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
      rimLight.position.set(-3.5, 3.6, -3.2);
      scene.add(rimLight);

      const maxAnisotropy = Math.min(
        4,
        renderer.capabilities.getMaxAnisotropy(),
      );

      // Build Modular 3D Assets
      const lab = createLabEnvironment(maxAnisotropy, isSoftwareGl);
      scene.add(lab.group);

      const drBot = createDrBot(maxAnisotropy);
      scene.add(drBot.root);

      const propsSystem = createSceneProps(maxAnisotropy, isSoftwareGl);
      scene.add(propsSystem.root);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Raycasting on Layer 1 for clickable 3D props
      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);
      const pointer = new THREE.Vector2();
      let pointerDownX = 0;
      let pointerDownY = 0;

      const onPointerDown = (e: PointerEvent) => {
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;
      };

      const onPointerUp = (e: PointerEvent) => {
        const dist = Math.hypot(
          e.clientX - pointerDownX,
          e.clientY - pointerDownY,
        );
        if (dist > 6) return; // Ignore orbit drag
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(
          propsSystem.interactables,
          true,
        );
        if (hits.length > 0) {
          const focusId = hits[0].object.userData.propFocus as
            | PropFocusId
            | undefined;
          if (focusId && stateRef.current.onSelectProp) {
            stateRef.current.onSelectProp(focusId);
          }
        }
      };

      let lastMoveCheck = 0;
      const onPointerMove = (e: PointerEvent) => {
        const now = performance.now();
        if (now - lastMoveCheck < 75) return;
        lastMoveCheck = now;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(
          propsSystem.interactables,
          true,
        );
        renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointermove', onPointerMove);

      // Resize observer
      const handleResize = () => {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      snapshotFnRef.current = () => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      };

      // Animation Loop with Software-WebGL afterDraw pacing
      let frameId = 0;
      let disposed = false;
      const clock = new THREE.Clock();

      function afterDraw(cb: () => void) {
        if (disposed) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const tick = () => {
        if (disposed) return;
        const delta = clock.getDelta();
        const elapsed = clock.getElapsedTime();
        const dt = Math.min(delta, 0.1);
        const {
          sceneId: curScene,
          propFocus: curProp,
          isSpeaking: speaking,
          cameraPreset: preset,
        } = stateRef.current;

        const isWarning = curScene === 'warning';

        // Smooth background, fog, and lighting mood interpolation
        const bgColor = scene.background as THREE.Color;
        bgColor.lerp(
          isWarning ? _bgWarning : _bgBright,
          1 - Math.exp(-4.5 * dt),
        );
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.copy(bgColor);
          scene.fog.density = THREE.MathUtils.damp(
            scene.fog.density,
            isWarning ? 0.068 : 0.042,
            4.5,
            dt,
          );
        }

        keyLight.intensity = THREE.MathUtils.damp(
          keyLight.intensity,
          isWarning ? 0.78 : curScene === 'finale' ? 1.28 : 1.15,
          4.5,
          dt,
        );
        hemiLight.intensity = THREE.MathUtils.damp(
          hemiLight.intensity,
          isWarning ? 0.38 : 0.58,
          4.5,
          dt,
        );
        rimLight.color.lerp(
          isWarning ? _rimWarning : _rimBright,
          1 - Math.exp(-5 * dt),
        );
        rimLight.intensity = THREE.MathUtils.damp(
          rimLight.intensity,
          isWarning ? 1.1 : 0.72,
          4.5,
          dt,
        );

        // Smooth camera preset damping unless user grabbed OrbitControls
        if (cameraTransitionActiveRef.current) {
          if (preset === 'closeup') {
            _camTargetPos.set(0.2, 1.92, 3.25);
            _camLookTarget.set(0, 1.72, 0);
          } else if (preset === 'wide') {
            _camTargetPos.set(-1.35, 2.25, 6.2);
            _camLookTarget.set(0, 1.35, 0);
          } else {
            // 'stage' balanced framing slightly closer so eyes/mouth and props are crystal clear
            _camTargetPos.set(0, 1.72, 4.35);
            _camLookTarget.set(0, 1.24, 0);
          }
          const camDamp = 1 - Math.exp(-5.5 * dt);
          camera.position.lerp(_camTargetPos, camDamp);
          controls.target.lerp(_camLookTarget, camDamp);
          if (camera.position.distanceTo(_camTargetPos) < 0.015) {
            cameraTransitionActiveRef.current = false;
          }
        }

        controls.update();

        // Update 3D subsystems
        lab.updateMood(isWarning, dt, elapsed);
        drBot.updatePose(elapsed, dt, curScene, curProp, speaking);
        propsSystem.update(elapsed, dt, curScene, curProp);

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        controls.removeEventListener('start', onUserControlStart);
        controls.dispose();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener(
          'webglcontextlost',
          handleContextLost,
        );
        renderer.domElement.removeEventListener(
          'webglcontextrestored',
          handleContextRestored,
        );

        drBot.dispose();
        lab.dispose();
        propsSystem.dispose();
        envRT.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div className="relative w-full h-full overflow-hidden bg-slate-100">
        <div ref={mountRef} className="w-full h-full" />
        {contextLost && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 text-white p-6 text-center">
            <p className="font-display text-xl font-bold mb-2">
              3D qrafika müvəqqəti dayandırıldı
            </p>
            <p className="text-sm text-slate-300">
              Brauzerin qrafik konteksti bərpa olunur...
            </p>
          </div>
        )}
      </div>
    );
  },
);
