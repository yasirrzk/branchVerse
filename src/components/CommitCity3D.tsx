import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { MonthlyPoint } from '../types/story';

interface CommitCity3DProps {
  monthly: MonthlyPoint[];
}

const COMIC_PALETTE = [
  0xe63946, // retro red
  0xffbe0b, // mustard yellow
  0x00b4d8, // comic cyan
  0x2ec4b6, // retro teal
  0xff6b6b, // coral
  0x4ea8de, // sky blue
];

function createToonGradientTexture(): THREE.DataTexture {
  const data = new Uint8Array([
    85, 85, 85, 255,
    175, 175, 175, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function CommitCity3D({ monthly }: CommitCity3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState<MonthlyPoint | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 290;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf6eedc);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 7.2, 13.5);
    camera.lookAt(0, 1.5, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Comic cel-shading lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xfff5d6, 1.25);
    sun.position.set(8, 14, 10);
    scene.add(sun);

    const gradientMap = createToonGradientTexture();

    // City pivot group (for drag-rotation + gentle idle sway)
    const cityGroup = new THREE.Group();
    scene.add(cityGroup);

    // Comic baseplate
    const baseGeo = new THREE.BoxGeometry(14.5, 0.45, 5.2);
    const baseMat = new THREE.MeshToonMaterial({ color: 0x1d1d1d, gradientMap });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.25;
    cityGroup.add(baseMesh);

    const baseEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(baseGeo),
      new THREE.LineBasicMaterial({ color: 0xffbe0b })
    );
    baseMesh.add(baseEdges);

    // Retro road stripe
    const stripeGeo = new THREE.BoxGeometry(13.6, 0.04, 0.16);
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffbe0b });
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.set(0, 0, 1.7);
    cityGroup.add(stripe);

    const maxCommits = Math.max(...monthly.map((m) => m.commits), 1);
    const buildingMeshes: Array<{
      mesh: THREE.Mesh;
      targetScaleY: number;
      month: MonthlyPoint;
      baseColor: number;
    }> = [];

    const spacing = 1.08;
    const startX = -((monthly.length - 1) * spacing) / 2;

    monthly.forEach((point, idx) => {
      const normalized = point.commits / maxCommits;
      const targetHeight = Math.max(0.45, normalized * 5.2 + 0.35);
      const color = COMIC_PALETTE[idx % COMIC_PALETTE.length];

      const geo = new THREE.BoxGeometry(0.76, 1, 1.15);
      // Shift pivot to bottom so scale.y grows upward
      geo.translate(0, 0.5, 0);

      const mat = new THREE.MeshToonMaterial({ color, gradientMap });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(startX + idx * spacing, 0, -0.25 + (idx % 2 === 0 ? -0.15 : 0.25));
      mesh.scale.y = 0.01;
      mesh.userData = { month: point, index: idx };

      // Bold comic ink outline
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: 0x111111, linewidth: 2 })
      );
      mesh.add(edges);

      // Tiny retro rooftop antenna for top months
      if (normalized > 0.72) {
        const spireGeo = new THREE.ConeGeometry(0.16, 0.45, 4);
        const spireMat = new THREE.MeshToonMaterial({ color: 0x111111, gradientMap });
        const spire = new THREE.Mesh(spireGeo, spireMat);
        spire.position.set(0, 1.22, 0);
        mesh.add(spire);
      }

      cityGroup.add(mesh);
      buildingMeshes.push({ mesh, targetScaleY: targetHeight, month: point, baseColor: color });
    });

    // Floating cel-shaded comic clouds
    const cloudMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap });
    const cloudPositions: Array<[number, number, number]> = [
      [-5.4, 5.4, -2.5],
      [4.8, 5.9, -3.0],
      [0.4, 6.2, -3.6],
    ];
    const clouds: THREE.Group[] = [];
    for (const [cx, cy, cz] of cloudPositions) {
      const cg = new THREE.Group();
      const parts: Array<[number, number, number, number]> = [
        [0, 0, 0, 0.55],
        [0.45, -0.08, 0, 0.42],
        [-0.45, -0.1, 0, 0.4],
      ];
      for (const [px, py, pz, r] of parts) {
        const sGeo = new THREE.IcosahedronGeometry(r, 1);
        const sMesh = new THREE.Mesh(sGeo, cloudMat);
        sMesh.position.set(px, py, pz);
        const sEdge = new THREE.LineSegments(
          new THREE.EdgesGeometry(sGeo, 25),
          new THREE.LineBasicMaterial({ color: 0x111111 })
        );
        sMesh.add(sEdge);
        cg.add(sMesh);
      }
      cg.position.set(cx, cy, cz);
      cityGroup.add(cg);
      clouds.push(cg);
    }

    // Pointer drag orbit + raycast hover
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let rotY = -0.22;
    let rotX = 0.08;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-10, -10);

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        rotY += dx * 0.01;
        rotX = Math.max(-0.35, Math.min(0.45, rotX + dy * 0.008));
        prevX = e.clientX;
        prevY = e.clientY;
      }
    };
    const onPointerLeave = () => {
      isDragging = false;
      pointer.set(-10, -10);
      setHovered(null);
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 290;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!isDragging) {
        rotY += Math.sin(t * 0.4) * 0.0008;
      }
      cityGroup.rotation.y += (rotY - cityGroup.rotation.y) * 0.1;
      cityGroup.rotation.x += (rotX - cityGroup.rotation.x) * 0.1;

      // Smoothly grow buildings
      for (const b of buildingMeshes) {
        b.mesh.scale.y += (b.targetScaleY - b.mesh.scale.y) * 0.08;
      }

      // Drift clouds
      clouds.forEach((c, i) => {
        c.position.y += Math.sin(t * 1.3 + i * 2) * 0.0025;
      });

      // Raycast hover
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(buildingMeshes.map((b) => b.mesh), false);
      const hitMesh = hits[0]?.object as THREE.Mesh | undefined;

      for (const b of buildingMeshes) {
        const mat = b.mesh.material as THREE.MeshToonMaterial;
        if (b.mesh === hitMesh) {
          mat.emissive.setHex(0x333333);
        } else {
          mat.emissive.setHex(0x000000);
        }
      }

      if (hitMesh?.userData?.month) {
        setHovered(hitMesh.userData.month as MonthlyPoint);
      } else {
        setHovered(null);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      gradientMap.dispose();
      renderer.dispose();
    };
  }, [monthly]);

  return (
    <div className="city-3d-wrapper">
      <div ref={mountRef} className="city-3d-canvas" />
      <div className="city-3d-hud">
        <span className="city-hud-pill">DRAG TO ORBIT 3D SKYLINE</span>
        {hovered && (
          <span className="city-hud-pill city-hud-active">
            {hovered.label}: <strong>{hovered.commits}</strong> COMMITS
          </span>
        )}
      </div>
    </div>
  );
}
