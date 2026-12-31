import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Check,
  Heart,
  ImagePlus,
  MessageCircleHeart,
  Music,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  VolumeX,
  X,
} from 'lucide-react';
import type { QualityTier } from '@/config/sceneConfig';
import { useGameStore } from '@/store/useGameStore';
import { usePerformanceTier } from '@/hooks/usePerformanceTier';
import type { SofaPose } from '../types';
import { DEFAULT_SONGS, usePlayableGameStore } from '../usePlayableGameStore';
import { INTERACTABLE_ZONES, WORLD_POSITIONS } from '../worldLayout';

function VirtualJoystick() {
  const setJoystick = usePlayableGameStore((s) => s.setJoystick);
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const draggingRef = useRef(false);

  const updateStick = (clientX: number, clientY: number) => {
    if (!baseRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    setJoystick(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    draggingRef.current = false;
    setKnob({ x: 0, y: 0 });
    setJoystick(0, 0);
  };

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          e.stopPropagation();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={resetStick}
        className="w-22 h-22 rounded-full bg-slate-900/45 border border-white/25 backdrop-blur-md flex items-center justify-center touch-none cursor-grab active:cursor-grabbing shadow-xl"
        aria-label="Walk joystick"
      >
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="w-9 h-9 rounded-full bg-white/85 shadow-md border border-pink-200 pointer-events-none transition-transform duration-75"
        />
      </div>
      <span className="text-[10px] text-white/80 drop-shadow">WASD / Drag</span>
    </div>
  );
}

function CountdownBadge() {
  const currentYearLabel = usePlayableGameStore((s) => s.currentYearLabel);
  const targetYearLabel = usePlayableGameStore((s) => s.targetYearLabel);
  const countdownTarget = usePlayableGameStore((s) => s.countdownTarget);
  const isNewYearArrived = usePlayableGameStore((s) => s.isNewYearArrived);
  const setNewYearArrived = usePlayableGameStore((s) => s.setNewYearArrived);

  const [timeLeft, setTimeLeft] = useState({ d: 0, h: 0, m: 0, s: 0 });

  useEffect(() => {
    const tick = () => {
      const targetMs = new Date(countdownTarget).getTime();
      const diff = targetMs - Date.now();
      if (!Number.isFinite(targetMs)) return;

      if (diff <= 0) {
        setTimeLeft({ d: 0, h: 0, m: 0, s: 0 });
        if (!usePlayableGameStore.getState().isNewYearArrived) {
          setNewYearArrived(true);
        }
        return;
      }

      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft({ d, h, m, s });
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [countdownTarget, setNewYearArrived]);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div
      className="glass-panel rounded-full px-3.5 py-1.5 flex items-center gap-2 text-[11px] sm:text-xs text-amber-50 shadow-lg"
      aria-label="New Year countdown"
    >
      {isNewYearArrived ? (
        <span className="font-semibold text-amber-200">
          🎉 Happy New Year {targetYearLabel}!
        </span>
      ) : (
        <>
          <span className="font-bold text-amber-300">{currentYearLabel}</span>
          <span className="text-white/50">→</span>
          <span className="font-bold text-pink-200">{targetYearLabel}</span>
          <span className="font-mono font-semibold tracking-wider text-white bg-white/10 px-2 py-0.5 rounded-full">
            {timeLeft.d > 0 ? `${timeLeft.d}d ` : ''}
            {pad(timeLeft.h)}:{pad(timeLeft.m)}:{pad(timeLeft.s)}
          </span>
        </>
      )}
    </div>
  );
}

export function GameHUD() {
  const boyName = usePlayableGameStore((s) => s.boyName);
  const girlName = usePlayableGameStore((s) => s.girlName);
  const girlNickname = usePlayableGameStore((s) => s.girlNickname);
  const showNicknamePrimary = usePlayableGameStore((s) => s.showNicknamePrimary);

  const currentYearLabel = usePlayableGameStore((s) => s.currentYearLabel);
  const targetYearLabel = usePlayableGameStore((s) => s.targetYearLabel);
  const countdownTarget = usePlayableGameStore((s) => s.countdownTarget);
  const isNewYearArrived = usePlayableGameStore((s) => s.isNewYearArrived);

  const mode = usePlayableGameStore((s) => s.mode);
  const sofaPose = usePlayableGameStore((s) => s.sofaPose);
  const setSofaPose = usePlayableGameStore((s) => s.setSofaPose);
  const vehicleSeated = usePlayableGameStore((s) => s.vehicleSeated);
  const toggleVehicleSeated = usePlayableGameStore((s) => s.toggleVehicleSeated);
  const nearbyZone = usePlayableGameStore((s) => s.nearbyZone);

  const isMusicPlaying = usePlayableGameStore((s) => s.isMusicPlaying);
  const currentSongIndex = usePlayableGameStore((s) => s.currentSongIndex);
  const customizerOpen = usePlayableGameStore((s) => s.customizerOpen);
  const holdingHands = usePlayableGameStore((s) => s.holdingHands);
  const hugStatus = usePlayableGameStore((s) => s.hugStatus);
  const dancing = usePlayableGameStore((s) => s.dancing);
  const isHugBusy = hugStatus !== 'idle';
  const memories = usePlayableGameStore((s) => s.memories);

  const setBoyName = usePlayableGameStore((s) => s.setBoyName);
  const setGirlName = usePlayableGameStore((s) => s.setGirlName);
  const setGirlNickname = usePlayableGameStore((s) => s.setGirlNickname);
  const setShowNicknamePrimary = usePlayableGameStore((s) => s.setShowNicknamePrimary);

  const setCurrentYearLabel = usePlayableGameStore((s) => s.setCurrentYearLabel);
  const setTargetYearLabel = usePlayableGameStore((s) => s.setTargetYearLabel);
  const setCountdownTarget = usePlayableGameStore((s) => s.setCountdownTarget);
  const setNewYearArrived = usePlayableGameStore((s) => s.setNewYearArrived);
  const resetDateToNewYear = usePlayableGameStore((s) => s.resetDateToNewYear);

  const interactWithZone = usePlayableGameStore((s) => s.interactWithZone);
  const exitActivity = usePlayableGameStore((s) => s.exitActivity);
  const sayLoveMessage = usePlayableGameStore((s) => s.sayLoveMessage);
  const triggerFirework = usePlayableGameStore((s) => s.triggerFirework);
  const triggerHeartBurst = usePlayableGameStore((s) => s.triggerHeartBurst);
  const toggleHoldingHands = usePlayableGameStore((s) => s.toggleHoldingHands);
  const toggleHugging = usePlayableGameStore((s) => s.toggleHugging);
  const toggleDancing = usePlayableGameStore((s) => s.toggleDancing);
  const toggleCustomizer = usePlayableGameStore((s) => s.toggleCustomizer);
  const toggleSound = usePlayableGameStore((s) => s.toggleSound);
  const nextSong = usePlayableGameStore((s) => s.nextSong);
  const prevSong = usePlayableGameStore((s) => s.prevSong);
  const setSongIndex = usePlayableGameStore((s) => s.setSongIndex);
  const resetCameraView = usePlayableGameStore((s) => s.resetCameraView);
  const requestSnapshot = usePlayableGameStore((s) => s.requestSnapshot);
  const teleportTo = usePlayableGameStore((s) => s.teleportTo);
  const addMemoryPhoto = usePlayableGameStore((s) => s.addMemoryPhoto);
  const removeMemoryPhoto = usePlayableGameStore((s) => s.removeMemoryPhoto);

  const qualityTier = useGameStore((s) => s.qualityTier);
  const setQualityTier = useGameStore((s) => s.setQualityTier);
  const { resolvedTier } = usePerformanceTier();

  const [customMsg, setCustomMsg] = useState('');
  const activeZoneMeta = INTERACTABLE_ZONES.find((z) => z.id === nearbyZone);
  const activeSong = DEFAULT_SONGS[currentSongIndex];

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          addMemoryPhoto(reader.result, `${boyName} & ${girlNickname}`);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  return (
    <>
      {/* Clean Top Bar: Couple & Countdown (left/center), Controls (right) — NO map & NO quests */}
      <div className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-col gap-1.5 items-start">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-panel text-[11px] sm:text-xs text-pink-100 font-medium">
            <span>{boyName}</span>
            <span className="text-pink-400">❤️</span>
            <span>
              {girlName} ({girlNickname})
            </span>
          </div>
          <CountdownBadge />
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={resetCameraView}
            title="Reset Camera Angle"
            className="p-2.5 rounded-full glass-panel text-sky-200 hover:bg-white/20 cursor-pointer"
            aria-label="Reset camera"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={requestSnapshot}
            title="Capture Snapshot"
            className="p-2.5 rounded-full glass-panel text-white hover:bg-white/20 cursor-pointer"
            aria-label="Capture snapshot"
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-music-toggle="true"
            onClick={toggleSound}
            title={isMusicPlaying ? 'Mute Music' : 'Play Songs on Repeat'}
            className="p-2.5 rounded-full glass-panel text-white hover:bg-white/20 cursor-pointer"
            aria-label="Toggle music"
          >
            {isMusicPlaying ? (
              <Music className="w-4 h-4 text-emerald-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-amber-200 animate-pulse" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleCustomizer}
            title="Customize Date, Songs, Photos & Spots"
            className="flex items-center gap-1.5 px-3 py-2 rounded-full glass-panel text-xs font-medium text-amber-100 hover:bg-white/20 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Customize</span>
          </button>
        </div>
      </div>

      {/* Right Action Rail */}
      <div className="fixed right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={() => sayLoveMessage()}
          title="Say sweet message"
          className="w-11 h-11 rounded-full glass-panel flex items-center justify-center text-pink-200 hover:bg-pink-500/30 hover:scale-105 transition cursor-pointer"
        >
          <MessageCircleHeart className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={triggerFirework}
          title="Launch Heart Firework"
          className="w-11 h-11 rounded-full glass-panel flex items-center justify-center text-amber-200 hover:bg-amber-500/30 hover:scale-105 transition cursor-pointer"
        >
          <Sparkles className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={triggerHeartBurst}
          title="Send Floating Hearts"
          className="w-11 h-11 rounded-full glass-panel flex items-center justify-center text-rose-300 hover:bg-rose-500/30 hover:scale-105 transition cursor-pointer"
        >
          <Heart className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={toggleHugging}
          disabled={isHugBusy}
          title={
            isHugBusy
              ? `Hugging (${hugStatus})…`
              : 'Hug (works everywhere: sofa, wheel, boat, balloon)'
          }
          className={`w-11 h-11 rounded-full glass-panel flex items-center justify-center text-base transition ${
            isHugBusy
              ? 'bg-rose-500/55 border-rose-300 shadow-lg scale-105 cursor-wait animate-pulse'
              : 'hover:scale-105 cursor-pointer'
          }`}
          aria-label="Hug"
        >
          🤗
        </button>
        <button
          type="button"
          onClick={toggleDancing}
          disabled={isHugBusy}
          title={isHugBusy ? 'Finish hug first' : 'Toggle Couple Dance'}
          className={`w-11 h-11 rounded-full glass-panel flex items-center justify-center text-xs font-bold transition ${
            isHugBusy
              ? 'opacity-45 cursor-not-allowed text-sky-200'
              : dancing
                ? 'bg-pink-500/40 text-white border-pink-300 hover:scale-105 cursor-pointer'
                : 'text-sky-200 hover:scale-105 cursor-pointer'
          }`}
        >
          💃
        </button>
      </div>

      {/* Bottom-left Virtual Joystick (when walking) */}
      {mode === 'walk' && (
        <div className="fixed bottom-4 left-4 z-20">
          <VirtualJoystick />
        </div>
      )}

      {/* Bottom-right Compact Now Playing pill */}
      <div className="fixed bottom-4 right-3 z-20 hidden sm:flex items-center gap-1.5 glass-panel rounded-full px-2.5 py-1.5 text-[11px] text-slate-100">
        <button
          type="button"
          onClick={prevSong}
          className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
          aria-label="Previous song"
        >
          <SkipBack className="w-3.5 h-3.5" />
        </button>
        <span className="max-w-[130px] truncate font-medium text-emerald-200">
          {isMusicPlaying ? '♫ ' : '▶ '}
          {activeSong.title}
        </span>
        <button
          type="button"
          onClick={nextSong}
          className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
          aria-label="Next song"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Contextual Interact / Sofa Pose Selector / Exit Ride Button */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2">
        {mode === 'campfire' && (
          <div
            className="glass-panel rounded-full p-1 flex items-center gap-1 shadow-xl"
            aria-label="Sofa poses"
          >
            {(
              [
                { id: 'sit', label: 'Sit' },
                { id: 'hug', label: 'Hug' },
                { id: 'kiss', label: 'Kiss' },
                { id: 'lap', label: 'Lap' },
                { id: 'laying', label: 'Laying' },
              ] as Array<{ id: SofaPose; label: string }>
            ).map((pose) => {
              const isActive =
                pose.id === 'hug' ? isHugBusy : !isHugBusy && sofaPose === pose.id;
              return (
                <button
                  key={pose.id}
                  type="button"
                  disabled={isHugBusy}
                  onClick={() => setSofaPose(pose.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-pink-500 to-amber-500 text-white shadow'
                      : isHugBusy
                        ? 'text-slate-400 opacity-50 cursor-not-allowed'
                        : 'text-slate-200 hover:bg-white/15 cursor-pointer'
                  }`}
                >
                  {pose.id === 'hug' && isHugBusy ? 'Hugging…' : pose.label}
                </button>
              );
            })}
          </div>
        )}

        {(mode === 'boat' || mode === 'balloon' || mode === 'ferris') && (
          <div className="glass-panel rounded-full p-1 flex items-center gap-1 shadow-xl">
            <button
              type="button"
              disabled={isHugBusy}
              onClick={toggleVehicleSeated}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                isHugBusy
                  ? 'bg-white/10 text-slate-400 opacity-55 cursor-not-allowed'
                  : 'bg-gradient-to-r from-sky-500/80 to-pink-500/80 text-white hover:brightness-110 cursor-pointer'
              }`}
            >
              {vehicleSeated ? 'Stand Up' : 'Sit Down'}
            </button>
            <button
              type="button"
              disabled={isHugBusy}
              onClick={toggleHugging}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                isHugBusy
                  ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow cursor-wait'
                  : 'text-pink-100 hover:bg-white/15 cursor-pointer'
              }`}
            >
              🤗 {isHugBusy ? 'Hugging…' : 'Hug'}
            </button>
          </div>
        )}

        {mode !== 'walk' ? (
          <motion.button
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            type="button"
            onClick={exitActivity}
            className="px-5 py-2.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white text-xs sm:text-sm font-semibold shadow-xl border border-white/30 cursor-pointer"
          >
            {mode === 'boat'
              ? 'Return to Shore'
              : mode === 'balloon'
                ? 'Land Balloon'
                : mode === 'ferris'
                  ? 'Exit Ferris Wheel'
                  : mode === 'campfire'
                    ? 'Stand Up'
                    : 'Walk Around'}
          </motion.button>
        ) : (
          activeZoneMeta && (
            <motion.button
              initial={{ scale: 0.9, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              type="button"
              onClick={() => interactWithZone(activeZoneMeta.id)}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-500 to-amber-500 text-white text-xs sm:text-sm font-semibold shadow-xl border border-white/30 cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>{activeZoneMeta.actionLabel} (E)</span>
            </motion.button>
          )
        )}
      </div>

      {/* Slide-out Customize Drawer */}
      <AnimatePresence>
        {customizerOpen && (
          <motion.aside
            initial={{ x: 340, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 340, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed top-3 right-3 bottom-3 z-40 w-[min(92vw,345px)] glass-panel rounded-2xl p-4 overflow-y-auto text-slate-100 space-y-4"
            aria-label="Game customizer"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
              <div>
                <h2 className="text-sm font-bold text-amber-100">Rahul &amp; Muskan (Bubu)</h2>
                <p className="text-[11px] text-slate-300">Date, music, photos &amp; rides</p>
              </div>
              <button
                type="button"
                onClick={toggleCustomizer}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
                aria-label="Close customizer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Date & New Year Countdown */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] uppercase tracking-wider text-slate-300">
                  Date &amp; Countdown
                </h3>
                <button
                  type="button"
                  onClick={resetDateToNewYear}
                  className="text-[10px] text-amber-200 hover:underline cursor-pointer"
                >
                  Reset 12 AM, 1 Jan
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-slate-300">
                  Current Year
                  <input
                    value={currentYearLabel}
                    onChange={(e) => setCurrentYearLabel(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white"
                  />
                </label>
                <label className="text-[11px] text-slate-300">
                  New Year
                  <input
                    value={targetYearLabel}
                    onChange={(e) => setTargetYearLabel(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white"
                  />
                </label>
              </div>
              <label className="block text-[11px] text-slate-300">
                Countdown Target (12:00 AM, 1 Jan 2027)
                <input
                  type="datetime-local"
                  value={countdownTarget}
                  onChange={(e) => setCountdownTarget(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white"
                />
              </label>
              <button
                type="button"
                onClick={() => setNewYearArrived(!isNewYearArrived)}
                className="w-full py-1.5 rounded-xl bg-amber-500/25 border border-amber-300/40 text-xs font-medium text-amber-100 hover:bg-amber-500/35 cursor-pointer"
              >
                {isNewYearArrived
                  ? `Switch Sky Back to ${currentYearLabel}`
                  : `Celebrate ${targetYearLabel} Now! 🎉`}
              </button>
            </section>

            {/* Songs on repeat */}
            <section className="space-y-1.5">
              <h3 className="text-[11px] uppercase tracking-wider text-slate-300">
                Songs on Repeat
              </h3>
              <div className="space-y-1">
                {DEFAULT_SONGS.map((song, idx) => (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => setSongIndex(idx)}
                    className={`w-full text-left px-3 py-1.5 rounded-xl text-xs border cursor-pointer flex items-center justify-between ${
                      currentSongIndex === idx
                        ? 'bg-emerald-500/25 border-emerald-300/45 text-emerald-100'
                        : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">{song.title}</span>
                    <span>{currentSongIndex === idx ? '♪ Playing' : ''}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Character names */}
            <section className="space-y-2">
              <h3 className="text-[11px] uppercase tracking-wider text-slate-300">Characters</h3>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-slate-300">
                  Boy Name
                  <input
                    value={boyName}
                    onChange={(e) => setBoyName(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white"
                  />
                </label>
                <label className="text-[11px] text-slate-300">
                  Girl Name
                  <input
                    value={girlName}
                    onChange={(e) => setGirlName(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white"
                  />
                </label>
              </div>
              <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
                <label className="text-[11px] text-slate-300">
                  Girl Nickname
                  <input
                    value={girlNickname}
                    onChange={(e) => setGirlNickname(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setShowNicknamePrimary(!showNicknamePrimary)}
                  className="px-2.5 py-1.5 rounded-lg bg-pink-500/25 border border-pink-300/40 text-[11px] cursor-pointer"
                >
                  {showNicknamePrimary ? 'Bubu First' : 'Muskan First'}
                </button>
              </div>
              <label className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/5 text-xs cursor-pointer">
                <span>Hold Hands While Walking</span>
                <input
                  type="checkbox"
                  disabled={isHugBusy}
                  checked={holdingHands}
                  onChange={toggleHoldingHands}
                  className="accent-pink-400"
                />
              </label>
            </section>

            {/* Custom speech bubble */}
            <section className="space-y-1.5">
              <h3 className="text-[11px] uppercase tracking-wider text-slate-300">
                Send Love Bubble
              </h3>
              <form
                className="flex gap-1.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!customMsg.trim()) return;
                  sayLoveMessage(customMsg);
                  setCustomMsg('');
                }}
              >
                <input
                  type="text"
                  placeholder="Write a sweet message..."
                  value={customMsg}
                  onChange={(e) => setCustomMsg(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-pink-500/80 text-xs font-semibold text-white cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </form>
            </section>

            {/* Quick Visit & Rides */}
            <section className="space-y-1.5">
              <h3 className="text-[11px] uppercase tracking-wider text-slate-300">
                Quick Visit &amp; Rides
              </h3>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    interactWithZone('campfire');
                    toggleCustomizer();
                  }}
                  className="px-2.5 py-2 rounded-xl bg-orange-500/20 border border-orange-300/35 hover:bg-orange-500/30 cursor-pointer"
                >
                  🛋️ White Sofa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    interactWithZone('boat');
                    toggleCustomizer();
                  }}
                  className="px-2.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-300/35 hover:bg-emerald-500/30 cursor-pointer"
                >
                  🛶 Fairy Boat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    interactWithZone('balloon');
                    toggleCustomizer();
                  }}
                  className="px-2.5 py-2 rounded-xl bg-sky-500/20 border border-sky-300/35 hover:bg-sky-500/30 cursor-pointer"
                >
                  🎈 Balloon Ride
                </button>
                <button
                  type="button"
                  onClick={() => {
                    interactWithZone('clockTower');
                    toggleCustomizer();
                  }}
                  className="px-2.5 py-2 rounded-xl bg-amber-500/20 border border-amber-300/35 hover:bg-amber-500/30 cursor-pointer"
                >
                  🕛 Clock Tower
                </button>
                <button
                  type="button"
                  onClick={() => {
                    teleportTo(WORLD_POSITIONS.arch.x, WORLD_POSITIONS.arch.z + 2.0, Math.PI);
                    toggleCustomizer();
                  }}
                  className="px-2.5 py-2 rounded-xl bg-white/10 border border-white/15 hover:bg-white/20 cursor-pointer"
                >
                  🎉 Balloon Arch
                </button>
                <button
                  type="button"
                  onClick={() => {
                    interactWithZone('ferris');
                    toggleCustomizer();
                  }}
                  className="px-2.5 py-2 rounded-xl bg-pink-500/20 border border-pink-300/35 hover:bg-pink-500/30 cursor-pointer"
                >
                  🎡 Ferris Wheel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    interactWithZone('photoBooth');
                    toggleCustomizer();
                  }}
                  className="px-2.5 py-2 rounded-xl bg-purple-500/20 border border-purple-300/35 hover:bg-purple-500/30 cursor-pointer"
                >
                  📸 Photo Booth
                </button>
              </div>
            </section>

            {/* Graphics Quality Profiles */}
            <section className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] uppercase tracking-wider text-slate-300">
                  Graphics Quality
                </h3>
                <span className="text-[10px] uppercase font-semibold text-emerald-300">
                  Active: {resolvedTier}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(['auto', 'low', 'medium', 'high'] as QualityTier[]).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setQualityTier(tier)}
                    className={`py-1.5 rounded-lg text-[11px] capitalize border cursor-pointer ${
                      qualityTier === tier
                        ? 'bg-emerald-500/25 border-emerald-300/50 text-emerald-100'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>
            </section>

            {/* Memories */}
            <section className="space-y-2">
              <h3 className="text-[11px] uppercase tracking-wider text-slate-300">
                3D Polaroid Photos ({memories.length})
              </h3>
              <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-pink-300/50 bg-pink-500/10 hover:bg-pink-500/20 text-xs text-pink-100 cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span>Add More Photos</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {memories.map((m) => (
                  <div key={m.id} className="relative group">
                    <img
                      src={m.url}
                      alt={m.caption}
                      className="w-full h-16 object-cover rounded-lg border border-white/20"
                    />
                    <button
                      type="button"
                      onClick={() => removeMemoryPhoto(m.id)}
                      className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/75 text-rose-300 opacity-0 group-hover:opacity-100 cursor-pointer"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
