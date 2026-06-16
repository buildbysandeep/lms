"use client";

/**
 * VideoPlayer — production-grade learning video player.
 *
 * Built on the native <video> element + hls.js so we get full control over the
 * chrome (no heavy 3rd-party player bundle). Supports:
 *   - Adaptive-bitrate HLS (Cloudflare Stream) with native-HLS fallback (Safari)
 *   - Plain MP4 `src` fallback (R2 / legacy)
 *   - Resume to `startPositionSec`
 *   - Playback-speed control (0.5x – 2x)
 *   - Quality selection (Auto + per-rendition, via hls.js levels)
 *   - Captions <track> + toggle
 *   - Picture-in-picture + fullscreen
 *   - Keyboard shortcuts (space/k, j/l, ←/→, ↑/↓, m, f, c, 0–9)
 *   - Progress saving on interval / pause / tab-hide / unload (not just 10% jumps)
 *   - Auto-complete callback at ~92% watched
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type Hls from "hls.js";
import {
  Captions,
  CaptionsOff,
  Check,
  Gauge,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  Settings,
  Volume2,
  VolumeX,
} from "lucide-react";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const SAVE_INTERVAL_MS = 15_000;
const COMPLETE_THRESHOLD = 0.92;

type QualityLevel = { index: number; height: number; bitrate: number };

export function VideoPlayer({
  hlsUrl,
  src,
  poster,
  captionsUrl,
  startPositionSec = 0,
  onSaveProgress,
  onComplete,
  className,
}: {
  hlsUrl?: string | null;
  src?: string | null;
  poster?: string | null;
  captionsUrl?: string | null;
  startPositionSec?: number;
  /** Called to persist position (throttled: interval, pause, tab-hide, unload, end). */
  onSaveProgress?: (currentTime: number, duration: number) => void;
  /** Called once when the learner crosses the completion threshold. */
  onComplete?: () => void;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const resumedRef = useRef(false);
  const completedRef = useRef(false);
  const lastSaveRef = useRef(0);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [levels, setLevels] = useState<QualityLevel[]>([]);
  const [currentLevel, setCurrentLevel] = useState(-1); // -1 = Auto
  const [menu, setMenu] = useState<null | "speed" | "quality">(null);
  const [showControls, setShowControls] = useState(true);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ----- Source setup (hls.js or native) -----
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let cancelled = false;
    resumedRef.current = false;
    completedRef.current = false;

    async function setup() {
      if (!video) return;
      if (hlsUrl) {
        if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = hlsUrl; // native HLS (Safari/iOS)
        } else {
          const mod = await import("hls.js");
          if (cancelled) return;
          const HlsCtor = mod.default;
          if (HlsCtor.isSupported()) {
            const hls = new HlsCtor({ enableWorker: true });
            hlsRef.current = hls;
            hls.loadSource(hlsUrl);
            hls.attachMedia(video);
            hls.on(HlsCtor.Events.MANIFEST_PARSED, () => {
              setLevels(
                hls.levels.map((l, index) => ({
                  index,
                  height: l.height,
                  bitrate: l.bitrate,
                })),
              );
            });
            hls.on(HlsCtor.Events.LEVEL_SWITCHED, (_e, data) => {
              setCurrentLevel(hls.autoLevelEnabled ? -1 : data.level);
            });
          } else {
            video.src = hlsUrl;
          }
        }
      } else if (src) {
        video.src = src;
      }
    }
    void setup();

    return () => {
      cancelled = true;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [hlsUrl, src]);

  // Keep the latest callbacks in refs so save/complete handlers stay stable
  // (the parent passes inline closures that change identity every render).
  const saveCbRef = useRef(onSaveProgress);
  const completeCbRef = useRef(onComplete);
  useEffect(() => {
    saveCbRef.current = onSaveProgress;
    completeCbRef.current = onComplete;
  }, [onSaveProgress, onComplete]);

  // ----- Progress saving helpers -----
  const save = useCallback(() => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    saveCbRef.current?.(v.currentTime, v.duration);
    lastSaveRef.current = Date.now();
  }, []);

  const maybeComplete = useCallback((cur: number, dur: number) => {
    if (!completedRef.current && dur > 0 && cur / dur >= COMPLETE_THRESHOLD) {
      completedRef.current = true;
      completeCbRef.current?.();
    }
  }, []);

  // Save on tab-hide and page unload so we never lose the position.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") save();
    };
    window.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", save);
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", save);
      window.removeEventListener("pagehide", save);
      save(); // save on unmount (route change)
    };
  }, [save]);

  // ----- Fullscreen sync -----
  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // ----- Controls -----
  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  }, []);

  const seekBy = useCallback((delta: number) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    v.currentTime = Math.min(v.duration, Math.max(0, v.currentTime + delta));
  }, []);

  const setVol = useCallback((val: number) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = Math.min(1, Math.max(0, val));
    v.volume = clamped;
    v.muted = clamped === 0;
  }, []);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
  }, []);

  const changeSpeed = useCallback((rate: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = rate;
    setSpeed(rate);
    setMenu(null);
  }, []);

  const changeQuality = useCallback((levelIndex: number) => {
    const hls = hlsRef.current;
    if (hls) {
      hls.currentLevel = levelIndex; // -1 = auto
      setCurrentLevel(levelIndex);
    }
    setMenu(null);
  }, []);

  const toggleCaptions = useCallback(() => {
    const v = videoRef.current;
    if (!v || !v.textTracks.length) return;
    const track = v.textTracks[0];
    const next = track.mode !== "showing";
    track.mode = next ? "showing" : "disabled";
    setCaptionsOn(next);
  }, []);

  const togglePiP = useCallback(async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v.requestPictureInPicture();
    } catch {
      /* PiP not supported / denied */
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen();
  }, []);

  // ----- Keyboard shortcuts -----
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      // Ignore when typing in a field.
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "j":
          seekBy(-10);
          break;
        case "l":
          seekBy(10);
          break;
        case "arrowleft":
          seekBy(-5);
          break;
        case "arrowright":
          seekBy(5);
          break;
        case "arrowup":
          e.preventDefault();
          setVol((videoRef.current?.volume ?? 0) + 0.1);
          break;
        case "arrowdown":
          e.preventDefault();
          setVol((videoRef.current?.volume ?? 0) - 0.1);
          break;
        case "m":
          toggleMute();
          break;
        case "f":
          toggleFullscreen();
          break;
        case "c":
          toggleCaptions();
          break;
        default:
          if (/^[0-9]$/.test(e.key)) {
            const v = videoRef.current;
            if (v?.duration) v.currentTime = (Number(e.key) / 10) * v.duration;
          }
      }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [togglePlay, seekBy, setVol, toggleMute, toggleFullscreen, toggleCaptions]);

  // ----- Auto-hide controls -----
  const nudgeControls = useCallback(() => {
    setShowControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (!videoRef.current?.paused) setShowControls(false);
    }, 2800);
  }, []);

  function onLoadedMetadata() {
    const v = videoRef.current;
    if (!v) return;
    setDuration(v.duration || 0);
    setReady(true);
    if (!resumedRef.current && startPositionSec > 0 && startPositionSec < v.duration - 5) {
      v.currentTime = startPositionSec;
    }
    resumedRef.current = true;
    // Sync captions default state.
    if (v.textTracks.length) {
      setCaptionsOn(v.textTracks[0].mode === "showing");
    }
  }

  function onTimeUpdate() {
    const v = videoRef.current;
    if (!v) return;
    setCurrent(v.currentTime);
    if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1));
    maybeComplete(v.currentTime, v.duration);
    // Periodic save.
    if (Date.now() - lastSaveRef.current >= SAVE_INTERVAL_MS) save();
  }

  const pct = duration ? (current / duration) * 100 : 0;
  const bufPct = duration ? (buffered / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      className={`group relative bg-black outline-none ${className ?? ""}`}
      onMouseMove={nudgeControls}
      onMouseLeave={() => playing && setShowControls(false)}
      onClick={(e) => {
        // Click on the video area (not controls) toggles play.
        if (e.target === videoRef.current) togglePlay();
      }}
    >
      <video
        ref={videoRef}
        playsInline
        poster={poster ?? undefined}
        // Only opt into CORS mode when we actually need cross-origin captions.
        // Forcing it otherwise makes plain MP4 sources (e.g. a public R2/CDN
        // bucket without CORS headers) fail to load entirely.
        crossOrigin={captionsUrl ? "anonymous" : undefined}
        className="h-full w-full"
        onClick={togglePlay}
        onLoadedMetadata={onLoadedMetadata}
        onTimeUpdate={onTimeUpdate}
        onPlay={() => {
          setPlaying(true);
          nudgeControls();
        }}
        onPause={() => {
          setPlaying(false);
          setShowControls(true);
          save();
        }}
        onEnded={() => {
          setPlaying(false);
          save();
          maybeComplete(duration, duration);
        }}
        onVolumeChange={() => {
          const v = videoRef.current;
          if (!v) return;
          setVolume(v.volume);
          setMuted(v.muted);
        }}
      >
        {captionsUrl && (
          <track kind="captions" src={captionsUrl} srcLang="en" label="English" />
        )}
      </video>

      {/* Center play overlay */}
      {!playing && ready && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play"
          className="absolute inset-0 flex items-center justify-center"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition hover:scale-110">
            <Play className="ml-1 h-7 w-7" fill="currentColor" />
          </span>
        </button>
      )}

      {/* Controls bar */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-8 transition-opacity ${
          showControls || !playing ? "opacity-100" : "opacity-0"
        }`}
      >
        {/* Seek bar */}
        <div
          className="group/seek relative mb-2 h-1.5 cursor-pointer rounded-full bg-white/25"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const v = videoRef.current;
            if (v?.duration) v.currentTime = ((e.clientX - rect.left) / rect.width) * v.duration;
          }}
        >
          <div className="absolute inset-y-0 left-0 rounded-full bg-white/30" style={{ width: `${bufPct}%` }} />
          <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${pct}%` }}>
            <span className="absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-white opacity-0 transition group-hover/seek:opacity-100" />
          </div>
        </div>

        <div className="flex items-center gap-2 text-white">
          <CtrlBtn onClick={togglePlay} label={playing ? "Pause" : "Play"}>
            {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </CtrlBtn>

          {/* Volume */}
          <div className="flex items-center gap-1">
            <CtrlBtn onClick={toggleMute} label={muted ? "Unmute" : "Mute"}>
              {muted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </CtrlBtn>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => setVol(Number(e.target.value))}
              aria-label="Volume"
              className="h-1 w-16 cursor-pointer accent-white"
            />
          </div>

          <span className="ml-1 text-xs font-medium tabular-nums text-white/90">
            {fmt(current)} / {fmt(duration)}
          </span>

          <div className="ml-auto flex items-center gap-1">
            {/* Captions */}
            {captionsUrl && (
              <CtrlBtn onClick={toggleCaptions} label="Captions" active={captionsOn}>
                {captionsOn ? <Captions className="h-5 w-5" /> : <CaptionsOff className="h-5 w-5" />}
              </CtrlBtn>
            )}

            {/* Speed */}
            <div className="relative">
              <CtrlBtn onClick={() => setMenu(menu === "speed" ? null : "speed")} label="Playback speed">
                <Gauge className="h-5 w-5" />
              </CtrlBtn>
              {menu === "speed" && (
                <Menu>
                  {SPEEDS.map((s) => (
                    <MenuItem key={s} active={s === speed} onClick={() => changeSpeed(s)}>
                      {s === 1 ? "Normal" : `${s}×`}
                    </MenuItem>
                  ))}
                </Menu>
              )}
            </div>

            {/* Quality (only when hls levels exist) */}
            {levels.length > 0 && (
              <div className="relative">
                <CtrlBtn onClick={() => setMenu(menu === "quality" ? null : "quality")} label="Quality">
                  <Settings className="h-5 w-5" />
                </CtrlBtn>
                {menu === "quality" && (
                  <Menu>
                    <MenuItem active={currentLevel === -1} onClick={() => changeQuality(-1)}>
                      Auto
                    </MenuItem>
                    {levels
                      .slice()
                      .sort((a, b) => b.height - a.height)
                      .map((l) => (
                        <MenuItem
                          key={l.index}
                          active={currentLevel === l.index}
                          onClick={() => changeQuality(l.index)}
                        >
                          {l.height}p
                        </MenuItem>
                      ))}
                  </Menu>
                )}
              </div>
            )}

            <CtrlBtn onClick={togglePiP} label="Picture in picture">
              <PictureInPicture2 className="h-5 w-5" />
            </CtrlBtn>

            <CtrlBtn onClick={toggleFullscreen} label="Fullscreen">
              {fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
            </CtrlBtn>
          </div>
        </div>
      </div>
    </div>
  );
}

function CtrlBtn({
  onClick,
  label,
  active,
  children,
}: {
  onClick: () => void;
  label: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-white/15 ${
        active ? "text-primary" : "text-white"
      }`}
    >
      {children}
    </button>
  );
}

function Menu({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute bottom-11 right-0 min-w-[140px] overflow-hidden rounded-xl bg-black/90 py-1 text-sm text-white shadow-xl backdrop-blur">
      {children}
    </div>
  );
}

function MenuItem({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left hover:bg-white/10"
    >
      <span>{children}</span>
      {active && <Check className="h-4 w-4 text-primary" />}
    </button>
  );
}

function fmt(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return h > 0 ? `${h}:${mm}:${String(s).padStart(2, "0")}` : `${mm}:${String(s).padStart(2, "0")}`;
}
