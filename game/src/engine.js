'use strict';
/* Turn engine: movement flood-fill with terrain costs, damage with
   terrain and counterattacks, abilities with cooldowns, and a foe AI
   that picks the tile-and-target pair hurting the garden most. */

let nextId = 1;
function makeUnit(kind, x, y) {
  const k = KINDS[kind];
  return {
    id: nextId++, kind, x, y, side: k.side,
    hp: k.hp, maxHp: k.hp, moved: false, acted: false,
    cooldown: 0, bonusMove: 0, flash: 0, dead: false,
  };
}

function newGame(levelIndex) {
  const level = LEVELS[levelIndex];
  return {
    levelIndex, level, turn: 1, phase: 'player', // player | foe | over
    units: [
      ...level.heroes.map(([k, x, y]) => makeUnit(k, x, y)),
      ...level.foes.map(([k, x, y]) => makeUnit(k, x, y)),
    ],
    selectedId: null, mode: 'idle', // idle | move | strike | ability
    cursor: { x: level.heroes[0][1], y: level.heroes[0][2] },
    hover: null, floaters: [], log: [], winner: null, busy: false,
  };
}

const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
const tileAt = (g, x, y) => TERRAIN[g.level.map[y][x]];
const unitAt = (g, x, y) => g.units.find(u => !u.dead && u.x === x && u.y === y) || null;
const byId = (g, id) => g.units.find(u => u.id === id) || null;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const alive = (g, side) => g.units.filter(u => !u.dead && u.side === side);

function say(g, text) {
  g.log.unshift(text);
  g.log = g.log.slice(0, 7);
}

/* Dijkstra over the board: terrain costs, flyers pay 1 everywhere,
   friends can be passed through, foes block the path entirely. */
function reachable(g, unit) {
  const k = KINDS[unit.kind];
  const budget = k.move + unit.bonusMove;
  const cost = new Map([[unit.x + ',' + unit.y, 0]]);
  const queue = [{ x: unit.x, y: unit.y, c: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift();
    if (cur.c > cost.get(cur.x + ',' + cur.y)) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const occupant = unitAt(g, x, y);
      if (occupant && occupant.side !== unit.side) continue;
      const step = k.fly ? 1 : tileAt(g, x, y).cost;
      if (!isFinite(step)) continue;
      const c = cur.c + step;
      if (c > budget) continue;
      const key = x + ',' + y;
      if (c < (cost.get(key) ?? Infinity)) {
        cost.set(key, c);
        queue.push({ x, y, c });
      }
    }
  }
  // Standing still is always allowed; ending on a friend is not.
  const out = new Map();
  for (const [key, c] of cost) {
    const [x, y] = key.split(',').map(Number);
    const occupant = unitAt(g, x, y);
    if (!occupant || occupant.id === unit.id) out.set(key, c);
  }
  return out;
}

/* Tiles a unit could strike from where it stands (or from `from`). */
function strikeTiles(g, unit, from = unit) {
  const [lo, hi] = KINDS[unit.kind].range;
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d >= lo && d <= hi && lineClear(g, from, { x, y })) tiles.push({ x, y });
  }
  return tiles;
}

/* Hedges block ranged shots: sample the straight line between centres. */
function lineClear(g, a, b) {
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 4;
  if (steps === 0) return true;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(a.x + (b.x - a.x) * i / steps);
    const y = Math.round(a.y + (b.y - a.y) * i / steps);
    if ((x !== a.x || y !== a.y) && (x !== b.x || y !== b.y)
        && g.level.map[y][x] === 'H') return false;
  }
  return true;
}

function attackPower(g, unit) {
  let atk = KINDS[unit.kind].atk + tileAt(g, unit.x, unit.y).atk;
  if (unit.kind === 'sprinkler') { // beside the pond, pressure doubles down
    const nearWater = [[1,0],[-1,0],[0,1],[0,-1]]
      .some(([dx, dy]) => inBoard(unit.x + dx, unit.y + dy)
        && g.level.map[unit.y + dy][unit.x + dx] === 'W');
    if (nearWater) atk += 2;
  }
  return atk;
}
const defenceOf = (g, unit) =>
  KINDS[unit.kind].def + (KINDS[unit.kind].fly ? 0 : tileAt(g, unit.x, unit.y).def);
const forecast = (g, attacker, defender) =>
  Math.max(1, attackPower(g, attacker) - defenceOf(g, defender));

function addFloater(g, x, y, text, colour) {
  g.floaters.push({ x, y, text, colour, born: performance.now() });
}

function hurt(g, unit, amount, source) {
  unit.hp -= amount;
  unit.flash = performance.now();
  addFloater(g, unit.x, unit.y, '-' + amount, unit.side === 'hero' ? '#ff8a7a' : '#ffd166');
  if (unit.hp <= 0 && !unit.dead) {
    unit.dead = true; unit.hp = 0;
    addFloater(g, unit.x, unit.y - 0.4, '✦', '#ffffff');
    say(g, `${KINDS[unit.kind].name} ${unit.side === 'hero' ? 'winds down…' : 'is pruned!'}`
         + (source ? ` (${source})` : ''));
  }
  checkEnd(g);
}

function checkEnd(g) {
  if (g.phase === 'over') return;
  if (alive(g, 'foe').length === 0) { g.phase = 'over'; g.winner = 'hero'; }
  else if (alive(g, 'hero').length === 0) { g.phase = 'over'; g.winner = 'foe'; }
}

/* One strike, plus a counter if the defender survives in range. */
function strike(g, attacker, defender) {
  const dmg = forecast(g, attacker, defender);
  say(g, `${KINDS[attacker.kind].name} hits ${KINDS[defender.kind].name} for ${dmg}.`);
  hurt(g, defender, dmg);
  if (defender.dead || g.phase === 'over') return;
  const [lo, hi] = KINDS[defender.kind].range;
  const d = dist(attacker, defender);
  if (d >= lo && d <= hi && lineClear(g, defender, attacker)) {
    const back = Math.max(1, Math.ceil(forecast(g, defender, attacker) / 2));
    say(g, `${KINDS[defender.kind].name} counters for ${back}.`);
    hurt(g, attacker, back, 'counter');
  }
}

function moveUnit(g, unit, x, y) {
  unit.x = x; unit.y = y; unit.moved = true;
  const ch = g.level.map[y][x];
  if (ch === 'T' && !KINDS[unit.kind].fly) {
    say(g, `${KINDS[unit.kind].name} lands in the thorns.`);
    hurt(g, unit, 3, 'thorns');
  }
  if (ch === 'G') unit.bonusMove = 2; // well oiled for next turn
}

/* Abilities return true when they were spent. Target rules live here so
   the renderer and the AI agree about what is legal. */
function abilityTargets(g, unit) {
  switch (unit.kind) {
    case 'pruner': // no target: everyone adjacent
      return [{ x: unit.x, y: unit.y }];
    case 'sprinkler':
      return strikeTiles(g, { ...unit, kind: 'sprinkler' });
    case 'beebot':
      return alive(g, 'hero')
        .filter(u => dist(u, unit) <= 2 && u.hp < u.maxHp)
        .map(u => ({ x: u.x, y: u.y, unit: u }));
    case 'sundial': {
      const tiles = [];
      for (let x = 0; x < COLS; x++) if (x !== unit.x) tiles.push({ x, y: unit.y });
      for (let y = 0; y < ROWS; y++) if (y !== unit.y) tiles.push({ x: unit.x, y });
      return tiles;
    }
    default: return [];
  }
}

function useAbility(g, unit, target) {
  const ability = KINDS[unit.kind].ability;
  if (!ability || unit.cooldown > 0) return false;
  if (unit.kind === 'pruner') {
    const victims = alive(g, 'foe').filter(u => dist(u, unit) === 1);
    if (!victims.length) { say(g, 'Shear Arc needs a foe beside the Pruner.'); return false; }
    say(g, `Pruner whirls the shears — Shear Arc!`);
    victims.forEach(u => hurt(g, u, Math.max(1, 6 - defenceOf(g, u) + 2)));
  } else if (unit.kind === 'sprinkler') {
    say(g, 'Sprinkler calls the Rain Dance!');
    for (let y = target.y - 1; y <= target.y + 1; y++)
      for (let x = target.x - 1; x <= target.x + 1; x++) {
        if (!inBoard(x, y)) continue;
        const u = unitAt(g, x, y);
        if (u && u.side === 'foe') hurt(g, u, Math.max(1, 5 - defenceOf(g, u) + 1));
      }
  } else if (unit.kind === 'beebot') {
    const ally = unitAt(g, target.x, target.y);
    if (!ally || ally.side !== 'hero') return false;
    const healed = Math.min(9, ally.maxHp - ally.hp);
    ally.hp += healed;
    addFloater(g, ally.x, ally.y, '+' + healed, '#9fe870');
    say(g, `Bee-Bot mends ${KINDS[ally.kind].name} for ${healed}.`);
  } else if (unit.kind === 'sundial') {
    say(g, 'Sundial fires the Noon Beam!');
    const horizontal = target.y === unit.y;
    alive(g, 'foe')
      .filter(u => horizontal ? u.y === unit.y : u.x === unit.x)
      .forEach(u => hurt(g, u, Math.max(1, 8 - defenceOf(g, u) + 1)));
  } else return false;
  unit.cooldown = ability.cooldown;
  unit.acted = true;
  checkEnd(g);
  return true;
}

function startPhase(g, side) {
  for (const u of alive(g, side)) {
    u.moved = false; u.acted = false;
    if (u.cooldown > 0) u.cooldown--;
    if (side === 'hero' && g.level.map[u.y][u.x] !== 'G') u.bonusMove = 0;
  }
}

/* Foe AI: try every reachable tile × every hero in range, score the
   exchange (damage dealt, kill bonus, counter taken, terrain safety,
   boss prefers the weakest gardener), then take the best. A foe with
   no shot advances on the nearest gardener, preferring cover. */
function planFoe(g, foe) {
  const reach = reachable(g, foe);
  let best = null;
  for (const key of reach.keys()) {
    const [x, y] = key.split(',').map(Number);
    const ghost = { ...foe, x, y };
    for (const hero of alive(g, 'hero')) {
      const [lo, hi] = KINDS[foe.kind].range;
      const d = dist(ghost, hero);
      if (d < lo || d > hi || !lineClear(g, ghost, hero)) continue;
      const dealt = Math.min(hero.hp, forecast(g, ghost, hero));
      let score = dealt * 10 + (dealt >= hero.hp ? 60 : 0);
      const [hlo, hhi] = KINDS[hero.kind].range;
      if (d >= hlo && d <= hhi && dealt < hero.hp)
        score -= Math.ceil(forecast(g, hero, ghost) / 2) * 6;
      score += tileAt(g, x, y).def * 3;
      if (KINDS[foe.kind].boss) score += (hero.maxHp - hero.hp);
      if (!best || score > best.score) best = { x, y, target: hero, score };
    }
  }
  if (best) return best;
  // No shot: close the distance, keep to cover, avoid thorns.
  let advance = null;
  for (const key of reach.keys()) {
    const [x, y] = key.split(',').map(Number);
    const nearest = Math.min(...alive(g, 'hero').map(h => Math.abs(h.x - x) + Math.abs(h.y - y)));
    let score = -nearest * 10 + tileAt(g, x, y).def * 2;
    if (g.level.map[y][x] === 'T') score -= 25;
    if (!advance || score > advance.score) advance = { x, y, target: null, score };
  }
  return advance;
}
