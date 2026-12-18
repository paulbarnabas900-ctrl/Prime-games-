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

const LANE_X = [-2.4, 0, 2.4];

interface TrackObstacle {
  mesh: THREE.Group;
  lane: number;
  z: number;
  kind: 'train' | 'barrier' | 'coin';
  collected?: boolean;
}

function buildJakeCharacter() {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4b68c, roughness: 0.65 });
  const hoodieMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.6 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.75 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55 });

  // Torso (Hoodie + Denim Vest)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.85, 0.42), hoodieMat);
  torso.position.y = 1.25;
  torso.castShadow = true;
  root.add(torso);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.78, 0.45), vestMat);
  vest.position.y = 1.25;
  root.add(vest);

  // Backpack
  const pack = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.58, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  pack.position.set(0, 1.28, 0.28);
  root.add(pack);

  // Head + Cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), skinMat);
  head.position.y = 1.95;
  head.castShadow = true;
  root.add(head);

  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
  capDome.position.y = 1.99;
  root.add(capDome);

  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.28), hoodieMat);
  capBrim.position.set(0, 2.02, -0.24);
  root.add(capBrim);

  // Limbs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.18, 0.82, 0);
  const lPant = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.65, 0.24), jeansMat);
  lPant.position.y = -0.32;
  const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.38), shoeMat);
  lShoe.position.set(0, -0.72, -0.05);
  leftLeg.add(lPant, lShoe);
  root.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.18, 0.82, 0);
  const rPant = lPant.clone();
  const rShoe = lShoe.clone();
  rightLeg.add(rPant, rShoe);
  root.add(rightLeg);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.18), hoodieMat);
  leftArm.position.set(-0.46, 1.25, 0);
  root.add(leftArm);

  const rightArm = leftArm.clone();
  rightArm.position.set(0.46, 1.25, 0);
  root.add(rightArm);

  return { root, leftLeg, rightLeg, leftArm, rightArm };
}

function buildInspectorAndDog() {
  const chaser = new THREE.Group();

  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8a87c, roughness: 0.65 });

  // Bulky Inspector
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.56), shirtMat);
  body.position.y = 1.25;
  chaser.add(body);

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.44), pantsMat);
  legs.position.y = 0.42;
  chaser.add(legs);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), skinMat);
  head.position.y = 1.98;
  chaser.add(head);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.32, 0.16, 14),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  cap.position.y = 2.22;
  chaser.add(cap);

  // White Dog with Red Collar beside Inspector
  const dog = new THREE.Group();
  dog.position.set(1.05, 0, -0.2);
  const dogMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
  const dogBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.65), dogMat);
  dogBody.position.y = 0.38;
  const dogHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.3), dogMat);
  dogHead.position.set(0, 0.62, -0.28);
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.04, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0xef4444 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.5, -0.18);
  dog.add(dogBody, dogHead, collar);
  chaser.add(dog);

  return chaser;
}

function buildTrainMesh(variant: 'pink' | 'blue'): THREE.Group {
  const train = new THREE.Group();
  const bodyColor = variant === 'pink' ? 0xd946ef : 0x2563eb;
  const stripeColor = variant === 'pink' ? 0xfce7f3 : 0xdc2626;

  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 2.2, 7.2),
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.25 })
  );
  hull.position.y = 1.25;
  hull.castShadow = true;
  train.add(hull);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.22, 7.0),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.3 })
  );
  roof.position.y = 2.42;
  train.add(roof);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.94, 0.36, 7.22),
    new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.4 })
  );
  stripe.position.y = 0.85;
  train.add(stripe);

  const winMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.6 });
  const wLeft = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.72, 0.1), winMat);
  wLeft.position.set(-0.46, 1.58, 3.6);
  const wRight = wLeft.clone();
  wRight.position.x = 0.46;
  train.add(wLeft, wRight);

  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.8,
  });
  const hl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), lightMat);
  hl1.rotation.x = Math.PI / 2;
  hl1.position.set(-0.56, 0.55, 3.62);
  const hl2 = hl1.clone();
  hl2.position.x = 0.56;
  train.add(hl1, hl2);

  return train;
}

function buildBarrierMesh(): THREE.Group {
  const bar = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.4 });
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), postMat);
  leftPost.position.set(-0.85, 0.5, 0);
  const rightPost = leftPost.clone();
  rightPost.position.x = 0.85;
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.95, 0.45, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })
  );
  board.position.y = 0.82;
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.2, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
  );
  stripe.position.y = 0.82;
  bar.add(leftPost, rightPost, board, stripe);
  return bar;
}

export const SubwaySurfersBali3D: React.FC<GameProps> = ({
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
    duckTimer: 0,
    score: 0,
    coins: 0,
    speed: 17,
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
      st.jumpVel = 11.2;
      st.duckTimer = 0;
      soundEngine.jump(callbacksRef.current.soundEnabled);
    }
  }, []);

  const triggerRoll = useCallback(() => {
    const st = stateRef.current;
    if (!st.started || st.paused || !st.alive) return;
    st.duckTimer = 0.55;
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
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') triggerRoll();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerJump, triggerLane, triggerRoll]);

  // Reset on restart signal
  useEffect(() => {
    stateRef.current = {
      lane: 1,
      visualX: 0,
      jumpY: 0,
      jumpVel: 0,
      duckTimer: 0,
      score: 0,
      coins: 0,
      speed: 17,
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

  // Mount Three.js Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createPrimeRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7b98e);
    scene.fog = new THREE.Fog(0xf7b98e, 28, 78);

    const envTex = attachStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || 360) / (container.clientHeight || 480),
      0.1,
      140
    );
    camera.position.set(0, 4.4, 7.8);
    camera.lookAt(0, 1.5, -10);

    // Warm Bali Sun + Cool Sky Fill
    const hemi = new THREE.HemisphereLight(0x87ceeb, 0xd99b66, 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1d6, 1.45);
    sun.position.set(12, 22, 14);
    sun.castShadow = !isSoftwareGl;
    scene.add(sun);

    // Sand & Track Bed Ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 160),
      new THREE.MeshStandardMaterial({ color: 0xc2935b, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = -55;
    ground.receiveShadow = true;
    scene.add(ground);

    // Coastal Turquoise Ocean Strip Left
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 160),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35, metalness: 0.1 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(-24, -0.05, -55);
    scene.add(ocean);

    // 3 Pairs of Steel Rails
    const railMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.28 });
    LANE_X.forEach((lx) => {
      [-0.65, 0.65].forEach((offset) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 140), railMat);
        rail.position.set(lx + offset, 0.06, -50);
        scene.add(rail);
      });
    });

    // Scrolling Wooden Sleepers & Overhead Bali Catenary Arches + Palm Trees
    const sleepers: THREE.Mesh[] = [];
    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
    const sleeperGeo = new THREE.BoxGeometry(1.7, 0.07, 0.34);
    for (let z = 6; z > -86; z -= 1.8) {
      LANE_X.forEach((lx) => {
        const s = new THREE.Mesh(sleeperGeo, sleeperMat);
        s.position.set(lx, 0.02, z);
        scene.add(s);
        sleepers.push(s);
      });
    }

    const propsGroup: THREE.Group[] = [];
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.8 });

    for (let z = 4; z > -84; z -= 14) {
      const propCluster = new THREE.Group();
      propCluster.position.z = z;

      // Overhead pole arch
      const leftPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 5.2, 8), poleMat);
      leftPole.position.set(-4.3, 2.6, 0);
      const rightPole = leftPole.clone();
      rightPole.position.x = 4.3;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.18, 0.22), poleMat);
      beam.position.set(0, 5.1, 0);
      propCluster.add(leftPole, rightPole, beam);

      // Bali Palm Trees on both sides
      [-6.2, 6.4].forEach((px) => {
        const palm = new THREE.Group();
        palm.position.set(px, 0, -2);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 5.6, 8), trunkMat);
        trunk.position.y = 2.8;
        palm.add(trunk);
        for (let a = 0; a < 5; a++) {
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.4, 5), leafMat);
          frond.position.y = 5.5;
          frond.rotation.z = Math.PI / 2.6;
          frond.rotation.y = (a * Math.PI * 2) / 5;
          palm.add(frond);
        }
        propCluster.add(palm);
      });

      scene.add(propCluster);
      propsGroup.push(propCluster);
    }

    // Jake + Inspector/Dog
    const jake = buildJakeCharacter();
    scene.add(jake.root);

    const chaser = buildInspectorAndDog();
    chaser.position.set(0, 0, 2.6);
    scene.add(chaser);

    const activeItems: TrackObstacle[] = [];
    const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.75,
      roughness: 0.22,
      emissive: 0xca8a04,
      emissiveIntensity: 0.35,
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let handleId = 0;
    let isTimeoutHandle = false;
    let disposed = false;
    const clock = new THREE.Clock();

    const spawnRow = () => {
      const hazardLane = Math.floor(Math.random() * 3);
      const isTrain = Math.random() > 0.38;
      const mesh = isTrain
        ? buildTrainMesh(Math.random() > 0.5 ? 'pink' : 'blue')
        : buildBarrierMesh();
      mesh.position.set(LANE_X[hazardLane], 0, -76);
      scene.add(mesh);
      activeItems.push({
        mesh,
        lane: hazardLane,
        z: -76,
        kind: isTrain ? 'train' : 'barrier',
      });

      const coinLane = (hazardLane + 1 + Math.floor(Math.random() * 2)) % 3;
      for (let i = 0; i < 3; i++) {
        const cGroup = new THREE.Group();
        const coin = new THREE.Mesh(coinGeo, coinMat);
        coin.rotation.x = Math.PI / 2;
        coin.position.y = 0.85;
        cGroup.add(coin);
        const cz = -72 - i * 3.2;
        cGroup.position.set(LANE_X[coinLane], 0, cz);
        scene.add(cGroup);
        activeItems.push({ mesh: cGroup, lane: coinLane, z: cz, kind: 'coin' });
      }
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      if (st.started && !st.paused && st.alive) {
        const dz = st.speed * dt;
        st.speed = Math.min(28, st.speed + dt * 0.22);

        // Smooth lane glide
        const targetX = LANE_X[st.lane];
        st.visualX = THREE.MathUtils.damp(st.visualX, targetX, 14, dt);
        jake.root.position.x = st.visualX;
        jake.root.rotation.z = (st.visualX - targetX) * 0.14;

        // Jump & Duck physics
        if (st.jumpY > 0 || st.jumpVel !== 0) {
          st.jumpY += st.jumpVel * dt;
          st.jumpVel -= 32 * dt;
          if (st.jumpY <= 0) {
            st.jumpY = 0;
            st.jumpVel = 0;
          }
        }
        if (st.duckTimer > 0) {
          st.duckTimer = Math.max(0, st.duckTimer - dt);
        }
        jake.root.position.y = st.jumpY;
        jake.root.scale.y = st.duckTimer > 0 ? 0.56 : 1;

        // Running stride animation
        const swing = Math.sin(elapsed * 16) * 0.7;
        jake.leftLeg.rotation.x = swing;
        jake.rightLeg.rotation.x = -swing;
        jake.leftArm.rotation.x = -swing * 0.8;
        jake.rightArm.rotation.x = swing * 0.8;

        // Chaser pursues slightly behind
        chaser.position.x = THREE.MathUtils.damp(chaser.position.x, st.visualX, 5, dt);
        chaser.position.z = THREE.MathUtils.damp(chaser.position.z, 3.6 + Math.min(3.5, st.score / 250), 2, dt);

        // Scroll sleepers & bali scenery
        sleepers.forEach((s) => {
          s.position.z += dz;
          if (s.position.z > 8) s.position.z -= 90;
        });
        propsGroup.forEach((p) => {
          p.position.z += dz;
          if (p.position.z > 10) p.position.z -= 84;
        });

        // Spawn obstacles
        st.spawnTimer += dt;
        if (st.spawnTimer >= 1.05) {
          st.spawnTimer = 0;
          spawnRow();
        }

        // Update active items & check collisions
        for (let i = activeItems.length - 1; i >= 0; i--) {
          const item = activeItems[i];
          item.z += dz * (item.kind === 'train' ? 1.25 : 1);
          item.mesh.position.z = item.z;
          if (item.kind === 'coin') {
            item.mesh.rotation.y += dt * 4.5;
          }

          const sameLane = Math.abs(LANE_X[item.lane] - st.visualX) < 1.1;
          const zOverlap = item.kind === 'train' ? Math.abs(item.z) < 3.6 : Math.abs(item.z) < 0.9;

          if (sameLane && zOverlap && !item.collected) {
            if (item.kind === 'coin') {
              item.collected = true;
              item.mesh.visible = false;
              st.coins += 1;
              st.score += 25;
              setCoins(st.coins);
              soundEngine.score(callbacksRef.current.soundEnabled);
            } else if (item.kind === 'barrier' && st.jumpY > 0.95) {
              // Cleared barrier!
            } else {
              st.alive = false;
              soundEngine.gameOver(callbacksRef.current.soundEnabled);
              callbacksRef.current.onGameOver(Math.floor(st.score));
            }
          }

          if (item.z > 12) {
            scene.remove(item.mesh);
            activeItems.splice(i, 1);
          }
        }

        // Distance score
        st.score += dt * 22;
        const rounded = Math.floor(st.score);
        setScoreDisplay(rounded);
        callbacksRef.current.onScoreChange(rounded);
        const lv = Math.floor(rounded / 400) + 1;
        callbacksRef.current.onLevelProgress(lv, Math.min(100, Math.round(((rounded % 400) / 400) * 100)));
      } else if (!st.started) {
        // Idle title showcase camera sway
        jake.root.rotation.y = Math.sin(elapsed * 1.4) * 0.25;
      } else {
        jake.root.rotation.y = 0;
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
      {/* 3D Viewport Container */}
      <div className="relative w-full aspect-[3/4] max-h-[470px] rounded-3xl overflow-hidden border border-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.65)] bg-[#142030]">
        <div ref={mountRef} className="w-full h-full" />

        {/* Solid/RGBA HUD (no backdrop-blur over WebGL) */}
        <div className="absolute top-3 right-3 flex items-center gap-2 pointer-events-none">
          <span className="px-2.5 py-1 rounded-lg bg-[#0B0D12]/80 border border-yellow-400/40 font-display font-bold text-xs text-yellow-300">
            x1
          </span>
          <span className="px-3 py-1 rounded-lg bg-[#0B0D12]/80 border border-white/15 font-mono tabular-nums font-bold text-sm text-white">
            {String(scoreDisplay).padStart(6, '0')}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#0B0D12]/80 border border-yellow-400/40 font-mono tabular-nums font-bold text-xs text-yellow-300">
            {coins} Coins
          </span>
        </div>

        {/* Title Overlay ("PRESS TO PLAY" inspired by Screenshot 5) */}
        {!started && (
          <div className="absolute inset-0 bg-[#0B0D12]/45 flex flex-col items-center justify-end p-6 text-center">
            <div className="mb-4 space-y-1">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-yellow-300 drop-shadow">
                World Tour · Bali
              </p>
              <h2 className="font-display font-extrabold text-3xl text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]">
                SUBWAY SURFERS
              </h2>
            </div>

            <button
              type="button"
              onClick={handleStart}
              className="w-full max-w-[230px] min-h-[48px] rounded-2xl bg-[#FF781F] hover:bg-[#FF8C3F] text-[#0B0D12] font-display font-extrabold text-base tracking-wide shadow-xl cursor-pointer transition-transform active:scale-95"
            >
              PRESS TO PLAY
            </button>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-4 gap-2 w-full">
        <button
          type="button"
          onClick={() => triggerLane(-1)}
          aria-label="Move left track"
          className="min-h-[44px] rounded-xl bg-[#171A22] hover:bg-[#222633] border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1 cursor-pointer"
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
          onClick={triggerRoll}
          aria-label="Roll"
          className="min-h-[44px] rounded-xl bg-[#171A22] hover:bg-[#222633] border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1 cursor-pointer"
        >
          <ArrowDown className="w-4 h-4" />
          <span>Roll</span>
        </button>
        <button
          type="button"
          onClick={() => triggerLane(1)}
          aria-label="Move right track"
          className="min-h-[44px] rounded-xl bg-[#171A22] hover:bg-[#222633] border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
