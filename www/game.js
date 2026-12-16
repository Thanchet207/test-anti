/* =====================================================================
   Pixel Isle City — 2D City Builder (HTML5 Canvas, vanilla JS)
   Phong cách TheoTown / City Island / Designer City
   ===================================================================== */
'use strict';
(() => {
  // ================================================================
  // CONFIG
  // ================================================================
  const TILE = 32;              // world px per tile
  const MAP = 100;              // map size in tiles (100x100)
  const CHUNK = 10;             // land expansion chunk size
  const NCH = MAP / CHUNK;      // chunks per axis
  const GRASS = 0, WATER = 1, SAND = 2;
  const SAVE_KEY = 'pixelisle_city_save_v1';
  const TICK_MS = 1000;         // 1 in-game day per second
  const Z_MAX = 3;
  const START_MONEY = 100000;
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W => bits 1 2 4 8

  const DEFS = {
    power:       { name: 'Nhà máy điện',  cat: 'infra', w: 2, h: 2, cost: 5000, upkeep: 25, power: 500, water: -5, happy: { r: 4, v: -10 } },
    watertower:  { name: 'Tháp nước',     cat: 'infra', w: 1, h: 1, cost: 1200, upkeep: 8, water: 200, power: -4 },
    house:       { name: 'Nhà cấp 4',     cat: 'res', w: 1, h: 1, cost: 100,  pop: 6,   power: -2,  water: -2,  needRoad: true },
    apartment:   { name: 'Chung cư',      cat: 'res', w: 2, h: 2, cost: 2500, pop: 90,  power: -22, water: -20, needRoad: true },
    villa:       { name: 'Biệt thự',      cat: 'res', w: 2, h: 2, cost: 3200, pop: 14,  power: -8,  water: -10, needRoad: true, happy: { r: 2, v: 4 } },
    shop:        { name: 'Cửa hàng',      cat: 'com', w: 1, h: 1, cost: 300,  jobs: 6,   power: -3,  water: -1,  needRoad: true },
    supermarket: { name: 'Siêu thị',      cat: 'com', w: 2, h: 2, cost: 2200, jobs: 35,  power: -15, water: -5,  needRoad: true, happy: { r: 4, v: 3 } },
    office:      { name: 'Tòa văn phòng', cat: 'com', w: 2, h: 2, cost: 4500, jobs: 110, power: -35, water: -10, needRoad: true },
    workshop:    { name: 'Xưởng nhỏ',     cat: 'ind', w: 1, h: 1, cost: 450,  jobs: 12,  power: -6,  water: -3,  needRoad: true, happy: { r: 2, v: -4 } },
    factory:     { name: 'Nhà máy',       cat: 'ind', w: 2, h: 2, cost: 3500, jobs: 70,  power: -30, water: -18, needRoad: true, happy: { r: 5, v: -14 } },
    park:        { name: 'Công viên',     cat: 'svc', w: 2, h: 2, cost: 800,  upkeep: 3, happy: { r: 6, v: 12 } },
    tree:        { name: 'Cây xanh',      cat: 'svc', w: 1, h: 1, cost: 20,   happy: { r: 2, v: 1.5 } },
    fountain:    { name: 'Đài phun nước', cat: 'svc', w: 1, h: 1, cost: 600,  upkeep: 1, water: -2, happy: { r: 4, v: 6 } },
    beach:       { name: 'Bãi biển',      cat: 'svc', w: 1, h: 1, cost: 150,  terrain: [SAND], happy: { r: 4, v: 5 } },
    school:      { name: 'Trường học',    cat: 'svc', w: 2, h: 2, cost: 4000, upkeep: 18, jobs: 15, power: -10, water: -8,  needRoad: true, happy: { r: 10, v: 14 } },
    hospital:    { name: 'Bệnh viện',     cat: 'svc', w: 2, h: 2, cost: 6000, upkeep: 28, jobs: 25, power: -20, water: -15, needRoad: true, happy: { r: 12, v: 16 } },
  };
  // visual height (in tiles) above the footprint – used for culling, shadows, badges, thumbs
  const TALL = { house: .6, apartment: 2.9, villa: .8, shop: .7, supermarket: .8, office: 4.1, workshop: .8, factory: 1.8,
    power: 1.7, watertower: 1.3, park: .5, tree: .9, fountain: .6, beach: .7, school: 1.2, hospital: 1.3 };
  const CAT_NAMES = { infra: 'Hạ tầng', res: 'Dân cư', com: 'Thương mại', ind: 'Công nghiệp', svc: 'Tiện ích' };
  const CAT_COLORS = { infra: '#c9a227', res: '#58b368', com: '#4a90d9', ind: '#d38b3c', svc: '#3fae6a' };

  const TOOLS = {
    road:     { name: 'Đường nhựa', cost: 10 },
    bridge:   { name: 'Cầu',        cost: 60 },
    t_grass:  { name: 'Đất cỏ',     cost: 5, terrain: GRASS },
    t_water:  { name: 'Nước',       cost: 5, terrain: WATER },
    t_sand:   { name: 'Bãi cát',    cost: 5, terrain: SAND },
    bulldoze: { name: 'Ủi đất',     cost: 0 },
  };

  const CATS = [
    { id: 'infra', name: 'Hạ tầng', icon: 'road', items: ['road', 'bridge', 'power', 'watertower'] },
    { id: 'res', name: 'Dân cư', icon: 'house', items: ['house', 'apartment', 'villa'] },
    { id: 'com', name: 'Thương mại', icon: 'shop', items: ['shop', 'supermarket', 'office'] },
    { id: 'ind', name: 'Công nghiệp', icon: 'factory', items: ['workshop', 'factory'] },
    { id: 'svc', name: 'Tiện ích', icon: 'park', items: ['park', 'tree', 'fountain', 'beach', 'school', 'hospital'] },
    { id: 'terrain', name: 'Địa hình', icon: 't_mix', items: ['t_grass', 't_water', 't_sand', 'brush1', 'brush3', 'brush5'] },
    { id: 'bulldoze', name: 'Ủi đất', icon: 'bulldoze', direct: 'bulldoze' },
  ];

  // ================================================================
  // UTILS
  // ================================================================
  const $ = s => document.querySelector(s);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const fmt = n => Math.round(n).toLocaleString('vi-VN');
  const idx = (x, y) => y * MAP + x;
  const inMap = (x, y) => x >= 0 && y >= 0 && x < MAP && y < MAP;
  const isTouch = matchMedia('(pointer: coarse)').matches;

  function hash2(x, y, s) {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s) {
    let t = 0, amp = .5, f = 1;
    for (let i = 0; i < 4; i++) { t += vnoise(x * f, y * f, s + i * 101) * amp; f *= 2; amp *= .5; }
    return t / .9375;
  }
  const shadeCache = new Map();
  function shade(hex, f) {
    const key = hex + f;
    let v = shadeCache.get(key);
    if (v) return v;
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    v = `rgb(${r | 0},${g | 0},${b | 0})`;
    shadeCache.set(key, v);
    return v;
  }
  function rrPath(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); c.fill(); }
  function ellipse(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2); c.fill(); }
  function popcount(m) { return (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1); }

  // ================================================================
  // STATE
  // ================================================================
  let S;                                   // serialisable meta-state
  let terrain = new Uint8Array(MAP * MAP);
  let road = new Uint8Array(MAP * MAP);    // 0 none, 1 road, 2 bridge
  let bgrid = new Int32Array(MAP * MAP);   // building id per tile (0 = empty)
  const buildings = new Map();
  const happyGrid = new Float32Array(MAP * MAP);
  let roadList = [];
  const stats = { pop: 0, cap: 0, jobs: 0, employed: 0, happy: null, pSup: 0, pDem: 0, wSup: 0, wDem: 0,
    pRatio: 1, wRatio: 1, net: 0, income: 0, upkeep: 0, roads: 0, bridges: 0 };

  let dirty = true, needsDerived = true, needsSave = false, cacheDirty = true;
  let lastSave = 0;

  function newMeta() {
    return { seed: (Math.random() * 1e9) | 0, money: START_MONEY, sandbox: true, day: 1, showGrid: true, nextId: 1,
      unlocked: new Uint8Array(NCH * NCH) };
  }

  function generateMap(seed) {
    const C = MAP / 2;
    for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++) {
      const nx = (x - C + .5) / C, ny = (y - C + .5) / C;
      const d = Math.sqrt(nx * nx + ny * ny);
      let e = fbm(x / 16, y / 16, seed) * .8 + .62 - d * d * .9;
      const inStart = x >= 40 && x < 60 && y >= 40 && y < 60;
      const lake = fbm(x / 9 + 50, y / 9, seed + 7);
      if (inStart) e = Math.max(e, .58);
      let t = e < .42 ? WATER : e < .47 ? SAND : GRASS;
      if (!inStart && t === GRASS && lake < .27) t = WATER;
      else if (!inStart && t === GRASS && lake < .3) t = SAND;
      terrain[idx(x, y)] = t;
    }
    // a winding river crossing the island
    const ph = (seed % 100) / 10;
    for (let y = 0; y < MAP; y++) {
      const rx = 58 + Math.sin(y * .11 + ph) * 3 + Math.sin(y * .037 + ph * 2) * 5;
      for (let x = 0; x < MAP; x++) {
        const dd = Math.abs(x + .5 - rx);
        const k = idx(x, y);
        if (dd < 1.4) terrain[k] = WATER;
        else if (dd < 2.4 && terrain[k] === GRASS) terrain[k] = SAND;
      }
    }
    // forests (decorative trees, removable with the bulldozer)
    for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++) {
      if (terrain[idx(x, y)] !== GRASS) continue;
      const inStart = x >= 40 && x < 60 && y >= 40 && y < 60;
      const f = fbm(x / 7 + 200, y / 7, seed + 33);
      if (f > (inStart ? .74 : .6) && hash2(x, y, seed) < .72) addBuilding('tree', x, y, true);
    }
  }

  function newGame() {
    S = newMeta();
    terrain.fill(0); road.fill(0); bgrid.fill(0); buildings.clear();
    for (let cy = 4; cy <= 5; cy++) for (let cx = 4; cx <= 5; cx++) S.unlocked[cy * NCH + cx] = 1;
    generateMap(S.seed);
    cars.length = 0;
    needsDerived = true; cacheDirty = true; needsSave = true; dirty = true;
    fitStart();
  }

  // ================================================================
  // WORLD QUERIES & MUTATIONS
  // ================================================================
  const chunkOf = (x, y) => ((y / CHUNK) | 0) * NCH + ((x / CHUNK) | 0);
  const isUnlocked = (x, y) => S.unlocked[chunkOf(x, y)] === 1;
  function unlockedCount() { let n = 0; for (let i = 0; i < S.unlocked.length; i++) n += S.unlocked[i]; return n; }
  function chunkAdjUnlocked(cx, cy) {
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (nx >= 0 && ny >= 0 && nx < NCH && ny < NCH && S.unlocked[ny * NCH + nx]) return true;
    }
    return false;
  }
  const chunkCost = n => 3000 + 1500 * Math.max(0, n - 4);

  function roadMask(x, y) {
    let m = 0;
    for (let d = 0; d < 4; d++) {
      const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
      if (inMap(nx, ny) && road[idx(nx, ny)]) m |= 1 << d;
    }
    return m;
  }

  let lastMoneyToast = 0;
  function canAfford(cost) {
    if (S.sandbox || cost <= 0) return true;
    if (S.money >= cost) return true;
    const now = performance.now();
    if (now - lastMoneyToast > 1500) { toast('Không đủ tiền!', 'err'); lastMoneyToast = now; }
    return false;
  }
  function spend(cost) { if (!S.sandbox) S.money -= cost; }

  function placeReason(type, x, y) {
    const d = DEFS[type];
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) {
      const tx = x + i, ty = y + j;
      if (!inMap(tx, ty)) return 'Ngoài bản đồ';
      if (!isUnlocked(tx, ty)) return 'Vùng đất chưa mở khóa';
      const k = idx(tx, ty);
      if (bgrid[k] || road[k]) return 'Vị trí bị vướng công trình/đường';
      const t = terrain[k];
      if (d.terrain) { if (!d.terrain.includes(t)) return 'Chỉ xây được trên bãi cát'; }
      else if (t === WATER) return 'Không thể xây trên mặt nước';
    }
    return '';
  }

  function addBuilding(type, x, y, free) {
    const d = DEFS[type];
    const id = S.nextId++;
    const b = { id, type, x, y, v: hash2(x, y, 99), fill: 0, conn: !d.needRoad, happy: 50 };
    buildings.set(id, b);
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) bgrid[idx(x + i, y + j)] = id;
    return b;
  }

  function placeBuilding(type, x, y, silent) {
    const reason = placeReason(type, x, y);
    if (reason) { if (!silent) toast(reason, 'err'); return false; }
    const cost = DEFS[type].cost;
    if (!canAfford(cost)) return false;
    spend(cost);
    addBuilding(type, x, y);
    markChanged();
    return true;
  }

  function removeBuilding(b) {
    const d = DEFS[b.type];
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) bgrid[idx(b.x + i, b.y + j)] = 0;
    buildings.delete(b.id);
    if (selected && selected.kind === 'b' && selected.id === b.id) hideInfo();
  }

  function roadTileOk(x, y, mode) {
    if (!inMap(x, y) || !isUnlocked(x, y)) return false;
    const k = idx(x, y);
    if (bgrid[k]) return false;
    if (mode === 'bridge' && terrain[k] !== WATER && !road[k]) return false;
    return true;
  }
  function placeRoad(x, y, mode) {
    if (!roadTileOk(x, y, mode)) return false;
    const k = idx(x, y);
    if (road[k]) return true;
    const kind = terrain[k] === WATER ? 2 : 1;
    const cost = kind === 2 ? TOOLS.bridge.cost : TOOLS.road.cost;
    if (!canAfford(cost)) return false;
    spend(cost);
    road[k] = kind;
    return true;
  }

  function paintTerrain(cx, cy, t) {
    const r = (brush - 1) / 2;
    let changed = false;
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
      if (!inMap(x, y) || !isUnlocked(x, y)) continue;
      const k = idx(x, y);
      if (bgrid[k] || road[k] || terrain[k] === t) continue;
      if (!canAfford(TOOLS.t_grass.cost)) return changed;
      spend(TOOLS.t_grass.cost);
      terrain[k] = t;
      changed = true;
    }
    if (changed) { cacheDirty = true; markChanged(); }
    return changed;
  }

  function bulldozeAt(x, y) {
    if (!inMap(x, y) || !isUnlocked(x, y)) return false;
    const k = idx(x, y);
    if (bgrid[k]) { removeBuilding(buildings.get(bgrid[k])); markChanged(); return true; }
    if (road[k]) {
      road[k] = 0; cacheDirty = true;
      if (selected && selected.kind === 'r' && selected.x === x && selected.y === y) hideInfo();
      markChanged(); return true;
    }
    return false;
  }

  function markChanged() { needsDerived = true; needsSave = true; dirty = true; }

  // ================================================================
  // DERIVED DATA & SIMULATION
  // ================================================================
  function hasRoadAdj(b) {
    const d = DEFS[b.type];
    for (let i = 0; i < d.w; i++) {
      if (inMap(b.x + i, b.y - 1) && road[idx(b.x + i, b.y - 1)]) return true;
      if (inMap(b.x + i, b.y + d.h) && road[idx(b.x + i, b.y + d.h)]) return true;
    }
    for (let j = 0; j < d.h; j++) {
      if (inMap(b.x - 1, b.y + j) && road[idx(b.x - 1, b.y + j)]) return true;
      if (inMap(b.x + d.w, b.y + j) && road[idx(b.x + d.w, b.y + j)]) return true;
    }
    return false;
  }

  function recomputeDerived() {
    happyGrid.fill(0);
    roadList = [];
    let roads = 0, bridges = 0;
    for (let k = 0; k < road.length; k++) {
      if (road[k]) { roadList.push(k); if (road[k] === 2) bridges++; else roads++; }
    }
    stats.roads = roads; stats.bridges = bridges;
    for (const b of buildings.values()) {
      const d = DEFS[b.type];
      b.conn = !d.needRoad || hasRoadAdj(b);
      if (d.happy && b.conn) {
        const cx = b.x + d.w / 2, cy = b.y + d.h / 2, r = d.happy.r;
        const ya = Math.max(0, Math.floor(cy - r)), yb = Math.min(MAP - 1, Math.ceil(cy + r));
        const xa = Math.max(0, Math.floor(cx - r)), xb = Math.min(MAP - 1, Math.ceil(cx + r));
        for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
          const dist = Math.hypot(x + .5 - cx, y + .5 - cy);
          if (dist <= r) happyGrid[idx(x, y)] += d.happy.v * (1 - .5 * dist / r);
        }
      }
    }
    syncCars();
    computeStats(false);
  }

  function computeStats(advance) {
    let pSup = 0, pDem = 0, wSup = 0, wDem = 0, jobs = 0, pop = 0, cap = 0, upkeep = 0;
    for (const b of buildings.values()) {
      const d = DEFS[b.type];
      upkeep += d.upkeep || 0;
      if (d.needRoad && !b.conn) continue;
      if (d.power > 0) pSup += d.power; else if (d.power < 0) pDem -= d.power;
      if (d.water > 0) wSup += d.water; else if (d.water < 0) wDem -= d.water;
      if (d.jobs) jobs += d.jobs;
      if (d.pop) { pop += b.fill; cap += d.pop; }
    }
    upkeep += stats.roads * .05 + stats.bridges * .25;
    const pRatio = pDem ? Math.min(1, pSup / pDem) : 1;
    const wRatio = wDem ? Math.min(1, wSup / wDem) : 1;
    const workers = Math.round(pop * .55);
    const employed = Math.min(workers, jobs);
    const unemp = workers > 0 ? (workers - employed) / workers : 0;
    const penalty = (1 - pRatio) * 16 + (1 - wRatio) * 16 + unemp * 12;

    let hSum = 0, hW = 0, hN = 0, hAll = 0;
    for (const b of buildings.values()) {
      const d = DEFS[b.type];
      if (!d.pop) continue;
      const k = idx(Math.min(MAP - 1, b.x + (d.w >> 1)), Math.min(MAP - 1, b.y + (d.h >> 1)));
      const local = clamp(50 + clamp(happyGrid[k], -45, 50) - penalty, 0, 100);
      b.happy = local;
      if (advance) {
        let target = 0;
        if (b.conn) {
          target = d.pop * (.35 + .65 * local / 100) * (.5 + .5 * pRatio) * (.5 + .5 * wRatio);
          if (unemp > .25) target *= 1 - Math.min(.5, unemp - .25);
        }
        const step = Math.max(1, Math.ceil(d.pop * .12));
        if (b.fill < target) b.fill = Math.min(target, b.fill + step);
        else if (b.fill > target) b.fill = Math.max(target, b.fill - step);
        b.fill = Math.round(b.fill);
      }
      hSum += local * b.fill; hW += b.fill; hAll += local; hN++;
    }
    const jobFill = jobs ? employed / jobs : 0;
    for (const b of buildings.values()) { const d = DEFS[b.type]; if (d.jobs) b.fill = (d.needRoad && !b.conn) ? 0 : Math.round(d.jobs * jobFill); }

    const income = pop * .5 + employed * .8;
    Object.assign(stats, { pop, cap, jobs, employed, pSup, pDem, wSup, wDem, pRatio, wRatio, income, upkeep,
      net: income - upkeep, happy: hW > 0 ? hSum / hW : (hN ? hAll / hN : null) });
  }

  function simTick() {
    S.day++;
    computeStats(true);
    if (!S.sandbox) S.money += stats.net;
    needsSave = true;
    updateHUD();
    if (selected) refreshInfo();
  }

  // ================================================================
  // CAMERA
  // ================================================================
  const canvas = $('#game');
  const ctx = canvas.getContext('2d');
  let VW = 0, VH = 0, DPR = 1;
  const cam = { x: 0, y: 0, z: 1 };
  let zoomTarget = 1, zoomAnchor = { x: 0, y: 0 };

  const zMin = () => Math.max(.12, Math.min(VW, VH) / (MAP * TILE) * .9);
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    VW = window.innerWidth; VH = window.innerHeight;
    canvas.width = Math.round(VW * DPR); canvas.height = Math.round(VH * DPR);
    canvas.style.width = VW + 'px'; canvas.style.height = VH + 'px';
    cam.z = clamp(cam.z, zMin(), Z_MAX); zoomTarget = cam.z;
    clampCam(); layoutVars(); dirty = true;
  }
  function clampCam() {
    const mw = MAP * TILE, vw = VW / cam.z, vh = VH / cam.z;
    cam.x = clamp(cam.x, -vw * .6, mw - vw * .4);
    cam.y = clamp(cam.y, -vh * .6, mw - vh * .4);
  }
  const screenToWorld = (sx, sy) => ({ x: sx / cam.z + cam.x, y: sy / cam.z + cam.y });
  function zoomAt(sx, sy, nz) {
    nz = clamp(nz, zMin(), Z_MAX);
    const w = screenToWorld(sx, sy);
    cam.z = nz;
    cam.x = w.x - sx / nz; cam.y = w.y - sy / nz;
    clampCam(); dirty = true;
  }
  function centerOn(tx, ty, z) {
    if (z) { cam.z = clamp(z, zMin(), Z_MAX); zoomTarget = cam.z; }
    cam.x = tx * TILE - VW / cam.z / 2;
    cam.y = ty * TILE - (VH - 40) / cam.z / 2;
    clampCam(); dirty = true;
  }
  function fitStart() {
    // fit the bounding box of unlocked land
    let x0 = NCH, y0 = NCH, x1 = -1, y1 = -1;
    for (let cy = 0; cy < NCH; cy++) for (let cx = 0; cx < NCH; cx++) if (S.unlocked[cy * NCH + cx]) {
      x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy);
    }
    const wT = (x1 - x0 + 1) * CHUNK + 4, hT = (y1 - y0 + 1) * CHUNK + 4;
    const z = Math.min(VW / (wT * TILE), (VH - 190) / (hT * TILE));
    centerOn((x0 + x1 + 1) * CHUNK / 2, (y0 + y1 + 1) * CHUNK / 2, clamp(z, .35, 1.6));
  }

  // ================================================================
  // CARS (ambient traffic)
  // ================================================================
  const cars = [];
  const CAR_COLORS = ['#e74c3c', '#f1c40f', '#f4f6f7', '#3498db', '#2ecc71', '#e67e22', '#34495e', '#9b59b6'];
  function syncCars() {
    const target = Math.min(80, Math.floor(roadList.length / 5));
    for (let i = cars.length - 1; i >= 0; i--) if (!road[idx(cars[i].x, cars[i].y)]) cars.splice(i, 1);
    while (cars.length > target) cars.pop();
    let tries = 0;
    while (cars.length < target && tries++ < 80) {
      const k = roadList[(Math.random() * roadList.length) | 0];
      const x = k % MAP, y = (k / MAP) | 0;
      const m = roadMask(x, y);
      if (!m) continue;
      const opts = [0, 1, 2, 3].filter(d => m & (1 << d));
      cars.push({ x, y, dir: opts[(Math.random() * opts.length) | 0], t: Math.random(), sp: .9 + Math.random() * .9,
        c: CAR_COLORS[(Math.random() * CAR_COLORS.length) | 0] });
    }
  }
  function updateCars(dt) {
    for (let i = cars.length - 1; i >= 0; i--) {
      const car = cars[i];
      if (!road[idx(car.x, car.y)]) { cars.splice(i, 1); continue; }
      car.t += car.sp * dt;
      let guard = 0;
      while (car.t >= 1 && guard++ < 4) {
        const nx = car.x + DIRS[car.dir][0], ny = car.y + DIRS[car.dir][1];
        if (!inMap(nx, ny) || !road[idx(nx, ny)]) { car.dir = (car.dir + 2) % 4; car.t = 0; break; }
        car.x = nx; car.y = ny; car.t -= 1;
        const m = roadMask(nx, ny), back = (car.dir + 2) % 4;
        const opts = [];
        for (let d = 0; d < 4; d++) if ((m & (1 << d)) && d !== back) opts.push(d);
        car.dir = opts.length ? opts[(Math.random() * opts.length) | 0] : back;
      }
    }
  }

  // ================================================================
  // SPRITES — everything is drawn procedurally
  // ================================================================
  const SPR = {};
  const HOUSE_WALLS = ['#f6ead2', '#efe0c4', '#e3ecf2', '#f3dcd3', '#fff4d6', '#e4efd9'];
  const HOUSE_ROOFS = ['#c8443a', '#d4692a', '#8b5a3c', '#3d7fb5', '#4f8a52', '#7a4e9a'];

  function box(c, x, y, w, d, h, roof, wall) {
    c.fillStyle = wall; c.fillRect(x, y + d - h, w, h);
    c.fillStyle = roof; c.fillRect(x, y - h, w, d);
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(x, y - h, w, Math.max(1, d * .05));
    c.fillStyle = 'rgba(0,0,0,0.20)'; c.fillRect(x, y + d - h, w, Math.max(1, Math.min(h, d) * .07));
    const sw = Math.max(1, w * .05);
    c.fillStyle = 'rgba(0,0,0,0.10)'; c.fillRect(x + w - sw, y - h, sw, d + h);
  }
  function windows(c, x, y, w, h, rows, cols, seed, glass, lit) {
    const gx = w / cols, gy = h / rows, ww = gx * .56, wh = gy * .52;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      c.fillStyle = hash2(i, j, seed) < .22 ? (lit || '#ffe39a') : (glass || '#5b8db8');
      c.fillRect(x + i * gx + (gx - ww) / 2, y + j * gy + (gy - wh) / 2, ww, wh);
    }
  }
  function lotRect(c, x, y, w, h, s, col) { c.fillStyle = col; rrPath(c, x + s * .06, y + s * .06, w - s * .12, h - s * .12, s * .12); c.fill(); }
  function treeAt(c, cx, by, s, v) {
    c.fillStyle = 'rgba(10,40,10,0.25)'; ellipse(c, cx + s * .07, by, s * .27, s * .1);
    if (v > .7) {
      c.fillStyle = '#6b4a2b'; c.fillRect(cx - s * .035, by - s * .14, s * .07, s * .14);
      const cols = ['#2b6a3b', '#337a45', '#3e8d50'];
      for (let i = 0; i < 3; i++) {
        const w = s * (.3 - i * .07), base = by - s * (.1 + i * .17);
        c.fillStyle = cols[i];
        c.beginPath(); c.moveTo(cx - w, base); c.lineTo(cx + w, base); c.lineTo(cx, base - s * .3); c.closePath(); c.fill();
      }
    } else {
      c.fillStyle = '#7a5532'; c.fillRect(cx - s * .04, by - s * .2, s * .08, s * .2);
      const g = v < .35 ? ['#3a8a43', '#4ea653', '#6cc067'] : ['#4a8f3a', '#62a94a', '#86c765'];
      c.fillStyle = g[0]; circle(c, cx, by - s * .38, s * .26);
      c.fillStyle = g[1]; circle(c, cx - s * .05, by - s * .43, s * .19);
      c.fillStyle = g[2]; circle(c, cx - s * .1, by - s * .49, s * .08);
    }
  }
  function puff(c, cx, cy, s, t, n, spread) {
    for (let i = 0; i < n; i++) {
      const p = (t * .35 + i / n) % 1;
      c.fillStyle = `rgba(235,238,240,${.55 * (1 - p)})`;
      circle(c, cx + p * s * spread, cy - p * s * .9, s * (.1 + p * .22));
    }
  }
  function star(c, cx, cy, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r;
      c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
  }

  SPR.tree = (c, x, y, s, v) => treeAt(c, x + s * .5, y + s * .8, s, v);

  SPR.house = (c, x, y, s, v) => {
    const m = s * .13, X = x + m, Y = y + m, w = s - 2 * m, d = s - 2 * m;
    const wall = HOUSE_WALLS[(v * 997 | 0) % HOUSE_WALLS.length];
    const roof = HOUSE_ROOFS[(v * 7919 | 0) % HOUSE_ROOFS.length];
    c.fillStyle = '#d9cfb8'; c.fillRect(X + w * .42, Y + d, w * .16, m);
    const h = s * .32, by = Y + d * .28, bd = d * .72;
    c.fillStyle = wall; c.fillRect(X, by + bd - h, w, h);
    c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(X + w * .86, by + bd - h, w * .14, h);
    c.fillStyle = '#7a5236'; c.fillRect(X + w * .42, by + bd - h * .66, w * .16, h * .66);
    c.fillStyle = '#9fd6f2'; c.fillRect(X + w * .12, by + bd - h * .74, w * .2, h * .36); c.fillRect(X + w * .68, by + bd - h * .74, w * .2, h * .36);
    const rx = X - s * .04, rw = w + s * .08, ry = by - h - s * .03, rd = bd + s * .035;
    c.fillStyle = shade(roof, .15); c.fillRect(rx, ry, rw, rd * .5);
    c.fillStyle = shade(roof, -.1); c.fillRect(rx, ry + rd * .5, rw, rd * .5);
    c.fillStyle = shade(roof, -.4); c.fillRect(rx, ry + rd * .5 - s * .012, rw, Math.max(1, s * .025));
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(rx, ry + rd - Math.max(1, s * .025), rw, Math.max(1, s * .025));
    c.fillStyle = '#8d5a48'; c.fillRect(X + w * .7, ry + rd * .12 - s * .08, s * .09, s * .15);
  };

  SPR.apartment = (c, x, y, s, v, t, b) => {
    const S2 = 2 * s, m = s * .16, X = x + m, Y = y + m, w = S2 - 2 * m, d = S2 - 2 * m;
    lotRect(c, x, y, S2, S2, s, '#c9c6bd');
    const col = ['#e8dcc8', '#d6e0e8', '#e9cfc0', '#d9e6d3'][(v * 4) | 0];
    const h = s * (1.75 + v * .9), by = Y + d * .22, bd = d * .74;
    box(c, X, by, w, bd, h, shade(col, .12), shade(col, -.06));
    const floors = Math.max(3, Math.floor(h / (s * .27)));
    windows(c, X + w * .04, by + bd - h + h * .05, w * .92, h * .8, floors, 6, (v * 1e4) | 0, '#4f7fa6');
    c.fillStyle = '#6a4b3a'; c.fillRect(X + w * .42, by + bd - h * .14, w * .16, h * .14);
    // roof details
    c.strokeStyle = 'rgba(0,0,0,0.15)'; c.lineWidth = Math.max(1, s * .03);
    c.strokeRect(X + w * .05, by - h + bd * .06, w * .9, bd * .86);
    c.fillStyle = '#9aa5ad'; c.fillRect(X + w * .14, by - h + bd * .22, w * .16, bd * .26);
    c.fillStyle = '#b9c2c8'; c.fillRect(X + w * .62, by - h + bd * .5, w * .22, bd * .22);
    c.fillStyle = '#7fb0d0'; circle(c, X + w * .74, by - h + bd * .28, s * .13);
  };

  SPR.villa = (c, x, y, s, v) => {
    const S2 = 2 * s, X = x + s * .1, Y = y + s * .1, w = S2 - s * .2, d = S2 - s * .2;
    lotRect(c, x, y, S2, S2, s, '#95d873');
    c.strokeStyle = '#4b9a3b'; c.lineWidth = Math.max(1, s * .07);
    rrPath(c, x + s * .1, y + s * .1, S2 - s * .2, S2 - s * .2, s * .12); c.stroke();
    // pool
    c.fillStyle = '#f4f1ea'; c.fillRect(X + w * .06, Y + d * .6, w * .46, d * .3);
    c.fillStyle = '#4fc8ee'; c.fillRect(X + w * .09, Y + d * .63, w * .4, d * .24);
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(X + w * .13, Y + d * .68, w * .18, Math.max(1, s * .04));
    // path
    c.fillStyle = '#e1d6bd'; c.fillRect(X + w * .66, Y + d * .5, w * .12, d * .5 + s * .1);
    // house
    const hx = X + w * .08, hw = w * .84, hy = Y + d * .16, hd = d * .34, h = s * .5;
    c.fillStyle = '#fbf7ef'; c.fillRect(hx, hy + hd - h, hw, h);
    c.fillStyle = '#8fcdee'; c.fillRect(hx + hw * .08, hy + hd - h * .72, hw * .3, h * .5); c.fillRect(hx + hw * .62, hy + hd - h * .72, hw * .3, h * .5);
    c.fillStyle = '#6b4a32'; c.fillRect(hx + hw * .45, hy + hd - h * .6, hw * .1, h * .6);
    const roof = v < .5 ? '#5a6b7a' : '#a0522d';
    const rx = hx - s * .06, rw = hw + s * .12, ry = hy - h - s * .05, rd = hd + s * .05;
    c.fillStyle = shade(roof, .18); c.fillRect(rx, ry, rw, rd * .5);
    c.fillStyle = shade(roof, -.08); c.fillRect(rx, ry + rd * .5, rw, rd * .5);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(rx, ry + rd - Math.max(1, s * .03), rw, Math.max(1, s * .03));
    treeAt(c, X + w * .88, Y + d * .92, s * .7, .2);
  };

  SPR.shop = (c, x, y, s, v) => {
    const m = s * .1, X = x + m, Y = y + m, w = s - 2 * m, d = s - 2 * m;
    const aw = ['#e74c3c', '#27ae60', '#2980b9', '#f39c12', '#16a085'][(v * 5) | 0];
    c.fillStyle = '#d8d2c6'; c.fillRect(x + s * .05, Y + d * .82, s * .9, s * .14);
    const h = s * .42, by = Y + d * .1, bd = d * .72;
    box(c, X, by, w, bd, h, '#d9d3c7', '#fdf3e2');
    c.fillStyle = '#a8dcf2'; c.fillRect(X + w * .08, by + bd - h * .55, w * .5, h * .45);
    c.fillStyle = '#6b4a32'; c.fillRect(X + w * .66, by + bd - h * .6, w * .22, h * .6);
    // awning
    const ah = h * .3, ay = by + bd - h, n = 6;
    for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#ffffff' : aw; c.fillRect(X + i * w / n, ay, w / n + .5, ah); }
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(X, ay + ah - Math.max(1, s * .02), w, Math.max(1, s * .02));
    // sign on roof
    c.fillStyle = aw; c.fillRect(X + w * .2, by - h + bd * .25, w * .6, bd * .3);
    c.fillStyle = '#fff'; c.fillRect(X + w * .3, by - h + bd * .36, w * .4, Math.max(1, bd * .08));
  };

  SPR.supermarket = (c, x, y, s, v) => {
    const S2 = 2 * s, X = x + s * .1, Y = y + s * .1, w = S2 - s * .2, d = S2 - s * .2;
    lotRect(c, x, y, S2, S2, s, '#5d636b');
    // parking lines
    c.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i <= 6; i++) c.fillRect(X + i * w / 6, Y + d * .7, Math.max(1, s * .03), d * .26);
    const carC = ['#e74c3c', '#3498db', '#f1c40f'];
    for (let i = 0; i < 3; i++) { if (hash2(i, 3, v * 1000 | 0) < .6) { c.fillStyle = carC[i]; rrPath(c, X + (i * 2 + 1) * w / 6 + s * .04, Y + d * .75, w / 6 - s * .08, d * .16, s * .04); c.fill(); } }
    const h = s * .5, by = Y + d * .06, bd = d * .55;
    box(c, X, by, w, bd, h, '#e4e1da', '#f7f7f4');
    c.fillStyle = '#2f7fc1'; c.fillRect(X, by + bd - h, w, h * .3);
    c.fillStyle = '#a8dcf2'; c.fillRect(X + w * .1, by + bd - h * .58, w * .8, h * .58);
    c.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 1; i < 6; i++) c.fillRect(X + w * .1 + i * w * .8 / 6, by + bd - h * .58, Math.max(1, s * .02), h * .58);
    if (s >= 16) {
      c.fillStyle = '#fff'; c.font = `800 ${Math.round(s * .24)}px system-ui, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('MART', X + w / 2, by + bd - h * .85);
    }
    c.fillStyle = '#c3c8cc'; c.fillRect(X + w * .1, by - h + bd * .2, w * .2, bd * .3); c.fillRect(X + w * .7, by - h + bd * .25, w * .16, bd * .25);
  };

  SPR.office = (c, x, y, s, v) => {
    const S2 = 2 * s;
    lotRect(c, x, y, S2, S2, s, '#bfc5c9');
    c.fillStyle = '#d9dee1'; c.fillRect(x + s * .3, y + s * 1.7, s * 1.4, s * .2);
    const X = x + s * .3, w = s * 1.4, by = y + s * .3, bd = s * 1.25, h = s * (2.7 + v * 1.1);
    const g = c.createLinearGradient(X, 0, X + w, 0);
    g.addColorStop(0, '#2f5f86'); g.addColorStop(.6, '#4f8fbd'); g.addColorStop(1, '#3a6f99');
    c.fillStyle = g; c.fillRect(X, by + bd - h, w, h);
    c.fillStyle = 'rgba(255,255,255,0.25)';
    const fl = Math.floor(h / (s * .22));
    for (let i = 1; i < fl; i++) c.fillRect(X, by + bd - h + i * h / fl, w, Math.max(1, s * .02));
    c.fillStyle = 'rgba(10,30,50,0.35)';
    for (let i = 1; i < 6; i++) c.fillRect(X + i * w / 6, by + bd - h, Math.max(1, s * .025), h);
    c.fillStyle = 'rgba(255,255,255,0.13)';
    c.beginPath(); c.moveTo(X + w * .15, by + bd); c.lineTo(X + w * .45, by + bd); c.lineTo(X + w * .85, by + bd - h); c.lineTo(X + w * .55, by + bd - h); c.closePath(); c.fill();
    c.fillStyle = '#1e3346'; c.fillRect(X + w * .38, by + bd - s * .28, w * .24, s * .28);
    // roof
    c.fillStyle = '#7f8d97'; c.fillRect(X, by - h, w, bd);
    c.fillStyle = '#95a3ad'; c.fillRect(X + w * .1, by - h + bd * .1, w * .8, bd * .8);
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(X, by - h, w, Math.max(1, s * .04));
    c.strokeStyle = '#f5f5f5'; c.lineWidth = Math.max(1, s * .04);
    c.beginPath(); c.arc(X + w * .5, by - h + bd * .5, s * .3, 0, Math.PI * 2); c.stroke();
    if (s >= 14) { c.fillStyle = '#f5f5f5'; c.font = `800 ${Math.round(s * .3)}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', X + w * .5, by - h + bd * .52); }
    c.strokeStyle = '#555'; c.lineWidth = Math.max(1, s * .03);
    c.beginPath(); c.moveTo(X + w * .88, by - h + bd * .2); c.lineTo(X + w * .88, by - h - s * .4); c.stroke();
    c.fillStyle = '#ff4d4d'; circle(c, X + w * .88, by - h - s * .4, s * .05);
  };

  SPR.workshop = (c, x, y, s, v, t) => {
    const m = s * .1, X = x + m, Y = y + m, w = s - 2 * m, d = s - 2 * m;
    c.fillStyle = '#a7a39a'; c.fillRect(x + s * .05, y + s * .05, s * .9, s * .9);
    const h = s * .42, by = Y + d * .15, bd = d * .7;
    box(c, X, by, w, bd, h, '#8a7f73', '#b9aa95');
    c.fillStyle = '#6e6e6e'; c.fillRect(X + w * .15, by + bd - h * .75, w * .5, h * .75);
    c.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 1; i < 5; i++) c.fillRect(X + w * .15, by + bd - h * .75 + i * h * .15, w * .5, Math.max(1, s * .02));
    c.fillStyle = '#f1c40f'; c.fillRect(X + w * .72, by + bd - h * .6, w * .16, h * .25);
    c.fillStyle = '#6d6058'; c.fillRect(X + w * .7, by - h - s * .15, s * .12, s * .3);
    puff(c, X + w * .7 + s * .06, by - h - s * .2, s * .6, t, 3, .5);
  };

  SPR.factory = (c, x, y, s, v, t) => {
    const S2 = 2 * s, X = x + s * .1, Y = y + s * .1, w = S2 - s * .2, d = S2 - s * .2;
    lotRect(c, x, y, S2, S2, s, '#a7a39a');
    c.fillStyle = '#c6c2b8'; circle(c, X + w * .85, Y + d * .2, s * .2); c.fillStyle = '#e3dfd6'; circle(c, X + w * .85, Y + d * .2, s * .14);
    const bw = w * .7, h = s * .6, by = Y + d * .28, bd = d * .68;
    c.fillStyle = '#9aa4ad'; c.fillRect(X, by + bd - h, bw, h);
    c.fillStyle = '#5f6a73'; c.fillRect(X + bw * .1, by + bd - h * .7, bw * .3, h * .7);
    c.fillStyle = '#d6dde2'; c.fillRect(X + bw * .5, by + bd - h * .7, bw * .4, h * .2);
    for (let j = 0; j < 4; j++) {
      const ry = by - h + j * bd / 4;
      c.fillStyle = '#c7d5de'; c.fillRect(X, ry, bw, bd / 8);
      c.fillStyle = '#6f7a83'; c.fillRect(X, ry + bd / 8, bw, bd / 8);
    }
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(X, by + bd - h, bw, Math.max(1, s * .03));
    // chimney
    const cx = X + w * .84, base = Y + d * .9, ch = s * 1.45, cw = s * .2;
    c.fillStyle = '#cfc8be'; c.fillRect(cx - cw / 2, base - ch, cw, ch);
    c.fillStyle = '#c0392b'; c.fillRect(cx - cw / 2, base - ch, cw, ch * .12); c.fillRect(cx - cw / 2, base - ch * .7, cw, ch * .1);
    c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(cx + cw * .2, base - ch, cw * .3, ch);
    c.fillStyle = '#3d3d3d'; ellipse(c, cx, base - ch, cw / 2, cw * .2);
    puff(c, cx, base - ch - s * .1, s, t, 4, .6);
  };

  SPR.power = (c, x, y, s, v, t) => {
    const S2 = 2 * s, X = x + s * .1, Y = y + s * .1, w = S2 - s * .2, d = S2 - s * .2;
    lotRect(c, x, y, S2, S2, s, '#b5b0a5');
    // building with bolt
    box(c, X + w * .62, Y + d * .5, w * .36, d * .42, s * .45, '#e6d8a8', '#d4c48f');
    c.fillStyle = '#f1c40f';
    const bx = X + w * .8, byy = Y + d * .5 - s * .45 + d * .2, r = s * .16;
    c.beginPath(); c.moveTo(bx + r * .2, byy - r); c.lineTo(bx - r * .5, byy + r * .1); c.lineTo(bx, byy + r * .1); c.lineTo(bx - r * .2, byy + r); c.lineTo(bx + r * .5, byy - r * .1); c.lineTo(bx, byy - r * .1); c.closePath(); c.fill();
    // cooling tower
    const cx = X + w * .32, base = Y + d * .92, th = s * 1.35, bw = s * .52, tw = s * .36, ww = s * .3;
    c.fillStyle = 'rgba(0,0,0,0.2)'; ellipse(c, cx + s * .1, base, bw * 1.1, bw * .3);
    const g = c.createLinearGradient(cx - bw, 0, cx + bw, 0);
    g.addColorStop(0, '#9ea7ad'); g.addColorStop(.45, '#eef1f3'); g.addColorStop(1, '#a3abb1');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(cx - bw, base);
    c.quadraticCurveTo(cx - ww * .8, base - th * .55, cx - tw, base - th);
    c.lineTo(cx + tw, base - th);
    c.quadraticCurveTo(cx + ww * .8, base - th * .55, cx + bw, base);
    c.closePath(); c.fill();
    c.fillStyle = '#c0392b'; c.fillRect(cx - tw * 1.05, base - th * .93, tw * 2.1, th * .05);
    c.fillStyle = '#59636b'; ellipse(c, cx, base - th, tw, tw * .32);
    puff(c, cx, base - th - s * .1, s * 1.2, t, 4, .3);
  };

  SPR.watertower = (c, x, y, s, v) => {
    const cx = x + s / 2, base = y + s * .86, tankB = base - s * .5, tankT = tankB - s * .4, r = s * .28;
    c.fillStyle = 'rgba(0,0,0,0.2)'; ellipse(c, cx + s * .08, base, r * 1.1, r * .35);
    c.strokeStyle = '#5d6d7e'; c.lineWidth = Math.max(1, s * .045);
    c.beginPath();
    c.moveTo(cx - r * .9, base); c.lineTo(cx - r * .55, tankB);
    c.moveTo(cx + r * .9, base); c.lineTo(cx + r * .55, tankB);
    c.moveTo(cx, base + s * .02); c.lineTo(cx, tankB);
    c.moveTo(cx - r * .75, base - s * .2); c.lineTo(cx + r * .75, base - s * .2);
    c.stroke();
    const g = c.createLinearGradient(cx - r, 0, cx + r, 0);
    g.addColorStop(0, '#2e86c1'); g.addColorStop(.4, '#6fc3f0'); g.addColorStop(1, '#2874a6');
    c.fillStyle = g; ellipse(c, cx, tankB, r, r * .3); c.fillRect(cx - r, tankT, 2 * r, tankB - tankT);
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(cx - r, tankT + (tankB - tankT) * .45, 2 * r, Math.max(1, s * .05));
    c.fillStyle = '#1f5f8b';
    c.beginPath(); c.moveTo(cx - r * 1.05, tankT); c.lineTo(cx + r * 1.05, tankT); c.lineTo(cx, tankT - s * .16); c.closePath(); c.fill();
  };

  SPR.park = (c, x, y, s, v, t) => {
    const S2 = 2 * s;
    lotRect(c, x, y, S2, S2, s, '#8fd66c');
    c.strokeStyle = '#4c9d3c'; c.lineWidth = Math.max(1, s * .08);
    rrPath(c, x + s * .1, y + s * .1, S2 - s * .2, S2 - s * .2, s * .14); c.stroke();
    c.fillStyle = '#e8dcbf';
    c.fillRect(x + s * .15, y + s * .9, S2 - s * .3, s * .2);
    c.fillRect(x + s * .9, y + s * .15, s * .2, S2 - s * .3);
    c.fillStyle = '#d9cba7'; circle(c, x + s, y + s, s * .3);
    c.fillStyle = '#e46b8f'; circle(c, x + s, y + s, s * .16);
    c.fillStyle = '#fbd04a'; circle(c, x + s, y + s, s * .07);
    // pond
    c.fillStyle = '#3fa7d6'; ellipse(c, x + s * 1.5, y + s * .5, s * .32, s * .22);
    c.fillStyle = 'rgba(255,255,255,0.4)'; ellipse(c, x + s * 1.42, y + s * .45, s * .1, s * .04);
    // flowers
    const fl = ['#ff6b6b', '#ffd93d', '#ffffff', '#c77dff'];
    for (let i = 0; i < 8; i++) { c.fillStyle = fl[i % 4]; circle(c, x + s * (1.25 + hash2(i, 1, 5) * .55), y + s * (1.25 + hash2(i, 2, 5) * .55), s * .04); }
    // bench
    c.fillStyle = '#8b5a2b'; c.fillRect(x + s * 1.3, y + s * 1.18, s * .4, s * .08);
    treeAt(c, x + s * .5, y + s * .72, s * .9, .2);
    treeAt(c, x + s * .5, y + s * 1.7, s * .9, .8);
    treeAt(c, x + s * 1.55, y + s * 1.8, s * .7, .5);
  };

  SPR.fountain = (c, x, y, s, v, t) => {
    const cx = x + s / 2, cy = y + s * .58;
    c.fillStyle = '#d8d2c4'; rrPath(c, x + s * .06, y + s * .06, s * .88, s * .88, s * .2); c.fill();
    c.fillStyle = '#9aa3ab'; ellipse(c, cx, cy, s * .36, s * .22);
    c.fillStyle = '#5ccaf2'; ellipse(c, cx, cy - s * .02, s * .3, s * .17);
    c.fillStyle = '#b3bcc4'; c.fillRect(cx - s * .05, cy - s * .25, s * .1, s * .23);
    const jh = s * (.3 + Math.sin(t * 3) * .05);
    c.fillStyle = 'rgba(220,245,255,0.85)'; ellipse(c, cx, cy - s * .25 - jh * .5, s * .05, jh * .5);
    c.fillStyle = 'rgba(220,245,255,0.6)';
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + t; circle(c, cx + Math.cos(a) * s * .2, cy - s * .1 + Math.sin(a) * s * .08, s * .03); }
  };

  SPR.beach = (c, x, y, s, v, t) => {
    const tc = ['#e74c3c', '#3498db', '#9b59b6', '#16a085'][(v * 4) | 0];
    c.fillStyle = '#fff'; c.fillRect(x + s * .18, y + s * .55, s * .34, s * .3);
    c.fillStyle = tc; for (let i = 0; i < 3; i++) c.fillRect(x + s * .18, y + s * (.58 + i * .1), s * .34, s * .05);
    c.fillStyle = 'rgba(0,0,0,0.2)'; ellipse(c, x + s * .68, y + s * .78, s * .26, s * .1);
    c.strokeStyle = '#6b4a2b'; c.lineWidth = Math.max(1, s * .04);
    c.beginPath(); c.moveTo(x + s * .62, y + s * .78); c.lineTo(x + s * .62, y + s * .3); c.stroke();
    const ux = x + s * .62, uy = y + s * .3, ur = s * .3;
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : '#f05454';
      c.beginPath(); c.moveTo(ux, uy); c.arc(ux, uy, ur, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); c.closePath(); c.fill();
    }
    c.fillStyle = '#ff9f43'; circle(c, x + s * .3, y + s * .3, s * .07);
  };

  SPR.school = (c, x, y, s, v) => {
    const S2 = 2 * s, X = x + s * .1, Y = y + s * .1, w = S2 - s * .2, d = S2 - s * .2;
    lotRect(c, x, y, S2, S2, s, '#d8c79c');
    // sports field
    c.fillStyle = '#4caf50'; c.fillRect(X + w * .36, Y + d * .6, w * .6, d * .36);
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = Math.max(1, s * .03);
    c.strokeRect(X + w * .39, Y + d * .63, w * .54, d * .3);
    c.beginPath(); c.moveTo(X + w * .66, Y + d * .63); c.lineTo(X + w * .66, Y + d * .93); c.stroke();
    c.beginPath(); c.arc(X + w * .66, Y + d * .78, s * .1, 0, Math.PI * 2); c.stroke();
    const h = s * .62, by = Y + d * .08, bd = d * .4;
    box(c, X, by, w, bd, h, '#9c4632', '#c65a3e');
    windows(c, X + w * .03, by + bd - h * .92, w * .94, h * .55, 2, 8, 7, '#f4efe2', '#f4efe2');
    c.fillStyle = '#5a3a22'; c.fillRect(X + w * .45, by + bd - h * .35, w * .1, h * .35);
    c.fillStyle = '#fff'; circle(c, X + w * .5, by - h + bd * .55, s * .11);
    c.strokeStyle = '#333'; c.lineWidth = Math.max(1, s * .02);
    c.beginPath(); c.moveTo(X + w * .5, by - h + bd * .55); c.lineTo(X + w * .5, by - h + bd * .55 - s * .07); c.moveTo(X + w * .5, by - h + bd * .55); c.lineTo(X + w * .5 + s * .05, by - h + bd * .55); c.stroke();
    // flag pole with flag
    const fx = X + w * .14, fb = Y + d * .9;
    c.strokeStyle = '#ddd'; c.lineWidth = Math.max(1, s * .035);
    c.beginPath(); c.moveTo(fx, fb); c.lineTo(fx, fb - s * .85); c.stroke();
    c.fillStyle = '#da251d'; c.fillRect(fx, fb - s * .85, s * .36, s * .24);
    c.fillStyle = '#ffde00'; star(c, fx + s * .18, fb - s * .73, s * .08);
  };

  SPR.hospital = (c, x, y, s, v) => {
    const S2 = 2 * s, X = x + s * .1, Y = y + s * .1, w = S2 - s * .2, d = S2 - s * .2;
    lotRect(c, x, y, S2, S2, s, '#cfd8dc');
    c.fillStyle = '#9aa7ad'; c.fillRect(X + w * .05, Y + d * .78, w * .9, d * .18);
    // ambulance
    c.fillStyle = '#fff'; rrPath(c, X + w * .12, Y + d * .81, w * .22, d * .12, s * .03); c.fill();
    c.fillStyle = '#e53935'; c.fillRect(X + w * .12, Y + d * .855, w * .22, Math.max(1, d * .03));
    const h = s * .95, by = Y + d * .1, bd = d * .55;
    box(c, X + w * .04, by, w * .92, bd, h, '#e4ebee', '#f7fafb');
    windows(c, X + w * .06, by + bd - h * .95, w * .88, h * .62, 3, 7, 3, '#7fb7da', '#cfe9f7');
    c.fillStyle = '#e53935'; c.fillRect(X + w * .38, by + bd - h * .3, w * .24, h * .1);
    c.fillStyle = '#b0dcef'; c.fillRect(X + w * .43, by + bd - h * .2, w * .14, h * .2);
    // red cross on roof
    const rcx = X + w * .5, rcy = by - h + bd * .5, cr = s * .26;
    c.fillStyle = '#fff'; circle(c, rcx, rcy, cr * 1.25);
    c.fillStyle = '#e53935'; c.fillRect(rcx - cr * .3, rcy - cr, cr * .6, cr * 2); c.fillRect(rcx - cr, rcy - cr * .3, cr * 2, cr * .6);
  };

  // --- roads ---
  function roadShape(c, x, y, s, mask, inset) {
    const a = s * inset, b = s - 2 * a;
    c.fillRect(x + a, y + a, b, b);
    if (mask & 1) c.fillRect(x + a, y, b, a + .5);
    if (mask & 2) c.fillRect(x + s - a - .5, y + a, a + .5, b);
    if (mask & 4) c.fillRect(x + a, y + s - a - .5, b, a + .5);
    if (mask & 8) c.fillRect(x, y + a, a + .5, b);
  }
  function drawRoad(c, x, y, s, mask, bridge) {
    if (bridge) {
      c.fillStyle = 'rgba(8,45,75,0.35)'; roadShape(c, x + s * .07, y + s * .1, s, mask, .05);
      c.fillStyle = '#c9c1b3'; roadShape(c, x, y, s, mask, .05);
      c.fillStyle = '#4b5058'; roadShape(c, x, y, s, mask, .13);
      c.fillStyle = '#f4f1eb';
      const a = s * .05, lw = Math.max(1, s * .045);
      const xa = (mask & 8) ? x : x + a, xb = (mask & 2) ? x + s : x + s - a;
      const ya = (mask & 1) ? y : y + a, yb = (mask & 4) ? y + s : y + s - a;
      if (!(mask & 1)) c.fillRect(xa, y + a, xb - xa, lw);
      if (!(mask & 4)) c.fillRect(xa, y + s - a - lw, xb - xa, lw);
      if (!(mask & 8)) c.fillRect(x + a, ya, lw, yb - ya);
      if (!(mask & 2)) c.fillRect(x + s - a - lw, ya, lw, yb - ya);
    } else {
      c.fillStyle = '#cfc9bc'; c.fillRect(x, y, s, s);
      c.fillStyle = '#b9b2a3'; c.fillRect(x, y + s - Math.max(1, s * .03), s, Math.max(1, s * .03));
      c.fillStyle = '#4b5058'; roadShape(c, x, y, s, mask, .13);
    }
    if (s < 14) return;
    const n = popcount(mask), lw = Math.max(1, s * .045), h = s / 2;
    if (n >= 3) {
      c.fillStyle = 'rgba(255,255,255,0.85)';
      const a = s * .13, b = s - 2 * a, st = 5, sw = b / (st * 2 - 1);
      for (let d = 0; d < 4; d++) {
        if (!(mask & (1 << d))) continue;
        for (let i = 0; i < st; i++) {
          const o = a + i * 2 * sw;
          if (d === 0) c.fillRect(x + o, y + s * .02, sw, s * .1);
          if (d === 2) c.fillRect(x + o, y + s * .88, sw, s * .1);
          if (d === 3) c.fillRect(x + s * .02, y + o, s * .1, sw);
          if (d === 1) c.fillRect(x + s * .88, y + o, s * .1, sw);
        }
      }
    } else if (n > 0) {
      c.fillStyle = '#f2d15c';
      for (let d = 0; d < 4; d++) {
        if (!(mask & (1 << d))) continue;
        for (const [u0, u1] of [[.04, .18], [.3, .44]]) {
          if (d === 0) c.fillRect(x + h - lw / 2, y + s * (.5 - u1), lw, s * (u1 - u0));
          if (d === 2) c.fillRect(x + h - lw / 2, y + s * (.5 + u0), lw, s * (u1 - u0));
          if (d === 3) c.fillRect(x + s * (.5 - u1), y + h - lw / 2, s * (u1 - u0), lw);
          if (d === 1) c.fillRect(x + s * (.5 + u0), y + h - lw / 2, s * (u1 - u0), lw);
        }
      }
    }
  }

  function drawBulldozer(c, x, y, s) {
    c.fillStyle = 'rgba(0,0,0,0.25)'; ellipse(c, x + s * .5, y + s * .82, s * .4, s * .08);
    c.fillStyle = '#2d2d2d'; rrPath(c, x + s * .2, y + s * .62, s * .58, s * .18, s * .09); c.fill();
    c.fillStyle = '#555'; for (let i = 0; i < 4; i++) circle(c, x + s * (.29 + i * .135), y + s * .71, s * .05);
    c.fillStyle = '#f5b700'; c.fillRect(x + s * .26, y + s * .42, s * .44, s * .2);
    c.fillStyle = '#e0a100'; c.fillRect(x + s * .46, y + s * .22, s * .24, s * .2);
    c.fillStyle = '#9fd6f2'; c.fillRect(x + s * .5, y + s * .26, s * .16, s * .1);
    c.fillStyle = '#8a8f94'; c.fillRect(x + s * .06, y + s * .38, s * .1, s * .42);
    c.fillStyle = '#6a6f74'; c.fillRect(x + s * .14, y + s * .52, s * .14, s * .05);
  }

  // ================================================================
  // RENDERING
  // ================================================================
  const tcache = document.createElement('canvas');
  tcache.width = tcache.height = MAP * 2;
  const TCOL = { 0: [121, 192, 90], 1: [59, 163, 217], 2: [239, 216, 156] };
  function rebuildCache() {
    const c = tcache.getContext('2d');
    const img = c.createImageData(MAP * 2, MAP * 2);
    for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++) {
      const k = idx(x, y);
      let col = road[k] === 1 ? [90, 95, 102] : road[k] === 2 ? [170, 163, 150] : TCOL[terrain[k]];
      const f = (!road[k] && terrain[k] !== WATER && hash2(x, y, 7) < .5) ? .96 : 1;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const p = ((y * 2 + j) * MAP * 2 + (x * 2 + i)) * 4;
        img.data[p] = col[0] * f; img.data[p + 1] = col[1] * f; img.data[p + 2] = col[2] * f; img.data[p + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    cacheDirty = false;
  }

  function drawTerrainTile(c, x, y, px, py, s, ts, t) {
    const k = idx(x, y), tt = terrain[k], h = hash2(x, y, 7);
    if (tt === GRASS) {
      c.fillStyle = h < .5 ? '#79c05a' : '#74ba55'; c.fillRect(px, py, s, s);
      if (ts > 22 && h > .8) { c.fillStyle = '#62a847'; c.fillRect(px + s * .3, py + s * .4, s * .06, s * .16); c.fillRect(px + s * .4, py + s * .36, s * .06, s * .2); c.fillRect(px + s * .5, py + s * .42, s * .06, s * .14); }
    } else if (tt === SAND) {
      c.fillStyle = h < .5 ? '#efd89c' : '#ebd294'; c.fillRect(px, py, s, s);
      if (ts > 22 && h > .7) { c.fillStyle = '#d9bf7f'; c.fillRect(px + s * .3, py + s * .6, s * .06, s * .06); c.fillRect(px + s * .66, py + s * .3, s * .05, s * .05); }
    } else {
      c.fillStyle = h < .5 ? '#3ba3d9' : '#38a0d6'; c.fillRect(px, py, s, s);
      // shoreline foam
      const fs = Math.max(1, s * .1), sh = s * .24;
      for (let d = 0; d < 4; d++) {
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
        if (!inMap(nx, ny) || terrain[idx(nx, ny)] === WATER) continue;
        c.fillStyle = 'rgba(140,225,245,0.55)';
        if (d === 0) c.fillRect(px, py, s, sh); else if (d === 2) c.fillRect(px, py + s - sh, s, sh);
        else if (d === 3) c.fillRect(px, py, sh, s); else c.fillRect(px + s - sh, py, sh, s);
        c.fillStyle = 'rgba(255,255,255,0.6)';
        if (d === 0) c.fillRect(px, py, s, fs); else if (d === 2) c.fillRect(px, py + s - fs, s, fs);
        else if (d === 3) c.fillRect(px, py, fs, s); else c.fillRect(px + s - fs, py, fs, s);
      }
      if (ts > 16 && h < .3) {
        const ph = Math.sin(t * 1.4 + h * 40);
        c.fillStyle = 'rgba(255,255,255,0.22)';
        c.fillRect(px + s * (.25 + ph * .08), py + s * (.45 + h), s * .32, Math.max(1, s * .05));
      }
    }
  }

  function render(now) {
    const t = now / 1000;
    const c = ctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#2f8fc7'; c.fillRect(0, 0, VW, VH);

    const z = cam.z, ts = TILE * z;
    const ox = -cam.x * z, oy = -cam.y * z;
    const SX = i => Math.round(ox + i * ts), SY = j => Math.round(oy + j * ts);
    const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE));
    const x1 = Math.min(MAP - 1, Math.floor((cam.x + VW / z) / TILE)), y1 = Math.min(MAP - 1, Math.floor((cam.y + VH / z) / TILE));

    // ---- terrain & roads ----
    if (ts < 14) {
      if (cacheDirty) rebuildCache();
      c.drawImage(tcache, ox, oy, MAP * ts, MAP * ts);
    } else {
      for (let y = y0; y <= y1; y++) {
        const py = SY(y), ph = SY(y + 1) - py;
        for (let x = x0; x <= x1; x++) {
          const px = SX(x), pw = SX(x + 1) - px;
          drawTerrainTile(c, x, y, px, py, Math.max(pw, ph), ts, t);
        }
      }
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const k = idx(x, y);
        if (!road[k]) continue;
        const px = SX(x), py = SY(y);
        drawRoad(c, px, py, SX(x + 1) - px, roadMask(x, y), road[k] === 2);
      }
    }

    // ---- grid lines ----
    const toolOn = tool !== 'hand';
    if (S.showGrid && ts >= 12) {
      c.fillStyle = toolOn ? 'rgba(0,0,0,0.13)' : 'rgba(0,0,0,0.055)';
      for (let x = x0; x <= x1 + 1; x++) c.fillRect(SX(x), SY(y0), 1, SY(y1 + 1) - SY(y0));
      for (let y = y0; y <= y1 + 1; y++) c.fillRect(SX(x0), SY(y), SX(x1 + 1) - SX(x0), 1);
    }

    // ---- locked land overlay ----
    const cx0 = Math.floor(x0 / CHUNK), cx1 = Math.floor(x1 / CHUNK), cy0 = Math.floor(y0 / CHUNK), cy1 = Math.floor(y1 / CHUNK);
    c.fillStyle = 'rgba(8,22,38,0.5)';
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      if (S.unlocked[cy * NCH + cx]) continue;
      c.fillRect(SX(cx * CHUNK), SY(cy * CHUNK), SX((cx + 1) * CHUNK) - SX(cx * CHUNK), SY((cy + 1) * CHUNK) - SY(cy * CHUNK));
    }
    // dashed border around owned land
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = Math.max(1.5, Math.min(3, ts * .08));
    c.setLineDash([Math.max(4, ts * .3), Math.max(3, ts * .2)]);
    c.beginPath();
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      if (!S.unlocked[cy * NCH + cx]) continue;
      const L = SX(cx * CHUNK), R = SX((cx + 1) * CHUNK), T = SY(cy * CHUNK), B = SY((cy + 1) * CHUNK);
      const un = (a, b) => a >= 0 && b >= 0 && a < NCH && b < NCH && S.unlocked[b * NCH + a];
      if (!un(cx, cy - 1)) { c.moveTo(L, T); c.lineTo(R, T); }
      if (!un(cx, cy + 1)) { c.moveTo(L, B); c.lineTo(R, B); }
      if (!un(cx - 1, cy)) { c.moveTo(L, T); c.lineTo(L, B); }
      if (!un(cx + 1, cy)) { c.moveTo(R, T); c.lineTo(R, B); }
    }
    c.stroke(); c.setLineDash([]);

    // ---- cars ----
    if (ts >= 10) {
      for (const car of cars) {
        const [dx, dy] = DIRS[car.dir];
        const wx = car.x + .5 + dx * car.t - dy * .17, wy = car.y + .5 + dy * car.t + dx * .17;
        if (wx < x0 - 1 || wx > x1 + 2 || wy < y0 - 1 || wy > y1 + 2) continue;
        const px = ox + wx * ts, py = oy + wy * ts;
        const L = ts * .34, W = ts * .19;
        const w = dx ? L : W, h = dx ? W : L;
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(px - w / 2 + ts * .03, py - h / 2 + ts * .04, w, h);
        c.fillStyle = car.c; rrPath(c, px - w / 2, py - h / 2, w, h, ts * .05); c.fill();
        c.fillStyle = 'rgba(30,50,70,0.7)';
        if (dx) c.fillRect(px + (dx > 0 ? w * .1 : -w * .35), py - h * .35, w * .25, h * .7);
        else c.fillRect(px - w * .35, py + (dy > 0 ? h * .1 : -h * .35), w * .7, h * .25);
      }
    }

    // ---- buildings ----
    const vx0 = cam.x / TILE - 1, vx1 = (cam.x + VW / z) / TILE + 1, vy0 = cam.y / TILE - 1, vy1 = (cam.y + VH / z) / TILE + 1;
    const vis = [];
    for (const b of buildings.values()) {
      const d = DEFS[b.type];
      if (b.x + d.w < vx0 || b.x > vx1 || b.y + d.h < vy0 || b.y - TALL[b.type] > vy1) continue;
      vis.push(b);
    }
    vis.sort((a, b) => (a.y + DEFS[a.type].h) - (b.y + DEFS[b.type].h) || a.x - b.x);

    if (ts < 7) {
      for (const b of vis) {
        const d = DEFS[b.type];
        c.fillStyle = b.type === 'tree' ? '#3a8a43' : CAT_COLORS[d.cat];
        c.fillRect(SX(b.x) + 1, SY(b.y) + 1, d.w * ts - 1, d.h * ts - 1);
      }
    } else {
      // shadows
      c.fillStyle = 'rgba(15,40,30,0.22)';
      for (const b of vis) {
        const tall = TALL[b.type];
        if (tall < .7 || b.type === 'tree') continue;
        const d = DEFS[b.type], px = SX(b.x), py = SY(b.y), W = d.w * ts, D = d.h * ts;
        const sh = Math.min(tall * ts * .45, ts * 1.3);
        const Ax = px + W - ts * .12, Ay = py + ts * .2, Dy = py + D - ts * .1;
        c.beginPath(); c.moveTo(Ax, Ay); c.lineTo(Ax + sh, Ay + sh * .3); c.lineTo(Ax + sh, Dy + sh * .3); c.lineTo(Ax, Dy); c.closePath(); c.fill();
      }
      for (const b of vis) {
        const locked = S.unlocked[chunkOf(b.x, b.y)] !== 1;
        if (locked) c.globalAlpha = .4;
        SPR[b.type](c, SX(b.x), SY(b.y), ts, b.v, t, b);
        if (locked) c.globalAlpha = 1;
      }

      // status badges
      if (ts >= 16) {
        const bob = Math.sin(t * 4) * ts * .05;
        for (const b of vis) {
          const d = DEFS[b.type];
          let kind = null;
          if (d.needRoad && !b.conn) kind = 'road';
          else if (d.power < 0 && stats.pRatio < 1 && (b.id % 3 === 0 || stats.pRatio < .5)) kind = 'power';
          else if (d.water < 0 && stats.wRatio < 1 && (b.id % 3 === 1 || stats.wRatio < .5)) kind = 'water';
          if (!kind) continue;
          const bx = SX(b.x) + d.w * ts / 2, by = SY(b.y) + d.h * ts * .2 - TALL[b.type] * ts - ts * .1 + bob;
          drawBadge(c, bx, by, Math.max(7, Math.min(13, ts * .26)), kind);
        }
      }
    }

    // selection outline
    if (selected) {
      let sx, sy, sw, sh;
      if (selected.kind === 'b') { const b = buildings.get(selected.id); if (b) { const d = DEFS[b.type]; sx = SX(b.x); sy = SY(b.y); sw = d.w * ts; sh = d.h * ts; } }
      else { sx = SX(selected.x); sy = SY(selected.y); sw = sh = ts; }
      if (sw) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.setLineDash([6, 4]); c.lineDashOffset = -t * 20; c.strokeRect(sx + 1, sy + 1, sw - 2, sh - 2); c.setLineDash([]); }
    }

    drawPreview(c, ts, SX, SY, t);
    drawLockButtons(c, ts, SX, SY, cx0, cx1, cy0, cy1);
  }

  function drawBadge(c, x, y, r, kind) {
    c.fillStyle = 'rgba(0,0,0,0.3)'; circle(c, x + 1, y + 2, r);
    c.fillStyle = kind === 'road' ? '#e74c3c' : kind === 'power' ? '#f5b700' : '#2e86de';
    circle(c, x, y, r);
    c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, r * .2);
    if (kind === 'road') {
      c.fillRect(x - r * .5, y - r * .55, r * .2, r * 1.1); c.fillRect(x + r * .3, y - r * .55, r * .2, r * 1.1);
      c.fillRect(x - r * .07, y - r * .5, r * .14, r * .3); c.fillRect(x - r * .07, y + r * .1, r * .14, r * .3);
    } else if (kind === 'power') {
      c.beginPath(); c.moveTo(x + r * .15, y - r * .65); c.lineTo(x - r * .35, y + r * .1); c.lineTo(x, y + r * .1); c.lineTo(x - r * .15, y + r * .65); c.lineTo(x + r * .35, y - r * .1); c.lineTo(x, y - r * .1); c.closePath(); c.fill();
    } else {
      c.beginPath(); c.moveTo(x, y - r * .6); c.quadraticCurveTo(x + r * .5, y, x + r * .35, y + r * .3); c.arc(x, y + r * .25, r * .36, 0, Math.PI); c.quadraticCurveTo(x - r * .5, y, x, y - r * .6); c.fill();
    }
  }

  function drawLockButtons(c, ts, SX, SY, cx0, cx1, cy0, cy1) {
    const cs = ts * CHUNK;
    if (cs < 26) return;
    const r = clamp(ts * 1.5, 12, 26);
    const n = unlockedCount();
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      if (S.unlocked[cy * NCH + cx] || !chunkAdjUnlocked(cx, cy)) continue;
      const x = (SX(cx * CHUNK) + SX((cx + 1) * CHUNK)) / 2, y = (SY(cy * CHUNK) + SY((cy + 1) * CHUNK)) / 2;
      c.fillStyle = 'rgba(0,0,0,0.3)'; circle(c, x, y + 3, r);
      c.fillStyle = '#fdfaf2'; circle(c, x, y, r);
      c.fillStyle = '#f2b51d'; circle(c, x, y, r * .82);
      c.fillStyle = '#fff';
      c.fillRect(x - r * .45, y - r * .1, r * .9, r * .2); c.fillRect(x - r * .1, y - r * .45, r * .2, r * .9);
      if (cs > 110) {
        const label = S.sandbox ? 'Mở rộng' : '$' + fmt(chunkCost(n));
        c.font = `700 ${Math.round(clamp(r * .55, 10, 13))}px system-ui, sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        const tw = c.measureText(label).width + 14;
        c.fillStyle = 'rgba(10,25,40,0.82)'; rrPath(c, x - tw / 2, y + r + 6, tw, 20, 10); c.fill();
        c.fillStyle = '#fff'; c.fillText(label, x, y + r + 16.5);
      }
    }
  }

  function drawPreview(c, ts, SX, SY, t) {
    if (tool === 'hand') return;
    const kind = toolKind();
    const ok = 'rgba(46,204,113,0.38)', bad = 'rgba(231,76,60,0.42)';
    const okS = 'rgba(46,204,113,0.95)', badS = 'rgba(231,76,60,0.95)';
    // road line preview
    if (kind === 'line' && gesture && gesture.type === 'tool' && gesture.path) {
      let cost = 0;
      for (const p of gesture.path) {
        const v = roadTileOk(p.x, p.y, tool);
        const px = SX(p.x), py = SY(p.y), s = SX(p.x + 1) - px;
        if (v && inMap(p.x, p.y)) {
          const k = idx(p.x, p.y);
          if (!road[k]) cost += terrain[k] === WATER ? TOOLS.bridge.cost : TOOLS.road.cost;
          c.globalAlpha = .7; drawRoad(c, px, py, s, 0, terrain[k] === WATER); c.globalAlpha = 1;
        }
        c.fillStyle = v ? ok : bad; c.fillRect(px, py, s, s);
      }
      const last = gesture.path[gesture.path.length - 1];
      costLabel(c, SX(last.x) + ts / 2, SY(last.y) - 8, S.sandbox ? `${gesture.path.length} ô` : `-$${fmt(cost)}`);
      return;
    }
    let tx, ty;
    if (gesture && gesture.type === 'tool' && gesture.anchor) { tx = gesture.anchor.x; ty = gesture.anchor.y; }
    else if (hover) {
      if (DEFS[tool]) { const a = anchorFor(tool, hover); tx = a.x; ty = a.y; } else { tx = hover.x; ty = hover.y; }
    } else return;

    if (DEFS[tool]) {
      const d = DEFS[tool];
      const valid = !placeReason(tool, tx, ty);
      const px = SX(tx), py = SY(ty), W = d.w * ts, D = d.h * ts;
      c.fillStyle = valid ? ok : bad; c.fillRect(px, py, W, D);
      c.strokeStyle = valid ? okS : badS; c.lineWidth = 2; c.strokeRect(px + 1, py + 1, W - 2, D - 2);
      if (ts >= 7) { c.globalAlpha = valid ? .75 : .45; SPR[tool](c, px, py, ts, .5, t, null); c.globalAlpha = 1; }
      const h = DEFS[tool].happy;
      if (h && h.r >= 4 && ts >= 7) {
        c.strokeStyle = h.v > 0 ? 'rgba(255,255,255,0.6)' : 'rgba(255,90,90,0.7)'; c.setLineDash([5, 5]); c.lineWidth = 1.5;
        c.beginPath(); c.arc(px + W / 2, py + D / 2, h.r * ts, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      }
    } else if (tool === 'bulldoze') {
      if (!inMap(tx, ty)) return;
      const k = idx(tx, ty);
      let px = SX(tx), py = SY(ty), W = ts, D = ts;
      if (bgrid[k]) { const b = buildings.get(bgrid[k]); const d = DEFS[b.type]; px = SX(b.x); py = SY(b.y); W = d.w * ts; D = d.h * ts; }
      c.fillStyle = bad; c.fillRect(px, py, W, D);
      c.strokeStyle = badS; c.lineWidth = 2; c.strokeRect(px + 1, py + 1, W - 2, D - 2);
    } else if (TOOLS[tool] && TOOLS[tool].terrain !== undefined) {
      const r = (brush - 1) / 2;
      const px = SX(tx - r), py = SY(ty - r), W = brush * ts;
      const col = ['rgba(121,192,90,0.55)', 'rgba(59,163,217,0.6)', 'rgba(239,216,156,0.6)'][TOOLS[tool].terrain];
      c.fillStyle = col; c.fillRect(px, py, W, W);
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(px + 1, py + 1, W - 2, W - 2);
    } else if (kind === 'line') {
      const v = roadTileOk(tx, ty, tool);
      c.fillStyle = v ? ok : bad; c.fillRect(SX(tx), SY(ty), ts, ts);
      c.strokeStyle = v ? okS : badS; c.lineWidth = 2; c.strokeRect(SX(tx) + 1, SY(ty) + 1, ts - 2, ts - 2);
    }
  }
  function costLabel(c, x, y, text) {
    c.font = '700 12px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + 14;
    c.fillStyle = 'rgba(10,25,40,0.85)'; rrPath(c, x - w / 2, y - 22, w, 20, 10); c.fill();
    c.fillStyle = '#ffd166'; c.fillText(text, x, y - 11.5);
  }

  // ================================================================
  // THUMBNAILS (toolbar icons drawn with the same sprite code)
  // ================================================================
  function drawThumb(cv, id, size) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = size * dpr; cv.height = size * dpr;
    cv.style.width = cv.style.height = size + 'px';
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, size, size);
    if (DEFS[id]) {
      const d = DEFS[id], tall = TALL[id];
      const s = Math.min((size - 6) / d.w, (size - 6) / (d.h + tall * .85));
      const W = d.w * s, D = d.h * s, x = (size - W) / 2, y = size - 3 - D;
      c.fillStyle = id === 'beach' ? '#efd89c' : '#79c05a';
      rrPath(c, x, y, W, D, s * .14); c.fill();
      c.save(); rrPath(c, 0, 0, size, size, 0); c.clip();
      SPR[id](c, x, y, s, .45, 1.2, null);
      c.restore();
      return;
    }
    const s = size - 10, x = 5, y = 5;
    const tile = col => { c.fillStyle = col; rrPath(c, x, y, s, s, 8); c.fill(); };
    c.save(); rrPath(c, x, y, s, s, 8); c.clip();
    switch (id) {
      case 'road': tile('#79c05a'); drawRoad(c, x, y, s, 10, false); break;
      case 'bridge': tile('#3ba3d9'); drawRoad(c, x, y, s, 10, true); break;
      case 't_grass': tile('#79c05a'); c.fillStyle = '#62a847'; c.fillRect(x + s * .3, y + s * .4, s * .07, s * .2); c.fillRect(x + s * .45, y + s * .35, s * .07, s * .25); c.fillRect(x + s * .6, y + s * .42, s * .07, s * .18); break;
      case 't_water': tile('#3ba3d9'); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x + s * .2, y + s * .35, s * .35, s * .06); c.fillRect(x + s * .45, y + s * .6, s * .35, s * .06); break;
      case 't_sand': tile('#efd89c'); c.fillStyle = '#d9bf7f'; c.fillRect(x + s * .3, y + s * .6, s * .08, s * .08); c.fillRect(x + s * .65, y + s * .3, s * .07, s * .07); c.fillRect(x + s * .45, y + s * .45, s * .06, s * .06); break;
      case 't_mix':
        tile('#79c05a');
        c.fillStyle = '#efd89c'; c.beginPath(); c.moveTo(x + s, y); c.lineTo(x + s, y + s); c.lineTo(x, y + s); c.closePath(); c.fill();
        c.fillStyle = '#3ba3d9'; c.beginPath(); c.moveTo(x + s, y + s * .4); c.lineTo(x + s, y + s); c.lineTo(x + s * .4, y + s); c.closePath(); c.fill();
        break;
      case 'bulldoze': tile('#e9d9b6'); drawBulldozer(c, x, y, s); break;
      case 'brush1': case 'brush3': case 'brush5': {
        tile('#2b4a5f');
        const n = +id.slice(5), g = s / 5;
        c.fillStyle = 'rgba(255,255,255,0.12)'; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) c.fillRect(x + i * g + 1, y + j * g + 1, g - 2, g - 2);
        c.fillStyle = '#ffd166'; const o = (5 - n) / 2;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) c.fillRect(x + (o + i) * g + 1, y + (o + j) * g + 1, g - 2, g - 2);
        break;
      }
    }
    c.restore();
  }

  // ================================================================
  // UI: TOOLBAR / HUD / INFO / MODALS / TOASTS
  // ================================================================
  let tool = 'hand', brush = 1, openCat = null;
  const SVG_HAND = '<svg viewBox="0 0 24 24"><path fill="#e8eef2" d="M8 11V5.5a1.5 1.5 0 0 1 3 0V10h.5V4a1.5 1.5 0 0 1 3 0v6h.5V5.5a1.5 1.5 0 0 1 3 0V14c0 4-2.7 7-6.5 7-2.6 0-4.3-1.2-5.6-3.3L3.6 13a1.5 1.5 0 0 1 2.5-1.6L8 13.5z"/></svg>';

  function toolKind(t = tool) {
    if (t === 'hand') return 'hand';
    if (t === 'road' || t === 'bridge') return 'line';
    if (DEFS[t]) return DEFS[t].w === 1 && DEFS[t].h === 1 ? 'paint' : 'place';
    return 'paint';
  }

  function buildToolbar() {
    const cats = $('#cats');
    cats.innerHTML = '';
    const hb = document.createElement('button');
    hb.className = 'cat'; hb.id = 'cat-hand';
    hb.innerHTML = SVG_HAND + '<span>Xem</span>';
    hb.onclick = () => { setTool('hand'); closeTray(); };
    cats.appendChild(hb);
    for (const cat of CATS) {
      const b = document.createElement('button');
      b.className = 'cat'; b.id = 'cat-' + cat.id;
      const cv = document.createElement('canvas');
      drawThumb(cv, cat.icon, 30);
      b.appendChild(cv);
      const sp = document.createElement('span'); sp.textContent = cat.name; b.appendChild(sp);
      b.onclick = () => {
        if (cat.direct) { setTool(tool === cat.direct ? 'hand' : cat.direct); closeTray(); }
        else if (openCat === cat.id) closeTray();
        else openTray(cat.id);
      };
      cats.appendChild(b);
    }
    refreshToolbar();
  }

  function openTray(catId) {
    openCat = catId;
    const cat = CATS.find(c => c.id === catId);
    const wrap = $('#tray-items');
    wrap.innerHTML = '';
    for (const id of cat.items) {
      const b = document.createElement('button');
      b.className = 'item'; b.id = 'item-' + id; b.dataset.id = id;
      const cv = document.createElement('canvas');
      drawThumb(cv, id, 54);
      b.appendChild(cv);
      const nm = document.createElement('div'); nm.className = 'nm';
      const pr = document.createElement('div'); pr.className = 'pr';
      if (id.startsWith('brush')) { const n = id.slice(5); nm.textContent = `Cọ ${n}×${n}`; pr.innerHTML = '<small>kích thước</small>'; }
      else if (DEFS[id]) { nm.textContent = DEFS[id].name; pr.innerHTML = `$${fmt(DEFS[id].cost)}<small>${DEFS[id].w}×${DEFS[id].h}</small>`; }
      else { nm.textContent = TOOLS[id].name; pr.innerHTML = `$${fmt(TOOLS[id].cost)}<small>/ô</small>`; }
      b.append(nm, pr);
      b.onclick = () => {
        if (id.startsWith('brush')) { brush = +id.slice(5); if (!TOOLS[tool] || TOOLS[tool].terrain === undefined) setTool('t_grass'); refreshToolbar(); dirty = true; return; }
        setTool(tool === id ? 'hand' : id);
      };
      wrap.appendChild(b);
    }
    $('#tray').hidden = false;
    refreshToolbar();
    layoutVars();
  }
  function closeTray() { openCat = null; $('#tray').hidden = true; refreshToolbar(); layoutVars(); }

  function refreshToolbar() {
    document.querySelectorAll('.cat').forEach(el => el.classList.remove('open', 'active'));
    if (openCat) $('#cat-' + openCat).classList.add('open');
    const cat = tool === 'hand' ? 'hand' : tool === 'bulldoze' ? 'bulldoze' : DEFS[tool] ? DEFS[tool].cat : (tool === 'road' || tool === 'bridge') ? 'infra' : 'terrain';
    const el = $('#cat-' + cat); if (el) el.classList.add('active');
    document.querySelectorAll('.item').forEach(el => {
      const id = el.dataset.id;
      el.classList.toggle('active', id === tool || id === 'brush' + brush);
    });
    canvas.classList.toggle('tool', tool !== 'hand');
  }

  const HINTS = {
    hand: 'Kéo để di chuyển • Cuộn/chụm để zoom • Chạm công trình để xem',
    line: 'Kéo để vẽ đường thẳng • Qua mặt nước sẽ tự bắc cầu',
    paint: 'Chạm hoặc kéo để đặt liên tục',
    place: 'Chạm để đặt • Xanh = xây được, Đỏ = bị vướng',
    terrain: 'Kéo để vẽ địa hình • Chọn cọ 1×1 / 3×3 / 5×5',
    bulldoze: 'Chạm hoặc kéo để phá dỡ công trình & đường',
  };
  let hintTimer = 0;
  function showHint(text) {
    const h = $('#hint');
    h.textContent = text; h.hidden = false; h.classList.remove('fade');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => { h.classList.add('fade'); setTimeout(() => { if (h.classList.contains('fade')) h.hidden = true; }, 400); }, 3800);
  }
  function setTool(t) {
    tool = t;
    gesture = null;
    refreshToolbar();
    let key = toolKind();
    if (t === 'bulldoze') key = 'bulldoze';
    else if (TOOLS[t] && TOOLS[t].terrain !== undefined) key = 'terrain';
    let txt = HINTS[key];
    if (t !== 'hand') txt += isTouch ? ' • 2 ngón: di chuyển/zoom' : ' • Chuột phải/Space: kéo bản đồ • Esc: thoát';
    showHint(txt);
    dirty = true;
  }

  function layoutVars() {
    const tb = $('#toolbar');
    if (tb) document.documentElement.style.setProperty('--tb', (tb.offsetHeight + 8) + 'px');
  }

  function updateHUD() {
    $('#v-money').textContent = S.sandbox ? '∞' : '$' + fmt(S.money);
    $('#v-sandbox').hidden = !S.sandbox;
    const dl = $('#v-delta');
    if (S.sandbox) dl.textContent = '';
    else { const n = Math.round(stats.net); dl.textContent = (n >= 0 ? '+' : '') + fmt(n) + '/ngày'; dl.className = 'delta ' + (n >= 0 ? 'pos' : 'neg'); }
    $('#v-pop').textContent = fmt(stats.pop);
    $('#v-jobs').textContent = `${fmt(stats.employed)}/${fmt(stats.jobs)}`;
    $('#v-happy').textContent = stats.happy == null ? '—' : Math.round(stats.happy) + '%';
    $('#v-power').textContent = `${fmt(stats.pSup)}/${fmt(stats.pDem)}`;
    $('#v-water').textContent = `${fmt(stats.wSup)}/${fmt(stats.wDem)}`;
    $('#stat-power').classList.toggle('bad', stats.pRatio < 1);
    $('#stat-water').classList.toggle('bad', stats.wRatio < 1);
    $('#v-day').textContent = 'Ngày ' + fmt(S.day);
  }

  // ---- info panel ----
  let selected = null;
  function showInfoBuilding(b) { selected = { kind: 'b', id: b.id }; refreshInfo(); $('#info').hidden = false; dirty = true; }
  function showInfoRoad(x, y) { selected = { kind: 'r', x, y }; refreshInfo(); $('#info').hidden = false; dirty = true; }
  function hideInfo() { selected = null; $('#info').hidden = true; dirty = true; }
  function refreshInfo() {
    if (!selected) return;
    const rows = [];
    const row = (k, v, cls = '') => rows.push(`<div class="info-row"><span>${k}</span><b class="${cls}">${v}</b></div>`);
    if (selected.kind === 'b') {
      const b = buildings.get(selected.id);
      if (!b) return hideInfo();
      const d = DEFS[b.type];
      $('#info-title').textContent = d.name;
      $('#info-sub').textContent = `${CAT_NAMES[d.cat]} • ${d.w}×${d.h} ô`;
      drawThumb($('#info-thumb'), b.type, 44);
      if (d.pop) row('Dân cư', `${fmt(b.fill)} / ${fmt(d.pop)}`);
      if (d.jobs) row('Việc làm', `${fmt(b.fill)} / ${fmt(d.jobs)}`);
      if (d.power) row('Điện', d.power > 0 ? `+${d.power} MW` : `${d.power} MW`, d.power > 0 ? 'good' : '');
      if (d.water) row('Nước', d.water > 0 ? `+${d.water} m³` : `${d.water} m³`, d.water > 0 ? 'good' : '');
      if (d.happy) row('Hạnh phúc xung quanh', `${d.happy.v > 0 ? '+' : ''}${d.happy.v} (bán kính ${d.happy.r})`, d.happy.v > 0 ? 'good' : 'bad');
      if (d.pop) row('Mức hạnh phúc', Math.round(b.happy) + '%', b.happy >= 50 ? 'good' : 'bad');
      if (d.needRoad) row('Kết nối đường', b.conn ? 'Đã kết nối' : 'Chưa có đường!', b.conn ? 'good' : 'bad');
      if (d.upkeep) row('Bảo trì', `$${fmt(d.upkeep)}/ngày`);
    } else {
      const k = idx(selected.x, selected.y);
      if (!road[k]) return hideInfo();
      const br = road[k] === 2;
      $('#info-title').textContent = br ? 'Cầu' : 'Đường nhựa';
      $('#info-sub').textContent = `Hạ tầng • (${selected.x}, ${selected.y})`;
      drawThumb($('#info-thumb'), br ? 'bridge' : 'road', 44);
      row('Tổng đường', fmt(stats.roads) + ' ô');
      row('Tổng cầu', fmt(stats.bridges) + ' ô');
      row('Bảo trì', br ? '$0,25/ngày' : '$0,05/ngày');
    }
    $('#info-rows').innerHTML = rows.join('');
  }

  // ---- toasts ----
  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + type; el.textContent = msg;
    const wrap = $('#toasts');
    wrap.appendChild(el);
    while (wrap.children.length > 3) wrap.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 2200);
  }

  // ---- modal ----
  function showModal(title, html, buttons) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = html;
    const act = $('#modal-actions'); act.innerHTML = '';
    for (const bt of buttons) {
      const b = document.createElement('button');
      b.className = 'btn ' + (bt.cls || ''); b.textContent = bt.label;
      if (bt.id) b.id = bt.id;
      b.onclick = () => { if (!bt.keep) closeModal(); if (bt.onClick) bt.onClick(); };
      act.appendChild(b);
    }
    $('#modal').hidden = false;
  }
  function closeModal() { $('#modal').hidden = true; }
  $('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal') closeModal(); });

  function mapSizeLabel() {
    let k = 0;
    for (let r = 1; r <= 4; r++) {
      let full = true;
      for (let cy = 4 - r; cy <= 5 + r && full; cy++) for (let cx = 4 - r; cx <= 5 + r; cx++) if (!S.unlocked[cy * NCH + cx]) { full = false; break; }
      if (full) k = r; else break;
    }
    const n = (2 + 2 * k) * CHUNK;
    return `${n}×${n} ô (${unlockedCount()} vùng)`;
  }

  function openSettings() {
    showModal('Cài đặt', `
      <div class="set-row"><div><b>Chế độ Sandbox</b><small>Tiền vô hạn (∞) để xây thoải mái. Tắt để test kinh tế thật.</small></div>
        <label class="switch"><input type="checkbox" id="set-sandbox" ${S.sandbox ? 'checked' : ''}><span></span></label></div>
      <div class="set-row"><div><b>Hiện lưới ô</b><small>Đường kẻ lưới snap-to-grid trên bản đồ</small></div>
        <label class="switch"><input type="checkbox" id="set-grid" ${S.showGrid ? 'checked' : ''}><span></span></label></div>
      <div class="set-row"><div><b>Mở rộng bản đồ</b><small>Hiện tại: ${mapSizeLabel()}</small></div>
        <button class="btn primary" id="set-expand">+ Mở rộng</button></div>
      <div class="set-row"><div><b>Lưu trữ</b><small>Tự động lưu vào trình duyệt (LocalStorage)</small></div>
        <button class="btn" id="set-save">Lưu ngay</button></div>
      <div class="set-row"><div><b>Làm mới bản đồ</b><small>Xóa toàn bộ công trình & tạo đảo mới</small></div>
        <button class="btn danger" id="set-reset">Reset Map</button></div>
    `, [{ label: 'Đóng', cls: 'primary' }]);
    $('#set-sandbox').onchange = e => {
      S.sandbox = e.target.checked;
      toast(S.sandbox ? 'Đã bật Sandbox: tiền vô hạn ∞' : `Kinh tế thật: ngân sách $${fmt(S.money)}`, 'ok');
      updateHUD(); markChanged();
    };
    $('#set-grid').onchange = e => { S.showGrid = e.target.checked; markChanged(); };
    $('#set-expand').onclick = () => { closeModal(); expandRing(); };
    $('#set-save').onclick = () => { save(); toast('Đã lưu bản đồ', 'ok'); };
    $('#set-reset').onclick = () => {
      showModal('Reset Map?', 'Toàn bộ thành phố hiện tại sẽ bị xóa và một hòn đảo mới sẽ được tạo. Không thể hoàn tác.', [
        { label: 'Hủy' },
        { label: 'Reset Map', cls: 'danger', id: 'confirm-reset', onClick: () => { localStorage.removeItem(SAVE_KEY); hideInfo(); newGame(); recomputeDerived(); updateHUD(); save(); toast('Đã tạo bản đồ mới', 'ok'); } },
      ]);
    };
  }

  function tryUnlockChunk(cx, cy) {
    if (S.unlocked[cy * NCH + cx]) return;
    if (!chunkAdjUnlocked(cx, cy)) { toast('Hãy mở khóa vùng đất liền kề trước', 'err'); return; }
    const cost = chunkCost(unlockedCount());
    showModal('Mở khóa vùng đất', `Mở rộng thêm một vùng <b>${CHUNK}×${CHUNK} ô</b> để xây thêm công trình.<br>Chi phí: <b>${S.sandbox ? 'Miễn phí (Sandbox)' : '$' + fmt(cost)}</b>`, [
      { label: 'Hủy' },
      { label: 'Mở khóa', cls: 'primary', id: 'confirm-unlock', onClick: () => {
        if (!S.sandbox && S.money < cost) { toast('Không đủ tiền!', 'err'); return; }
        spend(cost); S.unlocked[cy * NCH + cx] = 1; markChanged(); updateHUD(); toast('Đã mở khóa vùng đất mới!', 'ok');
      } },
    ]);
  }

  function expandRing() {
    let ring = 0;
    for (let r = 1; r <= 4 && !ring; r++)
      for (let cy = 4 - r; cy <= 5 + r && !ring; cy++) for (let cx = 4 - r; cx <= 5 + r; cx++) if (!S.unlocked[cy * NCH + cx]) { ring = r; break; }
    if (!ring) { toast('Bản đồ đã được mở rộng tối đa (100×100)', 'ok'); return; }
    const list = [];
    for (let cy = 4 - ring; cy <= 5 + ring; cy++) for (let cx = 4 - ring; cx <= 5 + ring; cx++) if (!S.unlocked[cy * NCH + cx]) list.push(cy * NCH + cx);
    let n = unlockedCount(), cost = 0;
    for (let i = 0; i < list.length; i++) cost += chunkCost(n + i);
    const size = (2 + 2 * ring) * CHUNK;
    showModal('Mở rộng bản đồ', `Mở khóa ${list.length} vùng đất để bản đồ đạt <b>${size}×${size} ô</b>.<br>Chi phí: <b>${S.sandbox ? 'Miễn phí (Sandbox)' : '$' + fmt(cost)}</b>`, [
      { label: 'Hủy' },
      { label: 'Mở rộng', cls: 'primary', id: 'confirm-expand', onClick: () => {
        if (!S.sandbox && S.money < cost) { toast('Không đủ tiền!', 'err'); return; }
        spend(cost);
        for (const k of list) S.unlocked[k] = 1;
        markChanged(); updateHUD(); fitStart();
        toast(`Bản đồ đã mở rộng lên ${size}×${size}!`, 'ok');
      } },
    ]);
  }

  // ================================================================
  // INPUT (Pointer Events: mouse + touch + pen)
  // ================================================================
  const pointers = new Map();
  let gesture = null, hover = null, spaceDown = false;
  let inertia = null;

  function evPos(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function tileAt(p) { const w = screenToWorld(p.x, p.y); return { x: Math.floor(w.x / TILE), y: Math.floor(w.y / TILE), wx: w.x, wy: w.y }; }
  function anchorFor(type, tl) { const d = DEFS[type]; return { x: Math.round(tl.wx / TILE - d.w / 2), y: Math.round(tl.wy / TILE - d.h / 2) }; }

  function linePath(a, b) {
    const pts = [{ x: a.x, y: a.y }];
    let x = a.x, y = a.y;
    const dx = b.x - a.x, dy = b.y - a.y;
    const stepX = () => { while (x !== b.x) { x += Math.sign(dx); pts.push({ x, y }); } };
    const stepY = () => { while (y !== b.y) { y += Math.sign(dy); pts.push({ x, y }); } };
    if (Math.abs(dx) >= Math.abs(dy)) { stepX(); stepY(); } else { stepY(); stepX(); }
    return pts;
  }
  function cellsBetween(a, b) {
    const out = [];
    let x = a.x, y = a.y;
    const dx = Math.abs(b.x - a.x), dy = -Math.abs(b.y - a.y), sx = a.x < b.x ? 1 : -1, sy = a.y < b.y ? 1 : -1;
    let err = dx + dy;
    while (!(x === b.x && y === b.y)) {
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
      out.push({ x, y });
    }
    return out;
  }

  function lockedAt(tl) { return inMap(tl.x, tl.y) && !isUnlocked(tl.x, tl.y); }

  function applyPaint(tl) {
    if (!inMap(tl.x, tl.y)) return;
    if (tool === 'bulldoze') bulldozeAt(tl.x, tl.y);
    else if (TOOLS[tool] && TOOLS[tool].terrain !== undefined) paintTerrain(tl.x, tl.y, TOOLS[tool].terrain);
    else if (DEFS[tool]) placeBuilding(tool, tl.x, tl.y, true);
  }

  function handleTap(p) {
    const tl = tileAt(p);
    if (!inMap(tl.x, tl.y)) { hideInfo(); return; }
    if (lockedAt(tl)) { tryUnlockChunk((tl.x / CHUNK) | 0, (tl.y / CHUNK) | 0); return; }
    const k = idx(tl.x, tl.y);
    if (bgrid[k]) showInfoBuilding(buildings.get(bgrid[k]));
    else if (road[k]) showInfoRoad(tl.x, tl.y);
    else hideInfo();
  }

  function startPan(p, allowTap) {
    gesture = { type: 'pan', start: p, last: p, t0: performance.now(), lt: performance.now(), moved: false, allowTap, vx: 0, vy: 0 };
    canvas.classList.add('grabbing');
  }
  function startPinch() {
    const [a, b] = [...pointers.values()];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    gesture = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: cam.z, w0: screenToWorld(mid.x, mid.y) };
  }

  canvas.addEventListener('contextmenu', e => e.preventDefault());

  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
    const p = evPos(e);
    pointers.set(e.pointerId, p);
    inertia = null;
    if (pointers.size === 2) {
      if (gesture && gesture.type === 'tool' && gesture.painted) { save(); }
      startPinch(); dirty = true; return;
    }
    if (pointers.size > 2) return;
    if (e.pointerType === 'mouse' && (e.button === 1 || e.button === 2 || spaceDown)) { startPan(p, false); return; }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const kind = toolKind();
    if (kind === 'hand') { startPan(p, true); return; }
    const tl = tileAt(p);
    hover = tl;
    gesture = { type: 'tool', kind, startP: p, downTile: tl, moved: false };
    if (kind === 'line') { gesture.start = tl; gesture.path = linePath(tl, tl); }
    else if (kind === 'paint') { gesture.armed = true; gesture.last = tl; }
    else if (kind === 'place') { gesture.anchor = anchorFor(tool, tl); }
    dirty = true;
  });

  canvas.addEventListener('pointermove', e => {
    const p = evPos(e);
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p);
    if (!gesture) {
      if (e.pointerType === 'mouse') { const tl = tileAt(p); if (!hover || tl.x !== hover.x || tl.y !== hover.y) { hover = tl; if (tool !== 'hand') dirty = true; } else hover = tl; }
      return;
    }
    if (gesture.type === 'pinch' && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      cam.z = clamp(gesture.z0 * d / gesture.d0, zMin(), Z_MAX); zoomTarget = cam.z;
      cam.x = gesture.w0.x - mid.x / cam.z; cam.y = gesture.w0.y - mid.y / cam.z;
      clampCam(); dirty = true;
      return;
    }
    if (gesture.type === 'pan') {
      const now = performance.now(), dt = Math.max(1, now - gesture.lt);
      const dx = p.x - gesture.last.x, dy = p.y - gesture.last.y;
      if (Math.hypot(p.x - gesture.start.x, p.y - gesture.start.y) > 7) gesture.moved = true;
      cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam();
      gesture.vx = gesture.vx * .6 + (dx / dt) * .4; gesture.vy = gesture.vy * .6 + (dy / dt) * .4;
      gesture.last = p; gesture.lt = now; dirty = true;
      return;
    }
    if (gesture.type === 'tool') {
      const tl = tileAt(p);
      hover = tl;
      if (Math.hypot(p.x - gesture.startP.x, p.y - gesture.startP.y) > 8) gesture.moved = true;
      if (gesture.kind === 'line') gesture.path = linePath(gesture.start, tl);
      else if (gesture.kind === 'place') gesture.anchor = anchorFor(tool, tl);
      else if (gesture.kind === 'paint' && (tl.x !== gesture.last.x || tl.y !== gesture.last.y)) {
        if (gesture.armed) { gesture.armed = false; gesture.painted = true; if (!lockedAt(gesture.downTile)) applyPaint(gesture.downTile); }
        for (const cpt of cellsBetween(gesture.last, tl)) applyPaint(cpt);
        gesture.last = tl;
      }
      dirty = true;
    }
  });

  function endPointer(e, cancelled) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    const g = gesture;
    if (!g) return;
    if (g.type === 'pinch') {
      if (pointers.size === 1) { const p = [...pointers.values()][0]; startPan(p, false); }
      else if (pointers.size === 0) gesture = null;
      return;
    }
    if (pointers.size > 0) return;
    gesture = null;
    canvas.classList.remove('grabbing');
    if (cancelled) { dirty = true; return; }
    if (g.type === 'pan') {
      if (!g.moved && g.allowTap && performance.now() - g.t0 < 500) handleTap(g.start);
      else if (g.moved && performance.now() - g.lt < 80 && Math.hypot(g.vx, g.vy) > .15) inertia = { vx: g.vx, vy: g.vy };
    } else if (g.type === 'tool') {
      const locked = lockedAt(g.downTile);
      if (!g.moved && locked) { tryUnlockChunk((g.downTile.x / CHUNK) | 0, (g.downTile.y / CHUNK) | 0); }
      else if (g.kind === 'line') {
        let placed = 0, blocked = 0;
        for (const pt of g.path) { if (placeRoad(pt.x, pt.y, tool)) placed++; else blocked++; }
        if (placed) { cacheDirty = true; markChanged(); }
        if (!placed && blocked) toast(tool === 'bridge' ? 'Cầu chỉ xây được trên mặt nước' : 'Không thể làm đường ở đây', 'err');
      } else if (g.kind === 'paint') {
        if (g.armed) {
          const ok = DEFS[tool] ? placeBuilding(tool, g.downTile.x, g.downTile.y, false) : (applyPaint(g.downTile), true);
          void ok;
        }
      } else if (g.kind === 'place') {
        placeBuilding(tool, g.anchor.x, g.anchor.y, false);
      }
      updateHUD();
    }
    dirty = true;
  }
  canvas.addEventListener('pointerup', e => endPointer(e, false));
  canvas.addEventListener('pointercancel', e => endPointer(e, true));
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !gesture) { hover = null; dirty = true; } });

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const p = evPos(e);
    const f = Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0018));
    zoomTarget = clamp(zoomTarget * f, zMin(), Z_MAX);
    zoomAnchor = p;
  }, { passive: false });

  document.addEventListener('gesturestart', e => e.preventDefault());
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Space') { spaceDown = true; e.preventDefault(); }
    else if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else { setTool('hand'); closeTray(); hideInfo(); } }
    else if (e.key === '+' || e.key === '=') zoomBtn(1.35);
    else if (e.key === '-') zoomBtn(1 / 1.35);
    else if (e.key === 'b' || e.key === 'B') setTool('bulldoze');
    else if (e.key === 'r' || e.key === 'R') setTool('road');
  });
  window.addEventListener('keyup', e => { if (e.code === 'Space') spaceDown = false; });

  function zoomBtn(f) { zoomTarget = clamp(zoomTarget * f, zMin(), Z_MAX); zoomAnchor = { x: VW / 2, y: VH / 2 }; }
  $('#btn-zoom-in').onclick = () => zoomBtn(1.4);
  $('#btn-zoom-out').onclick = () => zoomBtn(1 / 1.4);
  $('#btn-home').onclick = () => fitStart();
  $('#btn-expand').onclick = () => expandRing();
  $('#btn-settings').onclick = () => openSettings();
  $('#info-close').onclick = () => hideInfo();
  $('#info-demolish').onclick = () => {
    if (!selected) return;
    if (selected.kind === 'b') { const b = buildings.get(selected.id); if (b) { removeBuilding(b); markChanged(); } }
    else { road[idx(selected.x, selected.y)] = 0; cacheDirty = true; markChanged(); }
    hideInfo(); toast('Đã phá dỡ', 'ok');
  };

  // ================================================================
  // SAVE / LOAD
  // ================================================================
  function save() {
    try {
      const data = {
        v: 1, seed: S.seed, money: Math.round(S.money), sandbox: S.sandbox, day: S.day, showGrid: S.showGrid, nextId: S.nextId,
        terrain: terrain.join(''), road: road.join(''), unlocked: S.unlocked.join(''),
        b: [...buildings.values()].map(b => [b.type, b.x, b.y, Math.round(b.fill || 0)]),
        cam: { x: Math.round(cam.x), y: Math.round(cam.y), z: +cam.z.toFixed(3) },
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      needsSave = false; lastSave = performance.now();
    } catch (err) { console.warn('Save failed', err); }
  }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (!d || d.v !== 1 || d.terrain.length !== MAP * MAP || d.road.length !== MAP * MAP || d.unlocked.length !== NCH * NCH) return false;
      S = newMeta();
      Object.assign(S, { seed: d.seed, money: d.money, sandbox: d.sandbox !== false, day: d.day || 1, showGrid: d.showGrid !== false, nextId: 1 });
      for (let i = 0; i < MAP * MAP; i++) { terrain[i] = +d.terrain[i]; road[i] = +d.road[i]; }
      for (let i = 0; i < NCH * NCH; i++) S.unlocked[i] = +d.unlocked[i];
      bgrid.fill(0); buildings.clear();
      for (const [type, x, y, fill] of d.b) {
        if (!DEFS[type] || placeReasonLoad(type, x, y)) continue;
        const b = addBuilding(type, x, y); b.fill = fill || 0;
      }
      if (d.cam) { cam.z = clamp(d.cam.z, zMin(), Z_MAX); zoomTarget = cam.z; cam.x = d.cam.x; cam.y = d.cam.y; clampCam(); }
      else fitStart();
      return true;
    } catch (err) { console.warn('Load failed', err); return false; }
  }
  function placeReasonLoad(type, x, y) {
    const d = DEFS[type];
    for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { if (!inMap(x + i, y + j) || bgrid[idx(x + i, y + j)]) return 'x'; }
    return '';
  }
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  // ================================================================
  // MAIN LOOP
  // ================================================================
  let lastFrame = performance.now(), lastRender = 0, lastTick = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.1, (now - lastFrame) / 1000);
    lastFrame = now;

    if (Math.abs(cam.z - zoomTarget) > 1e-4) {
      const nz = Math.abs(cam.z - zoomTarget) < .002 ? zoomTarget : cam.z + (zoomTarget - cam.z) * .25;
      zoomAt(zoomAnchor.x, zoomAnchor.y, nz);
    }
    if (inertia && !gesture) {
      cam.x -= inertia.vx * dt * 1000 / cam.z; cam.y -= inertia.vy * dt * 1000 / cam.z; clampCam();
      inertia.vx *= Math.pow(.004, dt); inertia.vy *= Math.pow(.004, dt);
      if (Math.hypot(inertia.vx, inertia.vy) < .02) inertia = null;
      dirty = true;
    }
    if (needsDerived) { needsDerived = false; recomputeDerived(); updateHUD(); if (selected) refreshInfo(); }
    if (now - lastTick >= TICK_MS) { lastTick = now; simTick(); dirty = true; }
    if (needsSave && now - lastSave > 4000) save();

    updateCars(dt);
    const animated = cars.length > 0 && cam.z * TILE >= 10;
    const interval = animated ? 0 : 80;
    if (dirty || now - lastRender >= interval) {
      render(now);
      lastRender = now; dirty = false;
    }
  }

  // ================================================================
  // BOOT
  // ================================================================
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
  resize();
  buildToolbar();
  if (!load()) {
    newGame();
    setTimeout(() => toast('Chào mừng! Chế độ Sandbox đang bật – tiền vô hạn ∞', 'ok'), 400);
  }
  recomputeDerived();
  updateHUD();
  layoutVars();
  showHint(HINTS.hand);
  requestAnimationFrame(loop);

  // expose a tiny debug handle
  window.PixelIsle = { save, get state() { return S; }, stats, buildings };
})();
