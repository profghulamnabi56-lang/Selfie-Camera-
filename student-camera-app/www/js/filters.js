/**
 * LIVE CAMERA & EDITOR FILTER LIBRARY — 108 GENUINELY DISTINCT VISUAL FILTERS
 * Organized into the 12 exact requested categories (9 unique presets per category + Original):
 * Natural, Beauty, Portrait, Glow, Soft Skin, Warm, Cool, Vintage, Cinematic, Colorful, Black & White, Charming.
 *
 * IMPORTANT TRANSPARENCY NOTE:
 * These are real-time CSS/Canvas visual color, lighting, tone, glow, and vignette filters.
 * They are NOT 3D face-tracking or AR mesh filters (no facial landmark tracking is claimed).
 */
(function (global) {
  'use strict';

  const CATEGORIES = [
    'All',
    'Natural',
    'Beauty',
    'Portrait',
    'Glow',
    'Soft Skin',
    'Warm',
    'Cool',
    'Vintage',
    'Cinematic',
    'Colorful',
    'Black & White',
    'Charming'
  ];

  function f(id, name, category, opts) {
    const parts = [];
    if (opts.b !== undefined && opts.b !== 100) parts.push(`brightness(${opts.b}%)`);
    if (opts.c !== undefined && opts.c !== 100) parts.push(`contrast(${opts.c}%)`);
    if (opts.s !== undefined && opts.s !== 100) parts.push(`saturate(${opts.s}%)`);
    if (opts.sep !== undefined && opts.sep > 0) parts.push(`sepia(${opts.sep}%)`);
    if (opts.g !== undefined && opts.g > 0) parts.push(`grayscale(${opts.g}%)`);
    if (opts.h !== undefined && opts.h !== 0) parts.push(`hue-rotate(${opts.h}deg)`);
    if (opts.bl !== undefined && opts.bl > 0) parts.push(`blur(${opts.bl}px)`);
    return {
      id,
      name,
      category,
      swatch: opts.swatch || '#38bdf8',
      css: parts.length ? parts.join(' ') : 'none',
      tint: opts.tint || null,
      blend: opts.blend || 'soft-light',
      vignette: opts.vig || 0,
      sharpen: opts.sharp || 0
    };
  }

  const LIST = [
    f('original', 'Original', 'Natural', { swatch: '#64748b' }),

    // 1. NATURAL (9)
    f('nat-daylight', 'Pure Daylight', 'Natural', { b: 104, c: 103, s: 105, sharp: 0.1, swatch: '#bae6fd' }),
    f('nat-morning', 'Morning Dew', 'Natural', { b: 106, c: 99, s: 109, h: 4, tint: 'rgba(186,230,253,0.10)', blend: 'screen', swatch: '#7dd3fc' }),
    f('nat-meadow', 'Fresh Meadow', 'Natural', { b: 102, c: 105, s: 116, h: 8, tint: 'rgba(134,239,172,0.10)', blend: 'soft-light', swatch: '#4ade80' }),
    f('nat-sunlit', 'Sunlit Breeze', 'Natural', { b: 108, c: 102, s: 110, sep: 9, tint: 'rgba(254,240,138,0.11)', blend: 'soft-light', swatch: '#fde047' }),
    f('nat-clean', 'Clean Air', 'Natural', { b: 105, c: 108, s: 96, h: -3, sharp: 0.2, swatch: '#e2e8f0' }),
    f('nat-earth', 'Soft Earth', 'Natural', { b: 99, c: 104, s: 92, sep: 16, tint: 'rgba(180,140,100,0.10)', blend: 'multiply', swatch: '#a8a29e' }),
    f('nat-botanic', 'Botanical', 'Natural', { b: 101, c: 109, s: 122, h: 12, tint: 'rgba(52,211,153,0.11)', blend: 'soft-light', swatch: '#10b981' }),
    f('nat-sky', 'Clear Sky', 'Natural', { b: 107, c: 104, s: 112, h: -5, tint: 'rgba(56,189,248,0.10)', blend: 'screen', swatch: '#38bdf8' }),
    f('nat-organic', 'Organic Film', 'Natural', { b: 103, c: 97, s: 98, sep: 11, vig: 0.12, swatch: '#d6d3d1' }),

    // 2. BEAUTY (9)
    f('bty-porcelain', 'Porcelain', 'Beauty', { b: 111, c: 96, s: 106, tint: 'rgba(255,228,230,0.15)', blend: 'screen', swatch: '#fecdd3' }),
    f('bty-peach', 'Peach Silk', 'Beauty', { b: 107, c: 98, s: 114, sep: 12, tint: 'rgba(253,186,116,0.15)', blend: 'soft-light', swatch: '#fdba74' }),
    f('bty-rose', 'Rose Dew', 'Beauty', { b: 108, c: 101, s: 112, h: -6, tint: 'rgba(244,114,182,0.13)', blend: 'screen', swatch: '#f472b6' }),
    f('bty-ivory', 'Ivory Mist', 'Beauty', { b: 113, c: 92, s: 94, sep: 8, tint: 'rgba(254,249,195,0.13)', blend: 'screen', swatch: '#fef9c3' }),
    f('bty-blush', 'Velvet Blush', 'Beauty', { b: 104, c: 103, s: 118, h: -10, tint: 'rgba(251,113,133,0.14)', blend: 'soft-light', vig: 0.14, swatch: '#fb7185' }),
    f('bty-pearl', 'Pearl Bright', 'Beauty', { b: 115, c: 97, s: 102, tint: 'rgba(224,242,254,0.14)', blend: 'screen', sharp: 0.15, swatch: '#e0f2fe' }),
    f('bty-honey', 'Honey Radiance', 'Beauty', { b: 106, c: 104, s: 120, sep: 18, tint: 'rgba(251,191,36,0.12)', blend: 'overlay', swatch: '#fbbf24' }),
    f('bty-crystal', 'Crystal Clear', 'Beauty', { b: 109, c: 107, s: 108, tint: 'rgba(236,254,255,0.11)', blend: 'screen', sharp: 0.25, swatch: '#67e8f9' }),
    f('bty-nude', 'Satin Nude', 'Beauty', { b: 105, c: 95, s: 88, sep: 22, tint: 'rgba(214,179,150,0.15)', blend: 'soft-light', swatch: '#d6b396' }),

    // 3. PORTRAIT (9)
    f('prt-studio', 'Studio Key', 'Portrait', { b: 106, c: 112, s: 104, vig: 0.18, sharp: 0.2, swatch: '#94a3b8' }),
    f('prt-editorial', 'Editorial', 'Portrait', { b: 101, c: 116, s: 90, sep: 10, vig: 0.24, sharp: 0.25, swatch: '#64748b' }),
    f('prt-golden', 'Golden Skin', 'Portrait', { b: 105, c: 106, s: 115, sep: 15, tint: 'rgba(245,158,11,0.12)', blend: 'soft-light', vig: 0.16, swatch: '#f59e0b' }),
    f('prt-fashion', 'High Fashion', 'Portrait', { b: 103, c: 122, s: 86, h: -4, vig: 0.28, sharp: 0.3, swatch: '#475569' }),
    f('prt-headshot', 'Classic Headshot', 'Portrait', { b: 102, c: 110, s: 100, sep: 6, vig: 0.2, sharp: 0.22, swatch: '#cbd5e1' }),
    f('prt-matte', 'Matte Portrait', 'Portrait', { b: 104, c: 90, s: 95, sep: 14, tint: 'rgba(226,232,240,0.12)', blend: 'lighten', swatch: '#e2e8f0' }),
    f('prt-luminous', 'Luminous Aura', 'Portrait', { b: 112, c: 102, s: 108, tint: 'rgba(254,215,170,0.13)', blend: 'screen', vig: 0.12, swatch: '#fed7aa' }),
    f('prt-contour', 'Deep Contour', 'Portrait', { b: 96, c: 120, s: 96, sep: 12, vig: 0.32, sharp: 0.18, swatch: '#334155' }),
    f('prt-magazine', 'Magazine Pro', 'Portrait', { b: 103, c: 115, s: 108, vig: 0.16, sharp: 0.3, swatch: '#818cf8' }),

    // 4. GLOW (9)
    f('glw-dreamy', 'Dreamy Haze', 'Glow', { b: 112, c: 90, s: 104, bl: 0.7, tint: 'rgba(255,255,255,0.16)', blend: 'screen', swatch: '#f8fafc' }),
    f('glw-cotton', 'Cotton Cloud', 'Glow', { b: 115, c: 88, s: 92, bl: 0.5, tint: 'rgba(224,242,254,0.18)', blend: 'screen', swatch: '#bae6fd' }),
    f('glw-golden', 'Golden Mist', 'Glow', { b: 110, c: 93, s: 112, sep: 16, bl: 0.6, tint: 'rgba(254,240,138,0.18)', blend: 'screen', swatch: '#fef08a' }),
    f('glw-lavender', 'Lavender Glow', 'Glow', { b: 109, c: 92, s: 108, h: -12, bl: 0.6, tint: 'rgba(196,181,253,0.22)', blend: 'screen', swatch: '#c4b5fd' }),
    f('glw-angel', 'Angel Light', 'Glow', { b: 118, c: 91, s: 98, tint: 'rgba(255,251,235,0.20)', blend: 'screen', swatch: '#fef3c7' }),
    f('glw-rose', 'Rose Cloud', 'Glow', { b: 111, c: 93, s: 110, bl: 0.5, tint: 'rgba(251,207,232,0.22)', blend: 'screen', swatch: '#fbcfe8' }),
    f('glw-pastel', 'Pastel Fog', 'Glow', { b: 113, c: 85, s: 88, tint: 'rgba(241,245,249,0.22)', blend: 'lighten', swatch: '#f1f5f9' }),
    f('glw-silk', 'Silk Sunlight', 'Glow', { b: 110, c: 96, s: 114, sep: 12, bl: 0.4, tint: 'rgba(253,186,116,0.18)', blend: 'screen', swatch: '#fed7aa' }),
    f('glw-aurora', 'Aurora Veil', 'Glow', { b: 108, c: 95, s: 116, h: 16, bl: 0.5, tint: 'rgba(167,243,208,0.18)', blend: 'screen', swatch: '#a7f3d0' }),

    // 5. SOFT SKIN (9)
    f('ssk-velvet', 'Velvet Smooth', 'Soft Skin', { b: 108, c: 93, s: 103, bl: 0.45, tint: 'rgba(255,237,213,0.12)', blend: 'screen', swatch: '#ffedd5' }),
    f('ssk-milk', 'Milk Cream', 'Soft Skin', { b: 112, c: 91, s: 96, bl: 0.35, tint: 'rgba(255,255,255,0.14)', blend: 'screen', swatch: '#fffbeb' }),
    f('ssk-apricot', 'Apricot Smooth', 'Soft Skin', { b: 106, c: 94, s: 108, sep: 10, bl: 0.4, tint: 'rgba(253,186,116,0.12)', blend: 'soft-light', swatch: '#fdba74' }),
    f('ssk-petal', 'Petal Soft', 'Soft Skin', { b: 109, c: 92, s: 105, h: -5, bl: 0.5, tint: 'rgba(254,205,211,0.14)', blend: 'screen', swatch: '#fecdd3' }),
    f('ssk-butter', 'Butter Tone', 'Soft Skin', { b: 107, c: 94, s: 102, sep: 14, bl: 0.3, tint: 'rgba(254,243,199,0.15)', blend: 'soft-light', swatch: '#fde68a' }),
    f('ssk-silk', 'Silk Touch', 'Soft Skin', { b: 110, c: 95, s: 99, bl: 0.55, tint: 'rgba(241,245,249,0.13)', blend: 'screen', swatch: '#e2e8f0' }),
    f('ssk-blossom', 'Soft Blossom', 'Soft Skin', { b: 108, c: 96, s: 111, h: -8, bl: 0.35, tint: 'rgba(249,168,212,0.13)', blend: 'screen', swatch: '#f9a8d4' }),
    f('ssk-cashmere', 'Cashmere', 'Soft Skin', { b: 104, c: 92, s: 93, sep: 18, bl: 0.4, tint: 'rgba(214,179,150,0.13)', blend: 'soft-light', swatch: '#d6d3d1' }),
    f('ssk-cloud', 'Cloud Touch', 'Soft Skin', { b: 111, c: 90, s: 97, bl: 0.6, tint: 'rgba(224,242,254,0.12)', blend: 'screen', swatch: '#e0f2fe' }),

    // 6. WARM (9)
    f('wrm-golden', 'Golden Hour', 'Warm', { b: 106, c: 106, s: 124, sep: 22, tint: 'rgba(245,158,11,0.18)', blend: 'soft-light', swatch: '#f59e0b' }),
    f('wrm-amber', 'Amber Glow', 'Warm', { b: 103, c: 109, s: 120, sep: 30, tint: 'rgba(217,119,6,0.20)', blend: 'overlay', swatch: '#d97706' }),
    f('wrm-coral', 'Sunset Coral', 'Warm', { b: 105, c: 105, s: 128, h: -10, tint: 'rgba(251,113,133,0.20)', blend: 'soft-light', swatch: '#fb7185' }),
    f('wrm-autumn', 'Autumn Spice', 'Warm', { b: 98, c: 112, s: 118, sep: 36, h: -6, tint: 'rgba(194,65,12,0.16)', blend: 'soft-light', vig: 0.2, swatch: '#ea580c' }),
    f('wrm-cinnamon', 'Cinnamon', 'Warm', { b: 100, c: 105, s: 104, sep: 40, tint: 'rgba(146,64,14,0.15)', blend: 'overlay', swatch: '#b45309' }),
    f('wrm-sahara', 'Sahara Sun', 'Warm', { b: 109, c: 108, s: 122, sep: 26, tint: 'rgba(253,224,71,0.18)', blend: 'soft-light', swatch: '#facc15' }),
    f('wrm-candle', 'Candlelight', 'Warm', { b: 96, c: 110, s: 115, sep: 44, tint: 'rgba(251,146,60,0.20)', blend: 'multiply', vig: 0.3, swatch: '#fb923c' }),
    f('wrm-apricot', 'Apricot Breeze', 'Warm', { b: 108, c: 99, s: 116, sep: 16, tint: 'rgba(253,186,116,0.20)', blend: 'screen', swatch: '#fdba74' }),
    f('wrm-terracotta', 'Terracotta', 'Warm', { b: 99, c: 111, s: 110, sep: 32, h: -12, tint: 'rgba(234,88,12,0.16)', blend: 'soft-light', swatch: '#c2410c' }),

    // 7. COOL (9)
    f('col-arctic', 'Arctic Ice', 'Cool', { b: 106, c: 106, s: 94, h: 12, tint: 'rgba(125,211,252,0.20)', blend: 'screen', swatch: '#7dd3fc' }),
    f('col-nordic', 'Nordic Blue', 'Cool', { b: 98, c: 112, s: 88, h: 16, tint: 'rgba(59,130,246,0.18)', blend: 'soft-light', vig: 0.18, swatch: '#3b82f6' }),
    f('col-mint', 'Mint Frost', 'Cool', { b: 105, c: 102, s: 106, h: 24, tint: 'rgba(94,234,212,0.16)', blend: 'screen', swatch: '#5eead4' }),
    f('col-glacier', 'Glacier Mist', 'Cool', { b: 110, c: 96, s: 84, h: 18, tint: 'rgba(186,230,253,0.22)', blend: 'lighten', swatch: '#bae6fd' }),
    f('col-ocean', 'Ocean Deep', 'Cool', { b: 94, c: 116, s: 114, h: 20, tint: 'rgba(2,132,199,0.22)', blend: 'overlay', vig: 0.24, swatch: '#0284c7' }),
    f('col-slate', 'Winter Slate', 'Cool', { b: 100, c: 108, s: 72, h: 10, tint: 'rgba(100,116,139,0.20)', blend: 'multiply', swatch: '#64748b' }),
    f('col-moon', 'Moonlight', 'Cool', { b: 92, c: 114, s: 78, h: 22, tint: 'rgba(99,102,241,0.22)', blend: 'multiply', vig: 0.3, swatch: '#6366f1' }),
    f('col-cobalt', 'Cobalt Crisp', 'Cool', { b: 101, c: 118, s: 112, h: 14, tint: 'rgba(37,99,235,0.16)', blend: 'soft-light', sharp: 0.2, swatch: '#2563eb' }),
    f('col-aqua', 'Aqua Breeze', 'Cool', { b: 104, c: 104, s: 118, h: 28, tint: 'rgba(34,211,238,0.16)', blend: 'soft-light', swatch: '#22d3ee' }),

    // 8. VINTAGE (9)
    f('vnt-1970s', '1970s Retro', 'Vintage', { b: 103, c: 96, s: 85, sep: 42, tint: 'rgba(245,158,11,0.15)', blend: 'soft-light', vig: 0.24, swatch: '#d97706' }),
    f('vnt-polaroid', 'Polaroid', 'Vintage', { b: 107, c: 92, s: 90, sep: 28, h: -6, tint: 'rgba(254,243,199,0.18)', blend: 'screen', vig: 0.2, swatch: '#fde68a' }),
    f('vnt-kodak', 'Kodak Gold', 'Vintage', { b: 104, c: 108, s: 114, sep: 34, tint: 'rgba(251,191,36,0.16)', blend: 'overlay', vig: 0.18, swatch: '#f59e0b' }),
    f('vnt-faded', 'Faded Memory', 'Vintage', { b: 110, c: 82, s: 74, sep: 38, tint: 'rgba(226,232,240,0.18)', blend: 'lighten', vig: 0.16, swatch: '#cbd5e1' }),
    f('vnt-sepia', 'Sepia Archive', 'Vintage', { b: 98, c: 104, s: 70, sep: 76, vig: 0.32, swatch: '#92400e' }),
    f('vnt-lomo', 'Lomo Classic', 'Vintage', { b: 99, c: 122, s: 130, sep: 24, h: -10, vig: 0.42, swatch: '#b91c1c' }),
    f('vnt-rustic', 'Rustic Brown', 'Vintage', { b: 95, c: 106, s: 82, sep: 55, tint: 'rgba(120,53,15,0.18)', blend: 'multiply', vig: 0.28, swatch: '#78350f' }),
    f('vnt-vhs', '80s Cassette', 'Vintage', { b: 102, c: 112, s: 118, h: -22, sep: 18, tint: 'rgba(236,72,153,0.14)', blend: 'screen', vig: 0.22, swatch: '#ec4899' }),
    f('vnt-antique', 'Antique Print', 'Vintage', { b: 105, c: 88, s: 64, sep: 62, tint: 'rgba(253,230,138,0.16)', blend: 'multiply', vig: 0.26, swatch: '#a16207' }),

    // 9. CINEMATIC (9)
    f('cin-teal', 'Teal & Orange', 'Cinematic', { b: 98, c: 118, s: 124, h: -12, tint: 'rgba(14,116,144,0.18)', blend: 'overlay', vig: 0.3, swatch: '#0e7490' }),
    f('cin-block', 'Blockbuster', 'Cinematic', { b: 95, c: 125, s: 115, sep: 14, tint: 'rgba(30,58,138,0.16)', blend: 'hard-light', vig: 0.34, swatch: '#1e3a8a' }),
    f('cin-neon', 'Cyber Neon', 'Cinematic', { b: 102, c: 126, s: 145, h: -28, tint: 'rgba(139,92,246,0.20)', blend: 'overlay', vig: 0.26, swatch: '#8b5cf6' }),
    f('cin-midnight', 'Midnight Drama', 'Cinematic', { b: 88, c: 128, s: 88, tint: 'rgba(15,23,42,0.28)', blend: 'multiply', vig: 0.4, swatch: '#1e293b' }),
    f('cin-desert', 'Desert Epic', 'Cinematic', { b: 102, c: 116, s: 118, sep: 32, tint: 'rgba(217,119,6,0.18)', blend: 'soft-light', vig: 0.28, swatch: '#d97706' }),
    f('cin-emerald', 'Sci-Fi Emerald', 'Cinematic', { b: 94, c: 122, s: 112, h: 42, tint: 'rgba(16,185,129,0.18)', blend: 'overlay', vig: 0.32, swatch: '#059669' }),
    f('cin-noirblue', 'Noir Blue', 'Cinematic', { b: 92, c: 124, s: 72, h: 14, tint: 'rgba(37,99,235,0.22)', blend: 'multiply', vig: 0.36, swatch: '#1d4ed8' }),
    f('cin-crimson', 'Crimson Scene', 'Cinematic', { b: 94, c: 120, s: 116, h: -18, tint: 'rgba(185,28,28,0.18)', blend: 'soft-light', vig: 0.35, swatch: '#dc2626' }),
    f('cin-dusk', 'Anamorphic Dusk', 'Cinematic', { b: 97, c: 114, s: 108, h: -8, tint: 'rgba(99,102,241,0.18)', blend: 'screen', vig: 0.3, swatch: '#4f46e5' }),

    // 10. COLORFUL (9)
    f('clr-vivid', 'Vivid Pop', 'Colorful', { b: 105, c: 114, s: 158, sharp: 0.2, swatch: '#f43f5e' }),
    f('clr-tropical', 'Tropical Punch', 'Colorful', { b: 106, c: 110, s: 165, h: 10, tint: 'rgba(20,184,166,0.14)', blend: 'soft-light', swatch: '#14b8a6' }),
    f('clr-candy', 'Candy Pastel', 'Colorful', { b: 110, c: 102, s: 148, h: -18, tint: 'rgba(244,114,182,0.16)', blend: 'screen', swatch: '#f472b6' }),
    f('clr-electric', 'Electric Vibe', 'Colorful', { b: 102, c: 122, s: 175, h: -24, tint: 'rgba(99,102,241,0.15)', blend: 'overlay', swatch: '#6366f1' }),
    f('clr-mango', 'Mango Burst', 'Colorful', { b: 107, c: 112, s: 160, h: -8, tint: 'rgba(250,204,21,0.18)', blend: 'soft-light', swatch: '#eab308' }),
    f('clr-berry', 'Berry Blast', 'Colorful', { b: 100, c: 116, s: 155, h: -32, tint: 'rgba(192,38,211,0.16)', blend: 'soft-light', swatch: '#c026d3' }),
    f('clr-emerald', 'Emerald Pop', 'Colorful', { b: 103, c: 115, s: 150, h: 26, tint: 'rgba(16,185,129,0.16)', blend: 'soft-light', swatch: '#10b981' }),
    f('clr-prism', 'Prism Shift', 'Colorful', { b: 104, c: 118, s: 168, h: 48, tint: 'rgba(56,189,248,0.14)', blend: 'overlay', swatch: '#38bdf8' }),
    f('clr-festival', 'Festival Bright', 'Colorful', { b: 108, c: 116, s: 172, sep: 8, tint: 'rgba(249,115,22,0.14)', blend: 'soft-light', swatch: '#f97316' }),

    // 11. BLACK & WHITE (9)
    f('bw-classic', 'Classic Mono', 'Black & White', { g: 100, c: 108, b: 102, swatch: '#94a3b8' }),
    f('bw-noir', 'Noir Contrast', 'Black & White', { g: 100, c: 142, b: 96, vig: 0.3, swatch: '#1e293b' }),
    f('bw-silver', 'Silver Gelatin', 'Black & White', { g: 100, c: 120, b: 106, sharp: 0.28, vig: 0.16, swatch: '#cbd5e1' }),
    f('bw-charcoal', 'Soft Charcoal', 'Black & White', { g: 100, c: 90, b: 108, tint: 'rgba(226,232,240,0.12)', blend: 'lighten', swatch: '#64748b' }),
    f('bw-ink', 'Dramatic Ink', 'Black & White', { g: 100, c: 158, b: 90, vig: 0.38, sharp: 0.25, swatch: '#0f172a' }),
    f('bw-selenium', 'Warm Selenium', 'Black & White', { g: 100, sep: 26, c: 116, b: 100, vig: 0.2, swatch: '#78716c' }),
    f('bw-platinum', 'Cool Platinum', 'Black & White', { g: 100, c: 114, b: 104, tint: 'rgba(148,163,184,0.18)', blend: 'overlay', swatch: '#94a3b8' }),
    f('bw-press', 'Press Print', 'Black & White', { g: 100, c: 132, b: 105, sharp: 0.35, swatch: '#475569' }),
    f('bw-matte', 'Matte Noir', 'Black & White', { g: 100, c: 96, b: 94, tint: 'rgba(51,65,85,0.22)', blend: 'lighten', vig: 0.26, swatch: '#334155' }),

    // 12. CHARMING (9)
    f('chm-blossom', 'Cherry Blossom', 'Charming', { b: 108, c: 102, s: 118, h: -14, tint: 'rgba(249,168,212,0.18)', blend: 'soft-light', swatch: '#f9a8d4' }),
    f('chm-paris', 'Parisian Cafe', 'Charming', { b: 104, c: 104, s: 102, sep: 20, tint: 'rgba(253,230,138,0.14)', blend: 'soft-light', vig: 0.18, swatch: '#fde68a' }),
    f('chm-rosegold', 'Rose Gold', 'Charming', { b: 106, c: 106, s: 114, sep: 22, h: -10, tint: 'rgba(251,113,133,0.16)', blend: 'overlay', swatch: '#fb7185' }),
    f('chm-lilac', 'Lilac Bloom', 'Charming', { b: 107, c: 101, s: 112, h: -20, tint: 'rgba(192,132,252,0.16)', blend: 'screen', swatch: '#c084fc' }),
    f('chm-honeytea', 'Honey Tea', 'Charming', { b: 103, c: 103, s: 108, sep: 28, tint: 'rgba(251,191,36,0.15)', blend: 'soft-light', vig: 0.15, swatch: '#fbbf24' }),
    f('chm-plum', 'Velvet Plum', 'Charming', { b: 98, c: 112, s: 112, h: -24, tint: 'rgba(126,34,206,0.16)', blend: 'soft-light', vig: 0.24, swatch: '#9333ea' }),
    f('chm-spring', 'Spring Petal', 'Charming', { b: 109, c: 100, s: 120, h: 6, tint: 'rgba(254,205,211,0.18)', blend: 'screen', swatch: '#fda4af' }),
    f('chm-starlight', 'Starlight', 'Charming', { b: 102, c: 110, s: 106, h: 12, tint: 'rgba(129,140,248,0.18)', blend: 'screen', vig: 0.22, swatch: '#818cf8' }),
    f('chm-caramel', 'Caramel Kiss', 'Charming', { b: 104, c: 107, s: 115, sep: 26, tint: 'rgba(217,119,6,0.15)', blend: 'soft-light', vig: 0.16, swatch: '#d97706' })
  ];

  global.CSLFilters = {
    CATEGORIES,
    LIST,
    getById: function (id) {
      return LIST.find((x) => x.id === id) || LIST[0];
    }
  };
})(window);
