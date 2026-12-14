'use strict';
/* Canvas renderer. Everything is drawn from shapes and emoji glyphs —
   no image files — so the garden looks the same offline anywhere. */

const TILE = 100;
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

// Deterministic speckle so a tile looks identical every frame.
function speckle(x, y, n) {
  let s = (x * 73856093) ^ (y * 19349663) ^ (n * 83492791);
  s = (s ^ (s >> 13)) * 1274126177;
  return ((s ^ (s >> 16)) >>> 0) / 4294967295;
}

function gear(cx, cy, r, teeth, colour, hole) {
  ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = i / teeth * Math.PI * 2, w = Math.PI / teeth * 0.55;
    ctx.lineTo(Math.cos(a - w) * r * 0.82, Math.sin(a - w) * r * 0.82);
    ctx.lineTo(Math.cos(a - w * 0.6) * r, Math.sin(a - w * 0.6) * r);
    ctx.lineTo(Math.cos(a + w * 0.6) * r, Math.sin(a + w * 0.6) * r);
    ctx.lineTo(Math.cos(a + w) * r * 0.82, Math.sin(a + w) * r * 0.82);
  }
  ctx.closePath(); ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath(); ctx.arc(0, 0, r * hole, 0, 7); ctx.fill();
  ctx.restore();
}

function drawTile(g, x, y, now) {
  const px = x * TILE, py = y * TILE, ch = g.level.map[y][x];
  const lawn = (x + y) % 2 ? '#3f7a44' : '#47854c';
  ctx.fillStyle = lawn; ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(20,40,24,.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
  // grass blades
  ctx.strokeStyle = 'rgba(190,240,170,.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const gx = px + 12 + speckle(x, y, i) * 76, gy = py + 18 + speckle(y, x, i + 9) * 70;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 9); ctx.stroke();
  }
  if (ch === 'F') {
    ctx.fillStyle = '#5a3d22'; roundRect(px + 6, py + 6, 88, 88, 14); ctx.fill();
    ctx.fillStyle = '#6d4a2a'; roundRect(px + 12, py + 12, 76, 76, 10); ctx.fill();
    const petals = ['#ff7eb6', '#ffd166', '#c39bff', '#ff9d76', '#ffffff'];
    for (let i = 0; i < 9; i++) {
      const fx = px + 20 + speckle(x, y, i + 20) * 60;
      const fy = py + 20 + speckle(y, x, i + 30) * 60;
      ctx.fillStyle = petals[i % petals.length];
      for (let p = 0; p < 5; p++) {
        const a = p / 5 * Math.PI * 2;
        ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 5, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath(); ctx.arc(fx, fy, 4, 0, 7); ctx.fill();
    }
  } else if (ch === 'H') {
    for (let i = 0; i < 7; i++) {
      const hx = px + 24 + speckle(x, y, i + 40) * 52;
      const hy = py + 26 + speckle(y, x, i + 50) * 48;
      const grad = ctx.createRadialGradient(hx - 6, hy - 8, 4, hx, hy, 30);
      grad.addColorStop(0, '#5da862'); grad.addColorStop(1, '#24512e');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(hx, hy, 26, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,150,180,.85)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(px + 22 + speckle(x, y, i + 60) * 56, py + 24 + speckle(y, x, i + 70) * 52, 3.5, 0, 7);
      ctx.fill();
    }
  } else if (ch === 'W') {
    const grad = ctx.createLinearGradient(px, py, px, py + TILE);
    grad.addColorStop(0, '#3d9be8'); grad.addColorStop(1, '#1d5f9e');
    ctx.fillStyle = grad; roundRect(px + 3, py + 3, 94, 94, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const ry = py + 28 + i * 24, wob = Math.sin(now / 700 + i + x) * 4;
      ctx.beginPath();
      ctx.moveTo(px + 16 + wob, ry);
      ctx.quadraticCurveTo(px + 50, ry - 8, px + 84 - wob, ry);
      ctx.stroke();
    }
    ctx.fillStyle = '#57b368';
    ctx.beginPath(); ctx.ellipse(px + 68, py + 66, 16, 10, .4, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb7d5';
    ctx.beginPath(); ctx.arc(px + 68, py + 60, 6, 0, 7); ctx.fill();
  } else if (ch === 'G') {
    ctx.fillStyle = '#8a6a34'; roundRect(px + 8, py + 8, 84, 84, 12); ctx.fill();
    ctx.save(); ctx.translate(px + 50, py + 50);
    ctx.rotate(now / 9000 + x); ctx.translate(-px - 50, -py - 50);
    gear(px + 50, py + 50, 34, 8, '#e8b64c', .38);
    ctx.restore();
    ctx.fillStyle = '#5a3d08';
    ctx.beginPath(); ctx.arc(px + 50, py + 50, 9, 0, 7); ctx.fill();
  } else if (ch === 'T') {
    ctx.strokeStyle = '#3d2c17'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const tx = px + 16 + speckle(x, y, i + 80) * 68;
      const ty = py + 78 - speckle(y, x, i + 90) * 20;
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + 8, ty - 30, tx - 4, ty - 52); ctx.stroke();
      ctx.fillStyle = '#d9d3c3';
      ctx.beginPath();
      ctx.moveTo(tx + 2, ty - 26); ctx.lineTo(tx + 14, ty - 34); ctx.lineTo(tx + 3, ty - 16);
      ctx.fill();
    }
  } else if (ch === 'S') {
    const grad = ctx.createRadialGradient(px + 50, py + 50, 6, px + 50, py + 50, 52);
    grad.addColorStop(0, 'rgba(255,236,160,.95)');
    grad.addColorStop(1, 'rgba(255,210,90,.15)');
    ctx.fillStyle = grad; ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(255,220,120,.8)'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + now / 6000;
      ctx.beginPath();
      ctx.moveTo(px + 50 + Math.cos(a) * 18, py + 50 + Math.sin(a) * 18);
      ctx.lineTo(px + 50 + Math.cos(a) * 34, py + 50 + Math.sin(a) * 34);
      ctx.stroke();
    }
  }
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function highlight(x, y, fill, stroke) {
  ctx.fillStyle = fill; roundRect(x * TILE + 5, y * TILE + 5, 90, 90, 14); ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke();
}

function drawUnit(g, u, now) {
  const k = KINDS[u.kind];
  const cx = u.x * TILE + 50;
  const bob = k.fly ? Math.sin(now / 320 + u.id) * 5 - 6 : Math.sin(now / 600 + u.id * 2) * 1.5;
  const cy = u.y * TILE + 52 + bob;
  const r = k.boss ? 40 : 33;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(cx, u.y * TILE + 86, r * .8, 10, 0, 0, 7); ctx.fill();
  // body: brass disc for gardeners, rusted disc for foes
  const grad = ctx.createRadialGradient(cx - r * .35, cy - r * .4, 6, cx, cy, r);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(.25, k.colour);
  grad.addColorStop(1, k.accent);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = u.side === 'hero' ? '#ffe9b0' : '#5a1f14';
  ctx.stroke();
  // rivets around the rim — clockwork, after all
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + (u.side === 'hero' ? now / 5000 : 0);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6), 2.4, 0, 7);
    ctx.fill();
  }
  if (now - u.flash < 260) { // just hurt
    ctx.fillStyle = 'rgba(255,70,50,.45)';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  }
  ctx.font = (k.boss ? 44 : 36) + 'px serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(k.glyph, cx, cy + 2);
  if (u.acted && u.side === 'hero' && g.phase === 'player') {
    ctx.fillStyle = 'rgba(20,30,22,.45)';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#cfe6c2'; ctx.font = 'bold 20px Georgia';
    ctx.fillText('✓', cx + r - 8, cy - r + 10);
  }
  // name + HP
  ctx.font = 'bold 15px Georgia';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,20,12,.85)';
  const label = k.name.replace('The ', '');
  ctx.strokeText(label, cx, u.y * TILE + 13);
  ctx.fillStyle = u.side === 'hero' ? '#fff3cf' : '#ffd9cf';
  ctx.fillText(label, cx, u.y * TILE + 13);
  const bw = 72, bx = cx - bw / 2, by = u.y * TILE + 88;
  ctx.fillStyle = 'rgba(8,16,10,.8)'; roundRect(bx - 2, by - 2, bw + 4, 13, 6); ctx.fill();
  ctx.fillStyle = u.hp / u.maxHp > .35 ? '#7ed957' : '#ffcf4d';
  if (u.side === 'foe') ctx.fillStyle = u.hp / u.maxHp > .35 ? '#ff8a5c' : '#ffcf4d';
  roundRect(bx, by, Math.max(4, bw * u.hp / u.maxHp), 9, 4); ctx.fill();
  ctx.font = 'bold 12px Georgia'; ctx.fillStyle = '#fff';
  ctx.strokeText(u.hp + '/' + u.maxHp, cx, by + 5);
  ctx.fillText(u.hp + '/' + u.maxHp, cx, by + 5);
  if (u.cooldown > 0 && k.ability) {
    ctx.font = '13px Georgia'; ctx.fillStyle = '#cfe6ff';
    ctx.fillText('⏳' + u.cooldown, cx + r - 4, cy + r - 6);
  }
}

function draw(g, ui, now = performance.now()) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(g, x, y, now);

  const sel = g.selectedId ? byId(g, g.selectedId) : null;
  if (sel && !sel.dead && g.phase === 'player') {
    if (g.mode === 'move' && !sel.moved)
      for (const key of reachable(g, sel).keys()) {
        const [x, y] = key.split(',').map(Number);
        highlight(x, y, 'rgba(80,170,255,.38)', 'rgba(160,215,255,.95)');
      }
    if (g.mode === 'strike' || (g.mode === 'move' && sel.moved))
      for (const t of strikeTiles(g, sel)) {
        const foe = unitAt(g, t.x, t.y);
        highlight(t.x, t.y,
          foe && foe.side === 'foe' ? 'rgba(255,70,50,.45)' : 'rgba(255,110,80,.20)',
          'rgba(255,150,120,.95)');
      }
    if (g.mode === 'ability')
      for (const t of abilityTargets(g, sel))
        highlight(t.x, t.y, 'rgba(200,130,255,.40)', 'rgba(225,190,255,.95)');
    // selected ring, gently pulsing
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 4 + Math.sin(now / 220) * 1.2;
    roundRect(sel.x * TILE + 3, sel.y * TILE + 3, 94, 94, 16); ctx.stroke();
  }
  // keyboard cursor
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  roundRect(g.cursor.x * TILE + 8, g.cursor.y * TILE + 8, 84, 84, 12); ctx.stroke();
  ctx.setLineDash([]);

  for (const u of g.units) if (!u.dead) drawUnit(g, u, now);

  // floating damage / heal numbers
  g.floaters = g.floaters.filter(f => now - f.born < 1300);
  ctx.textAlign = 'center';
  for (const f of g.floaters) {
    const t = (now - f.born) / 1300;
    ctx.globalAlpha = 1 - t * t;
    ctx.font = 'bold 30px Georgia';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,16,10,.9)';
    const fx = f.x * TILE + 50, fy = f.y * TILE + 34 - t * 44;
    ctx.strokeText(f.text, fx, fy);
    ctx.fillStyle = f.colour; ctx.fillText(f.text, fx, fy);
  }
  ctx.globalAlpha = 1;
  if (ui && ui.banner) {
    ctx.fillStyle = 'rgba(10,20,14,.55)';
    ctx.fillRect(0, 340, canvas.width, 110);
    ctx.font = 'bold 52px Georgia'; ctx.fillStyle = '#ffe9b0';
    ctx.fillText(ui.banner, canvas.width / 2, 398);
  }
}
