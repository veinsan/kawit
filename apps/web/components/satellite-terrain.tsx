"use client";

import { useEffect, useRef } from "react";

// Grid of terrain points and how many of them are plots; statuses follow the demo-data shares in docs/BUSINESS.md.
const COLS = 150;
const ROWS = 100;
const PLOTS = 160;
const SHARES: [string, number][] = [
  ["--color-status-hijau", 0.75],
  ["--color-status-kuning", 0.12],
  ["--color-status-biru", 0.1],
  ["--color-status-merah", 0.03],
];
const PASS_SECONDS = 7;

// Deterministic so the illustration looks the same on every visit.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

// Rolling highland with one volcano cone at the back, in scene units.
function height(x: number, z: number) {
  const hills = Math.sin(x * 0.8) * 0.35 + Math.cos(z * 1.1 + x * 0.3) * 0.3 + Math.sin((x + z) * 0.45) * 0.4;
  const cone = Math.max(0, 1.9 - Math.hypot(x - 2.6, z + 3.2) * 0.75);
  return hills + cone;
}

const VERTEX = /* glsl */ `
  attribute vec3 aBase;
  attribute vec3 aStatus;
  attribute float aPlot;
  uniform float uScan;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float band = smoothstep(0.55, 0.0, abs(position.x - uScan));
    float checked = step(position.x, uScan) * aPlot;
    vColor = mix(aBase, aStatus, checked) + band * 0.35;
    vAlpha = mix(0.7, 1.0, max(band, aPlot));
    float size = mix(3.0, 9.0, aPlot) + band * 2.5;
    gl_PointSize = size * uPixelRatio * (9.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.3, d));
  }
`;

/**
 * The satellite lens as a 3D illustration: a highland of points, a scan band sweeping across it,
 * and plots taking their status colour once the band has passed over them.
 * Three.js loads only when the panel nears the viewport and renders only while it is visible.
 */
export function SatelliteTerrain({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cleanup = () => {};
    let started = false;

    const start = async () => {
      started = true;
      const THREE = await import("three");
      if (!host.current) return;
      const css = getComputedStyle(document.documentElement);
      const color = (v: string) => new THREE.Color(css.getPropertyValue(v).trim() || "#ffffff");

      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      renderer.setPixelRatio(dpr);
      el.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      camera.position.set(0, 5.6, 11);
      camera.lookAt(0, 0.9, -0.5);

      const count = COLS * ROWS;
      const pos = new Float32Array(count * 3);
      const base = new Float32Array(count * 3);
      const status = new Float32Array(count * 3);
      const plot = new Float32Array(count);
      const low = color("--color-accent-700");
      const mid = color("--color-sage");
      const high = color("--color-accent-gold");
      const tmp = new THREE.Color();
      for (let r = 0, i = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++, i++) {
          const x = (c / (COLS - 1) - 0.5) * 14;
          const z = (r / (ROWS - 1) - 0.5) * 9;
          const y = height(x, z);
          pos.set([x, y, z], i * 3);
          const t = Math.min(1, Math.max(0, (y + 0.9) / 3.2));
          tmp.copy(low).lerp(mid, Math.min(1, 0.35 + t * 1.4)).lerp(high, Math.max(0, t - 0.55) * 1.6);
          base.set([tmp.r, tmp.g, tmp.b], i * 3);
          status.set([tmp.r, tmp.g, tmp.b], i * 3);
        }
      }
      // Plots sit on the lower slopes, away from the cone.
      const rand = rng(20261230);
      const palette = SHARES.map(([v, share]) => [color(v), share] as const);
      for (let n = 0; n < PLOTS; n++) {
        const i = Math.floor(rand() * count);
        if (pos[i * 3 + 1] > 1.2) continue;
        let pick = rand();
        const hit = palette.find(([, share]) => (pick -= share) < 0) ?? palette[0];
        plot[i] = 1;
        status.set([hit[0].r, hit[0].g, hit[0].b], i * 3);
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geometry.setAttribute("aBase", new THREE.BufferAttribute(base, 3));
      geometry.setAttribute("aStatus", new THREE.BufferAttribute(status, 3));
      geometry.setAttribute("aPlot", new THREE.BufferAttribute(plot, 1));
      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { uScan: { value: reduced ? 99 : -8 }, uPixelRatio: { value: dpr } },
        transparent: true,
        depthWrite: false,
      });
      const points = new THREE.Points(geometry, material);
      const group = new THREE.Group();
      group.add(points);
      scene.add(group);

      const resize = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      // Pointer tilts the terrain a little; the scan band loops one pass every PASS_SECONDS.
      let tiltX = 0;
      let tiltY = 0;
      const onPointer = (e: PointerEvent) => {
        const b = el.getBoundingClientRect();
        tiltY = ((e.clientX - b.left) / b.width - 0.5) * 0.35;
        tiltX = ((e.clientY - b.top) / b.height - 0.5) * 0.12;
      };
      el.addEventListener("pointermove", onPointer);

      let raf = 0;
      let visible = true;
      const clock = new THREE.Clock();
      const tick = () => {
        raf = 0;
        if (!visible) return;
        const t = clock.getElapsedTime();
        material.uniforms.uScan.value = -8 + ((t % PASS_SECONDS) / PASS_SECONDS) * 16;
        group.rotation.y += (tiltY + Math.sin(t * 0.15) * 0.08 - group.rotation.y) * 0.05;
        group.rotation.x += (tiltX - group.rotation.x) * 0.05;
        renderer.render(scene, camera);
        raf = requestAnimationFrame(tick);
      };
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !raf && !reduced) {
          clock.start();
          raf = requestAnimationFrame(tick);
        }
      });
      io.observe(el);

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        el.removeEventListener("pointermove", onPointer);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
    };

    // Load three.js only when the panel is about to be seen.
    const gate = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          gate.disconnect();
          void start();
        }
      },
      { rootMargin: "300px" },
    );
    gate.observe(el);
    return () => {
      gate.disconnect();
      cleanup();
    };
  }, []);

  return <div ref={host} aria-hidden="true" className={className} />;
}
