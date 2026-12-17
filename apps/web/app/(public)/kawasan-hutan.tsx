"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { StatusIcon } from "@/components/status-badge";
import { cx } from "@/utils/cx";

type Act = {
  id: string;
  label: string;
  headline: string;
  body: string;
  source?: string;
  meta: string;
};

const ACTS: Act[] = [
  {
    id: "hukum",
    label: "Status Kawasan hutan",
    headline: "Kebun di kawasan hutan tidak otomatis ditolak.",
    body: "Komisi Eropa dan FAO tidak menggolongkan agroforestri sebagai hutan. Di Jawa saja, 43.143 hektare kopi tumbuh di lahan Perhutani bersama 75.872 petani hutan. Status Kawasan hutan bukan penolakan, melainkan jalur pembuktian.",
    source: "S6",
    meta: "43.143 ha · 518 LMDH · Jawa (S11)",
  },
  {
    id: "bukti",
    label: "Empat bukti lapangan",
    headline: "Empat bukti membedakan kopi naungan dari deforestasi.",
    body: "Eksportir tidak menebak dari peta global semata. Kawit mengumpulkan dokumen kerja sama LMDH atau izin perhutanan sosial, foto agroforestri berlokasi GPS dari kebun, pernyataan tanpa buka lahan setelah 2020, dan keputusan reviewer.",
    source: "S1",
    meta: "Arsip audit log disimpan 5 tahun sesuai EUDR",
  },
  {
    id: "dossier",
    label: "Lolos ke lot Eropa",
    headline: "Bukti lengkap, petani tetap ikut pasar Eropa.",
    body: "Tanpa jalur bukti yang terjangkau, 79% pelaku kopi khawatir petani kecil tersisih ke pasar berharga lebih rendah. Di Kawit, begitu empat bukti lengkap, setoran kebun langsung lolos dan ikut masuk dossier TRACES.",
    source: "S14",
    meta: "Siap masuk lot Eropa · GeoJSON & PDF dossier",
  },
];

const FOUR_PROOFS = [
  { title: "Dokumen lahan", detail: "PKS LMDH / izin perhutanan sosial" },
  { title: "Foto dari kebun", detail: "Agroforestri dengan lokasi GPS" },
  { title: "Pernyataan 2020", detail: "Tidak ada tegakan dibuka pasca-2020" },
  { title: "Keputusan reviewer", detail: "Terkunci di audit log & dossier" },
];

// Stage background palette interpolated smoothly across scroll progress [0..1].
const BG_STOPS: [number, number, number][] = [
  [7, 26, 46], // Act 1: deep forest-estate midnight (#071A2E)
  [9, 41, 48], // Act 2: highland twilight teal (#092930)
  [11, 45, 35], // Act 3: Kawit evergreen (#0B2D23)
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function stageColorAt(progress: number) {
  const p = Math.max(0, Math.min(1, progress));
  const scaled = p * (BG_STOPS.length - 1);
  const idx = Math.min(BG_STOPS.length - 2, Math.floor(scaled));
  const local = scaled - idx;
  const c0 = BG_STOPS[idx];
  const c1 = BG_STOPS[idx + 1];
  return `rgb(${Math.round(lerp(c0[0], c1[0], local))}, ${Math.round(lerp(c0[1], c1[1], local))}, ${Math.round(lerp(c0[2], c1[2], local))})`;
}

// Deterministic PRNG so the 3D shade-coffee parcel looks identical on every visit.
function makeRng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const VERTEX_SHADER = /* glsl */ `
  attribute float aLayer; // 0 = terrain, 1 = boundary, 2 = coffee understory, 3 = shade canopy, 4 = GPS pin
  attribute float aPhase;
  uniform float uProgress;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Lift canopy slightly during Act 2 (exploding cross-section view, Apple hardware style)
    // so visitors clearly see coffee rows growing UNDER shade trees.
    float explode = sin(clamp((uProgress - 0.12) / 0.68, 0.0, 1.0) * 3.14159265);
    vec3 pos = position;
    if (aLayer > 2.5 && aLayer < 3.5) {
      pos.y += explode * 0.95;
    } else if (aLayer > 1.5 && aLayer < 2.5) {
      pos.y += explode * 0.18;
    } else if (aLayer > 3.5) {
      pos.y += explode * 0.55 + sin(uTime * 2.2 + aPhase) * 0.06;
    }

    // Palette tokens: BIRU (#1F5FAD / #9CC4F0), Gold (#D9A94E), Evergreen (#74B595 / #D3E9DD)
    vec3 colBlue = vec3(0.28, 0.58, 0.92);
    vec3 colIce = vec3(0.88, 0.93, 0.98);
    vec3 colGold = vec3(0.86, 0.67, 0.30);
    vec3 colGreen = vec3(0.45, 0.72, 0.58);
    vec3 colBrightGreen = vec3(0.76, 0.91, 0.83);

    float toVerify = smoothstep(0.22, 0.55, uProgress);
    float toClear = smoothstep(0.58, 0.92, uProgress);

    vec3 c = colBlue;
    float alpha = 0.28;
    float size = 2.6;

    if (aLayer < 0.5) {
      // Hillside terrain contours
      c = mix(vec3(0.18, 0.42, 0.68), vec3(0.18, 0.46, 0.36), toClear);
      alpha = 0.22;
      size = 2.2;
    } else if (aLayer < 1.5) {
      // Parcel boundary polygon
      c = mix(colIce, colBrightGreen, toClear);
      alpha = 0.88;
      size = 4.4;
    } else if (aLayer < 2.5) {
      // Coffee understory rows
      c = mix(colBlue * 0.85, colGold, toVerify * 0.65);
      c = mix(c, colGreen, toClear);
      alpha = mix(0.45, 0.85, toVerify);
      size = mix(3.0, 4.0, toVerify);
    } else if (aLayer < 3.5) {
      // Shade-tree umbrella canopy
      c = mix(colBlue, colGreen, toVerify * 0.7 + toClear * 0.3);
      alpha = mix(0.55, 0.82, toClear);
      size = 3.6;
    } else {
      // Field GPS verification pins
      c = mix(colIce, colGold, 0.85);
      alpha = smoothstep(0.18, 0.42, uProgress);
      size = 6.5 + sin(uTime * 3.0 + aPhase) * 1.2;
    }

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    vColor = c;
    vAlpha = alpha;
    gl_PointSize = size * uPixelRatio * (10.5 / max(2.0, -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.24, d);
    gl_FragColor = vec4(vColor, vAlpha * soft);
  }
`;

/**
 * Scroll-scrubbed 3D Three.js point-cloud sculpture of a Bandung shade-coffee parcel on Perhutani land.
 * Orbits from satellite top-down -> exploded agroforestry cross-section -> verified evergreen parcel.
 */
function AgroforestryScene3D({ progressRef }: { progressRef: React.RefObject<number> }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    let cleanup = () => {};
    let started = false;

    const init = async () => {
      started = true;
      const THREE = await import("three");
      if (disposed || !hostRef.current) return;

      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      renderer.setPixelRatio(dpr);
      renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      const group = new THREE.Group();
      scene.add(group);

      const rand = makeRng(20261230);
      const positions: number[] = [];
      const layers: number[] = [];
      const phases: number[] = [];

      const push = (x: number, y: number, z: number, layer: number) => {
        positions.push(x, y, z);
        layers.push(layer);
        phases.push(rand() * Math.PI * 2);
      };

      const groundY = (x: number, z: number) =>
        Math.sin(x * 0.45) * 0.28 + Math.cos(z * 0.5 + x * 0.2) * 0.22 - 0.65;

      // 1. Terraced hillside terrain grid (layer 0)
      const gridN = 64;
      for (let gx = 0; gx < gridN; gx++) {
        for (let gz = 0; gz < gridN; gz++) {
          const x = (gx / (gridN - 1) - 0.5) * 9.5;
          const z = (gz / (gridN - 1) - 0.5) * 9.5;
          const dist = Math.hypot(x, z);
          if (dist > 4.75) continue;
          push(x, groundY(x, z), z, 0);
        }
      }

      // 2. Organic parcel boundary polygon (layer 1)
      const poly: [number, number][] = [
        [-2.3, -1.6],
        [0.4, -2.2],
        [2.5, -0.9],
        [2.2, 1.7],
        [-0.3, 2.3],
        [-2.5, 0.8],
      ];
      for (let i = 0; i < poly.length; i++) {
        const [x1, z1] = poly[i];
        const [x2, z2] = poly[(i + 1) % poly.length];
        const steps = 42;
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          const x = lerp(x1, x2, t);
          const z = lerp(z1, z2, t);
          push(x, groundY(x, z) + 0.08, z, 1);
        }
      }

      // 3. Coffee understory rows inside the parcel (layer 2)
      for (let row = -5; row <= 5; row++) {
        const z = row * 0.34;
        for (let col = -7; col <= 7; col++) {
          const x = col * 0.28 + (row % 2) * 0.1;
          if (Math.hypot(x * 0.9, z * 1.05) > 2.05) continue;
          const base = groundY(x, z);
          // Small coffee bush cluster (3-4 points)
          for (let k = 0; k < 4; k++) {
            const bx = x + (rand() - 0.5) * 0.14;
            const bz = z + (rand() - 0.5) * 0.14;
            const by = base + 0.18 + rand() * 0.32;
            push(bx, by, bz, 2);
          }
        }
      }

      // 4. Sculpted shade-tree canopy crowns above the coffee rows (layer 3)
      const trees: { x: number; z: number; h: number; r: number }[] = [
        { x: -1.15, z: -0.75, h: 1.55, r: 1.05 },
        { x: 0.95, z: -0.9, h: 1.75, r: 1.15 },
        { x: 0.05, z: 0.25, h: 1.95, r: 1.3 },
        { x: -1.2, z: 0.95, h: 1.45, r: 0.95 },
        { x: 1.2, z: 0.85, h: 1.5, r: 1.0 },
      ];
      for (const tree of trees) {
        const base = groundY(tree.x, tree.z);
        // Trunk points
        for (let ty = 0; ty < 16; ty++) {
          const frac = ty / 15;
          push(
            tree.x + (rand() - 0.5) * 0.06,
            base + frac * tree.h,
            tree.z + (rand() - 0.5) * 0.06,
            3,
          );
        }
        // Umbrella crown dome (Fibonacci hemisphere)
        const crownPts = 420;
        for (let i = 0; i < crownPts; i++) {
          const u = rand();
          const v = rand();
          const theta = u * Math.PI * 2;
          const phi = Math.acos(1 - v * 0.65);
          const rad = tree.r * (0.72 + rand() * 0.3);
          const cx = tree.x + Math.sin(phi) * Math.cos(theta) * rad;
          const cy = base + tree.h + Math.cos(phi) * rad * 0.45;
          const cz = tree.z + Math.sin(phi) * Math.sin(theta) * rad;
          push(cx, cy, cz, 3);
        }
      }

      // 5. Three field-photo GPS waypoints (layer 4)
      const pins: [number, number][] = [
        [-0.65, -0.2],
        [0.75, 0.15],
        [-0.1, 1.05],
      ];
      for (const [px, pz] of pins) {
        const base = groundY(px, pz);
        for (let k = 0; k < 6; k++) {
          push(px + (rand() - 0.5) * 0.06, base + 0.65 + k * 0.06, pz + (rand() - 0.5) * 0.06, 4);
        }
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("aLayer", new THREE.Float32BufferAttribute(layers, 1));
      geometry.setAttribute("aPhase", new THREE.Float32BufferAttribute(phases, 1));

      const uniforms = {
        uProgress: { value: reduced ? 0.5 : 0 },
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
      };

      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms,
        transparent: true,
        depthWrite: false,
      });

      const cloud = new THREE.Points(geometry, material);
      group.add(cloud);

      const resize = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (!w || !h) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };

      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      let smoothP = reduced ? 0.45 : 0;
      let raf = 0;
      let visible = true;

      const visIo = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      });
      visIo.observe(el);

      const clock = new THREE.Clock();
      const render = () => {
        if (disposed) return;
        raf = requestAnimationFrame(render);
        if (!visible) return;

        const target = reduced ? 0.45 : progressRef.current;
        smoothP += (target - smoothP) * 0.09;
        uniforms.uProgress.value = smoothP;
        uniforms.uTime.value = reduced ? 0 : clock.getElapsedTime();

        // Apple-style scroll-scrubbed camera orbit:
        // Act 1 (0.0): high satellite angle -> Act 2 (0.5): dramatic low isometric cross-section -> Act 3 (1.0): elevated hero angle
        const angle = -0.55 + smoothP * Math.PI * 1.15;
        const radius = lerp(8.8, 7.6, Math.sin(smoothP * Math.PI));
        const camY = lerp(5.4, 2.55, Math.sin(smoothP * Math.PI * 0.85));

        camera.position.set(Math.sin(angle) * radius, camY, Math.cos(angle) * radius);
        camera.lookAt(0, 0.35, 0);
        group.rotation.y = reduced ? 0.4 : uniforms.uTime.value * 0.06;

        renderer.render(scene, camera);
      };

      render();

      cleanup = () => {
        cancelAnimationFrame(raf);
        visIo.disconnect();
        ro.disconnect();
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    };

    const nearIo = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          nearIo.disconnect();
          void init();
        }
      },
      { rootMargin: "400px 0px" },
    );
    nearIo.observe(el);

    return () => {
      disposed = true;
      nearIo.disconnect();
      cleanup();
    };
  }, [progressRef]);

  return <div ref={hostRef} aria-hidden="true" className="relative h-full w-full" />;
}

/**
 * Apple-style scroll-scrubbed 3D showcase for Status BIRU (Perhutani / state forest agroforestry).
 * As the visitor scrolls, the sticky 3D shade-coffee parcel orbits and separates into canopy + understory
 * layers while the stage colour shifts smoothly from forest-estate midnight to Kawit evergreen.
 */
export function KawasanHutan() {
  const runwayRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const [act, setAct] = useState(0);
  const [stageBg, setStageBg] = useState(stageColorAt(0));

  useEffect(() => {
    const runway = runwayRef.current;
    if (!runway) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const p = Math.max(0, Math.min(1, -rect.top / scrollable));
      progressRef.current = p;
      setStageBg(stageColorAt(p));
      const nextAct = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
      setAct((prev) => (prev === nextAct ? prev : nextAct));
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const jumpToAct = (index: number) => {
    const runway = runwayRef.current;
    if (!runway) {
      setAct(index);
      return;
    }
    const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
    const targetProgress = index === 0 ? 0.05 : index === 1 ? 0.5 : 0.92;
    const top = runway.getBoundingClientRect().top + window.scrollY + scrollable * targetProgress;
    window.scrollTo({ top, behavior: "smooth" });
  };

  const current = ACTS[act];

  return (
    <section
      id="biru"
      aria-labelledby="biru-title"
      className="mx-auto w-full max-w-[1320px] scroll-mt-8 py-6 sm:py-10"
    >
      {/* Scroll runway on desktop (260vh) gives Apple-style room for 3D orbit + colour shift;
          on small screens it collapses cleanly without trapping the viewport. */}
      <div ref={runwayRef} className="relative lg:h-[260vh]">
        <div
          style={{ backgroundColor: stageBg }}
          className="relative flex flex-col justify-between overflow-hidden rounded-[30px] p-7 text-text-white transition-colors duration-300 sm:p-12 lg:sticky lg:top-4 lg:h-[calc(100dvh-2rem)] lg:min-h-[640px] lg:max-h-[860px] lg:p-16"
        >
          {/* Quiet Sundanese watermark anchored to bottom-right, zero glow orbs, zero nested boxes. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-8 bottom-2 font-[family-name:var(--font-aksara)] text-[140px] leading-none text-white/[0.04] select-none lg:text-[210px]"
          >
            ᮘᮤᮛᮥ
          </span>

          {/* Top bar: Status BIRU identity + interactive 3-act Apple progress rail */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-5">
            <span className="inline-flex items-center gap-2 text-body-2-semibold text-status-biru-soft">
              <StatusIcon status="BIRU" size={18} />
              <span>Kawasan hutan</span>
              <span aria-hidden="true" className="text-white/30">
                /
              </span>
              <span className="font-normal text-white/70">{current.label}</span>
            </span>

            <div className="flex items-center gap-2" role="tablist" aria-label="Tahap verifikasi kawasan hutan">
              {ACTS.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={act === i}
                  onClick={() => jumpToAct(i)}
                  className={cx(
                    "flex h-8 items-center gap-2 rounded-full px-3 text-caption-semibold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-accent-gold",
                    act === i
                      ? "bg-white text-accent-950"
                      : "text-white/65 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <span className="tabular-nums">0{i + 1}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Center stage: Editorial story on the left, live scroll-scrubbed 3D Three.js parcel on the right */}
          <div className="relative z-10 my-auto grid flex-1 items-center gap-8 py-8 lg:grid-cols-[11fr_13fr] lg:gap-12 lg:py-6">
            <div className="flex flex-col items-start gap-5">
              <h2
                id="biru-title"
                className="max-w-[16ch] text-balance text-display-4-regular text-text-white transition-opacity duration-300 md:text-display-2-regular"
              >
                {current.headline}
              </h2>
              <p className="max-w-[46ch] text-body-regular text-white/80 sm:text-headline-regular">
                {current.body}{" "}
                {current.source && (
                  <a
                    href={`#sumber-${current.source}`}
                    className="font-semibold text-white underline underline-offset-2"
                  >
                    {current.source}
                  </a>
                )}
              </p>

              {/* Act 2 shows the 4 concrete proofs inline with hairline dividers (zero cards). */}
              {act === 1 && (
                <dl className="mt-2 grid w-full max-w-[48ch] grid-cols-2 gap-x-6 gap-y-4 border-t border-white/15 pt-5">
                  {FOUR_PROOFS.map((p) => (
                    <div key={p.title} className="flex flex-col gap-0.5">
                      <dt className="text-body-2-semibold text-white">{p.title}</dt>
                      <dd className="text-caption-regular text-white/70">{p.detail}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {/* Act 3 offers the direct methodology verification link. */}
              {act === 2 && (
                <Link
                  href="/metodologi"
                  className="group mt-2 inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-2.5 text-body-2-semibold text-white transition-colors duration-150 hover:bg-white/12 focus-visible:ring-2 focus-visible:ring-accent-gold"
                >
                  <span>Pelajari aturan verifikasi</span>
                  <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">
                    <ArrowRightIcon size={14} />
                  </span>
                </Link>
              )}
            </div>

            <figure className="relative h-[280px] w-full sm:h-[360px] lg:h-[440px]">
              <AgroforestryScene3D progressRef={progressRef} />
              <figcaption className="sr-only">
                Ilustrasi 3D titik kebun kopi naungan di bawah pohon pelindung Perhutani yang berputar mengikuti guliran halaman.
              </figcaption>
            </figure>
          </div>

          {/* Bottom editorial caption strip */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4 text-body-2-regular text-white/65">
            <span>{current.meta}</span>
            <span className="hidden lg:inline">Gulir untuk memutar model kebun naungan</span>
          </div>
        </div>
      </div>
    </section>
  );
}
