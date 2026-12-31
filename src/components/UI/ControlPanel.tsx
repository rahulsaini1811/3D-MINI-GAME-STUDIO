import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import {
  CAMERA_PRESETS,
  type CameraPresetId,
  type QualityTier,
  SCENE_OPTIONS,
} from '@/config/sceneConfig';
import { useGameStore } from '@/store/useGameStore';

export function ControlPanel() {
  const panelOpen = useGameStore((s) => s.panelOpen);
  const setPanelOpen = useGameStore((s) => s.setPanelOpen);

  const activeScene = useGameStore((s) => s.activeScene);
  const setActiveScene = useGameStore((s) => s.setActiveScene);

  const qualityTier = useGameStore((s) => s.qualityTier);
  const setQualityTier = useGameStore((s) => s.setQualityTier);

  const cameraPreset = useGameStore((s) => s.cameraPreset);
  const setCameraPreset = useGameStore((s) => s.setCameraPreset);

  const autoRotate = useGameStore((s) => s.autoRotate);
  const setAutoRotate = useGameStore((s) => s.setAutoRotate);

  const autoFireworks = useGameStore((s) => s.autoFireworks);
  const setAutoFireworks = useGameStore((s) => s.setAutoFireworks);

  const headline = useGameStore((s) => s.headline);
  const year = useGameStore((s) => s.year);
  const recipientName = useGameStore((s) => s.recipientName);
  const message = useGameStore((s) => s.message);

  const setHeadline = useGameStore((s) => s.setHeadline);
  const setYear = useGameStore((s) => s.setYear);
  const setRecipientName = useGameStore((s) => s.setRecipientName);
  const setMessage = useGameStore((s) => s.setMessage);
  const resetPersonalization = useGameStore((s) => s.resetPersonalization);

  return (
    <AnimatePresence>
      {panelOpen && (
        <motion.aside
          initial={{ opacity: 0, x: 320 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 320 }}
          transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          className="fixed top-4 right-4 bottom-20 z-30 w-[min(92vw,330px)] glass-panel rounded-2xl p-4 overflow-y-auto text-slate-100"
          aria-label="Scene customization panel"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-amber-100">
                Studio Customizer
              </h2>
              <p className="text-[11px] text-slate-300">Personalize message, scene &amp; quality</p>
            </div>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
              aria-label="Close panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scene selector */}
          <section className="mt-4">
            <h3 className="text-[11px] uppercase tracking-wider text-slate-300 mb-2">World</h3>
            <div className="grid gap-1.5">
              {SCENE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setActiveScene(opt.id)}
                  className={`text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                    activeScene === opt.id
                      ? 'bg-amber-400/20 border-amber-300/50 text-amber-50'
                      : 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-200'
                  }`}
                >
                  <div className="text-xs font-medium">{opt.label}</div>
                  <div className="text-[10px] text-slate-300/80">{opt.description}</div>
                </button>
              ))}
            </div>
          </section>

          {/* Personalization */}
          <section className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] uppercase tracking-wider text-slate-300">Message</h3>
              <button
                type="button"
                onClick={resetPersonalization}
                className="flex items-center gap-1 text-[10px] text-amber-200/85 hover:text-amber-100 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            <label className="block text-[11px] text-slate-300">
              Recipient Name
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                maxLength={32}
                className="mt-1 w-full px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-300"
              />
            </label>

            <div className="grid grid-cols-[1fr_76px] gap-2">
              <label className="block text-[11px] text-slate-300">
                Headline
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  maxLength={30}
                  className="mt-1 w-full px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-300"
                />
              </label>
              <label className="block text-[11px] text-slate-300">
                Year
                <input
                  type="text"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  maxLength={8}
                  className="mt-1 w-full px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-300"
                />
              </label>
            </div>

            <label className="block text-[11px] text-slate-300">
              Greeting Note
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={140}
                rows={2}
                className="mt-1 w-full px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-300 resize-none"
              />
            </label>
          </section>

          {/* Camera presets */}
          <section className="mt-4">
            <h3 className="text-[11px] uppercase tracking-wider text-slate-300 mb-2">Camera</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCameraPreset(id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer ${
                    cameraPreset === id
                      ? 'bg-sky-400/20 border-sky-300/50 text-sky-100'
                      : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {CAMERA_PRESETS[id].label}
                </button>
              ))}
            </div>
          </section>

          {/* Toggles */}
          <section className="mt-4 space-y-2 text-xs">
            <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
              <span>Auto Rotate Camera</span>
              <input
                type="checkbox"
                checked={autoRotate}
                onChange={(e) => setAutoRotate(e.target.checked)}
                className="accent-amber-400"
              />
            </label>
            <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
              <span>Auto Fireworks</span>
              <input
                type="checkbox"
                checked={autoFireworks}
                onChange={(e) => setAutoFireworks(e.target.checked)}
                className="accent-pink-400"
              />
            </label>
          </section>

          {/* Quality tier */}
          <section className="mt-4">
            <h3 className="text-[11px] uppercase tracking-wider text-slate-300 mb-2">
              Performance Quality
            </h3>
            <div className="grid grid-cols-4 gap-1">
              {(['auto', 'low', 'medium', 'high'] as QualityTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setQualityTier(tier)}
                  className={`py-1.5 rounded-lg text-[11px] capitalize border cursor-pointer ${
                    qualityTier === tier
                      ? 'bg-emerald-400/20 border-emerald-300/50 text-emerald-100'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </section>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
