import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface CoverEmblem3DProps {
  accentColor?: string;
}

export function CoverEmblem3D({ accentColor = '#ffbe0b' }: CoverEmblem3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 220;
    const height = container.clientHeight || 220;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0, 0.4, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.78);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const gradData = new Uint8Array([90, 90, 90, 255, 180, 180, 180, 255, 255, 255, 255, 255]);
    const gradientMap = new THREE.DataTexture(gradData, 3, 1, THREE.RGBAFormat);
    gradientMap.minFilter = THREE.NearestFilter;
    gradientMap.magFilter = THREE.NearestFilter;
    gradientMap.needsUpdate = true;

    const root = new THREE.Group();
    scene.add(root);

    // Core cel-shaded octahedron gem (comic hero crest)
    const coreGeo = new THREE.OctahedronGeometry(1.15, 0);
    const coreMat = new THREE.MeshToonMaterial({
      color: new THREE.Color(accentColor),
      gradientMap,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(coreGeo),
        new THREE.LineBasicMaterial({ color: 0x111111 })
      )
    );
    root.add(core);

    // Orbiting git-node ring
    const ringGeo = new THREE.TorusGeometry(1.65, 0.1, 8, 28);
    const ringMat = new THREE.MeshToonMaterial({ color: 0xe63946, gradientMap });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.36;
    ring.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(ringGeo, 35),
        new THREE.LineBasicMaterial({ color: 0x111111 })
      )
    );
    root.add(ring);

    // 3 orbiting commit nodes
    const nodeColors = [0x00b4d8, 0xffbe0b, 0x2ec4b6];
    const nodes: THREE.Mesh[] = [];
    nodeColors.forEach((c, i) => {
      const nGeo = new THREE.IcosahedronGeometry(0.28, 0);
      const nMat = new THREE.MeshToonMaterial({ color: c, gradientMap });
      const node = new THREE.Mesh(nGeo, nMat);
      node.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(nGeo),
          new THREE.LineBasicMaterial({ color: 0x111111 })
        )
      );
      node.userData.angle = (i * Math.PI * 2) / 3;
      root.add(node);
      nodes.push(node);
    });

    let targetX = 0;
    let targetY = 0;
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetY = nx * 0.55;
      targetX = ny * 0.35;
    };
    window.addEventListener('pointermove', onMove);

    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      core.rotation.y = t * 0.7;
      core.rotation.z = Math.sin(t * 0.9) * 0.15;
      ring.rotation.z = -t * 0.5;

      nodes.forEach((node) => {
        const a = node.userData.angle + t * 1.1;
        node.position.set(Math.cos(a) * 1.68, Math.sin(a) * 0.75, Math.sin(a) * 1.55);
        node.rotation.y = t * 1.6;
      });

      root.position.y = Math.sin(t * 2.1) * 0.12;
      root.rotation.y += (targetY - root.rotation.y) * 0.08;
      root.rotation.x += (targetX - root.rotation.x) * 0.08;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onMove);
      gradientMap.dispose();
      renderer.dispose();
    };
  }, [accentColor]);

  return <div ref={mountRef} className="cover-emblem-3d" />;
}
