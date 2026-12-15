// The catalogue: 12 themes x 10 scenes = 120 scenes. Every scene is generated
// deterministically from its own seed and carries a pool of 15 differences,
// so the catalogue holds 120 x 15 = 1,800 differences. Advertised totals are
// computed from this data by catalogueTotals(), never hard-coded in the UI.
import { makeRng, hashSeed } from './rng.js';

export const MUTATIONS = ['color', 'missing', 'extra', 'moved', 'resized', 'flipped', 'pattern', 'glow'];
export const MUTATION_LABEL = {
  color: 'changed colour', missing: 'vanished', extra: 'gained a twin', moved: 'shifted place',
  resized: 'grew or shrank', flipped: 'turned around', pattern: 'gained stripes', glow: 'started glowing',
};

// sky: [top, bottom] gradient, ground, far: distant silhouette colour,
// props: the drawable object kinds that populate the theme,
// palette: prop colours, backdrop: distant-scenery painter key.
export const THEMES = [
  { id: 'harbor', name: 'Harbor Dawn', backdrop: 'sea', sky: ['#7ec8e3', '#fde9c8'], ground: '#2e7fa8', far: '#4a90b8',
    props: ['boat', 'lighthouse', 'crate', 'buoy', 'gull', 'barrel'],
    palette: ['#e4572e', '#f2a541', '#2a9d8f', '#e9c46a', '#d1495b', '#457b9d'],
    scenes: ['First Light Pier', 'Ferry Queue', 'Net Menders', 'Low Tide', 'Regatta Morning', 'Fish Market Dock', 'Storm Lanterns', 'Old Breakwater', 'Sail Loft Row', 'Harbor Festival'] },
  { id: 'market', name: 'Night Market', backdrop: 'city', sky: ['#1d2a5e', '#5b3a7a'], ground: '#3a2c50', far: '#2a2150',
    props: ['stall', 'lantern', 'cart', 'sign', 'stool', 'umbrella'],
    palette: ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff9f45', '#c780fa'],
    scenes: ['Lantern Alley', 'Noodle Row', 'Spice Corner', 'Toy Stalls', 'Tea Garden Gate', 'Rainy Arcade', 'Firefly Court', 'Dumpling Lane', 'Silk Bazaar', 'Midnight Fair'] },
  { id: 'forest', name: 'Whispering Forest', backdrop: 'hills', sky: ['#a8d8a8', '#eaf6d8'], ground: '#4a7c43', far: '#6a9a5e',
    props: ['tree', 'mushroom', 'owl', 'fern', 'stone', 'butterfly'],
    palette: ['#2d6a4f', '#e76f51', '#f4a261', '#95d5b2', '#bc6c25', '#e9c46a'],
    scenes: ['Moss Steps', 'Owl Hollow', 'Fern Gully', 'Old Oak Ring', 'Stream Crossing', 'Firefly Clearing', 'Pine Cathedral', 'Badger Path', 'Sunbeam Slope', 'Elder Grove'] },
  { id: 'station-space', name: 'Orbital Station', backdrop: 'stars', sky: ['#0b1026', '#23305e'], ground: '#39415e', far: '#1b2447',
    props: ['rocket', 'satellite', 'astronaut', 'planet', 'antenna', 'capsule'],
    palette: ['#e0e6f5', '#ff7b54', '#ffd56b', '#7bd3ea', '#b8a9e8', '#8ce8a0'],
    scenes: ['Docking Bay 3', 'Solar Wing', 'Observation Deck', 'Cargo Ring', 'Hydroponics', 'Comms Array', 'Escape Pods', 'Zero-G Gym', 'Star Chart Room', 'Airlock Nine'] },
  { id: 'bakery', name: 'Sunbeam Bakery', backdrop: 'wall', sky: ['#f7d9b0', '#fdeeda'], ground: '#b08968', far: '#e3c39a',
    props: ['cake', 'bread', 'cupcake', 'jar', 'teapot', 'croissant'],
    palette: ['#e5989b', '#ffb4a2', '#ffcdb2', '#b5838d', '#6d6875', '#e9c46a'],
    scenes: ['Morning Window', 'Cake Tower', 'Croissant Shelf', 'Jam Pantry', 'Tea Corner', 'Birthday Orders', 'Flour Dust', 'Pie Parade', 'Cocoa Counter', 'Sunday Brunch'] },
  { id: 'aquarium', name: 'Coral Aquarium', backdrop: 'deep', sky: ['#0e5a7a', '#1288a8'], ground: '#c2b280', far: '#0a4460',
    props: ['fish', 'coral', 'turtle', 'jellyfish', 'shell', 'seaweed'],
    palette: ['#ff9f45', '#ff6b9d', '#ffd93d', '#6bcb77', '#c780fa', '#4dd0e1'],
    scenes: ['Reef Gate', 'Turtle Lagoon', 'Jellyfish Drift', 'Clownfish Cove', 'Deep Trench', 'Kelp Forest', 'Shell Garden', 'Shark Tunnel', 'Seahorse Nursery', 'Moonlit Tank'] },
  { id: 'library', name: 'Grand Library', backdrop: 'wall', sky: ['#5e4632', '#8a6a4a'], ground: '#4a3423', far: '#6e5138',
    props: ['bookshelf', 'book', 'globe', 'lamp', 'ladder', 'scroll'],
    palette: ['#9b2226', '#ee9b00', '#005f73', '#0a9396', '#94d2bd', '#e9d8a6'],
    scenes: ['Reading Hall', 'Map Room', 'Poetry Alcove', 'Rare Books', 'Clock Tower Stacks', 'Study Carrels', 'Atlas Corner', 'Candlelit Wing', 'Botany Shelves', 'Secret Door'] },
  { id: 'garden', name: 'Botanical Garden', backdrop: 'hills', sky: ['#9fd8ef', '#e8f7d8'], ground: '#5da85a', far: '#7fb87a',
    props: ['flower', 'tree', 'bee', 'fountain', 'bench', 'butterfly'],
    palette: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ff9f45', '#c780fa'],
    scenes: ['Rose Maze', 'Tulip Beds', 'Bee Meadow', 'Fountain Court', 'Herb Spiral', 'Butterfly House', 'Topiary Row', 'Lily Pond', 'Sunflower Wall', 'Dawn Greenhouse'] },
  { id: 'train', name: 'Grand Terminus', backdrop: 'city', sky: ['#f2c48d', '#fde8d0'], ground: '#6b6f7a', far: '#9a8a7a',
    props: ['train', 'clock', 'suitcase', 'sign', 'lamp', 'cart'],
    palette: ['#c0392b', '#2980b9', '#27ae60', '#f39c12', '#8e44ad', '#16a085'],
    scenes: ['Platform One', 'Clock Concourse', 'Night Express', 'Luggage Hall', 'Ticket Arcade', 'Steam Shed', 'Signal Bridge', 'Dining Car', 'Last Departure', 'Festival Special'] },
  { id: 'festival', name: 'Lantern Festival', backdrop: 'city', sky: ['#2a1a5e', '#7a2a6e'], ground: '#402a5e', far: '#341f52',
    props: ['lantern', 'kite', 'drum', 'stall', 'firework', 'banner'],
    palette: ['#ff5964', '#ffe74c', '#35a7ff', '#6bf178', '#ff9f45', '#e07be0'],
    scenes: ['River Lights', 'Kite Hill', 'Drum Circle', 'Wish Tree', 'Parade Start', 'Firework Pier', 'Mask Market', 'Moon Gate', 'Dance Square', 'Finale Night'] },
  { id: 'workshop', name: 'Inventor Workshop', backdrop: 'wall', sky: ['#7a8a99', '#c8d4de'], ground: '#5e6a72', far: '#8a99a5',
    props: ['gear', 'robot', 'toolbox', 'bulb', 'wrench', 'clock'],
    palette: ['#e4572e', '#f2a541', '#2a9d8f', '#e9c46a', '#457b9d', '#bc6c25'],
    scenes: ['Gear Wall', 'Robot Bench', 'Blueprint Table', 'Clock Repair', 'Toy Prototypes', 'Steam Corner', 'Light Bulb Shelf', 'Automaton Row', 'Scrap Yard Desk', 'Grand Invention'] },
  { id: 'beach', name: 'Coral Beach', backdrop: 'sea', sky: ['#6ec6e8', '#fdf3d0'], ground: '#f2ddae', far: '#4aa8c8',
    props: ['umbrella', 'palm', 'bucket', 'shell', 'boat', 'crab'],
    palette: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ff9f45', '#ffffff'],
    scenes: ['Umbrella Row', 'Tide Pools', 'Palm Shade', 'Sandcastle Contest', 'Surf Shack', 'Crab Cove', 'Lifeguard Post', 'Picnic Dunes', 'Sunset Swimmers', 'Shell Hunt'] },
];

export const SCENES_PER_THEME = 10;
export const DIFFERENCES_PER_SCENE = 15;
export const PROPS_PER_SCENE = 56;

// Build one scene: a dense field of props on a jittered grid (back rows smaller
// and higher), plus a pool of 15 differences, each bound to a distinct prop.
export function buildScene(themeIndex, sceneIndex) {
  const theme = THEMES[themeIndex];
  const seed = hashSeed(`${theme.id}:${sceneIndex}`);
  const rng = makeRng(seed);
  const cols = 8, rows = 7;
  const props = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const depth = r / (rows - 1); // 0 = far, 1 = near
      props.push({
        id: r * cols + c,
        kind: theme.props[Math.floor(rng.next() * theme.props.length)],
        x: 0.055 + (c + 0.5) * (0.89 / cols) + rng.range(-0.022, 0.022),
        y: 0.255 + depth * 0.635 + rng.range(-0.018, 0.018),
        s: 0.55 + depth * 0.85,
        color: Math.floor(rng.next() * theme.palette.length),
        flip: rng.next() < 0.5 ? -1 : 1,
        variant: rng.int(0, 3),
        layer: r,
      });
    }
  }
  // 15 differences on 15 distinct props, mutation kinds cycling for variety.
  const targets = rng.shuffle(props.map(p => p.id)).slice(0, DIFFERENCES_PER_SCENE);
  const differences = targets.map((propId, i) => ({
    id: i, propId, mutation: MUTATIONS[(i + sceneIndex) % MUTATIONS.length],
  }));
  return {
    index: themeIndex * SCENES_PER_THEME + sceneIndex,
    themeIndex, sceneIndex, themeId: theme.id,
    name: theme.scenes[sceneIndex], seed, props, differences,
  };
}

let cache = null;
export function allScenes() {
  if (!cache) {
    cache = [];
    for (let t = 0; t < THEMES.length; t++)
      for (let s = 0; s < SCENES_PER_THEME; s++) cache.push(buildScene(t, s));
  }
  return cache;
}
export function sceneByIndex(index) { return allScenes()[((index % 120) + 120) % 120]; }

// The advertised totals, counted from the generated catalogue itself.
export function catalogueTotals() {
  const scenes = allScenes();
  return {
    themes: THEMES.length,
    scenes: scenes.length,
    differences: scenes.reduce((n, s) => n + s.differences.length, 0),
    props: scenes.reduce((n, s) => n + s.props.length, 0),
  };
}
