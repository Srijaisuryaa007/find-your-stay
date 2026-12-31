"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Interactive Three.js hero sculpture & ambient particle field.
 * Pairs a softly lit champagne-gold orbital ring & translucent teal crystal
 * with gentle cursor-tracked 3D parallax. Respects `prefers-reduced-motion`
 * and pauses automatically when the browser tab is hidden.
 */
export function HeroCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 6.2;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    // Subtle 3-point studio lighting for the sculptural accent
    const keyLight = new THREE.DirectionalLight(0xfff4dc, 2.2);
    keyLight.position.set(4, 3, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x5eead4, 1.8);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    const ambient = new THREE.AmbientLight(0xc4b5fd, 0.55);
    scene.add(ambient);

    // Sculptural accent group positioned cleanly off-right so center headline stays sharp
    const sculpture = new THREE.Group();
    sculpture.position.set(3.2, 0.25, -0.6);

    const ringGeo = new THREE.TorusGeometry(1.18, 0.045, 24, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xe2b15b,
      metalness: 0.92,
      roughness: 0.2,
    });
    const outerRing = new THREE.Mesh(ringGeo, ringMat);
    outerRing.rotation.set(Math.PI * 0.32, Math.PI * 0.18, 0);
    sculpture.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(0.84, 0.02, 16, 72);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0xd8b4fe,
      metalness: 0.85,
      roughness: 0.25,
      transparent: true,
      opacity: 0.72,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.set(-Math.PI * 0.25, Math.PI * 0.35, 0);
    sculpture.add(innerRing);

    const coreGeo = new THREE.IcosahedronGeometry(0.46, 2);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f766e,
      metalness: 0.1,
      roughness: 0.12,
      transmission: 0.65,
      transparent: true,
      opacity: 0.88,
      thickness: 0.8,
      ior: 1.5,
    });
    const coreOrb = new THREE.Mesh(coreGeo, coreMat);
    sculpture.add(coreOrb);
    scene.add(sculpture);

    // Ambient floating constellation particles
    const count = 96;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const gold = new THREE.Color("#EBB036");
    const teal = new THREE.Color("#5EEAD4");
    const lavender = new THREE.Color("#C4B5FD");

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 5.6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 3.5;
      const c = i % 4 === 0 ? gold : i % 3 === 0 ? teal : lavender;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.06,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let rafId = 0;
    let pointerX = 0;
    let pointerY = 0;
    let t = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.7;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.4;
    };

    const onResize = () => {
      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      sculpture.visible = w >= 720;
    };
    sculpture.visible = width >= 720;

    const renderFrame = () => {
      if (!document.hidden && !prefersReducedMotion) {
        t += 0.008;
        points.rotation.y += 0.0007;
        points.rotation.x += (pointerY * 0.4 - points.rotation.x) * 0.03;
        points.position.x += (pointerX * 0.45 - points.position.x) * 0.03;

        outerRing.rotation.z += 0.003;
        outerRing.rotation.y += 0.004;
        innerRing.rotation.x -= 0.004;
        innerRing.rotation.z -= 0.002;
        coreOrb.rotation.y += 0.006;

        sculpture.position.y = 0.25 + Math.sin(t) * 0.14;
        sculpture.rotation.x += (pointerY * 0.65 - sculpture.rotation.x) * 0.04;
        sculpture.rotation.y += (pointerX * 0.65 - sculpture.rotation.y) * 0.04;

        renderer.render(scene, camera);
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderer.render(scene, camera);
    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(renderFrame);
    }

    const onVisibilityChange = () => {
      if (!document.hidden && !prefersReducedMotion && !rafId) {
        rafId = requestAnimationFrame(renderFrame);
      } else if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      ringGeo.dispose();
      ringMat.dispose();
      innerRingGeo.dispose();
      innerRingMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    />
  );
}
