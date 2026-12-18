"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { StatusIcon } from "@/components/status-badge";
import { cx } from "@/utils/cx";

import { buildSceneAttributes, FRAGMENT_SHADER, VERTEX_SHADER } from "./kawasan-hutan-scene";

type Act = {
  id: string;
  label: string;
  modelLabel: string;
  headline: string;
  body: string;
  source?: string;
  meta: string;
};

const ACTS: Act[] = [
  {
    id: "hukum",
    label: "Status Kawasan hutan",
    modelLabel: "Kebun naungan",
    headline: "Kebun di kawasan hutan tidak otomatis ditolak.",
    body: "Komisi Eropa dan FAO tidak menggolongkan agroforestri sebagai hutan. Di Jawa saja, 43.143 hektare kopi tumbuh di lahan Perhutani bersama 75.872 petani hutan. Status Kawasan hutan bukan penolakan, melainkan jalur pembuktian.",
    source: "S6",
    meta: "43.143 ha · 518 LMDH · Jawa (S11)",
  },
  {
    id: "bukti",
    label: "Empat bukti lapangan",
    modelLabel: "Empat lapisan bukti",
    headline: "Empat bukti membedakan kopi naungan dari deforestasi.",
    body: "Eksportir tidak menebak dari peta global semata. Kawit mengumpulkan dokumen kerja sama LMDH atau izin perhutanan sosial, foto agroforestri berlokasi GPS dari kebun, pernyataan tanpa buka lahan setelah 2020, dan keputusan reviewer.",
    source: "S1",
    meta: "Arsip audit log disimpan 5 tahun sesuai EUDR",
  },
  {
    id: "dossier",
    label: "Lolos ke lot Eropa",
    modelLabel: "Jalur lot Eropa",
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

/**
 * Scroll-scrubbed 3D Three.js point-cloud sculpture that morphs across the 3 acts:
 * Act 0: shade-coffee agroforestry parcel -> Act 1: 4-layer evidence stack + GPS pin -> Act 2: Indonesia-to-Europe export globe.
 */
function AgroforestryScene3D({
  progressRef,
  act,
  slotRef,
}: {
  progressRef: React.RefObject<number>;
  act: number;
  slotRef: React.RefObject<HTMLElement | null>;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const actRef = useRef(act);

  useEffect(() => {
    actRef.current = act;
  }, [act]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    let cleanup = () => {};
    let started = false;

    const init = async () => {
      started = true;
      const [THREE, landData] = await Promise.all([
        import("three"),
        fetch("/assets/globe-land.bin")
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .catch(() => null),
      ]);
      if (disposed || !hostRef.current) return;

      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "default" });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      const group = new THREE.Group();
      scene.add(group);

      const attrs = buildSceneAttributes(landData);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(attrs.pos0, 3));
      geometry.setAttribute("aPos1", new THREE.BufferAttribute(attrs.pos1, 3));
      geometry.setAttribute("aPos2", new THREE.BufferAttribute(attrs.pos2, 3));
      geometry.setAttribute("aCol0", new THREE.BufferAttribute(attrs.col0, 3));
      geometry.setAttribute("aCol1", new THREE.BufferAttribute(attrs.col1, 3));
      geometry.setAttribute("aCol2", new THREE.BufferAttribute(attrs.col2, 3));
      geometry.setAttribute("aMeta0", new THREE.BufferAttribute(attrs.meta0, 4));
      geometry.setAttribute("aMeta1", new THREE.BufferAttribute(attrs.meta1, 4));
      geometry.setAttribute("aMeta2", new THREE.BufferAttribute(attrs.meta2, 4));
      geometry.setAttribute("aSeed", new THREE.BufferAttribute(attrs.seeds, 4));

      let fromAct = actRef.current;
      let toAct = actRef.current;
      let morphT = 1;

      const uniforms = {
        uFromAct: { value: fromAct },
        uToAct: { value: toAct },
        uMorphT: { value: morphT },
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
      cloud.frustumCulled = false;
      group.add(cloud);

      const resize = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (!w || !h) return;
        camera.aspect = w / h;
        renderer.setSize(w, h, false);

        const slot = slotRef.current;
        if (slot) {
          const stageRect = el.getBoundingClientRect();
          const slotRect = slot.getBoundingClientRect();
          if (slotRect.width > 0 && slotRect.height > 0 && stageRect.width > 0 && stageRect.height > 0) {
            const dx = slotRect.left + slotRect.width / 2 - (stageRect.left + stageRect.width / 2);
            const dy = slotRect.top + slotRect.height / 2 - (stageRect.top + stageRect.height / 2);
            camera.zoom = Math.max(0.45, Math.min(1.05, (slotRect.height / h) * 1.12));
            camera.setViewOffset(w, h, -dx, -dy, w, h);
          } else {
            camera.clearViewOffset();
            camera.zoom = 1;
          }
        } else {
          camera.clearViewOffset();
          camera.zoom = 1;
        }
        camera.updateProjectionMatrix();
      };

      const ro = new ResizeObserver(resize);
      ro.observe(el);
      if (slotRef.current) ro.observe(slotRef.current);
      resize();

      let smoothP = reduced ? 0.5 : progressRef.current;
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

        const dt = Math.min(0.05, clock.getDelta());
        if (!reduced) {
          uniforms.uTime.value += dt;
        }

        // Trigger vortex morph whenever the active numbered act changes
        if (actRef.current !== toAct) {
          fromAct = toAct;
          toAct = actRef.current;
          morphT = reduced ? 1 : 0;
          uniforms.uFromAct.value = fromAct;
          uniforms.uToAct.value = toAct;
        }

        if (morphT < 1) {
          morphT = Math.min(1, morphT + dt / 1.05);
        }
        uniforms.uMorphT.value = morphT;

        const target = reduced ? 0.5 : progressRef.current;
        smoothP += (target - smoothP) * 0.09;

        // Smooth scroll-scrubbed 3D orbit + gentle continuous rotation
        const angle = -0.55 + smoothP * Math.PI * 1.65;
        const radius = lerp(8.1, 7.5, Math.sin(smoothP * Math.PI));
        const camY = smoothP < 0.5 ? lerp(3.75, 2.55, smoothP * 2) : lerp(2.55, 2.95, (smoothP - 0.5) * 2);

        camera.position.set(Math.sin(angle) * radius, camY, Math.cos(angle) * radius);
        camera.lookAt(0, 0.25, 0);
        if (!reduced) {
          group.rotation.y += dt * 0.14;
        } else {
          group.rotation.y = 0.35;
        }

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
  }, [progressRef, slotRef]);

  return <div ref={hostRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0" />;
}

/**
 * Apple-style scroll-scrubbed 3D showcase for Status BIRU (Perhutani / state forest agroforestry).
 * As the visitor scrolls, the sticky 3D shade-coffee parcel orbits and separates into canopy + understory
 * layers while the stage colour shifts smoothly from forest-estate midnight to Kawit evergreen.
 */
export function KawasanHutan() {
  const runwayRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLElement>(null);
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
    const targetProgress = index === 0 ? 0.05 : index === 1 ? 0.5 : 0.92;
    if (!runway || runway.offsetHeight <= window.innerHeight + 80) {
      progressRef.current = targetProgress;
      setStageBg(stageColorAt(targetProgress));
      setAct(index);
      return;
    }
    const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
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
          {/* Full-stage 3D point-cloud canvas so morph transitions never crop at the right-column slot */}
          <AgroforestryScene3D progressRef={progressRef} act={act} slotRef={slotRef} />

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

            <figure ref={slotRef} className="relative h-[280px] w-full sm:h-[360px] lg:h-[440px]">
              <figcaption className="sr-only">
                Ilustrasi 3D titik yang bermorfosa mengikuti tahap verifikasi: {current.modelLabel}.
              </figcaption>
            </figure>
          </div>

          {/* Bottom editorial caption strip */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4 text-body-2-regular text-white/65">
            <span>{current.meta}</span>
            <span className="hidden lg:inline">Gulir untuk memutar · {current.modelLabel}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
