"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type Cue =
  | "tap"
  | "switch"
  | "lift"
  | "lower"
  | "step"
  | "run"
  | "key"
  | "brew"
  | "drip"
  | "cup"
  | "water"
  | "sleep"
  | "wave"
  | "cheer"
  | "toss"
  | "bounce"
  | "serve"
  | "wall"
  | "paddle"
  | "tile"
  | "miss"
  | "over"
  | "win";

const pulses: Partial<Record<Cue, number>> = {
  tap: 7,
  serve: 10,
  paddle: 12,
  tile: 16,
  miss: 28,
  over: 45,
  win: 38,
};

// One context per studio visit, created only in a gesture after opting in.
// No audio timers. The room and game clocks decide when to emit each cue.
function createFeedback() {
  let ctx: AudioContext | undefined;
  let noise: AudioBuffer | undefined;
  let master: GainNode | undefined;
  let sound = false,
    vibration = false,
    lastPulse = -Infinity;
  function unlock() {
    if (!sound || document.hidden) return;
    try {
      if (!ctx || ctx.state === "closed") {
        ctx = new AudioContext();
        master = ctx.createGain();
        master.gain.value = 0.42;
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
    } catch {
      // Audio may be blocked by the host. Keep the simulation usable.
      dispose();
    }
  }
  function dispose() {
    if (ctx && ctx.state !== "closed") void ctx.close().catch(() => {});
    ctx = noise = master = undefined;
  }
  function play(cue: Cue, strength = 1) {
    if (document.hidden) return;
    const ms = pulses[cue];
    if (ms && vibration && performance.now() - lastPulse >= 65) {
      lastPulse = performance.now();
      try {
        navigator.vibrate(ms);
      } catch {
        /* Unsupported in some embedded views. */
      }
    }
    if (!sound || !ctx || !master || !noise || ctx.state !== "running") return;
    synth(ctx, master, noise, cue, strength);
  }
  function configure(audio: boolean, haptic: boolean) {
    sound = audio;
    vibration = haptic;
    if (!audio) dispose();
  }
  function visibility() {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend().catch(() => {});
    else unlock();
  }
  return { unlock, play, configure, dispose, visibility };
}

function synth(
  ctx: AudioContext,
  output: GainNode,
  noise: AudioBuffer,
  cue: Cue,
  strength: number,
) {
  const now = ctx.currentTime;
  const variation = 0.92 + 0.16 * Math.random();
  function envelope(duration: number, volume: number, attack = 0.003) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume * strength, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    gain.connect(output);
    return gain;
  }
  function tone(
    from: number,
    to: number,
    length: number,
    volume: number,
    type: OscillatorType = "sine",
  ) {
    const source = ctx.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, now);
    source.frequency.exponentialRampToValueAtTime(to, now + length);
    source.connect(envelope(length, volume));
    source.start(now);
    source.stop(now + length);
  }
  function texture(hz: number, length: number, volume: number, attack = 0.002) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = hz * variation;
    source.connect(band).connect(envelope(length, volume, attack));
    source.start(now, Math.random() * (1 - length), length);
  }
  switch (cue) {
    case "tap":
      return tone(720, 380, 0.052, 0.085);
    case "switch":
      texture(3600, 0.058, 0.34);
      return tone(530, 210, 0.065, 0.12);
    case "lift":
    case "lower":
      texture(740, 0.72, 0.12, 0.08);
      return tone(
        cue === "lift" ? 99 : 175,
        cue === "lift" ? 175 : 99,
        0.85,
        0.1,
        "triangle",
      );
    case "step":
    case "run":
      texture(cue === "run" ? 860 : 540, 0.125, 0.35);
      return tone(152 * variation, 63, 0.135, 0.16);
    case "key":
      texture(2850, 0.045, 0.19);
      return tone(490 * variation, 295, 0.048, 0.068, "triangle");
    case "brew":
      texture(3200, 0.92, 0.17, 0.17);
      return tone(92, 130, 0.72, 0.09, "triangle");
    case "drip":
      texture(1440, 0.25, 0.11, 0.04);
      return tone(420 * variation, 890, 0.09, 0.053);
    case "cup":
      texture(2900, 0.06, 0.2);
      return tone(1730, 1710, 0.24, 0.063);
    case "water":
      return texture(2150, 0.83, 0.21, 0.145);
    case "sleep":
      return texture(380, 0.75, 0.22, 0.08);
    case "wave":
      return tone(330, 740, 0.18, 0.079);
    case "cheer":
      return tone(450, 1490, 0.32, 0.14, "triangle");
    case "toss":
      return texture(650, 0.19, 0.4, 0.035);
    case "bounce":
      texture(690, 0.1, 0.36);
      return tone(216, 81, 0.22, 0.31);
    case "serve":
      return tone(220, 880, 0.17, 0.18, "triangle");
    case "wall":
      return tone(420, 305, 0.072, 0.12);
    case "paddle":
      return tone(180, 375, 0.14, 0.23);
    case "tile":
      texture(3200, 0.1, 0.25);
      return tone(810, 1570, 0.17, 0.16);
    case "miss":
      return tone(292, 83, 0.34, 0.19, "triangle");
    case "over":
      return tone(330, 46, 0.62, 0.22, "triangle");
    case "win":
      texture(4400, 0.37, 0.2);
      return tone(295, 2130, 0.52, 0.25, "triangle");
  }
}

const defaults = { sound: false, haptics: false };
type Setting = keyof typeof defaults;
const subscribe = () => () => {};
function available() {
  return {
    sound: typeof AudioContext === "function",
    haptics: typeof navigator !== "undefined" && typeof navigator.vibrate === "function",
  };
}
function readSettings() {
  const supported = available();
  function saved(key: Setting) {
    try {
      return supported[key] && localStorage.getItem("studio." + key) === "on";
    } catch {
      return false;
    }
  }
  return { sound: saved("sound"), haptics: saved("haptics") };
}

export function useFeedback(active: boolean) {
  const [engine] = useState(createFeedback);
  const [settings, setSettings] = useState(readSettings);
  // Server markup stays neutral until the browser reports its capabilities.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const supported = hydrated ? available() : defaults;
  useEffect(() => {
    engine.configure(settings.sound, settings.haptics);
  }, [engine, settings]);
  useEffect(() => {
    if (!active) return;
    document.addEventListener("visibilitychange", engine.visibility);
    document.addEventListener("pointerdown", engine.unlock, true);
    document.addEventListener("keydown", engine.unlock, true);
    return () => {
      document.removeEventListener("visibilitychange", engine.visibility);
      document.removeEventListener("pointerdown", engine.unlock, true);
      document.removeEventListener("keydown", engine.unlock, true);
      engine.dispose();
    };
  }, [engine, active]);
  function toggle(key: Setting) {
    const next = { ...settings, [key]: !settings[key] };
    engine.configure(next.sound, next.haptics);
    setSettings(next);
    try {
      localStorage.setItem("studio." + key, next[key] ? "on" : "off");
    } catch {
      /* Session only. */
    }
    if (next[key]) {
      engine.unlock();
      engine.play(key === "sound" ? "wave" : "tap");
    }
  }
  return { engine, settings, supported, toggle };
}
