import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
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

const LANE_X = [-1.7, 0, 1.7];

interface TempleObstacle {
  mesh: THREE.Group;
  lane: number;
  z: number;
  kind: 'wall' | 'arch' | 'coin';
  collected?: boolean;
}

function buildExplorerCharacter() {
  const root = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xe7d3a8, roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1b28a, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.82, 0.36), shirtMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 14), skinMat);
  head.position.y = 1.9;
  root.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.y = 1.94;
  root.add(hair);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.82, 0);
  const lPant = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.22), pantsMat);
  lPant.position.y = -0.28;
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.34), bootMat);
  lBoot.position.set(0, -0.68, -0.04);
  leftLeg.add(lPant, lBoot);
  root.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.82, 0);
  rightLeg.add(lPant.clone(), lBoot.clone());
  root.add(rightLeg);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.16), skinMat);
  leftArm.position.set(-0.42, 1.24, 0);
  const rightArm = leftArm.clone();
  rightArm.position.x = 0.42;
  root.add(leftArm, rightArm);

  return { root, leftLeg, rightLeg, leftArm, rightArm };
}

function buildGoldenIdol(): THREE.Group {
  const idol = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.88,
    roughness: 0.2,
    emissive: 0x854d0e,
    emissiveIntensity: 0.25,
  });
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.46, 1.15, 12), goldMat);
  head.position.y = 1.65;
  const crown = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.25, 0.45), goldMat);
  crown.position.y = 2.25;
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x059669, emissive: 0x10b981, emissiveIntensity: 0.8 });
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), eyeMat);
  e1.position.set(-0.2, 1.85, 0.48);
  const e2 = e1.clone();
  e2.position.x = 0.2;
  idol.add(head, crown, e1, e2);
  return idol;
}

export const TempleRun2Game3D: React.FC<GameProps> = ({
  isPaused,
  soundEnabled,
  resetSignal,
  onScoreChange,
  onLevelProgress,
  onGameOver,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [started, setStarted] = useState(false);
  const [coins, setCoins] = useState(0);
  const [scoreDisplay, setScoreDisplay] = useState(0);

  const stateRef = useRef({
    lane: 1,
    visualX: 0,
    jumpY: 0,
    jumpVel: 0,
    slideTimer: 0,
    score: 0,
    coins: 0,
    speed: 18,
    started: false,
    paused: false,
    alive: true,
    spawnTimer: 0,
  });

  const callbacksRef = useRef({
    onScoreChange,
    onLevelProgress,
    onGameOver,
    soundEnabled,
  });
  callbacksRef.current = { onScoreChange, onLevelProgress, onGameOver, soundEnabled };

  useEffect(() => {
    stateRef.current.paused = isPaused;
  }, [isPaused]);

  const triggerLane = useCallback((dir: -1 | 1) => {
    const st = stateRef.current;
    if (!st.started || st.paused || !st.alive) return;
    const next = Math.max(0, Math.min(2, st.lane + dir));
    if (next !== st.lane) {
      st.lane = next;
      soundEngine.click(callbacksRef.current.soundEnabled);
    }
  }, []);

  const triggerJump = useCallback(() => {
    const st = stateRef.current;
    if (!st.started || st.paused || !st.alive) return;
    if (st.jumpY <= 0.02) {
      st.jumpVel = 11.5;
      st.slideTimer = 0;
      soundEngine.jump(callbacksRef.current.soundEnabled);
    }
  }, []);

  const triggerSlide = useCallback(() => {
    const st = stateRef.current;
    if (!st.started || st.paused || !st.alive) return;
    st.slideTimer = 0.6;
    if (st.jumpY > 0) st.jumpVel = -14;
    soundEngine.click(callbacksRef.current.soundEnabled);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') triggerLane(-1);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') triggerLane(1);
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.code === 'Space') {
        e.preventDefault();
        if (!stateRef.current.started) {
          stateRef.current.started = true;
          setStarted(true);
        } else {
          triggerJump();
        }
      }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') triggerSlide();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerJump, triggerLane, triggerSlide]);

  useEffect(() => {
    stateRef.current = {
      lane: 1,
      visualX: 0,
      jumpY: 0,
      jumpVel: 0,
      slideTimer: 0,
      score: 0,
      coins: 0,
      speed: 18,
      started: false,
      paused: isPaused,
      alive: true,
      spawnTimer: 0,
    };
    setStarted(false);
    setCoins(0);
    setScoreDisplay(0);
    callbacksRef.current.onScoreChange(0);
    callbacksRef.current.onLevelProgress(1, 0);
  }, [resetSignal, isPaused]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createPrimeRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc5d6db);
    scene.fog = new THREE.Fog(0xc5d6db, 20, 72);

    const envTex = attachStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      64,
      (container.clientWidth || 360) / (container.clientHeight || 480),
      0.1,
      140
    );
    camera.position.set(0, 4.3, 6.8);
    camera.lookAt(0, 1.4, -10);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x65a30d, 0.9);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.4);
    sun.position.set(-10, 20, 12);
    sun.castShadow = !isSoftwareGl;
    scene.add(sun);

    // Suspended Ancient Stone Skyway Segments
    const stoneSegments: THREE.Group[] = [];
    const tileMat = new THREE.MeshStandardMaterial({ color: 0xb59b6d, roughness: 0.85 });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.9 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.88 });

    for (let z = 6; z > -82; z -= 4) {
      const seg = new THREE.Group();
      seg.position.z = z;

      const slab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.6, 3.85), tileMat);
      slab.position.y = -0.3;
      slab.receiveShadow = true;
      seg.add(slab);

      const mossLeft = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 3.85), mossMat);
      mossLeft.position.set(-2.35, 0.02, 0);
      const mossRight = mossLeft.clone();
      mossRight.position.x = 2.35;
      seg.add(mossLeft, mossRight);

      // Ornate stone side parapet blocks
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 3.2), wallMat);
      pL.position.set(-2.85, 0.35, 0);
      const pR = pL.clone();
      pR.position.x = 2.85;
      seg.add(pL, pR);

      scene.add(seg);
      stoneSegments.push(seg);
    }

    const explorer = buildExplorerCharacter();
    scene.add(explorer.root);

    // Golden Idol centerpiece shown before pressing Play
    const idol = buildGoldenIdol();
    idol.position.set(0, 0.4, -3.5);
    scene.add(idol);

    const activeItems: TempleObstacle[] = [];
    const wallBlockMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
    const coinGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.1, 14);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.85,
      roughness: 0.2,
    });

    if (!isSoftwareGl) renderer.compile(scene, camera);

    let handleId = 0;
    let isTimeoutHandle = false;
    let disposed = false;
    const clock = new THREE.Clock();

    const spawnObstacle = () => {
      const lane = Math.floor(Math.random() * 3);
      const isArch = Math.random() > 0.5;
      const g = new THREE.Group();

      if (isArch) {
        // Low lintel arch: slide under!
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 0.5), wallBlockMat);
        p1.position.set(-0.75, 1.1, 0);
        const p2 = p1.clone();
        p2.position.x = 0.75;
        const lintel = new THREE.Mesh(
          new THREE.BoxGeometry(1.9, 1.0, 0.55),
          new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.85 })
        );
        lintel.position.y = 1.75;
        g.add(p1, p2, lintel);
        g.position.set(LANE_X[lane], 0, -70);
        scene.add(g);
        activeItems.push({ mesh: g, lane, z: -70, kind: 'arch' });
      } else {
        // Stone wall block: jump or switch lane!
        const block = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.0, 0.65), wallBlockMat);
        block.position.y = 0.5;
        g.add(block);
        g.position.set(LANE_X[lane], 0, -70);
        scene.add(g);
        activeItems.push({ mesh: g, lane, z: -70, kind: 'wall' });
      }

      const coinLane = (lane + 1) % 3;
      for (let i = 0; i < 3; i++) {
        const cg = new THREE.Group();
        const coin = new THREE.Mesh(coinGeo, coinMat);
        coin.rotation.x = Math.PI / 2;
        coin.position.y = 0.85;
        cg.add(coin);
        const cz = -66 - i * 3;
        cg.position.set(LANE_X[coinLane], 0, cz);
        scene.add(cg);
        activeItems.push({ mesh: cg, lane: coinLane, z: cz, kind: 'coin' });
      }
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      idol.visible = !st.started;
      if (!st.started) {
        idol.rotation.y = elapsed * 1.4;
        idol.position.y = 0.4 + Math.sin(elapsed * 2.5) * 0.14;
      }

      if (st.started && !st.paused && st.alive) {
        const dz = st.speed * dt;
        st.speed = Math.min(28, st.speed + dt * 0.25);

        const targetX = LANE_X[st.lane];
        st.visualX = THREE.MathUtils.damp(st.visualX, targetX, 14, dt);
        explorer.root.position.x = st.visualX;
        explorer.root.rotation.z = (st.visualX - targetX) * 0.15;

        if (st.jumpY > 0 || st.jumpVel !== 0) {
          st.jumpY += st.jumpVel * dt;
          st.jumpVel -= 32 * dt;
          if (st.jumpY <= 0) {
            st.jumpY = 0;
            st.jumpVel = 0;
          }
        }
        if (st.slideTimer > 0) st.slideTimer = Math.max(0, st.slideTimer - dt);
        explorer.root.position.y = st.jumpY;
        explorer.root.scale.y = st.slideTimer > 0 ? 0.55 : 1;

        const swing = Math.sin(elapsed * 16) * 0.75;
        explorer.leftLeg.rotation.x = swing;
        explorer.rightLeg.rotation.x = -swing;
        explorer.leftArm.rotation.x = -swing * 0.8;
        explorer.rightArm.rotation.x = swing * 0.8;

        stoneSegments.forEach((seg) => {
          seg.position.z += dz;
          if (seg.position.z > 8) seg.position.z -= 88;
        });

        st.spawnTimer += dt;
        if (st.spawnTimer >= 0.95) {
          st.spawnTimer = 0;
          spawnObstacle();
        }

        for (let i = activeItems.length - 1; i >= 0; i--) {
          const item = activeItems[i];
          item.z += dz;
          item.mesh.position.z = item.z;
          if (item.kind === 'coin') item.mesh.rotation.y += dt * 4.5;

          const sameLane = Math.abs(LANE_X[item.lane] - st.visualX) < 0.95;
          const zOverlap = Math.abs(item.z) < 0.75;

          if (sameLane && zOverlap && !item.collected) {
            if (item.kind === 'coin') {
              item.collected = true;
              item.mesh.visible = false;
              st.coins += 1;
              st.score += 30;
              setCoins(st.coins);
              soundEngine.score(callbacksRef.current.soundEnabled);
            } else if (item.kind === 'wall' && st.jumpY > 0.95) {
              // Cleared wall!
            } else if (item.kind === 'arch' && st.slideTimer > 0) {
              // Slid under arch!
            } else {
              st.alive = false;
              soundEngine.gameOver(callbacksRef.current.soundEnabled);
              callbacksRef.current.onGameOver(Math.floor(st.score));
            }
          }

          if (item.z > 10) {
            scene.remove(item.mesh);
            activeItems.splice(i, 1);
          }
        }

        st.score += dt * 24;
        const rounded = Math.floor(st.score);
        setScoreDisplay(rounded);
        callbacksRef.current.onScoreChange(rounded);
        const lv = Math.floor(rounded / 400) + 1;
        callbacksRef.current.onLevelProgress(lv, Math.min(100, Math.round(((rounded % 400) / 400) * 100)));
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
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 480;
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
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [resetSignal]);

  const handleStart = () => {
    stateRef.current.started = true;
    setStarted(true);
    soundEngine.click(soundEnabled);
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md mx-auto select-none">
      <div className="relative w-full aspect-[3/4] max-h-[470px] rounded-3xl overflow-hidden border border-amber-500/30 shadow-[0_18px_50px_rgba(0,0,0,0.65)] bg-[#1f2920]">
        <div ref={mountRef} className="w-full h-full" />

        {/* Stone Temple HUD */}
        <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#27221B]/90 border border-amber-500/40 text-[11px] font-bold text-emerald-400 pointer-events-none">
          IDOL ACTIVE
        </div>

        <div className="absolute top-3 right-3 flex items-center gap-2 pointer-events-none">
          <span className="px-2.5 py-1 rounded-lg bg-[#27221B]/90 border border-amber-500/40 font-mono tabular-nums font-bold text-xs text-yellow-300">
            {coins} Gold
          </span>
          <span className="px-3 py-1 rounded-lg bg-[#27221B]/90 border border-amber-500/40 font-mono tabular-nums font-bold text-sm text-white">
            {scoreDisplay}
          </span>
        </div>

        {/* Title Overlay ("TAKE THE IDOL IF YOU DARE!" inspired by Screenshot 8) */}
        {!started && (
          <div className="absolute inset-0 bg-[#0B0D12]/40 flex flex-col items-center justify-end p-6 text-center">
            <div className="mb-4 space-y-1">
              <p className="font-display font-extrabold text-sm tracking-wider uppercase text-amber-300 drop-shadow">
                TAKE THE IDOL IF YOU DARE!
              </p>
              <h2 className="font-display font-extrabold text-3xl text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]">
                TEMPLE RUN 2
              </h2>
            </div>

            <button
              type="button"
              onClick={handleStart}
              className="w-full max-w-[210px] min-h-[48px] rounded-2xl bg-[#38BDF8] hover:bg-[#60CFFF] text-[#0B0D12] font-display font-extrabold text-base tracking-wide shadow-xl cursor-pointer transition-transform active:scale-95"
            >
              PLAY
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2 w-full">
        <button
          type="button"
          onClick={() => triggerLane(-1)}
          aria-label="Move left"
          className="min-h-[44px] rounded-xl bg-[#171A22] hover:bg-[#222633] border border-white/15 text-xs font-semibold text-white flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={triggerJump}
          aria-label="Jump"
          className="min-h-[44px] rounded-xl bg-[#FF781F] hover:bg-[#FF8C3F] text-xs font-bold text-[#0B0D12] flex items-center justify-center gap-1 cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
          <span>Jump</span>
        </button>
        <button
          type="button"
          onClick={triggerSlide}
          aria-label="Slide"
          className="min-h-[44px] rounded-xl bg-[#171A22] hover:bg-[#222633] border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1 cursor-pointer"
        >
          <ArrowDown className="w-4 h-4" />
          <span>Slide</span>
        </button>
        <button
          type="button"
          onClick={() => triggerLane(1)}
          aria-label="Move right"
          className="min-h-[44px] rounded-xl bg-[#171A22] hover:bg-[#222633] border border-white/15 text-xs font-semibold text-white flex items-center justify-center cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
