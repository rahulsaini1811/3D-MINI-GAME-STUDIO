import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Check,
  Flame,
  Heart,
  ImagePlus,
  MessageCircleHeart,
  Music,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  VolumeX,
  X,
} from 'lucide-react';
import { usePlayableGameStore } from '../usePlayableGameStore';
import { INTERACTABLE_ZONES, ISLAND_RADIUS, WORLD_POSITIONS } from '../worldLayout';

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
    <div className="flex flex-col items-center gap-1.5 select-none">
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
        className="w-24 h-24 rounded-full bg-slate-900/45 border border-white/25 backdrop-blur-md flex items-center justify-center touch-none cursor-grab active:cursor-grabbing shadow-xl"
        aria-label="Walk joystick"
      >
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="w-10 h-10 rounded-full bg-white/85 shadow-md border border-pink-200 pointer-events-none transition-transform duration-75"
        />
      </div>
      <span className="text-[10px] text-white/80 drop-shadow">WASD / Drag to walk</span>
    </div>
  );
}

function MiniMap() {
  const playerPos = usePlayableGameStore((s) => s.playerPos);
  const teleportTo = usePlayableGameStore((s) => s.teleportTo);
  const size = 96;
  const toMap = (coord: number) => (coord / (ISLAND_RADIUS + 2)) * (size / 2) + size / 2;

  return (
    <div
      className="relative rounded-full bg-slate-900/55 border-2 border-white/25 backdrop-blur-md shadow-xl overflow-hidden shrink-0"
      style={{ width: size, height: size }}
      aria-label="Island mini-map"
    >
      {/* Island silhouette */}
      <div className="absolute inset-3 rounded-full bg-emerald-500/35 border border-amber-200/40" />

      {/* Interactable dots */}
      {INTERACTABLE_ZONES.map((z) => (
        <button
          key={z.id}
          type="button"
          title={z.label}
          onClick={() => teleportTo(z.x, z.z + 1.2)}
          style={{
            left: toMap(z.x) - 5,
            top: toMap(z.z) - 5,
            backgroundColor: z.color,
          }}
          className="absolute w-2.5 h-2.5 rounded-full border border-white/80 hover:scale-125 transition-transform cursor-pointer"
        />
      ))}

      {/* Player dot */}
      <div
        style={{ left: toMap(playerPos[0]) - 5, top: toMap(playerPos[1]) - 5 }}
        className="absolute w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white pointer-events-none"
      />
    </div>
  );
}

export function GameHUD() {
  const boyName = usePlayableGameStore((s) => s.boyName);
  const girlName = usePlayableGameStore((s) => s.girlName);
  const girlNickname = usePlayableGameStore((s) => s.girlNickname);
  const showNicknamePrimary = usePlayableGameStore((s) => s.showNicknamePrimary);

  const mode = usePlayableGameStore((s) => s.mode);
  const nearbyZone = usePlayableGameStore((s) => s.nearbyZone);
  const visitedMemories = usePlayableGameStore((s) => s.visitedMemories);
  const triedRides = usePlayableGameStore((s) => s.triedRides);
  const playActions = usePlayableGameStore((s) => s.playActions);

  const soundEnabled = usePlayableGameStore((s) => s.soundEnabled);
  const customizerOpen = usePlayableGameStore((s) => s.customizerOpen);
  const holdingHands = usePlayableGameStore((s) => s.holdingHands);
  const dancing = usePlayableGameStore((s) => s.dancing);
  const memories = usePlayableGameStore((s) => s.memories);

  const setBoyName = usePlayableGameStore((s) => s.setBoyName);
  const setGirlName = usePlayableGameStore((s) => s.setGirlName);
  const setGirlNickname = usePlayableGameStore((s) => s.setGirlNickname);
  const setShowNicknamePrimary = usePlayableGameStore((s) => s.setShowNicknamePrimary);

  const interactWithZone = usePlayableGameStore((s) => s.interactWithZone);
  const exitActivity = usePlayableGameStore((s) => s.exitActivity);
  const sayLoveMessage = usePlayableGameStore((s) => s.sayLoveMessage);
  const triggerFirework = usePlayableGameStore((s) => s.triggerFirework);
  const triggerHeartBurst = usePlayableGameStore((s) => s.triggerHeartBurst);
  const toggleHoldingHands = usePlayableGameStore((s) => s.toggleHoldingHands);
  const toggleDancing = usePlayableGameStore((s) => s.toggleDancing);
  const toggleCustomizer = usePlayableGameStore((s) => s.toggleCustomizer);
  const toggleSound = usePlayableGameStore((s) => s.toggleSound);
  const requestSnapshot = usePlayableGameStore((s) => s.requestSnapshot);
  const teleportTo = usePlayableGameStore((s) => s.teleportTo);
  const addMemoryPhoto = usePlayableGameStore((s) => s.addMemoryPhoto);
  const removeMemoryPhoto = usePlayableGameStore((s) => s.removeMemoryPhoto);

  const [customMsg, setCustomMsg] = useState('');
  const activeZoneMeta = INTERACTABLE_ZONES.find((z) => z.id === nearbyZone);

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
      {/* Top Bar: Quests (left), Utility pills (center), Mini-map (right) */}
      <div className="fixed top-3 left-3 right-3 z-20 flex items-start justify-between gap-2 pointer-events-none">
        {/* Quest Checklist (matches Screenshot 4) */}
        <div className="pointer-events-auto glass-panel rounded-2xl px-3 py-2 text-[11px] sm:text-xs text-white/95 space-y-1 min-w-[148px]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Look at photos
            </span>
            <span className="font-semibold text-amber-200">
              {Math.min(3, visitedMemories.length)}/3
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-sky-300" />
              Try both rides
            </span>
            <span className="font-semibold text-sky-200">{Math.min(2, triedRides.length)}/2</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-pink-300" />
              Play together
            </span>
            <span className="font-semibold text-pink-200">{Math.min(5, playActions.length)}/5</span>
          </div>
        </div>

        {/* Center quick buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={requestSnapshot}
            title="Capture Snapshot"
            className="p-2.5 rounded-full glass-panel text-white hover:bg-white/20 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleSound}
            title={soundEnabled ? 'Mute Music' : 'Play Music'}
            className="p-2.5 rounded-full glass-panel text-white hover:bg-white/20 cursor-pointer"
          >
            {soundEnabled ? (
              <Music className="w-4 h-4 text-emerald-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-200" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleCustomizer}
            title="Customize Names & Photos"
            className="flex items-center gap-1.5 px-3 py-2 rounded-full glass-panel text-xs font-medium text-amber-100 hover:bg-white/20 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Customize</span>
          </button>
        </div>

        {/* Mini-Map */}
        <div className="pointer-events-auto">
          <MiniMap />
        </div>
      </div>

      {/* Title badge */}
      <div className="fixed top-20 sm:top-16 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-slate-900/45 border border-white/15 backdrop-blur-sm text-[10px] sm:text-xs text-pink-100 font-medium">
          <span>{boyName}</span>
          <span className="text-pink-400">❤️</span>
          <span>
            {girlName} ({girlNickname})
          </span>
          <span className="text-amber-300">• 2027</span>
        </div>
      </div>

      {/* Right Action Rail (matches Screenshot 4) */}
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
          title="Launch 2027 Heart Firework"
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
          onClick={toggleDancing}
          title="Toggle Couple Dance"
          className={`w-11 h-11 rounded-full glass-panel flex items-center justify-center text-xs font-bold hover:scale-105 transition cursor-pointer ${
            dancing ? 'bg-pink-500/40 text-white border-pink-300' : 'text-sky-200'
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

      {/* Contextual Interact / Exit Ride Button */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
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

      {/* Slide-out Customize Names, Photos & Teleport Drawer */}
      <AnimatePresence>
        {customizerOpen && (
          <motion.aside
            initial={{ x: 340, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 340, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed top-3 right-3 bottom-3 z-40 w-[min(92vw,340px)] glass-panel rounded-2xl p-4 overflow-y-auto text-slate-100 space-y-4"
            aria-label="Game customizer"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
              <div>
                <h2 className="text-sm font-bold text-amber-100">Rahul &amp; Muskan (Bubu)</h2>
                <p className="text-[11px] text-slate-300">Names, love notes, photos &amp; rides</p>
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

            {/* Quick Teleport & Rides */}
            <section className="space-y-1.5">
              <h3 className="text-[11px] uppercase tracking-wider text-slate-300">
                Quick Visit &amp; Rides
              </h3>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    interactWithZone('clockTower');
                    toggleCustomizer();
                  }}
                  className="px-2.5 py-2 rounded-xl bg-amber-500/20 border border-amber-300/35 hover:bg-amber-500/30 cursor-pointer"
                >
                  🕛 2027 Tower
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
                    interactWithZone('campfire');
                    toggleCustomizer();
                  }}
                  className="px-2.5 py-2 rounded-xl bg-orange-500/20 border border-orange-300/35 hover:bg-orange-500/30 cursor-pointer"
                >
                  🔥 Campfire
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
                    interactWithZone('photoBooth');
                    toggleCustomizer();
                  }}
                  className="px-2.5 py-2 rounded-xl bg-purple-500/20 border border-purple-300/35 hover:bg-purple-500/30 cursor-pointer"
                >
                  📸 Photo Booth
                </button>
              </div>
            </section>

            {/* Upload Couple Photos for Floating Polaroids */}
            <section className="space-y-2">
              <h3 className="text-[11px] uppercase tracking-wider text-slate-300">
                3D Polaroid Photos
              </h3>
              <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-pink-300/50 bg-pink-500/10 hover:bg-pink-500/20 text-xs text-pink-100 cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span>Add Couple Photos (Polaroids)</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              {memories.length > 0 && (
                <div className="grid grid-cols-4 gap-1.5">
                  {memories.map((m) => (
                    <div key={m.id} className="relative group">
                      <img
                        src={m.url}
                        alt={m.caption}
                        className="w-full h-14 object-cover rounded-lg border border-white/20"
                      />
                      <button
                        type="button"
                        onClick={() => removeMemoryPhoto(m.id)}
                        className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/70 text-rose-300 opacity-0 group-hover:opacity-100 cursor-pointer"
                        aria-label="Remove photo"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
