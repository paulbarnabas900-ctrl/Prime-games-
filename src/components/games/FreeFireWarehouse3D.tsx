import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Crosshair, RotateCw, Star } from 'lucide-react';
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

interface TargetBot {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  rangeX: number;
  speed: number;
  phase: number;
  hp: number;
  alive: boolean;
  respawnTimer: number;
}

function createHazardStripeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#ea580c';
    for (let i = -128; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 16, 0);
      ctx.lineTo(i - 112, 128);
      ctx.lineTo(i - 128, 128);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  return tex;
}

function createConcreteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#6f6d68';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const v = 90 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgb(${v},${v - 2},${v - 5})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 4);
    }
    ctx.strokeStyle = 'rgba(20,20,20,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 252, 124);
    ctx.strokeRect(2, 130, 252, 124);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  return tex;
}

function createFenceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    for (let i = -64; i <= 128; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 64, 64);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 64, 0);
      ctx.lineTo(i, 64);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 2);
  return tex;
}

function buildWeaponViewmodel(): { rifle: THREE.Group; muzzleFlash: THREE.Mesh } {
  const rifle = new THREE.Group();
  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.35, metalness: 0.78 });
  const tanPolymer = new THREE.MeshStandardMaterial({ color: 0x8b7355, roughness: 0.65 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.65 });

  // Forearm + Gloved Hand
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.45), skinMat);
  arm.position.set(-0.08, -0.14, 0.15);
  arm.rotation.set(0.18, 0.38, 0);
  rifle.add(arm);

  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.14), gloveMat);
  hand.position.set(0.01, -0.05, -0.1);
  rifle.add(hand);

  // Rifle Receiver & Handguard Rail
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.54), tanPolymer);
  receiver.position.set(0.02, 0, -0.02);
  rifle.add(receiver);

  const upperRail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.045, 0.48), gunMetal);
  upperRail.position.set(0.02, 0.08, -0.1);
  rifle.add(upperRail);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.42, 10), gunMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0.02, 0.02, -0.46);
  rifle.add(barrel);

  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.07), gunMetal);
  sight.position.set(0.02, 0.12, 0.08);
  rifle.add(sight);

  const muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(0.09, 0.22, 7),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  muzzleFlash.rotation.x = -Math.PI / 2;
  muzzleFlash.position.set(0.02, 0.02, -0.74);
  muzzleFlash.visible = false;
  rifle.add(muzzleFlash);

  return { rifle, muzzleFlash };
}

function buildEnemyBot(variant: number): { group: THREE.Group; hitMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const vestColors = [0xdc2626, 0xea580c, 0x2563eb];
  const armorMat = new THREE.MeshStandardMaterial({
    color: vestColors[variant % vestColors.length],
    roughness: 0.45,
    metalness: 0.25,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.5,
  });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.85, 0.32), darkMat);
  legs.position.y = 0.42;
  group.add(legs);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.88, 0.4), armorMat);
  torso.position.y = 1.28;
  torso.castShadow = true;
  group.add(torso);

  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), darkMat);
  helm.position.y = 1.94;
  group.add(helm);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.14), visorMat);
  visor.position.set(0, 1.96, 0.22);
  group.add(visor);

  // Invisible generous hit proxy box for smooth raycasting
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 2.2, 0.75),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 1.1;
  group.add(hitMesh);

  return { group, hitMesh };
}

export const FreeFireWarehouse3D: React.FC<GameProps> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [started, setStarted] = useState(false);
  const [kills, setKills] = useState(0);
  const [ammo, setAmmo] = useState(30);
  const [timeLeft, setTimeLeft] = useState(60);
  const [hitMarker, setHitMarker] = useState(false);

  const aimRef = useRef({ yaw: 0, pitch: 0.03, recoil: 0, flashTimer: 0 });
  const stateRef = useRef({
    started: false,
    paused: false,
    kills: 0,
    score: 0,
    ammo: 30,
    timeLeft: 60,
    finished: false,
  });

  const shootTriggerRef = useRef<(() => void) | null>(null);
  const callbacksRef = useRef({ onScoreChange, onLevelProgress, onGameOver, soundEnabled });
  callbacksRef.current = { onScoreChange, onLevelProgress, onGameOver, soundEnabled };

  useEffect(() => {
    stateRef.current.paused = isPaused;
  }, [isPaused]);

  const handleReload = useCallback(() => {
    if (!stateRef.current.started || stateRef.current.paused || stateRef.current.finished) return;
    stateRef.current.ammo = 30;
    setAmmo(30);
    soundEngine.click(callbacksRef.current.soundEnabled);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') handleReload();
      if (e.code === 'Space') {
        e.preventDefault();
        shootTriggerRef.current?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReload]);

  useEffect(() => {
    stateRef.current = {
      started: false,
      paused: isPaused,
      kills: 0,
      score: 0,
      ammo: 30,
      timeLeft: 60,
      finished: false,
    };
    aimRef.current = { yaw: 0, pitch: 0.03, recoil: 0, flashTimer: 0 };
    setStarted(false);
    setKills(0);
    setAmmo(30);
    setTimeLeft(60);
    callbacksRef.current.onScoreChange(0);
    callbacksRef.current.onLevelProgress(1, 0);
  }, [resetSignal, isPaused]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createPrimeRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8c8a84);
    scene.fog = new THREE.Fog(0x7c7a74, 18, 48);

    const envTex = attachStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      60,
      (container.clientWidth || 640) / (container.clientHeight || 360),
      0.1,
      90
    );
    camera.position.set(0, 1.75, 9.2);
    scene.add(camera);

    // Industrial Warehouse Fluorescent Lighting
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x4b5563, 0.95);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff7ed, 1.15);
    key.position.set(6, 12, 8);
    key.castShadow = !isSoftwareGl;
    scene.add(key);

    const concreteTex = createConcreteTexture();
    concreteTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const hazardTex = createHazardStripeTexture();
    const fenceTex = createFenceTexture();

    const wallMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.88 });
    const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.65 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.65, roughness: 0.4 });

    // Warehouse Floor & Walls
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(34, 11, 0.8), wallMat);
    backWall.position.set(0, 5.5, -14);
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 11, 30), wallMat);
    leftWall.position.set(-14, 5.5, 0);
    const rightWall = leftWall.clone();
    rightWall.position.x = 14;
    scene.add(leftWall, rightWall);

    // Overhead Steel Catwalk + Hazard Trusses (Signature Screenshot 9 Architecture)
    const catwalkDeck = new THREE.Mesh(new THREE.BoxGeometry(22, 0.35, 3.2), steelMat);
    catwalkDeck.position.set(0, 4.4, -7.8);
    scene.add(catwalkDeck);

    const catwalkBeam = new THREE.Mesh(new THREE.BoxGeometry(22, 0.42, 0.3), hazardMat);
    catwalkBeam.position.set(0, 4.25, -6.15);
    scene.add(catwalkBeam);

    const railing = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 1.35),
      new THREE.MeshBasicMaterial({ map: fenceTex, transparent: true, side: THREE.DoubleSide })
    );
    railing.position.set(0, 5.25, -6.15);
    scene.add(railing);

    // Support Columns + Center Doorway with Hazard Stripes
    [-4.8, 4.8].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 4.3, 12), steelMat);
      col.position.set(cx, 2.15, -6.4);
      scene.add(col);
    });

    [-2.4, 2.4].forEach((dx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.4, 0.45), hazardMat);
      frame.position.set(dx, 1.7, -11.5);
      scene.add(frame);
    });

    // Iconic Yellow Cylindrical Oil Barrel Cover on Right
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.52, metalness: 0.22 });
    const yellowBarrel = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 2.75, 18), barrelMat);
    yellowBarrel.position.set(4.5, 1.38, -2.5);
    yellowBarrel.castShadow = true;
    scene.add(yellowBarrel);

    // Blue Shipping Crate on Far Right
    const blueCrate = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.4, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.65 })
    );
    blueCrate.position.set(8.2, 1.2, 1.2);
    scene.add(blueCrate);

    // Rifle attached to Camera
    const weapon = buildWeaponViewmodel();
    weapon.rifle.position.set(0.32, -0.26, -0.48);
    camera.add(weapon.rifle);

    // Enemy Target Bots (floor + catwalk)
    const targetConfigs = [
      { x: -5.5, y: 0, z: -4.2, rangeX: 2.5, speed: 1.4 },
      { x: 0, y: 0, z: -9.5, rangeX: 3.4, speed: 1.7 },
      { x: -3.2, y: 4.58, z: -7.2, rangeX: 3.6, speed: 1.25 },
      { x: 4.2, y: 4.58, z: -7.2, rangeX: 3.0, speed: 1.5 },
    ];

    const bots: TargetBot[] = targetConfigs.map((cfg, idx) => {
      const { group, hitMesh } = buildEnemyBot(idx);
      group.position.set(cfg.x, cfg.y, cfg.z);
      hitMesh.userData.botIndex = idx;
      scene.add(group);
      return {
        group,
        hitMesh,
        baseX: cfg.x,
        baseY: cfg.y,
        baseZ: cfg.z,
        rangeX: cfg.rangeX,
        speed: cfg.speed,
        phase: idx * 1.6,
        hp: 2,
        alive: true,
        respawnTimer: 0,
      };
    });

    const raycaster = new THREE.Raycaster();
    const centerNDC = new THREE.Vector2(0, 0);

    shootTriggerRef.current = () => {
      const st = stateRef.current;
      if (!st.started || st.paused || st.finished) return;
      if (st.ammo <= 0) {
        soundEngine.click(callbacksRef.current.soundEnabled);
        return;
      }
      st.ammo -= 1;
      setAmmo(st.ammo);
      aimRef.current.recoil = 0.085;
      aimRef.current.flashTimer = 0.055;
      soundEngine.shot(callbacksRef.current.soundEnabled);

      raycaster.setFromCamera(centerNDC, camera);
      const hitCandidates = bots.filter((b) => b.alive).map((b) => b.hitMesh);
      const hits = raycaster.intersectObjects(hitCandidates, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.botIndex as number;
        const bot = bots[idx];
        if (bot && bot.alive) {
          bot.hp -= 1;
          setHitMarker(true);
          window.setTimeout(() => setHitMarker(false), 120);
          soundEngine.hit(callbacksRef.current.soundEnabled);
          if (bot.hp <= 0) {
            bot.alive = false;
            bot.group.visible = false;
            bot.respawnTimer = 1.6;
            st.kills += 1;
            st.score += 120;
            setKills(st.kills);
            callbacksRef.current.onScoreChange(st.score);
          }
        }
      }
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);

    let handleId = 0;
    let isTimeoutHandle = false;
    let disposed = false;
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      // Apply aim orientation + recoil kick
      aimRef.current.recoil = THREE.MathUtils.damp(aimRef.current.recoil, 0, 18, dt);
      if (aimRef.current.flashTimer > 0) {
        aimRef.current.flashTimer = Math.max(0, aimRef.current.flashTimer - dt);
        weapon.muzzleFlash.visible = true;
      } else {
        weapon.muzzleFlash.visible = false;
      }

      camera.rotation.order = 'YXZ';
      camera.rotation.y = aimRef.current.yaw;
      camera.rotation.x = aimRef.current.pitch + aimRef.current.recoil * 0.45;
      weapon.rifle.position.z = -0.48 + aimRef.current.recoil;
      weapon.rifle.rotation.x = aimRef.current.recoil * 1.4;

      if (st.started && !st.paused && !st.finished) {
        st.timeLeft = Math.max(0, st.timeLeft - dt);
        const secInt = Math.ceil(st.timeLeft);
        setTimeLeft(secInt);
        const pct = Math.min(100, Math.round(((60 - st.timeLeft) / 60) * 100));
        callbacksRef.current.onLevelProgress(Math.floor(st.kills / 5) + 1, pct);

        bots.forEach((b) => {
          if (b.alive) {
            b.group.position.x = b.baseX + Math.sin(elapsed * b.speed + b.phase) * b.rangeX;
          } else {
            b.respawnTimer -= dt;
            if (b.respawnTimer <= 0) {
              b.alive = true;
              b.hp = 2;
              b.group.visible = true;
            }
          }
        });

        if (st.timeLeft <= 0) {
          st.finished = true;
          soundEngine.match(callbacksRef.current.soundEnabled);
          callbacksRef.current.onGameOver(st.score);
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
      const h = container.clientHeight || 360;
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
      concreteTex.dispose();
      hazardTex.dispose();
      fenceTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [resetSignal]);

  const handlePointerAim = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!started || isPaused) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    aimRef.current.yaw = -nx * 0.52;
    aimRef.current.pitch = -ny * 0.25 + 0.05;
  };

  const handleStart = () => {
    stateRef.current.started = true;
    setStarted(true);
    soundEngine.click(soundEnabled);
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-2xl mx-auto select-none">
      {/* FPS Warehouse Viewport matching Screenshot 9 */}
      <div
        onPointerMove={handlePointerAim}
        onPointerDown={(e) => {
          handlePointerAim(e);
          if (started) shootTriggerRef.current?.();
        }}
        className="relative w-full aspect-[16/9] rounded-3xl overflow-hidden border border-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.65)] bg-[#3f3e3b] cursor-crosshair"
      >
        <div ref={mountRef} className="w-full h-full pointer-events-none" />

        {/* Top-Left FREE FIRE Metallic Header + Right Star Score */}
        <div className="absolute top-3 left-4 pointer-events-none">
          <span className="font-display font-black text-xl sm:text-2xl tracking-wider text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            FREE FIRE
          </span>
        </div>

        <div className="absolute top-3 right-4 flex items-center gap-3 pointer-events-none">
          <span className="px-2.5 py-1 rounded-lg bg-[#0B0D12]/80 border border-white/15 font-mono tabular-nums text-xs font-bold text-white">
            {timeLeft}s
          </span>
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0D12]/80 border border-yellow-400/40 font-mono tabular-nums text-xs font-bold text-yellow-300">
            <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
            {kills}
          </span>
        </div>

        {/* Center Aiming Crosshair & Hit Marker */}
        {started && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="relative w-8 h-8 flex items-center justify-center">
              <div className="w-1 h-1 rounded-full bg-[#FF781F]" />
              <div className="absolute top-0 w-0.5 h-2 bg-white/85" />
              <div className="absolute bottom-0 w-0.5 h-2 bg-white/85" />
              <div className="absolute left-0 w-2 h-0.5 bg-white/85" />
              <div className="absolute right-0 w-2 h-0.5 bg-white/85" />
              {hitMarker && (
                <div className="absolute inset-0 border-2 border-red-500 rotate-45 scale-90" />
              )}
            </div>
          </div>
        )}

        {/* Ammo Badge Bottom-Left during active play */}
        {started && (
          <div className="absolute bottom-3 left-4 flex items-center gap-2 pointer-events-none">
            <div className="px-3 py-1 rounded-lg bg-[#0B0D12]/85 border border-white/15 font-mono tabular-nums text-xs font-bold text-white">
              AMMO {ammo}/30
            </div>
          </div>
        )}

        {/* Title Start Overlay matching Screenshot 9 ("PLAY" button bottom-left) */}
        {!started && (
          <div className="absolute inset-0 bg-[#0B0D12]/35 flex flex-col justify-end p-5">
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={handleStart}
                className="min-w-[140px] min-h-[44px] px-8 rounded-md bg-[#334E58] hover:bg-[#3F616E] border border-white/30 text-white font-display font-extrabold text-sm tracking-widest shadow-lg cursor-pointer"
              >
                PLAY
              </button>
              <span className="text-xs font-medium text-white/90 bg-[#0B0D12]/75 px-3 py-1.5 rounded-lg">
                Aim & tap targets · Space to fire
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Tactical Fire & Reload Strip */}
      <div className="grid grid-cols-2 gap-2.5 w-full max-w-md">
        <button
          type="button"
          onClick={() => shootTriggerRef.current?.()}
          className="min-h-[44px] rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-sm font-extrabold text-[#0B0D12] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Crosshair className="w-4 h-4" />
          <span>FIRE ({ammo})</span>
        </button>
        <button
          type="button"
          onClick={handleReload}
          className="min-h-[44px] rounded-xl bg-[#171A22] hover:bg-[#222633] border border-white/15 text-sm font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCw className="w-4 h-4" />
          <span>Reload (R)</span>
        </button>
      </div>
    </div>
  );
};
