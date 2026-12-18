import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, ArrowRight, Zap } from 'lucide-react';
import { soundEngine } from '../../utils/sound';
import {
  attachStudioEnvironment,
  createPrimeRenderer,
  detectSoftwareWebGL,
  scheduleNextThreeFrame,
} from '../../utils/threeSetup';

interface GameProps {
  isPaused: boolean;
  soundEnabled: boolean;
  resetSignal: number;
  onScoreChange: (score: number) => void;
  onLevelProgress: (level: number, progressPct: number) => void;
  onGameOver: (finalScore: number) => void;
}

function createLicensePlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 0, 256, 26);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 58px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A A A', 128, 76);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoadAsphaltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#73767a';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1600; i++) {
      const shade = 95 + Math.floor(Math.random() * 42);
      ctx.fillStyle = `rgb(${shade},${shade},${shade + 3})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
    }
    // Crisp sandy shoulder edges
    ctx.fillStyle = '#e7d5b8';
    ctx.fillRect(10, 0, 14, 512);
    ctx.fillRect(488, 0, 14, 512);
    // Dashed centerline
    ctx.fillStyle = '#fef08a';
    for (let y = 16; y < 512; y += 96) {
      ctx.fillRect(249, y, 14, 52);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  return tex;
}

function buildPlayerWhiteGT(plateTex: THREE.Texture): {
  car: THREE.Group;
  wheels: THREE.Mesh[];
  nitroFlame: THREE.Group;
} {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.15,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.55, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.65 });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.7,
    roughness: 0.25,
  });

  // Lower sculpted chassis
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.68, 4.35), bodyMat);
  hull.position.y = 0.62;
  hull.castShadow = true;
  car.add(hull);

  // Rear black bumper diffuser & side vents
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 0.25), trimMat);
  diffuser.position.set(0, 0.38, 2.15);
  car.add(diffuser);

  [-1.08, 1.08].forEach((vx) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.85), trimMat);
    fin.position.set(vx, 0.56, 1.55);
    car.add(fin);
  });

  // Cabin canopy
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.54, 2.05), bodyMat);
  cabin.position.set(0, 1.18, 0.12);
  cabin.castShadow = true;
  car.add(cabin);

  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.4, 0.1), glassMat);
  rearWin.position.set(0, 1.18, 1.14);
  rearWin.rotation.x = -0.22;
  car.add(rearWin);

  // Iconic wide GT rear spoiler wing
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.42), trimMat);
  wing.position.set(0, 1.48, 1.92);
  car.add(wing);
  [-0.78, 0.78].forEach((sx) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.24), trimMat);
    strut.position.set(sx, 1.2, 1.92);
    car.add(strut);
  });

  // Tail lights
  [-0.72, 0.72].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.1), tailMat);
    tl.position.set(tx, 0.72, 2.18);
    car.add(tl);
  });

  // AAA License Plate
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.34),
    new THREE.MeshBasicMaterial({ map: plateTex })
  );
  plate.position.set(0, 0.58, 2.21);
  car.add(plate);

  // Radio antenna
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.65, 6), trimMat);
  antenna.position.set(0, 1.72, 0.9);
  car.add(antenna);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.32, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const wheels: THREE.Mesh[] = [];
  [
    [-1.02, 0.38, -1.35],
    [1.02, 0.38, -1.35],
    [-1.02, 0.38, 1.35],
    [1.02, 0.38, 1.35],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, wy, wz);
    car.add(w);
    wheels.push(w);
  });

  // Nitro exhaust flames (visible while boosting)
  const nitroFlame = new THREE.Group();
  nitroFlame.visible = false;
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  [-0.48, 0.48].forEach((fx) => {
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.1, 10), flameMat);
    outer.rotation.x = Math.PI / 2;
    outer.position.set(fx, 0.36, 2.75);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.65, 8), coreMat);
    inner.rotation.x = Math.PI / 2;
    inner.position.set(fx, 0.36, 2.55);
    nitroFlame.add(outer, inner);
  });
  car.add(nitroFlame);

  return { car, wheels, nitroFlame };
}

function buildRivalCar(bodyHex: number, spoilerHex: number): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyHex,
    roughness: 0.24,
    metalness: 0.25,
    clearcoat: 0.85,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.4,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.64, 4.15), bodyMat);
  hull.position.y = 0.6;
  hull.castShadow = true;
  car.add(hull);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.48, 1.85), bodyMat);
  cabin.position.set(0, 1.12, 0.05);
  car.add(cabin);

  const wing = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.1, 0.38),
    new THREE.MeshStandardMaterial({ color: spoilerHex, roughness: 0.35 })
  );
  wing.position.set(0, 1.38, 1.85);
  car.add(wing);

  [-0.65, 0.65].forEach((lx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.1), yellowMat);
    tl.position.set(lx, 0.68, 2.08);
    car.add(tl);
  });

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.3, 14);
  [
    [-0.98, 0.36, -1.25],
    [0.98, 0.36, -1.25],
    [-0.98, 0.36, 1.25],
    [0.98, 0.36, 1.25],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, trimMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, wy, wz);
    car.add(w);
  });

  return car;
}

export const LightningRacing3D: React.FC<GameProps> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [rank, setRank] = useState<1 | 2>(2);
  const [lapText, setLapText] = useState('1/1');
  const [timerText, setTimerText] = useState('00:00:000');
  const [nitroPct, setNitroPct] = useState(100);
  const [speedMph, setSpeedMph] = useState(142);

  const inputRef = useRef({
    left: false,
    right: false,
    nitro: false,
  });

  const stateRef = useRef({
    playerX: 0,
    speed: 38,
    nitro: 100,
    elapsedRace: 0,
    distance: 0,
    rivalZ: -24,
    rivalX: -1.4,
    score: 0,
    paused: false,
    finished: false,
  });

  const callbacksRef = useRef({ onScoreChange, onLevelProgress, onGameOver, soundEnabled });
  callbacksRef.current = { onScoreChange, onLevelProgress, onGameOver, soundEnabled };

  useEffect(() => {
    stateRef.current.paused = isPaused;
  }, [isPaused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') inputRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') inputRef.current.right = true;
      if (e.code === 'Space' || e.key === 'Shift' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (!inputRef.current.nitro && stateRef.current.nitro > 12) {
          soundEngine.boost(callbacksRef.current.soundEnabled);
        }
        inputRef.current.nitro = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') inputRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') inputRef.current.right = false;
      if (e.code === 'Space' || e.key === 'Shift' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        inputRef.current.nitro = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    stateRef.current = {
      playerX: 0,
      speed: 38,
      nitro: 100,
      elapsedRace: 0,
      distance: 0,
      rivalZ: -24,
      rivalX: -1.4,
      score: 0,
      paused: isPaused,
      finished: false,
    };
    setRank(2);
    setLapText('1/1');
    setTimerText('00:00:000');
    setNitroPct(100);
    setSpeedMph(142);
    callbacksRef.current.onScoreChange(0);
    callbacksRef.current.onLevelProgress(1, 0);
  }, [resetSignal, isPaused]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createPrimeRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x6bb4e8);
    scene.fog = new THREE.Fog(0xbad8ef, 45, 165);

    const envTex = attachStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      58,
      (container.clientWidth || 640) / (container.clientHeight || 380),
      0.1,
      260
    );
    camera.position.set(0, 3.1, 7.2);
    camera.lookAt(0, 1.1, -18);

    // Desert Sun + Sky Hemisphere
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0xd4a373, 0.9);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4d4, 1.5);
    sun.position.set(22, 32, 16);
    sun.castShadow = !isSoftwareGl;
    scene.add(sun);

    // Desert Sand Ground
    const desert = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      new THREE.MeshStandardMaterial({ color: 0xe6c89e, roughness: 0.96 })
    );
    desert.rotation.x = -Math.PI / 2;
    desert.position.set(0, -0.04, -120);
    desert.receiveShadow = true;
    scene.add(desert);

    // Road Mesh
    const roadTex = createRoadAsphaltTexture();
    roadTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 280),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, -110);
    road.receiveShadow = true;
    scene.add(road);

    // Distant Red-Sandstone Canyon Mesas
    const mesaMat = new THREE.MeshStandardMaterial({ color: 0xc27a58, roughness: 0.92 });
    const mesaCapMat = new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.9 });
    [
      [44, 16, -135, 36, 18, 22],
      [-55, 12, -155, 42, 14, 24],
      [18, 10, -175, 50, 12, 20],
    ].forEach(([mx, my, mz, mw, mh, md]) => {
      const mesa = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(mw * 0.45, mw * 0.68, mh, 7), mesaMat);
      base.position.set(mx, my * 0.5, mz);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(mw * 0.36, mw * 0.46, mh * 0.35, 7), mesaCapMat);
      cap.position.set(mx, my * 0.95, mz);
      mesa.add(base, cap);
      scene.add(mesa);
    });

    // Desert Sagebrush Bushes & Mile Markers
    const bushes: THREE.Group[] = [];
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x7a7b4a, roughness: 0.92 });
    const dryMat = new THREE.MeshStandardMaterial({ color: 0xb68d52, roughness: 0.95 });
    for (let z = 0; z > -160; z -= 14) {
      const b = new THREE.Group();
      const side = z % 28 === 0 ? -1 : 1;
      const offset = 8.5 + Math.random() * 11;
      const mound1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), bushMat);
      mound1.position.y = 0.55;
      const mound2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), dryMat);
      mound2.position.set(0.55, 0.4, 0.25);
      b.add(mound1, mound2);
      b.position.set(side * offset, 0, z);
      scene.add(b);
      bushes.push(b);
    }

    // Player White GT (#2) + Rival Red McQueen-style (#1)
    const plateTex = createLicensePlateTexture();
    const player = buildPlayerWhiteGT(plateTex);
    scene.add(player.car);

    const rival = buildRivalCar(0xef4444, 0xdc2626);
    rival.position.set(-1.4, 0, -24);
    scene.add(rival);

    // Checkered Finish Banner
    const finishGate = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 });
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 5.4, 10), poleMat);
    p1.position.set(-6.1, 2.7, 0);
    const p2 = p1.clone();
    p2.position.x = 6.1;
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(12.6, 1.1, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    banner.position.set(0, 4.9, 0);
    finishGate.add(p1, p2, banner);
    finishGate.position.z = -180;
    finishGate.visible = false;
    scene.add(finishGate);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    let handleId = 0;
    let isTimeoutHandle = false;
    let disposed = false;
    const clock = new THREE.Clock();

    const TARGET_DISTANCE = 2200;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const st = stateRef.current;

      if (!st.paused && !st.finished) {
        st.elapsedRace += dt;

        // Nitro Boost mechanics
        const boosting = inputRef.current.nitro && st.nitro > 2;
        if (boosting) {
          st.nitro = Math.max(0, st.nitro - dt * 36);
          st.speed = THREE.MathUtils.damp(st.speed, 68, 4.5, dt);
        } else {
          st.nitro = Math.min(100, st.nitro + dt * 11);
          st.speed = THREE.MathUtils.damp(st.speed, 44, 2.4, dt);
        }
        player.nitroFlame.visible = boosting;

        // Steering within road width
        const steer = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
        st.playerX = THREE.MathUtils.clamp(st.playerX + steer * dt * 8.6, -4.4, 4.4);
        player.car.position.x = THREE.MathUtils.damp(player.car.position.x, st.playerX, 12, dt);
        player.car.rotation.y = THREE.MathUtils.damp(player.car.rotation.y, -steer * 0.14, 10, dt);

        // Camera FOV & gentle chase sway
        const targetFov = boosting ? 68 : 58;
        if (Math.abs(camera.fov - targetFov) > 0.1) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
          camera.updateProjectionMatrix();
        }
        camera.position.x = THREE.MathUtils.damp(camera.position.x, player.car.position.x * 0.6, 8, dt);

        // Spin wheels & scroll desert road
        const dz = st.speed * dt;
        st.distance += dz;
        roadTex.offset.y -= dz * 0.055;
        player.wheels.forEach((w) => {
          w.rotation.x -= dz * 0.45;
        });

        bushes.forEach((b) => {
          b.position.z += dz;
          if (b.position.z > 12) {
            b.position.z -= 168;
          }
        });

        // Rival #1 pace & rubber-banding
        const rivalBaseSpeed = 48.5;
        st.rivalZ += (rivalBaseSpeed - st.speed) * dt;
        st.rivalZ = THREE.MathUtils.clamp(st.rivalZ, -58, 22);
        st.rivalX = Math.sin(st.elapsedRace * 0.7) * 2.2;
        rival.position.set(st.rivalX, 0, st.rivalZ);

        // Soft side-bump avoidance if cars touch
        if (Math.abs(st.rivalZ) < 4.1 && Math.abs(player.car.position.x - st.rivalX) < 1.9) {
          st.speed *= 0.92;
          st.playerX += player.car.position.x > st.rivalX ? 0.25 : -0.25;
        }

        const playerLeading = st.rivalZ > 0;
        setRank(playerLeading ? 1 : 2);

        // Show finish gate near race end
        const remaining = TARGET_DISTANCE - st.distance;
        if (remaining < 160) {
          finishGate.visible = true;
          finishGate.position.z = -remaining;
        }

        // Score & HUD telemetry
        st.score += dz * (playerLeading ? 1.5 : 1.0);
        const roundedScore = Math.floor(st.score);
        const pct = Math.min(100, Math.round((st.distance / TARGET_DISTANCE) * 100));

        const mins = Math.floor(st.elapsedRace / 60);
        const secs = Math.floor(st.elapsedRace % 60);
        const ms = Math.floor((st.elapsedRace % 1) * 1000);
        setTimerText(
          `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(ms).padStart(3, '0')}`
        );
        setNitroPct(Math.round(st.nitro));
        setSpeedMph(Math.round(st.speed * 3.1));
        callbacksRef.current.onScoreChange(roundedScore);
        callbacksRef.current.onLevelProgress(1, pct);

        if (st.distance >= TARGET_DISTANCE) {
          st.finished = true;
          const finishBonus = playerLeading ? 900 : 400;
          const finalScore = roundedScore + finishBonus;
          callbacksRef.current.onScoreChange(finalScore);
          soundEngine.match(callbacksRef.current.soundEnabled);
          callbacksRef.current.onGameOver(finalScore);
        }
      }

      renderer.render(scene, camera);
      scheduleNextThreeFrame(renderer, isSoftwareGl, tick, (id, isT) => {
        handleId = id;
        isTimeoutHandle = isT;
      });
    };

    tick();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      if (isTimeoutHandle) clearTimeout(handleId);
      else cancelAnimationFrame(handleId);
      plateTex.dispose();
      roadTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [resetSignal]);

  const setNitro = useCallback(
    (active: boolean) => {
      if (active && !inputRef.current.nitro && stateRef.current.nitro > 12) {
        soundEngine.boost(soundEnabled);
      }
      inputRef.current.nitro = active;
    },
    [soundEnabled]
  );

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-2xl mx-auto select-none">
      {/* Desert Highway Racing Viewport matching Screenshot 4 */}
      <div className="relative w-full aspect-[16/10] rounded-3xl overflow-hidden border border-sky-400/25 shadow-[0_18px_50px_rgba(0,0,0,0.65)] bg-[#6bb4e8]">
        <div ref={mountRef} className="w-full h-full" />

        {/* Top-Left Racer Rank Pills (1 Red Car / 2 White GT) */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#0284C7]/90 border border-white/40 shadow text-white text-xs font-extrabold">
            <span className="font-mono tabular-nums">1</span>
            <span
              className={`w-6 h-3 rounded-sm border border-white/40 ${
                rank === 1 ? 'bg-slate-100' : 'bg-red-500'
              }`}
            />
            <span>{rank === 1 ? 'You' : 'McQueen'}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#0284C7]/85 border border-white/30 shadow text-white text-xs font-extrabold">
            <span className="font-mono tabular-nums">2</span>
            <span
              className={`w-6 h-3 rounded-sm border border-white/40 ${
                rank === 2 ? 'bg-slate-100' : 'bg-red-500'
              }`}
            />
            <span>{rank === 2 ? 'You' : 'McQueen'}</span>
          </div>
        </div>

        {/* Top-Center Lap Pill */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#0284C7]/90 border border-white/45 text-white font-display font-extrabold text-sm shadow pointer-events-none">
          {lapText}
        </div>

        {/* Top-Right Digital Timer */}
        <div className="absolute top-3 right-3 px-3.5 py-1 rounded-full bg-[#0284C7]/90 border border-white/45 text-white font-mono tabular-nums font-extrabold text-sm shadow pointer-events-none">
          {timerText}
        </div>

        {/* Bottom-Left Speedometer */}
        <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-xl bg-[#0B0D12]/80 border border-white/15 pointer-events-none">
          <span className="font-mono tabular-nums font-extrabold text-lg text-white">{speedMph}</span>
          <span className="ml-1 text-[10px] font-bold text-[#A0A5B1]">KM/H</span>
        </div>

        {/* Bottom-Right Red/Gold Nitro Tachometer Button */}
        <button
          type="button"
          onPointerDown={() => setNitro(true)}
          onPointerUp={() => setNitro(false)}
          onPointerLeave={() => setNitro(false)}
          aria-label="Activate nitro boost"
          className="absolute bottom-3 right-3 w-16 h-16 rounded-full bg-[#1C1F28] border-2 border-amber-400 shadow-xl flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform"
        >
          <div className="w-11 h-11 rounded-full bg-gradient-to-b from-red-600 to-red-800 border border-amber-300 flex items-center justify-center">
            <Zap className="w-6 h-6 text-yellow-300 fill-yellow-300" />
          </div>
          <span className="text-[9px] font-mono tabular-nums font-bold text-amber-300 mt-0.5">
            {nitroPct}%
          </span>
        </button>
      </div>

      {/* Steer & Nitro Bar */}
      <div className="grid grid-cols-3 gap-2.5 w-full max-w-md">
        <button
          type="button"
          onPointerDown={() => {
            inputRef.current.left = true;
          }}
          onPointerUp={() => {
            inputRef.current.left = false;
          }}
          onPointerLeave={() => {
            inputRef.current.left = false;
          }}
          aria-label="Steer left"
          className="min-h-[46px] rounded-xl bg-[#171A22] hover:bg-[#222633] border border-white/15 text-sm font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Left</span>
        </button>

        <button
          type="button"
          onPointerDown={() => setNitro(true)}
          onPointerUp={() => setNitro(false)}
          onPointerLeave={() => setNitro(false)}
          aria-label="Hold nitro boost"
          className="min-h-[46px] rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-sm font-extrabold text-[#0B0D12] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Zap className="w-4 h-4 fill-current" />
          <span>NITRO</span>
        </button>

        <button
          type="button"
          onPointerDown={() => {
            inputRef.current.right = true;
          }}
          onPointerUp={() => {
            inputRef.current.right = false;
          }}
          onPointerLeave={() => {
            inputRef.current.right = false;
          }}
          aria-label="Steer right"
          className="min-h-[46px] rounded-xl bg-[#171A22] hover:bg-[#222633] border border-white/15 text-sm font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>Right</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
