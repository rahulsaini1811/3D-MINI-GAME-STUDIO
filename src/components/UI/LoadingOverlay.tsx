export function LoadingOverlay() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050816] text-amber-100">
      <div className="w-10 h-10 rounded-full border-2 border-amber-300/30 border-t-amber-300 animate-spin" />
      <p className="mt-4 text-xs tracking-[0.22em] uppercase text-sky-200/80">
        Loading 3D World...
      </p>
    </div>
  );
}
