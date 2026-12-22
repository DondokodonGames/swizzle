type SceneMaterial = 'water' | 'foliage' | 'ice' | 'metal' | 'stone' | 'fabric' | 'wood' | 'light';

const MATERIALS: Record<SceneMaterial, { light: string; wave: OscillatorType; partial: number; grit: number }> = {
  water: { light: '#83d9ee', wave: 'sine', partial: 2.02, grit: 0.45 },
  foliage: { light: '#ceeb9c', wave: 'sine', partial: 3.27, grit: 0.85 },
  ice: { light: '#d0f4ff', wave: 'sine', partial: 4.17, grit: 0.66 },
  metal: { light: '#c3d7ff', wave: 'triangle', partial: 2.76, grit: 0.50 },
  stone: { light: '#ffe0b2', wave: 'triangle', partial: 2.23, grit: 0.85 },
  fabric: { light: '#ffd3dd', wave: 'sine', partial: 1.98, grit: 0.42 },
  wood: { light: '#ffe0a0', wave: 'triangle', partial: 3.03, grit: 0.68 },
  light: { light: '#e9ddff', wave: 'sine', partial: 2.5, grit: 0.36 },
};

const STYLE_EXACT = new Set([
  '70s VECTOR', '70s MONO', '1BIT INK', '8bit HOME', '8bit PC MONITOR', '8bit HANDHELD',
]);

export function readGameArtDirection(code: string) {
  const match = /^\/\/ @art-direction: (water|foliage|ice|metal|stone|fabric|wood|light)$/m.exec(code.slice(0, 2500));
  if (!match) return null;
  const material = match[1] as SceneMaterial;
  const theme = /^\/\/ @theme: (.+)$/m.exec(code.slice(0, 2500))?.[1] ?? '';
  const style = /^\/\/ スタイル: (.+)$/m.exec(code.slice(0, 2500))?.[1] ?? '';
  let seed = 5381;
  for (const letter of theme) seed = (Math.imul(seed, 33) ^ letter.charCodeAt(0)) >>> 0;
  return {
    material,
    ...MATERIALS[material],
    exactPixels: STYLE_EXACT.has(style),
    flat: /FLAT MOBILE|HANDHELD PASTEL|1BIT INK|70s MONO/.test(style),
    seed,
  };
}

/** Runs inside the game iframe. World geometry and gameplay colors come from the game. */
export const GAME_ART_DIRECTION_SCRIPT = `
  let sceneTexture = null;
  function createSceneTexture() {
    const surface = document.createElement('canvas');
    surface.width = 270; surface.height = 480;
    const paint = surface.getContext('2d');
    if (!paint) return null;
    let seed = artDirection.seed;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const haloX = 50 + random() * 165;
    const halo = paint.createRadialGradient(haloX, 70, 0, haloX, 70, 335);
    halo.addColorStop(0, artDirection.light + (artDirection.flat ? '12' : '32'));
    halo.addColorStop(0.5, artDirection.light + '09');
    halo.addColorStop(1, '#10112024');
    paint.fillStyle = halo;
    paint.fillRect(0, 0, 270, 480);
    paint.strokeStyle = artDirection.light;
    const material = artDirection.material;
    const count = artDirection.flat ? 32 : 96;
    for (let i = 0; i < count; i++) {
      const x = random() * 270, y = random() * 480, length = 5 + random() * 34;
      // Detail stays around the perimeter where it cannot disguise targets and warnings.
      const edge = Math.abs(x - 135) / 135;
      paint.globalAlpha = (0.018 + edge * edge * 0.12) * artDirection.grit;
      paint.beginPath();
      if (material === 'water') {
        paint.moveTo(x, y);
        paint.quadraticCurveTo(x + length * 0.5, y - 4, x + length, y);
      } else if (material === 'foliage') {
        paint.moveTo(x, y);
        paint.quadraticCurveTo(x + length * 0.55, y - length, x + length, y - length * 0.55);
        paint.quadraticCurveTo(x + length * 0.58, y - length * 0.24, x, y);
      } else if (material === 'ice' || material === 'stone') {
        paint.moveTo(x, y);
        paint.lineTo(x + length * 0.38, y - length * 0.46);
        paint.lineTo(x + length, y - length * 0.33);
      } else if (material === 'wood' || material === 'fabric') {
        paint.moveTo(x, y);
        paint.quadraticCurveTo(x + length * 0.4, y + 2, x + length, y - 1);
      } else {
        paint.moveTo(x, y);
        paint.lineTo(x + length, y);
        paint.lineTo(x + length + 4, y - 4);
      }
      paint.stroke();
    }
    return surface;
  }

  const surfaces = {};
  function materialSurface(round) {
    const key = round ? 'round' : 'face';
    if (surfaces[key]) return surfaces[key];
    const texture = document.createElement('canvas');
    texture.width = 48; texture.height = 48;
    const paint = texture.getContext('2d');
    if (!paint) return null;
    if (round) {
      paint.beginPath();
      paint.arc(24, 24, 24, 0, Math.PI * 2);
      paint.clip();
    }
    const light = round
      ? paint.createRadialGradient(14, 11, 0, 19, 18, 44)
      : paint.createLinearGradient(0, 0, 37, 48);
    light.addColorStop(0, '#ffffff67');
    light.addColorStop(0.27, '#ffffff18');
    light.addColorStop(0.46, '#ffffff00');
    light.addColorStop(0.66, '#10131f08');
    light.addColorStop(1, '#10131f80');
    paint.fillStyle = light;
    paint.fillRect(0, 0, 48, 48);
    if (!round) {
      paint.fillStyle = '#ffffff38';
      paint.fillRect(1, 1, 45, 1);
      paint.fillStyle = '#10131f4d';
      paint.fillRect(1, 46, 46, 2);
    }
    surfaces[key] = texture;
    return texture;
  }

  function shadeGamePiece(x, y, width, height, color, alpha, round) {
    if (!artDirection || artDirection.exactPixels || artDirection.flat || (alpha !== undefined && alpha < 0.9)) return;
    if (!(y >= 246 && y + height <= 1770 && width >= 58 && height >= 42 && width <= 330 && height <= 320)) return;
    if (!/^#[0-9a-f]{6}$/i.test(color)) return;
    const rgb = parseInt(color.slice(1), 16);
    const r = rgb >>> 16, g = (rgb >>> 8) & 255, b = rgb & 255;
    const lightness = (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
    // Flat white guides, near-black linework, and warning red stay unlit.
    if (lightness < 32 || lightness > 226 || (r > 183 && r > g * 1.5 && r > b * 1.35)) return;
    const surface = materialSurface(round);
    if (surface) ctx.drawImage(surface, x, y, width, height);
  }

  function spritePaint(paint, art, palette, x, y, rx, ry, w, h, resolution) {
    const color = palette[art[ry][rx]];
    const at = (dx, dy) => art[ry + dy] && art[ry + dy][rx + dx];
    const hasInk = ch => ch && ch !== '.' && ch !== ' ' && !!palette[ch];
    const above = at(0, -1), below = at(0, 1), right = at(1, 0);
    const edgeTop = !hasInk(above), edgeBottom = !hasInk(below), edgeRight = !hasInk(right);
    paint.fillStyle = color;
    paint.fillRect(x, y, resolution, resolution);
    if (!/^#[0-9a-f]{6}$/i.test(color)) return;
    const rgb = parseInt(color.slice(1), 16);
    const bright = ((rgb >>> 16) * 0.21 + ((rgb >>> 8) & 255) * 0.72 + (rgb & 255) * 0.07) / 255;
    // Keep line-art ink, eyes, highlights and intentionally monochrome labels.
    if (bright < 0.10 || bright > 0.90) return;
    paint.globalAlpha = 0.07 + (y / (h * resolution)) * 0.09 + (x / (w * resolution)) * 0.03;
    paint.fillStyle = '#101226';
    paint.fillRect(x, y, resolution, resolution);
    paint.globalAlpha = 1;
    if (resolution === 1) {
      if (edgeTop) {
        paint.fillStyle = artDirection.light;
        paint.globalAlpha = 0.22;
        paint.fillRect(x, y, 1, 1);
        paint.globalAlpha = 1;
      }
      return;
    }
    if (edgeTop || (above && palette[above] !== color && ry < h * 0.7)) {
      paint.fillStyle = artDirection.light;
      paint.globalAlpha = edgeTop ? 0.39 : 0.18;
      paint.fillRect(x, y, resolution, 1);
    }
    if (edgeBottom || edgeRight) {
      paint.fillStyle = '#101226';
      paint.globalAlpha = 0.42;
      if (edgeBottom) paint.fillRect(x, y + resolution - 1, resolution, 1);
      if (edgeRight) paint.fillRect(x + resolution - 1, y + 1, 1, resolution - 1);
    } else if (!artDirection.flat && (rx * 5 + ry * 11 + artDirection.seed) % 11 < 2) {
      paint.fillStyle = artDirection.light;
      paint.globalAlpha = 0.16;
      paint.fillRect(x + 1, y + 1, 1, 1);
    }
    paint.globalAlpha = 1;
  }

  function drawArtFeedback(dt) {
    for (let i = artImpacts.length - 1; i >= 0; i--) {
      const impact = artImpacts[i];
      impact.age += dt;
      if (impact.age >= 0.24) { artImpacts.splice(i, 1); continue; }
      const phase = impact.age / 0.24;
      const radius = 22 + 61 * (1 - (1 - phase) * (1 - phase));
      ctx.save();
      ctx.globalAlpha = (1 - phase) * 0.72;
      ctx.lineWidth = 2 + 3 * (1 - phase);
      ctx.strokeStyle = impact.color;
      ctx.beginPath();
      if (impact.good) {
        ctx.arc(impact.x, impact.y, radius, 0, Math.PI * 2);
      } else {
        for (let edge = 0; edge < 12; edge++) {
          const angle = edge * Math.PI / 6;
          const r = radius * (edge % 2 ? 0.69 : 1);
          const x = impact.x + Math.cos(angle) * r;
          const y = impact.y + Math.sin(angle) * r;
          if (edge === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  const artImpacts = [];
  function markArtFeedback(good, x, y, color) {
    if (!artDirection || !Number.isFinite(x) || !Number.isFinite(y)) return;
    if (artImpacts.length >= 6) artImpacts.shift();
    artImpacts.push({ good: good, x: x, y: y, color: color, age: 0 });
  }

  function playArtCue(id, volume) {
    if (!artDirection) return false;
    const good = id === 'se_good' || id === 'se_correct';
    const bad = id === 'se_bad' || id === 'se_wrong' || id === 'se_miss';
    if (!good && !bad) return false;
    if (!audioUnlocked || volume === 0) return true;
    const v = volume === undefined ? 1 : volume;
    const root = (good ? 493 : 186) * Math.pow(2, (artDirection.seed % 5) / 12);
    const fundamental = good ? 0.102 : 0.104;
    synthTone(root, good ? 0.12 : 0.15, { wave: artDirection.wave, volume: fundamental * v, slide: good ? root * 0.48 : -root * 0.39 });
    synthTone(root * artDirection.partial, good ? 0.057 : 0.042, { wave: 'sine', volume: 0.045 * v, slide: good ? root * 0.16 : -root * 0.46 });
    return true;
  }
`;
