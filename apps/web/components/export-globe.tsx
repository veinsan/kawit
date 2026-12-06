"use client";

import { useEffect, useRef } from "react";

// Kabupaten Bandung, West Java, and Rotterdam, the main EU port for green coffee, in degrees.
const FROM = { lat: -6.9175, lon: 107.6191 };
const TO = { lat: 51.9225, lon: 4.4792 };
const ROUTE_STEPS = 160;

// One loop, in seconds: the flight, the hold at Europe (the wave plays at its start), the turn back, the arrow's return.
const FLIGHT = 6.5;
const HOLD = 3;
const WAVE = 1.8;
const RETURN = 1.8;
const APPEAR = 0.4;
const CYCLE = FLIGHT + HOLD + RETURN + APPEAR;

// Composition after an orbit photograph, a little wider: a globe RADIUS times the panel width whose horizon
// peaks at APEX (fractions of the frame) and falls away to the right. The arrow sits still at ARROW_AT and
// points toward the horizon at ARROW_TOWARD; the globe turns beneath it.
const RADIUS = 1.1;
const APEX = [0.3, 0.08] as const;
const ARROW_AT = [0.44, 0.56] as const;
const ARROW_TOWARD = [0.52, 0.44] as const;
const FOV = 32;
const DISTANCE = 3.75;

// An arrowhead drawn as a chevron of dots, in its own frame: x across, z toward the tip.
// Each wing is two dots thick at the tip and tapers to a single dot, stopping short so the ends read sharp.
const ARROW: [number, number][] = [[0, 0]];
for (let along = 0.25; along <= 2.5; along += 0.25) {
  const thick = along < 1.25 ? [-0.11, 0.11] : [0];
  for (const across of thick) {
    // Wings swept back about 35 degrees from the heading, a sharper head than a right-angle chevron.
    for (const side of [-1, 1]) ARROW.push([side * along * 0.7 + across, -along + side * across * 0.7]);
  }
}
// The whole sphere is dotted so the globe reads as a ball; sea dots are faint, land dots bright.
const SPHERE_DOTS = 60000;

const DOT_VERTEX = /* glsl */ `
  attribute float aSize;
  uniform float uPixelRatio;
  uniform float uOpacity;
  uniform float uFade;
  uniform vec3 uWaveFrom;
  uniform float uWave;
  varying float vAlpha;
  varying float vBand;
  void main() {
    vec3 dir = normalize(position);
    // One ring travelling out from the wave's origin across the surface, fading as it goes.
    float band = 0.0;
    if (uWave >= 0.0) {
      float dist = acos(clamp(dot(dir, uWaveFrom), -1.0, 1.0));
      band = exp(-pow((dist - uWave * 1.3) / 0.035, 2.0)) * (1.0 - uWave);
    }
    vBand = band;
    vec4 mv = modelViewMatrix * vec4(position * (1.0 + band * 0.03), 1.0);
    // Dots turning toward the far side fade, so the land reads as a sphere.
    vec3 normal = normalize(normalMatrix * dir);
    float facing = dot(normal, normalize(-mv.xyz));
    vAlpha = uOpacity * mix(1.0, smoothstep(-0.02, 0.12, facing), uFade);
    gl_PointSize = aSize * (1.0 + band * 1.6) * uPixelRatio * (3.2 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

const DOT_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  varying float vBand;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), vBand * 0.7), max(vAlpha, vBand * 0.9) * smoothstep(0.5, 0.25, d));
  }
`;

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * Coffee export as a dotted globe seen from orbit: land is dots, sea is empty. An arrow of dots stays still
 * on screen while the globe turns beneath it from Bandung to Europe, drawing the route as it goes; on arrival
 * one wave runs out across the land from Europe, the globe rests, then turns back to Bandung and flies again.
 * The labels are HTML placed over the canvas. three.js loads only when the globe nears the viewport and
 * renders only while it is visible; reduced motion draws one still frame with the arrow arrived at Europe.
 */
export function ExportGlobe({ className, fromLabel, toLabel }: { className?: string; fromLabel: string; toLabel: string }) {
  const host = useRef<HTMLDivElement>(null);
  const fromRef = useRef<HTMLSpanElement>(null);
  const toRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cleanup = () => {};
    let started = false;

    const start = async () => {
      started = true;
      const [THREE, data] = await Promise.all([
        import("three"),
        fetch("/assets/globe-land.bin").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`globe-land.bin ${r.status}`)))),
      ]);
      if (!host.current) return;
      type Vec3 = InstanceType<typeof THREE.Vector3>;
      const css = getComputedStyle(document.documentElement);
      const color = (v: string) => new THREE.Color(css.getPropertyValue(v).trim() || "#ffffff");
      const toVec = (lat: number, lon: number) => {
        const phi = THREE.MathUtils.degToRad(90 - lat);
        const theta = THREE.MathUtils.degToRad(lon + 180);
        return new THREE.Vector3(-Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
      };

      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      renderer.setPixelRatio(dpr);
      renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      el.prepend(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
      camera.position.set(0, 0, DISTANCE);
      const tilt = new THREE.Group(); // pointer tilt for everything
      const globe = new THREE.Group(); // turns under the arrow
      tilt.add(globe);
      scene.add(tilt);

      const disposables: { dispose: () => void }[] = [];
      const dotMaterial = (tint: InstanceType<typeof THREE.Color>, opacity: number, fade: number) => {
        const material = new THREE.ShaderMaterial({
          vertexShader: DOT_VERTEX,
          fragmentShader: DOT_FRAGMENT,
          uniforms: {
            uColor: { value: tint },
            uPixelRatio: { value: dpr },
            uOpacity: { value: opacity },
            uFade: { value: fade },
            uWaveFrom: { value: new THREE.Vector3(0, 1, 0) },
            uWave: { value: -1 },
          },
          transparent: true,
          depthWrite: false,
        });
        disposables.push(material);
        return material;
      };
      const dots = (parent: InstanceType<typeof THREE.Group>, positions: Float32Array, size: number, material: InstanceType<typeof THREE.ShaderMaterial>) => {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(positions.length / 3).fill(size), 1));
        disposables.push(geometry);
        const points = new THREE.Points(geometry, material);
        // The view-offset camera crops a frame far larger than the panel, which upsets frustum culling.
        points.frustumCulled = false;
        parent.add(points);
        return points;
      };

      // Land: int16 lat/lon pairs in hundredths of a degree (public/assets/globe-land.bin).
      const raw = new Int16Array(data);
      const land = new Float32Array((raw.length / 2) * 3);
      for (let i = 0; i < raw.length / 2; i++) toVec(raw[i * 2] / 100, raw[i * 2 + 1] / 100).toArray(land, i * 3);
      const golden = Math.PI * (3 - Math.sqrt(5));
      const sea = new Float32Array(SPHERE_DOTS * 3);
      for (let k = 0; k < SPHERE_DOTS; k++) {
        const y = 1 - (2 * (k + 0.5)) / SPHERE_DOTS;
        const r = Math.sqrt(1 - y * y);
        sea.set([Math.cos(k * golden) * r * 0.998, y * 0.998, Math.sin(k * golden) * r * 0.998], k * 3);
      }
      const seaMaterial = dotMaterial(color("--color-sage"), 0.34, 1);
      dots(globe, sea, 2.2, seaMaterial);
      const landMaterial = dotMaterial(color("--color-sage"), 1, 1);
      dots(globe, land, 2.8, landMaterial);

      // The great-circle route on the surface; the flown part is drawn bright behind the arrow.
      const a = toVec(FROM.lat, FROM.lon);
      const b = toVec(TO.lat, TO.lon);
      landMaterial.uniforms.uWaveFrom.value.copy(b);
      seaMaterial.uniforms.uWaveFrom.value.copy(b);
      const angle = a.angleTo(b);
      const axis = new THREE.Vector3().crossVectors(a, b).normalize();
      const routeAt = (t: number) => a.clone().applyAxisAngle(axis, angle * t);
      const route = new Float32Array(ROUTE_STEPS * 3);
      for (let i = 0; i < ROUTE_STEPS; i++) routeAt(i / (ROUTE_STEPS - 1)).multiplyScalar(1.006).toArray(route, i * 3);
      const gold = color("--color-accent-gold");
      dots(globe, route, 2.2, dotMaterial(gold, 0.4, 1));
      const trail = dots(globe, route, 3.4, dotMaterial(gold, 1, 1));
      const white = new THREE.Color("#ffffff");
      dots(globe, new Float32Array([...a.clone().multiplyScalar(1.006).toArray(), ...b.clone().multiplyScalar(1.006).toArray()]), 7, dotMaterial(white, 1, 1));

      // The arrow lives outside the globe: it never moves on screen.
      const arrowDots = new Float32Array(ARROW.length * 3);
      ARROW.forEach(([x, z], i) => arrowDots.set([x * 0.009, 0, z * 0.009], i * 3));
      const arrowMaterial = dotMaterial(white, 1, 0);
      const arrow = dots(tilt, arrowDots, 2.8, arrowMaterial);

      // Where the arrow sits on the globe and which way it points, found by casting rays through the frame.
      const under = new THREE.Vector3(0, 0, 1);
      const ahead = new THREE.Vector3(0, 1, 0);
      const raycaster = new THREE.Raycaster();
      const sphere = new THREE.Sphere(new THREE.Vector3(), 1);
      const surfaceAt = ([fx, fy]: readonly [number, number]) => {
        raycaster.setFromCamera(new THREE.Vector2(fx * 2 - 1, 1 - fy * 2), camera);
        return raycaster.ray.intersectSphere(sphere, new THREE.Vector3())?.normalize() ?? null;
      };

      // Huge globe: radius RADIUS x width, centred straight below APEX so the horizon peaks there.
      const resize = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        const radius = RADIUS * w;
        const cx = APEX[0] * w;
        const cy = radius + APEX[1] * h;
        const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
        const frame = (2 * radius * half) / Math.tan(Math.asin(1 / DISTANCE));
        renderer.setSize(w, h, false);
        camera.aspect = 1;
        camera.setViewOffset(frame, frame, frame / 2 - cx, frame / 2 - cy, w, h);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        const u = surfaceAt(ARROW_AT);
        const u2 = surfaceAt(ARROW_TOWARD);
        if (u && u2) {
          under.copy(u);
          ahead.copy(u2).sub(u.clone().multiplyScalar(u2.dot(u))).normalize();
        }
        arrow.position.copy(under).multiplyScalar(1.015);
        // Lay the chevron flat toward the camera and point it along the route's on-screen direction:
        // its forward axis is the route heading with the view direction taken out, so it never twists.
        const toCamera = camera.position.clone().sub(arrow.position).normalize();
        const forward = ahead.clone().sub(toCamera.clone().multiplyScalar(ahead.dot(toCamera))).normalize();
        arrow.up.copy(toCamera);
        arrow.lookAt(arrow.position.clone().add(forward));
      };

      // Turn the globe so route point s lies under the arrow, with the route heading the way the arrow points.
      const local = new THREE.Matrix4();
      const world = new THREE.Matrix4();
      const poseAt = (s: number) => {
        const r = routeAt(s);
        const t = new THREE.Vector3().crossVectors(axis, r).normalize();
        local.makeBasis(r, t, new THREE.Vector3().crossVectors(r, t));
        world.makeBasis(under, ahead, new THREE.Vector3().crossVectors(under, ahead));
        globe.quaternion.setFromRotationMatrix(world.multiply(local.transpose()));
      };

      const placeLabel = (label: HTMLSpanElement | null, end: Vec3) => {
        if (!label) return;
        const pos = globe.localToWorld(end.clone());
        const facing = pos.clone().normalize().dot(camera.position.clone().sub(pos).normalize());
        const screen = pos.project(camera);
        const half = label.offsetWidth / 2 + 8;
        const x = Math.min(el.clientWidth - half, Math.max(half, ((screen.x + 1) / 2) * el.clientWidth));
        const y = ((1 - screen.y) / 2) * el.clientHeight;
        label.style.transform = `translate(${x}px, ${y}px)`;
        label.style.opacity = facing > 0.08 && y > 8 && y < el.clientHeight - 24 ? "1" : "0";
      };

      // One frame of the loop at time t (seconds into the cycle).
      const render = (t: number) => {
        let s = 1;
        let shown = 1;
        let wave = -1;
        let drawn = 1;
        if (t < FLIGHT) {
          s = easeInOut(t / FLIGHT);
          drawn = s;
        } else if (t < FLIGHT + HOLD) {
          const since = t - FLIGHT;
          wave = since < WAVE ? since / WAVE : -1;
        } else if (t < FLIGHT + HOLD + RETURN) {
          s = 1 - easeInOut((t - FLIGHT - HOLD) / RETURN);
          shown = 0;
          drawn = 0;
        } else {
          s = 0;
          shown = (t - FLIGHT - HOLD - RETURN) / APPEAR;
          drawn = 0;
        }
        poseAt(s);
        landMaterial.uniforms.uWave.value = wave;
        seaMaterial.uniforms.uWave.value = wave;
        arrowMaterial.uniforms.uOpacity.value = shown;
        arrow.scale.setScalar(0.4 + 0.6 * shown);
        trail.geometry.setDrawRange(0, Math.round(drawn * (ROUTE_STEPS - 1)) + 1);
        tilt.updateMatrixWorld();
        renderer.render(scene, camera);
        placeLabel(fromRef.current, a);
        placeLabel(toRef.current, b);
      };

      let tiltX = 0;
      let tiltY = 0;
      const onPointer = (e: PointerEvent) => {
        const box = el.getBoundingClientRect();
        tiltY = ((e.clientX - box.left) / box.width - 0.5) * 0.08;
        tiltX = ((e.clientY - box.top) / box.height - 0.5) * 0.05;
      };
      el.addEventListener("pointermove", onPointer);

      // The loop pauses with the panel off screen and resumes where it stopped.
      let raf = 0;
      let visible = true;
      let elapsed = 0;
      let last = 0;
      const tick = (now: number) => {
        raf = 0;
        if (!visible) return;
        elapsed += last ? Math.min(0.1, (now - last) / 1000) : 0;
        last = now;
        tilt.rotation.x += (tiltX - tilt.rotation.x) * 0.06;
        tilt.rotation.y += (tiltY - tilt.rotation.y) * 0.06;
        render(elapsed % CYCLE);
        raf = requestAnimationFrame(tick);
      };

      const still = FLIGHT + WAVE; // arrived, wave spent
      const ro = new ResizeObserver(() => {
        resize();
        render(reduced ? still : elapsed % CYCLE);
      });
      ro.observe(el);
      resize();
      render(reduced ? still : 0);
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        last = 0;
        if (visible && !raf && !reduced) raf = requestAnimationFrame(tick);
      });
      io.observe(el);

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        el.removeEventListener("pointermove", onPointer);
        for (const d of disposables) d.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
    };

    const gate = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          gate.disconnect();
          start().catch(() => {
            // Without WebGL or the land file the panel keeps its copy; nothing else depends on it.
          });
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

  const label =
    "pointer-events-none absolute top-0 left-0 -translate-x-1/2 translate-y-3 whitespace-nowrap rounded-full bg-white/10 px-2.5 py-1 text-caption-1-semibold text-text-white opacity-0 backdrop-blur-sm transition-opacity duration-300";
  return (
    <div ref={host} className={className}>
      <span ref={fromRef} aria-hidden="true" className={label}>
        {fromLabel}
      </span>
      <span ref={toRef} aria-hidden="true" className={label}>
        {toLabel}
      </span>
    </div>
  );
}
