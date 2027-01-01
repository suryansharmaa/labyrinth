import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Architectural 3D Obsidian Labyrinth Field (Three.js)
 * Full-viewport instanced grid of matte obsidian monoliths topped with
 * brushed titanium cap plates. Studio three-point lighting echoes the
 * Labyrinth palette (cool slate-indigo key, whisper of signal-rose rim,
 * and acid-lime cursor specular) without overpowering the foreground.
 */
export default function LabyrinthCanvas({ intensity = "full" }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSubtle = intensity === "subtle";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09090b);
    scene.fog = new THREE.FogExp2(0x09090b, isSubtle ? 0.044 : 0.028);

    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 11.2, 13.8);
    camera.lookAt(0, -0.8, -1.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isSubtle ? 0.88 : 1.18;
    container.appendChild(renderer.domElement);

    // Three-point studio lighting anchored to the Labyrinth palette
    const hemiLight = new THREE.HemisphereLight(
      0x4a4d68,
      0x09090b,
      isSubtle ? 0.9 : 1.35
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      0xe6ecfa,
      isSubtle ? 1.2 : 2.1
    );
    keyLight.position.set(-12, 20, -6);
    scene.add(keyLight);

    // Cool glacier-indigo right rim
    const rimLight = new THREE.DirectionalLight(
      0x60a5fa,
      isSubtle ? 0.55 : 1.15
    );
    rimLight.position.set(14, 11, 9);
    scene.add(rimLight);

    // Subtle signal-rose back rim (echoes favicon center dot)
    const roseRim = new THREE.DirectionalLight(
      0xff3d8b,
      isSubtle ? 0.22 : 0.52
    );
    roseRim.position.set(-10, 7, -15);
    scene.add(roseRim);

    // Cursor-tracking soft acid-lime specular key light
    const cursorLight = new THREE.PointLight(
      0xd4ff00,
      isSubtle ? 5 : 13,
      16,
      1.6
    );
    cursorLight.position.set(0, 3.6, 1.5);
    scene.add(cursorLight);

    // Full-viewport 24x24 architectural labyrinth monolith grid
    const GRID = 24;
    const SPACING = 1.42;
    const COUNT = GRID * GRID;
    const PILLAR_HEIGHT = 3.8;

    const pillarGeo = new THREE.BoxGeometry(1.12, PILLAR_HEIGHT, 1.12);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x171822,
      roughness: 0.38,
      metalness: 0.44,
    });
    const pillarMesh = new THREE.InstancedMesh(pillarGeo, pillarMat, COUNT);
    scene.add(pillarMesh);

    // Thin brushed titanium cap plates on top of each monolith
    const capGeo = new THREE.BoxGeometry(1.08, 0.045, 1.08);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.64,
    });
    const capMesh = new THREE.InstancedMesh(capGeo, capMat, COUNT);
    scene.add(capMesh);

    const dummy = new THREE.Object3D();
    const capDummy = new THREE.Object3D();
    const baseCapColor = new THREE.Color(0x272938);
    const ridgeCapColor = new THREE.Color(0x4c526e);
    const limeCapColor = new THREE.Color(0xd4ff00);
    const roseCapColor = new THREE.Color(0xff4d94);
    const iceCapColor = new THREE.Color(0x7dd3fc);
    const tempColor = new THREE.Color();

    const cells = [];
    const half = (GRID - 1) * 0.5;

    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const x = (c - half) * SPACING;
        const z = (r - half) * SPACING;
        const isWall =
          (r % 3 === 0 && c % 2 === 0) || (c % 4 === 0 && r % 2 === 1)
            ? 0.52
            : 0;
        const seed =
          Math.sin(r * 1.45 + c * 0.85) * Math.cos(c * 1.15 - r * 0.65);
        cells.push({ x, z, r, c, dist: Math.hypot(x, z), isWall, seed });
      }
    }

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e) => {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let rafId;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      mouse.x += (mouse.tx - mouse.x) * 0.045;
      mouse.y += (mouse.ty - mouse.y) * 0.045;

      const lx = mouse.x * 9.5;
      const lz = mouse.y * 6.5 - 1.0;
      cursorLight.position.x = lx;
      cursorLight.position.z = lz;

      const pulseRadius = ((t * 2.4) % 24) - 2;

      for (let i = 0; i < COUNT; i++) {
        const cell = cells[i];

        const wave =
          Math.sin(cell.dist * 0.36 - t * 0.72) * 0.58 +
          Math.cos(cell.x * 0.28 + cell.z * 0.22 + t * 0.42) * 0.32 +
          cell.seed * 0.38 +
          cell.isWall;

        const dCursor = Math.hypot(cell.x - lx, cell.z - lz);
        const cursorLift = Math.max(0, 1 - dCursor / 5.5) * 0.85;

        const dPulse = Math.abs(cell.dist - pulseRadius);
        const pulseGlow = Math.max(0, 1 - dPulse / 2.2);

        const yPos = -2.2 + wave + cursorLift + pulseGlow * 0.22;

        dummy.position.set(cell.x, yPos, cell.z);
        dummy.updateMatrix();
        pillarMesh.setMatrixAt(i, dummy.matrix);

        capDummy.position.set(
          cell.x,
          yPos + PILLAR_HEIGHT * 0.5 + 0.025,
          cell.z
        );
        capDummy.updateMatrix();
        capMesh.setMatrixAt(i, capDummy.matrix);

        const heightNorm = THREE.MathUtils.clamp((wave + 1.1) / 2.5, 0, 1);
        tempColor.copy(baseCapColor).lerp(ridgeCapColor, heightNorm * 0.74);

        // Subtle pulse shifts between glacier ice (right) and signal rose (left)
        if (pulseGlow > 0.01) {
          const pulseTarget = cell.x >= 0 ? iceCapColor : roseCapColor;
          tempColor.lerp(pulseTarget, pulseGlow * (isSubtle ? 0.14 : 0.3));
        }

        // Tactile acid-lime highlight directly under cursor
        if (cursorLift > 0.02) {
          tempColor.lerp(limeCapColor, Math.min(0.75, cursorLift * 0.72));
        }

        capMesh.setColorAt(i, tempColor);
      }

      pillarMesh.instanceMatrix.needsUpdate = true;
      capMesh.instanceMatrix.needsUpdate = true;
      if (capMesh.instanceColor) capMesh.instanceColor.needsUpdate = true;

      camera.position.x = mouse.x * 1.45;
      camera.position.y = 11.2 - mouse.y * 0.65;
      camera.lookAt(0, -0.8, -1.2);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      pillarGeo.dispose();
      pillarMat.dispose();
      capGeo.dispose();
      capMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [intensity]);

  return (
    <>
      <div
        ref={containerRef}
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 52% 48% at 50% 47%, rgba(9, 9, 11, 0.54) 0%, rgba(9, 9, 11, 0.16) 65%, rgba(9, 9, 11, 0.5) 100%)",
        }}
      />
    </>
  );
}
