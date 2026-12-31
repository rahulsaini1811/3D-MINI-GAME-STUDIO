import * as THREE from 'three';

const DEFAULT_MEMORY_CARDS = [
  { bg: '#2d1b4e', accent: '#ff8fab', title: 'Rahul & Bubu', sub: 'Forever Ours ❤️' },
  { bg: '#183642', accent: '#70e1ff', title: 'First Sunset', sub: 'Under The Stars' },
  { bg: '#3c1f31', accent: '#ffd166', title: 'Muskan ✨', sub: 'My Cutest Bubu' },
  { bg: '#1c2f4a', accent: '#ff9ebb', title: 'Boat Ride', sub: 'Moonlit Cove' },
  { bg: '#2d2438', accent: '#a8ff78', title: 'Campfire', sub: 'Warmest Laughs' },
  { bg: '#3e232e', accent: '#ffd6e7', title: '2027 Together', sub: 'Happy New Year!' },
  { bg: '#1f2e42', accent: '#ffe599', title: 'Sweet Talks', sub: 'Every Night' },
  { bg: '#321c3e', accent: '#c77dff', title: 'Always You', sub: 'Love, Rahul' },
];

export function createMemoryCardTexture(index: number): THREE.CanvasTexture {
  const card = DEFAULT_MEMORY_CARDS[index % DEFAULT_MEMORY_CARDS.length];
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Polaroid frame background
    ctx.fillStyle = '#fff9f2';
    ctx.fillRect(0, 0, 256, 256);

    // Photo window gradient
    const grad = ctx.createLinearGradient(16, 16, 240, 200);
    grad.addColorStop(0, card.bg);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(18, 18, 220, 184);

    // Bokeh stars
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(255,190,210,0.4)';
      const x = 32 + ((i * 53 + index * 19) % 192);
      const y = 32 + ((i * 37 + index * 29) % 150);
      ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }

    // Center heart glow
    ctx.fillStyle = card.accent;
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', 128, 114);

    // Title inside photo
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(card.title, 128, 158);

    // Caption on polaroid bottom
    ctx.fillStyle = '#475569';
    ctx.font = 'italic 16px sans-serif';
    ctx.fillText(card.sub, 128, 232);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createClockFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cx = 256;
    const cy = 256;
    const r = 232;

    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, r);
    bg.addColorStop(0, '#fffaf0');
    bg.addColorStop(1, '#f3e7cf');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Hour ticks & numerals
    ctx.strokeStyle = '#334155';
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      const inner = isHour ? r - 30 : r - 16;
      ctx.lineWidth = isHour ? 6 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
      ctx.stroke();
    }

    for (let h = 1; h <= 12; h++) {
      const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(String(h), cx + Math.cos(a) * (r - 62), cy + Math.sin(a) * (r - 62));
    }

    ctx.fillStyle = '#b45309';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('2027', cx, cy + 90);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDiscoMosaicTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cols = 12;
    const rows = 6;
    const cw = canvas.width / cols;
    const ch = canvas.height / rows;
    const palette = ['#fef3c7', '#fecdd3', '#bae6fd', '#ddd6fe', '#bbf7d0', '#fde68a', '#f5d0fe'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = palette[(r * 7 + c * 3) % palette.length];
        ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
        ctx.fillStyle = 'rgba(30, 41, 59, 0.25)';
        ctx.beginPath();
        ctx.arc(c * cw + cw / 2, r * ch + ch / 2, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
