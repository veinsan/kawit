"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

// Sundanese Pelog Degung scale (da-mi-na-ti-la) in bright highland D tuning
const DEGUNG = [
  293.66, // 0: D4 (da)
  329.63, // 1: E4 (mi)
  392.0,  // 2: G4 (na)
  440.0,  // 3: A4 (ti)
  493.88, // 4: B4 (la)
  587.33, // 5: D5 (da')
  659.25, // 6: E5 (mi')
  783.99, // 7: G5 (na')
  880.0,  // 8: A5 (ti')
];

// Upbeat 16-step Sundanese Angklung + Gamelan Degung rhythmic cycle (~120 BPM, 250ms per 8th-note step)
// -1 = rest
const ANGKLUNG_PATTERNS: number[][] = [
  [5, -1, 6, 5, 4, -1, 2, 3, 5, 6, 7, -1, 6, 5, 4, 2],
  [7, -1, 6, 5, 3, -1, 2, 3, 5, -1, 6, 7, 8, 7, 6, 5],
  [2, 3, 5, -1, 6, 5, 4, 2, 3, 5, 6, -1, 5, 4, 2, -1],
  [5, 7, 6, 5, 4, 2, 3, 5, 6, 7, 8, 6, 5, 4, 3, 2],
];

// Interlocking Bonang / Saron gamelan counter-pattern (syncopated metallic shimmer)
const GAMELAN_PATTERN: number[] = [
  2, 5, -1, 3, 2, 4, -1, 5, 2, -1, 5, 4, 3, -1, 2, 3,
];

// Kendang Sunda 16-step upbeat groove: "D" = dung (low), "P" = pak (crisp slap), "T" = ting (light rim)
const KENDANG_PATTERN = [
  "D", "", "P", "T", "D", "", "P", "", "D", "T", "P", "", "D", "P", "T", "P",
] as const;

function createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.015) * 0.85;
  }
  return buffer;
}

/** Crisp shaken bamboo Angklung note (fundamental + octave + rapid bamboo shake tremolo). */
function playAngklung(ctx: AudioContext, dest: AudioNode, freq: number, duration = 0.42, volume = 0.13) {
  const now = ctx.currentTime;

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = "triangle";
  osc2.type = "sine";
  osc1.frequency.setValueAtTime(freq, now);
  osc2.frequency.setValueAtTime(freq * 2, now);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(freq * 1.5, now);
  filter.Q.setValueAtTime(1.9, now);

  // Rapid bamboo rattle tremolo (~16 Hz for upbeat feel)
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.setValueAtTime(15.5 + Math.random() * 2.5, now);
  lfoGain.gain.setValueAtTime(0.36, now);

  const shake = ctx.createGain();
  shake.gain.setValueAtTime(0.64, now);
  lfo.connect(lfoGain).connect(shake.gain);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(volume, now + 0.028);
  env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  const osc2Gain = ctx.createGain();
  osc2Gain.gain.setValueAtTime(0.42, now);

  osc1.connect(filter);
  osc2.connect(osc2Gain).connect(filter);
  filter.connect(shake).connect(env).connect(dest);

  osc1.start(now);
  osc2.start(now);
  lfo.start(now);

  const stopAt = now + duration + 0.04;
  osc1.stop(stopAt);
  osc2.stop(stopAt);
  lfo.stop(stopAt);
}

/** Bronze Gamelan (Saron / Bonang) strike with authentic metallic harmonic overtone. */
function playGamelan(ctx: AudioContext, dest: AudioNode, freq: number, volume = 0.085) {
  const now = ctx.currentTime;

  const body = ctx.createOscillator();
  const shimmer = ctx.createOscillator();
  const chime = ctx.createOscillator();
  body.type = "sine";
  shimmer.type = "sine";
  chime.type = "triangle";

  // Slight detuned pair + inharmonic bronze overtone (2.76x) creates real gamelan ombak shimmer
  body.frequency.setValueAtTime(freq, now);
  shimmer.frequency.setValueAtTime(freq * 1.006, now);
  chime.frequency.setValueAtTime(freq * 2.76, now);

  const chimeGain = ctx.createGain();
  chimeGain.gain.setValueAtTime(0.24, now);
  chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(volume, now + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

  body.connect(env);
  shimmer.connect(env);
  chime.connect(chimeGain).connect(env);
  env.connect(dest);

  body.start(now);
  shimmer.start(now);
  chime.start(now);

  const stopAt = now + 0.76;
  body.stop(stopAt);
  shimmer.stop(stopAt);
  chime.stop(stopAt);
}

/** Deep resonant Gong Ageng accent at the start of every cycle. */
function playGong(ctx: AudioContext, dest: AudioNode) {
  const now = ctx.currentTime;
  const o1 = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  o1.type = "sine";
  o2.type = "sine";
  o1.frequency.setValueAtTime(73.42, now); // D2
  o2.frequency.setValueAtTime(75.1, now);  // slow bronze ombak beat (~1.7 Hz)

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(0.11, now + 0.06);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

  o1.connect(env);
  o2.connect(env);
  env.connect(dest);

  o1.start(now);
  o2.start(now);
  o1.stop(now + 2.9);
  o2.stop(now + 2.9);
}

/** Sundanese Kendang percussion (dung / pak / ting) for an upbeat groove. */
function playKendang(ctx: AudioContext, dest: AudioNode, noiseBuf: AudioBuffer, hit: "D" | "P" | "T") {
  const now = ctx.currentTime;
  if (hit === "D") {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.14);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.12, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(env).connect(dest);
    osc.start(now);
    osc.stop(now + 0.21);
    return;
  }

  // Crisp drum skin slap ("P" or lighter "T")
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(hit === "P" ? 780 : 1250, now);
  filter.Q.setValueAtTime(2.6, now);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(hit === "P" ? 0.085 : 0.045, now + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0001, now + (hit === "P" ? 0.075 : 0.045));

  src.connect(filter).connect(env).connect(dest);
  src.start(now);
  src.stop(now + 0.09);
}

// The visitor's choice, kept on this device; AUDIO_EVENT tells this tab it changed.
const AUDIO_KEY = "kawit-audio";
const AUDIO_EVENT = "kawit:audio-preference";

function subscribePreference(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(AUDIO_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(AUDIO_EVENT, onChange);
  };
}

export function PrianganAudio() {
  // Off until the visitor turns it on: sound that starts by itself startles people and covers a narrated demo.
  const enabled = useSyncExternalStore(subscribePreference, () => localStorage.getItem(AUDIO_KEY) === "on", () => false);
  const [unlocked, setUnlocked] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const echoRef = useRef<GainNode | null>(null);
  const noiseRef = useRef<AudioBuffer | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef({ pattern: 0, beat: 0 });
  const activeRef = useRef(false);
  const enabledRef = useRef(false);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const suspendAudio = useCallback(() => {
    activeRef.current = false;
    stopTimer();
    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (ctx && master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      timerRef.current = window.setTimeout(() => {
        if (!activeRef.current && ctx.state === "running") {
          void ctx.suspend();
        }
      }, 400);
    }
  }, [stopTimer]);

  const startEngine = useCallback(async () => {
    if (activeRef.current || !enabledRef.current) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    let ctx = ctxRef.current;
    if (!ctx || ctx.state === "closed") {
      ctx = new AudioCtx();
      ctxRef.current = ctx;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);
      masterRef.current = master;

      // Warm Sundanese highland resonance (subtle delay echo)
      const echoInput = ctx.createGain();
      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.24, ctx.currentTime);
      const feedback = ctx.createGain();
      feedback.gain.setValueAtTime(0.26, ctx.currentTime);
      const echoFilter = ctx.createBiquadFilter();
      echoFilter.type = "lowpass";
      echoFilter.frequency.setValueAtTime(2400, ctx.currentTime);

      echoInput.connect(master);
      echoInput.connect(delay);
      delay.connect(echoFilter).connect(feedback).connect(delay);
      echoFilter.connect(master);
      echoRef.current = echoInput;

      // Soft sawah breeze bed underneath
      const noiseBuf = createNoiseBuffer(ctx, 3.0);
      noiseRef.current = noiseBuf;

      const wind = ctx.createBufferSource();
      wind.buffer = noiseBuf;
      wind.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.setValueAtTime(480, ctx.currentTime);
      windFilter.Q.setValueAtTime(0.9, ctx.currentTime);
      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.028, ctx.currentTime);
      wind.connect(windFilter).connect(windGain).connect(master);
      wind.start();
    }

    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }

    if (ctx.state !== "running") return;

    const master = masterRef.current;
    if (master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.linearRampToValueAtTime(0.85, now + 0.35);
    }

    activeRef.current = true;
    setUnlocked(true);
    stopTimer();

    function tickBeat() {
      if (!activeRef.current) return;
      const c = ctxRef.current;
      const echo = echoRef.current;
      const noise = noiseRef.current;
      if (!c || !echo || !noise) return;

      const { pattern, beat } = stepRef.current;
      const angklungIdx = ANGKLUNG_PATTERNS[pattern][beat];
      const gamelanIdx = GAMELAN_PATTERN[beat];
      const kendangHit = KENDANG_PATTERN[beat];

      // 1. Gong Ageng on beat 0 of every 16-beat cycle
      if (beat === 0) {
        playGong(c, echo);
      }
      // 2. Upbeat Angklung melody + harmony on strong beats
      if (angklungIdx >= 0) {
        playAngklung(c, echo, DEGUNG[angklungIdx], 0.44, 0.13);
        if (beat % 4 === 0 && angklungIdx >= 2) {
          playAngklung(c, echo, DEGUNG[angklungIdx - 2], 0.52, 0.065);
        }
      }
      // 3. Interlocking Bronze Gamelan (Saron/Bonang)
      if (gamelanIdx >= 0) {
        playGamelan(c, echo, DEGUNG[gamelanIdx], 0.075);
      }
      // 4. Kendang Sunda groove
      if (kendangHit) {
        playKendang(c, echo, noise, kendangHit);
      }

      stepRef.current.beat = (beat + 1) % 16;
      if (stepRef.current.beat === 0) {
        stepRef.current.pattern = (pattern + 1) % ANGKLUNG_PATTERNS.length;
      }

      // ~122 BPM upbeat eighth-note pulse (~246ms per step)
      timerRef.current = window.setTimeout(tickBeat, 246);
    }

    tickBeat();
  }, [stopTimer]);

  // Attempt autoplay immediately on mount; if browser requires user gesture, unlock on first interaction
  useEffect(() => {
    void startEngine();

    const unlockOnGesture = () => {
      if (enabledRef.current && !activeRef.current) {
        void startEngine();
      }
    };

    const onStartAudio = () => {
      if (enabledRef.current && !activeRef.current) {
        void startEngine();
      }
    };

    const onChime = (ev: Event) => {
      if (!activeRef.current || !ctxRef.current || !echoRef.current) return;
      const custom = ev as CustomEvent<{ index?: number }>;
      const idx = (custom.detail?.index ?? 0) % DEGUNG.length;
      playGamelan(ctxRef.current, echoRef.current, DEGUNG[idx], 0.09);
    };

    const onVisibility = () => {
      if (document.hidden && activeRef.current) {
        suspendAudio();
      } else if (!document.hidden && enabledRef.current && !activeRef.current) {
        void startEngine();
      }
    };

    window.addEventListener("pointerdown", unlockOnGesture, { passive: true });
    window.addEventListener("click", unlockOnGesture, { passive: true });
    window.addEventListener("touchstart", unlockOnGesture, { passive: true });
    window.addEventListener("keydown", unlockOnGesture, { passive: true });
    window.addEventListener("kawit:start-audio", onStartAudio);
    window.addEventListener("kawit:chime", onChime);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("click", unlockOnGesture);
      window.removeEventListener("touchstart", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
      window.removeEventListener("kawit:start-audio", onStartAudio);
      window.removeEventListener("kawit:chime", onChime);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [startEngine, suspendAudio]);

  useEffect(() => {
    return () => {
      stopTimer();
      activeRef.current = false;
      const ctx = ctxRef.current;
      ctxRef.current = null;
      masterRef.current = null;
      echoRef.current = null;
      noiseRef.current = null;
      if (ctx && ctx.state !== "closed") {
        void ctx.close();
      }
    };
  }, [stopTimer]);

  // The stored choice drives the engine; a browser may still hold the sound until a gesture.
  useEffect(() => {
    enabledRef.current = enabled;
    if (enabled) void startEngine();
    else if (activeRef.current) suspendAudio();
  }, [enabled, startEngine, suspendAudio]);

  const toggle = () => {
    // On but still blocked by the browser: this click is the gesture that unlocks it.
    if (enabled && !activeRef.current) {
      void startEngine();
      return;
    }
    localStorage.setItem(AUDIO_KEY, enabled ? "off" : "on");
    window.dispatchEvent(new Event(AUDIO_EVENT));
  };

  const isPlaying = enabled && unlocked;

  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        toggle();
      }}
      aria-pressed={enabled}
      aria-label={enabled ? "Matikan musik angklung dan gamelan" : "Nyalakan musik angklung dan gamelan"}
      className={`fixed right-3 bottom-[92px] z-40 inline-flex h-10 items-center gap-2 rounded-full border px-3 text-body-2-semibold shadow-[0_14px_34px_-12px_rgba(4,20,15,0.65)] backdrop-blur-xl outline-none transition-[transform,background-color,border-color,color] duration-200 ease-[var(--ease-out-expo)] hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 focus-visible:ring-offset-accent-950 active:scale-[0.98] print:hidden sm:right-6 sm:bottom-[86px] sm:px-3.5 ${
        enabled
          ? "border-accent-gold/75 bg-accent-900/95 text-text-white"
          : "border-accent-gold/35 bg-accent-950/85 text-text-white/75 hover:border-accent-gold/65 hover:text-text-white"
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex size-5 items-center justify-center rounded-full ${
          enabled ? "bg-accent-gold/25 text-accent-gold" : "bg-white/10 text-accent-200"
        }`}
      >
        {isPlaying ? (
          <span className="flex h-3 items-end gap-[2px]">
            <span className="h-2 w-[2px] animate-[pulse_0.65s_ease-in-out_infinite] rounded-full bg-current" />
            <span className="h-3 w-[2px] animate-[pulse_0.5s_ease-in-out_0.1s_infinite] rounded-full bg-current" />
            <span className="h-1.5 w-[2px] animate-[pulse_0.75s_ease-in-out_0.2s_infinite] rounded-full bg-current" />
          </span>
        ) : (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {enabled ? (
              <>
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </>
            ) : (
              <>
                <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                <line x1="22" x2="16" y1="9" y2="15" />
                <line x1="16" x2="22" y1="9" y2="15" />
              </>
            )}
          </svg>
        )}
      </span>
      <span className="hidden sm:inline">{enabled ? "Angklung · Aktif" : "Audio Mati"}</span>
      <span className="sm:hidden">{enabled ? "Aktif" : "Mati"}</span>
    </button>
  );
}
