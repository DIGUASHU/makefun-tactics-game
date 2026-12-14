'use strict';
/* The Clockwork Garden — cast, terrain and the three flowerbeds.
   A walled garden runs on clockwork. Every dawn the brass gardeners
   wind themselves up and prune; lately something rusty has been
   chewing the gears, and it brought friends. */

// Terrain legend used by the maps below.
//   . lawn        plain ground
//   F flowerbed   +2 defence, costs 2 to enter (mind the tulips)
//   H hedge       +3 defence, costs 2, blocks ranged shots through it
//   W pond        impassable except to flyers; sprinklers beside it hit +2
//   G gear tile   standing here grants +2 move next turn (well oiled)
//   T thorn patch 3 damage when you end a move on it
//   S sun patch   +2 attack while you stand in the light
const TERRAIN = {
  '.': { name: 'Lawn',      cost: 1,        def: 0, atk: 0, blurb: 'Plain grass. No surprises.' },
  'F': { name: 'Flowerbed', cost: 2,        def: 2, atk: 0, blurb: '+2 defence. The tulips object to trampling.' },
  'H': { name: 'Hedge',     cost: 2,        def: 3, atk: 0, blurb: '+3 defence, blocks ranged shots through it.' },
  'W': { name: 'Pond',      cost: Infinity, def: 0, atk: 0, blurb: 'Only flyers cross. Sprinklers beside it hit +2.' },
  'G': { name: 'Gear tile', cost: 1,        def: 1, atk: 0, blurb: '+1 defence, and +2 move next turn.' },
  'T': { name: 'Thorns',    cost: 1,        def: 0, atk: 0, blurb: 'Ending a move here costs 3 HP.' },
  'S': { name: 'Sun patch', cost: 1,        def: 0, atk: 2, blurb: '+2 attack while you stand in the light.' },
};

// kind: 'hero' gardeners the player commands, 'foe' the rust.
const KINDS = {
  pruner: {
    side: 'hero', name: 'Pruner', title: 'Shears of the Dawn Patrol',
    hp: 30, atk: 9, def: 3, move: 4, range: [1, 1], fly: false,
    ability: { name: 'Shear Arc', key: '1', cooldown: 3,
      blurb: 'Snip every foe beside you for 6 damage.' },
    colour: '#e8a33d', accent: '#7a4a12', glyph: '✂',
  },
  sprinkler: {
    side: 'hero', name: 'Sprinkler', title: 'Keeper of the Ponds',
    hp: 22, atk: 8, def: 1, move: 3, range: [2, 3], fly: false,
    ability: { name: 'Rain Dance', key: '1', cooldown: 4,
      blurb: 'Soak a 3×3 patch at range 2–3 for 5 damage to every foe in it.' },
    colour: '#3d9be8', accent: '#144a73', glyph: '💧',
  },
  beebot: {
    side: 'hero', name: 'Bee-Bot', title: 'Pollinator, First Class',
    hp: 19, atk: 6, def: 1, move: 6, range: [1, 1], fly: true,
    ability: { name: 'Honey Mend', key: '1', cooldown: 3,
      blurb: 'Heal an ally within 2 tiles for 9 HP. Flying: crosses ponds and hedges.' },
    colour: '#f2c531', accent: '#6b5205', glyph: '🐝',
  },
  sundial: {
    side: 'hero', name: 'Sundial', title: 'She Who Tells the Hour',
    hp: 22, atk: 10, def: 2, move: 3, range: [2, 4], fly: false,
    ability: { name: 'Noon Beam', key: '1', cooldown: 4,
      blurb: 'A lance of noon down a row or column: 8 damage to every foe in the line.' },
    colour: '#b678e8', accent: '#4a2470', glyph: '☀',
  },
  moth: {
    side: 'foe', name: 'Rust Moth', title: 'It eats keys, mostly',
    hp: 13, atk: 6, def: 0, move: 4, range: [1, 1], fly: true,
    colour: '#a8583c', accent: '#4d2113', glyph: '🦋',
  },
  aphid: {
    side: 'foe', name: 'Aphid Tank', title: 'Armoured in old bottle caps',
    hp: 29, atk: 7, def: 4, move: 2, range: [1, 1], fly: false,
    colour: '#7d9b3a', accent: '#33400f', glyph: '🪲',
  },
  beetle: {
    side: 'foe', name: 'Thorn Beetle', title: 'Spits thorns, holds grudges',
    hp: 18, atk: 8, def: 2, move: 3, range: [2, 3], fly: false,
    colour: '#4d7a52', accent: '#1d331f', glyph: '🌵',
  },
  queen: {
    side: 'foe', name: 'The Rust Queen', title: 'She is unwinding the garden',
    hp: 46, atk: 12, def: 3, move: 3, range: [1, 2], fly: false, boss: true,
    colour: '#c23b4e', accent: '#57121f', glyph: '👑',
  },
};

const LEVELS = [
  {
    name: 'Bed One — The Tulip Rows',
    objective: 'Prune every rust pest. Keep at least one gardener wound.',
    intro: 'Dawn. The tulips are open, the gears are turning, and something '
         + 'with too many legs is chewing the west hedge.',
    map: [
      '..........',
      '.FF....HH.',
      '.FF..S....',
      '....TT..F.',
      '..G....FF.',
      '....HH....',
      '.S......G.',
      '..........',
    ],
    heroes: [ ['pruner', 1, 6], ['sprinkler', 2, 7], ['beebot', 0, 5] ],
    foes:   [ ['moth', 8, 1], ['moth', 9, 3], ['aphid', 7, 5], ['beetle', 8, 6] ],
  },
  {
    name: 'Bed Two — The Pond Crossing',
    objective: 'Cross the pond garden and clear the far bank.',
    intro: 'The pond pump has stopped. Sprinklers fight best beside water; '
         + 'Bee-Bot simply flies over the problem.',
    map: [
      '....WW....',
      '.F..WW..H.',
      '....WW....',
      '.HH.WW.FF.',
      '....WW....',
      '.S..WW..T.',
      '....WW.HH.',
      '..G.WW....',
    ],
    heroes: [ ['pruner', 1, 6], ['sprinkler', 2, 4], ['beebot', 1, 2], ['sundial', 0, 7] ],
    foes:   [ ['beetle', 8, 1], ['moth', 7, 3], ['aphid', 8, 5], ['moth', 9, 6], ['beetle', 6, 7] ],
  },
  {
    name: 'Bed Three — The Great Gear',
    objective: 'Defeat the Rust Queen before she unwinds the Great Gear.',
    intro: 'Beneath the oldest rose, the Great Gear turns once a day. '
         + 'The Rust Queen has come to stop it — permanently.',
    map: [
      '.H......H.',
      '...F..F...',
      '..T.GG.T..',
      '.F..GG..F.',
      '....SS....',
      '.HH....HH.',
      '...F..F...',
      '..........',
    ],
    heroes: [ ['pruner', 2, 7], ['sprinkler', 4, 7], ['beebot', 7, 7], ['sundial', 5, 6] ],
    foes:   [ ['queen', 4, 0], ['aphid', 3, 1], ['aphid', 6, 1],
              ['moth', 1, 2], ['moth', 8, 2], ['beetle', 4, 3] ],
  },
];

const COLS = 10, ROWS = 8;
