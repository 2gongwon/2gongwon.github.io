(() => {
  'use strict';

  /* ───────── 기본 도구 ───────── */
  const $ = (id) => document.getElementById(id);
  const canvas = $('arena');
  const overlay = $('overlay');
  const ctx = overlay.getContext('2d');
  const TAU = Math.PI * 2;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const TEST = new URLSearchParams(location.search).has('test');
  const PLAYER_COLORS = ['#ffc15a', '#8fd0ff'];
  const VER = 8; // 두 기기의 게임 버전이 같아야 함께 할 수 있음

  /* ───────── 한 판의 흐름과 난이도 ───────── */
  const PACE = .8; // 적이 세지는 빠르기
  const DIFF = {
    easy: { name: '초급', text: '적 능력치 낮음 · 부활 무제한', hp: .8, speed: .9, dmg: .8, gap: 1.2, tell: 1.15, revives: 99, boss: .8, elite: 0 },
    normal: { name: '중급', text: '적 능력치 보통 · 부활 3회', hp: 1.15, speed: 1.06, dmg: 1.25, gap: .95, tell: .8, revives: 3, boss: 1.25, elite: .02 },
    hard: { name: '고급', text: '적 능력치 높음 · 정예 출현 증가 · 부활 1회', hp: 1.5, speed: 1.22, dmg: 1.7, gap: .75, tell: .55, revives: 1, boss: 1.7, elite: .07 }
  };
  /* ───────── 맵 ───────── */
  const MAPS = {
    hangang: { name: '한강공원', place: '한강공원을', text: '꽃바람 방향으로 이동 시 속도 증가', camp: '캠프', grow: '텐트 +1', unit: ['텐트', '동'], bosses: ['그루터기 골렘', '고목 벚나무'], top: -245, wild: ['tuft', 'flower', 'stone', 'tree'], foe: 'thief', item: '치킨', got: '치킨', things: '벚꽃 간식', home: '강가', ground: ['#74a262', 'rgba(96,144,82,.5)', 'rgba(146,186,112,.42)'], sky: '#9aa594' },
    jeju: { name: '제주도', place: '제주도를', text: '광장 돌담으로 적 이동 차단 · 남쪽 해안 밀물 발생', camp: '마을', grow: '초가집 +1', unit: ['초가집', '채'], bosses: ['현무암 골렘', '오름 거인'], top: -245, bottom: 2060, wild: ['tuft', 'flower', 'stone', 'tree'], foe: 'bomb', item: '귤 상자', got: '귤 상자', things: '귤', home: '바닷가', ground: ['#86ab58', 'rgba(110,148,70,.5)', 'rgba(170,192,96,.42)'], sky: '#9cc3cf' },
    palace: { name: '경복궁', place: '경복궁을', text: '양쪽 북을 동시에 밟으면 모든 적 기절', camp: '궁 앞', grow: '기와집 +1', unit: ['기와집', '채'], bosses: ['장승', '천년송'], top: -245, wild: ['stone', 'tree'], foe: 'shaman', item: '보따리', got: '보따리', things: '청사초롱', home: '궁 앞', ground: ['#cdb88f', 'rgba(184,160,118,.5)', 'rgba(222,206,166,.45)'], sky: '#b9ad93' },
    busan: { name: '해운대', place: '해운대를', text: '불꽃 낙하 지점의 적에게 큰 피해', camp: '바닷가', grow: '파라솔 +1', unit: ['파라솔', '개'], bosses: ['표류목 골렘', '심해 거인'], top: -245, wild: ['stone', 'tree'], foe: 'crab', item: '씨앗호떡', got: '씨앗호떡', things: '조개', home: '물가', ground: ['#e6cf9c', 'rgba(214,186,132,.5)', 'rgba(244,228,186,.5)'], sky: '#7fb0c4', dark: .3 },
    myeong: { name: '명동 밤거리', place: '명동을', text: '네온 골목 · 경험치를 훔치는 도둑 출현', camp: '노점 거리', grow: '노점 +1', unit: ['노점', '개'], bosses: ['화분 골렘', '네온 거인'], top: -225, wild: ['tree'], foe: 'thief', item: '떡볶이', got: '떡볶이', things: '노점 간식', home: '노점 거리', ground: ['#747983', 'rgba(98,104,116,.5)', 'rgba(136,140,150,.35)'], sky: '#3d4358', dark: .72 },
    snow: { name: '평창', place: '평창을', text: '빙판 위 미끄러짐 · 모닥불 주변 체력 회복', camp: '산장', grow: '통나무집 +1', unit: ['통나무집', '채'], bosses: ['얼음 골렘', '설산 거인'], top: -245, wild: ['stone', 'tree'], foe: 'twin', item: '어묵', got: '어묵', things: '눈꽃', home: '산장', ground: ['#e6eef4', 'rgba(204,220,232,.6)', 'rgba(250,253,255,.7)'], sky: '#bcd0de' },
    forest: { name: '달빛 숲', place: '숲을', text: '마지막 지역 · 최종 보스 출현', camp: '마을', grow: '집 +1', unit: ['집', '채'], bosses: ['그루터기 파수병', '고목의 수호자'], top: -9999, wild: ['tuft', 'flower', 'shroom', 'stone', 'tree'], foe: 'bomb', item: '도시락', got: '도시락', things: '반딧불', home: '마을', ground: ['#6fa05f', 'rgba(88,136,78,.5)', 'rgba(136,176,104,.42)'], sky: '#3c6650', dark: .5 }
  };
  const mapOf = (id) => (Object.hasOwn(MAPS, id) ? id : 'hangang'), here = () => MAPS[S.map], isMap = (id) => S.map === id;
  const TIDE = 12, shore = () => 2090 - 130 * clamp(Math.min(S.windFor, TIDE - S.windFor) / 1.6, 0, 1); // 제주 물가
  const inWater = (o) => (isMap('hangang') ? (o.y < -264 && o.y > -450) || !!(S.land && S.land.river && S.land.river(o.x, o.y) < 0 && !S.land.decks.some((g) => segDist(g, o.x, o.y) < g.w)) : isMap('busan') ? o.y < -268 || (S.land && o.y > 380 && o.x * S.land.flip > seaEdge() + 24 && !S.land.nodes.some((c) => c.isle && dist(c, o) < c.r + 6)) : isMap('jeju') ? o.y > shore() : false);
  const WALLS = [[-215, -95, .5], [215, -95, -.5], [-235, 125, -.45], [235, 125, .45]].map(([x, y, a]) => ({ x, y, a, r: 62 })); // 제주 돌담
  const DRUMS = [{ x: -195, y: 45 }, { x: 195, y: 45 }], FIRE = { x: 0, y: 185, r: 85 }, ICE = [{ x: -250, y: 60, r: 105 }, { x: 255, y: -60, r: 95 }];
  const onIce = (p) => isMap('snow') && (kindAt(p) === 'ice' || ICE.some((c) => Math.hypot(p.x - c.x, (p.y - c.y) * 1.2) < c.r));
  /* ───────── 여행: 지역마다 길 그물이 있고, 퀘스트를 깨면 북쪽 광장의 포털이 열림 ───────── */
  const TRIP = ['hangang', 'myeong', 'palace', 'snow', 'busan', 'jeju', 'forest'], LAST = TRIP.length - 1, GATE = { x: 0, y: -160 }, ROAD = 64, PLAZA = 360;
  const MISSION = 2; // 지역마다 퀘스트 두 개
  const GUARD = [2, 4, LAST]; // 문지기가 있는 지역
  const PATHS = { hangang: '#d9c7a0', myeong: '#a79f98', palace: '#b09c74', snow: '#c3d3df', busan: '#c9a978', jeju: '#d6c193', forest: '#b99f70' };
  const FENCE = { hangang: '#5f9a58', myeong: '#4b5262', palace: '#c2b08e', snow: '#f6fafd', busan: '#8db56f', jeju: '#5b5e63', forest: '#3f7a54' };
  const need = () => MISSION, threat = () => S.leg * 48 + Math.min(120, S.legT) * .5 + Math.max(0, S.legT - 120) * .12;
  const PZ = 99, nodeGap = (c, x, y) => (c.hw ? Math.max(Math.abs(x - c.x) - c.hw, Math.abs(y - c.y) - c.hh) : Math.hypot(x - c.x, y - c.y) - c.r), shut = (o) => (o.door || 0) > (S.doors || 0);
  const RW = 95, riverX = (y) => 130 * Math.sin(y / 260);
  /* 지역마다 길 모양이 완전히 다름. f: 좌우 뒤집기, r: 난수 */
  const PLANS = {
    hangang({ node, link, r, L, P }) { // 강을 따라 길게 이어진 두 강변길과 다리
      const Y = [740, 1130, 1520, 1910], side = [-1, 1].map((s) => Y.map((y) => node(riverX(y) + s * 250, y, 106)));
      for (const k of [0, 1]) for (let i = 0; i < 3; i++) link(side[k][i], side[k][i + 1], { kind: 'bike', via: [.25, .5, .75].map((u) => { const y = Y[i] + (Y[i + 1] - Y[i]) * u; return [riverX(y) + (k ? 250 : -250), y]; }) });
      const rows = [0, 1, 2, 3].sort(() => r() - .5).slice(0, 2); for (const i of rows) link(side[0][i], side[1][i], { kind: 'bridge', w: 46, via: [] });
      let n = 0; for (const i of [0, 1, 2, 3, 4, 5, 6, 7].sort(() => r() - .5)) { if (n++ > 4) break; const k = i % 2, y = Y[i >> 1], c = side[k][i >> 1]; link(c, node(c.x * L.flip + (k ? 1 : -1) * (330 + r() * 60), y + (r() - .5) * 150, 112), { w: 52 }); }
      link(side[0][0], P, { via: [[-250, 470]], end: [-110, 250] }); link(side[1][0], P, { kind: 'bridge', w: 56, via: [[262, 590], [235, 380]], end: [150, 250] });
      L.river = (x, y) => { x *= L.flip; return Math.min(y > 470 ? Math.abs(x - riverX(y)) - RW : 999, x > riverX(470) ? Math.abs(y - 470) - RW : Math.hypot(x - riverX(470), y - 470) - RW); };
      L.view = { x: 250 * L.flip, y: 480 }; return side[Math.floor(r() * 2)][3];
    },
    myeong({ node, link, r, L, P, trim }) { // 바둑판 골목
      const X = [-600, -200, 200, 600], Y = [620, 1050, 1480, 1910], g = Y.map((y) => X.map((x) => node(x, y, 104))); L.X = X; L.Y = Y;
      const e = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { if (i < 3) e.push([g[j][i], g[j][i + 1]]); if (j < 3) e.push([g[j][i], g[j + 1][i]]); }
      for (const [a, b] of trim(e, 7)) link(a, b, { w: 52, via: [] }); const d = Math.floor(r() * 4); link(g[0][d], P, { w: 56, via: [] }); link(g[0][(d + 2) % 4], P, { w: 56, via: [] });
      L.fenceOff = true; L.view = { x: 0, y: -60 }; return g[3][Math.floor(r() * 4)];
    },
    palace({ node, link, r, L, P }) { // 문을 차례로 지나는 일직선
      L.fenceOff = true; L.drums = []; L.walls = []; const start = node(0, 2070, 108), C = [[1710, 0], [1220, 1], [730, 2]]; let prev = start;
      for (const [y, door] of C) {
        const c = node(0, y, 150, { hw: 430, hh: 190, door, court: true }), a = node(-270, y - 50, 112, { door, flat: true }), b = node(270, y - 50, 112, { door, flat: true }); link(a, c, { none: true }); link(b, c, { none: true });
        link(prev, c, { w: 50, door, kind: 'gate', via: [], span: [y + 300, y + 130] }); L.walls.push({ y: y + 245, door }); prev = c; if (door < 2) L.drums.push({ door: door + 1, x: 190, y: y + 60 });
        if (door === 1) { const q = node(-700, y, 108, { door, pond: true }); link(a, q, { w: 40, door, kind: 'bridge', via: [] }); L.pond = q; }
      }
      link(prev, P, { w: 60, door: 2, kind: 'gate', via: [], span: [600, 300] }); L.walls.push({ y: 485, door: 0 }); L.view = { x: 0, y: -250 }; return start;
    },
    snow({ node, link, L, P, trim }) { // 갈라졌다 모이는 슬로프
      const n = [[0, 1930], [-400, 1600], [400, 1600], [-690, 1240], [0, 1250], [690, 1240], [-400, 890], [400, 890], [0, 610]].map(([x, y]) => node(x, y, 108)), E = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [4, 6], [4, 7], [5, 7], [6, 8], [7, 8]].map(([a, b]) => [n[a], n[b]]);
      for (const [a, b] of trim(E, 2)) { const ax = a.x * L.flip, bx = b.x * L.flip, dx = bx - ax, dy = b.y - a.y, d = Math.hypot(dx, dy), k = 46; link(a, b, { kind: 'ice', w: 78, via: [[ax + dx * .28 - dy / d * k, a.y + dy * .28 + dx / d * k], [ax + dx * .72 + dy / d * k, a.y + dy * .72 - dx / d * k]] }); }
      link(n[8], P, { kind: 'ice', w: 84, via: [] }); L.hill = 74; L.view = { x: 690 * L.flip, y: 760 }; return n[0];
    },
    busan({ node, link, L, P }) { // 벽 없는 모래사장과 모래섬
      const beach = node(-220, 1200, 300, { hw: 560, hh: 760, plain: true }), g = [560, 1010, 1460, 1850].map((y) => [-620, -230, 160].map((x) => node(x, y, 112, { flat: true })));
      g.forEach((row, j) => row.forEach((c, i) => { if (i < 2) link(c, row[i + 1], { none: true }); if (j < 3) link(c, g[j + 1][i], { none: true }); })); link(g[0][1], beach, { none: true });
      [[1, 780], [2, 1230], [3, 1680]].forEach(([j, y]) => link(g[j][2], node(690, y, 106, { isle: true }), { kind: 'tide', w: 58, via: [[330, y + 40]] }));
      link(g[0][1], P, { w: 190, via: [[-60, 420]], end: [0, 240] }); L.fenceOff = true; L.beach = beach; L.view = { x: 640 * L.flip, y: 1230 }; return g[3][1];
    },
    jeju({ node, link, r, L, P }) { // 분화구를 도는 고리 길
      const C = L.C = { x: 0, y: 1210 }, R = L.R = 550, ring = Array.from({ length: 8 }, (_, k) => { const a = Math.PI / 2 + k / 8 * TAU; return node(C.x + Math.cos(a) * R, C.y + Math.sin(a) * R, 104); }), cut = [1, 2, 5, 6][Math.floor(r() * 4)];
      ring.forEach((c, k) => { if (k === cut) return; link(c, ring[(k + 1) % 8], { w: 62, via: [1, 2].map((i) => { const a = Math.PI / 2 + (k + i / 3) / 8 * TAU; return [Math.cos(a) * R, C.y + Math.sin(a) * R]; }) }); });
      const lake = node(0, C.y, 190, { crater: true }), odd = [1, 3, 5, 7].sort(() => r() - .5); for (const k of odd.slice(0, 2)) link(ring[k], lake, { w: 54, via: [] }); link(ring[4], P, { w: 66, via: [[40, 480]] });
      L.pads = [{ x: 0, y: C.y - 60, tx: 0, ty: C.y - R + 30 }, { x: 62 * L.flip, y: C.y + R - 30, tx: 0, ty: C.y + 90 }]; L.view = { x: 0, y: C.y }; return ring[0];
    },
    forest({ node, link, L, P }) { // 큰 나무로 말려드는 소용돌이
      const at = (u) => { const a = Math.PI / 2 + u * TAU * 1.45, q = 1180 - 690 * u; return [Math.cos(a) * q, Math.sin(a) * q]; }, N = 10, n = Array.from({ length: N + 1 }, (_, i) => node(...at(i / N), 104));
      for (let i = 0; i < N; i++) link(n[i], n[i + 1], { kind: 'glow', w: 62, via: [.25, .5, .75].map((k) => at((i + k) / N)) }); const e = at(1); link(n[N], P, { kind: 'glow', via: [], end: [e[0] * .55, e[1] * .55] });
      link(n[2], n[9], { w: 44, via: [] }); L.tree = { x: 0, y: -425 }; L.view = { x: 0, y: -420 }; return n[0];
    }
  };
  function makeLand(seed, top, id = S.map) {
    let s = seed | 0; const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const L = { id, flip: r() < .5 ? -1 : 1, nodes: [], links: [], segs: [], fence: [], huts: [], posts: [] }, P = { id: PZ, x: 0, y: 0, r: PLAZA };
    const node = (x, y, rad, o) => { const c = { id: L.nodes.length, x: x * L.flip, y, r: rad, ...o }; L.nodes.push(c); return c; };
    const link = (a, b, o = {}) => {
      const k = L.links.length, pts = [a, ...(o.via || []).map(([x, y]) => ({ x: x * L.flip, y })), b === P ? (o.end ? { x: o.end[0] * L.flip, y: o.end[1] } : { x: a.x * .26, y: 215 }) : b]; if (o.span) { pts[0] = { x: 0, y: o.span[0] }; pts[1] = { x: 0, y: o.span[1] }; }
      if (pts.length === 2) pts.splice(1, 0, { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }); L.links.push({ a: a.id, b: b.id, pts, door: o.door, none: o.none, len: pts.reduce((n, p, i) => (i ? n + dist(p, pts[i - 1]) : 0), 0) + (o.span ? 300 : 0) });
      if (!o.none) for (let i = 1; i < pts.length; i++) L.segs.push({ a: pts[i - 1], b: pts[i], id: k, w: o.w || ROAD, kind: o.kind, door: o.door });
    };
    const trim = (edges, n) => { // 이어진 상태를 지키면서 몇 군데를 막아 갈림길을 만듦
      let keep = [...edges]; const whole = (list) => { const seen = new Set([list[0][0]]); for (let i = 0; i < 20; i++) for (const [a, b] of list) if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); } return seen.size; }, all = whole(edges);
      for (const e of [...edges].sort(() => r() - .5)) { if (!n) break; const less = keep.filter((x) => x !== e); if (whole(less) === all) { keep = less; n--; } } return keep;
    };
    L.start = PLANS[id]({ node, link, r, L, P, trim }); L.nodes.push(P); L.byId = new Map(L.nodes.map((c) => [c.id, c])); const xs = L.nodes.flatMap((c) => [c.x - (c.hw || c.r), c.x + (c.hw || c.r)]), ys = L.nodes.flatMap((c) => [c.y - (c.hh || c.r), c.y + (c.hh || c.r)]); L.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    L.decks = L.segs.filter((g) => g.kind === 'bridge'); const cells = new Set(), gap = (x, y) => gapAt(L, x, y, false, true), no = (x, y) => L.river && L.river(x, y) < 26 && Math.min(...L.decks.map((g) => segDist(g, x, y))) > 90;
    const post = (x, y) => { const key = `${Math.round(x / 27)},${Math.round(y / 27)}`; if (y < top + 70 || cells.has(key) || gap(x, y) < 15 || no(x, y)) return; cells.add(key); L.fence.push({ x, y, k: r() }); };
    if (!L.fenceOff) for (const g of L.segs) { if (g.kind === 'bridge') continue; const dx = g.b.x - g.a.x, dy = g.b.y - g.a.y, d = Math.hypot(dx, dy) || 1, n = Math.ceil(d / 30); for (let i = 0; i <= n; i++) for (const e of [-1, 1]) post(g.a.x + dx * i / n - dy / d * (g.w + 19) * e, g.a.y + dy * i / n + dx / d * (g.w + 19) * e); }
    for (const c of L.nodes) if (!L.fenceOff || c === P) { const n = Math.ceil(TAU * c.r / 30); for (let i = 0; i < n; i++) { const a = i / n * TAU; post(c.x + Math.cos(a) * (c.r + 19), c.y + Math.sin(a) * (c.r + 19)); } }
    for (const c of L.nodes) { if (c === P || c.plain || c.court) continue; L.posts.push({ id: c.id, x: c.x - c.r * .72, y: c.y - c.r * .62 }); if (!L.fenceOff) for (const a of [-1.57, -2.4, -.75]) { const x = c.x + Math.cos(a) * (c.r + 62), y = c.y + Math.sin(a) * (c.r + 62); if (r() < .7 && gap(x, y) > 42 && !(L.river && L.river(x, y) < 40)) { L.huts.push({ x, y, k: c.id }); break; } } }
    return L;
  }
  const segAt = (g, x, y) => { const vx = g.b.x - g.a.x, vy = g.b.y - g.a.y, u = clamp(((x - g.a.x) * vx + (y - g.a.y) * vy) / (vx * vx + vy * vy || 1), 0, 1); return { x: g.a.x + vx * u, y: g.a.y + vy * u }; };
  const segDist = (g, x, y) => { const q = segAt(g, x, y); return Math.hypot(x - q.x, y - q.y); };
  function gapAt(land, x, y, road, all) { // 길 밖으로 나간 거리. 0보다 작으면 길 위
    if (!land) return Math.hypot(x, y) - 330; let best = Infinity;
    for (const c of land.nodes) { if ((road && c.id === PZ) || (!all && shut(c))) continue; const d = nodeGap(c, x, y); if (d < best) best = d; }
    for (const g of land.segs) { if (!all && shut(g)) continue; const d = segDist(g, x, y) - g.w; if (d < best) best = d; }
    return best;
  }
  const calm = (p) => !!S.quest && ['heavy', 'beat', 'pass', 'eyes', 'decoy', 'race'].includes(S.quest.type) && Math.hypot(p.x - S.quest.x, p.y - S.quest.y) < 260; // 협동 퀘스트 자리에서는 눈길이 미끄럽지 않음
  function kindAt(p) { // 밟고 있는 길의 종류
    const L = S.land; if (!L) return ''; for (const g of L.segs) if (g.kind && segDist(g, p.x, p.y) < g.w) return (g.kind === 'ice' && calm(p)) || L.nodes.some((c) => !c.plain && nodeGap(c, p.x, p.y) < -20) ? '' : g.kind; return '';
  }
  function rise(x, y) { // 길 밖 언덕의 높이
    const L = S.land; if (!L || y < 380) return 0; if (L.hill) return clamp((gapAt(L, x, y, false, true) - 24) * .42, 0, L.hill);
    if (L.C) { const d = Math.hypot(x - L.C.x, y - L.C.y); if (d > L.R - 60 || d < 195) return 0; return Math.min(Math.max(0, gapAt(L, x, y, false, true) - 14) * .6, 78 * Math.sin((d - 195) / (L.R - 255) * Math.PI)); } return 0;
  }
  function stay(p) { // 길 밖으로는 못 나감
    if (S.land) {
      let best = Infinity, cx = 0, cy = 0, rad = 0;
      for (const c of S.land.nodes) { if (shut(c)) continue; const d = nodeGap(c, p.x, p.y); if (d < best) { best = d; if (c.hw) { cx = clamp(p.x, c.x - c.hw, c.x + c.hw); cy = clamp(p.y, c.y - c.hh, c.y + c.hh); rad = 0; } else { cx = c.x; cy = c.y; rad = c.r; } } }
      for (const g of S.land.segs) { if (shut(g)) continue; const q = segAt(g, p.x, p.y), d = Math.hypot(p.x - q.x, p.y - q.y) - g.w; if (d < best) { best = d; cx = q.x; cy = q.y; rad = g.w; } }
      if (best > 0) { const d = Math.hypot(p.x - cx, p.y - cy) || 1; p.x = cx + (p.x - cx) / d * rad; p.y = cy + (p.y - cy) / d * rad; }
    }
    p.y = Math.max(here().top, p.y); return p;
  }
  function route(a, b) { // 길을 따라가는 가장 짧은 경로. b가 없으면 거리표
    const L = S.land, D = new Map([[a.id, 0]]), from = new Map(), left = new Set(L.nodes.map((c) => c.id));
    for (;;) { let n = null, bd = Infinity; for (const i of left) if (D.has(i) && D.get(i) < bd) { bd = D.get(i); n = i; } if (n === null) break; left.delete(n); for (const l of L.links) { if (shut(l) || (l.a !== n && l.b !== n)) continue; const m = l.a === n ? l.b : l.a, c = L.byId.get(m); if (shut(c)) continue; if (bd + l.len < (D.get(m) ?? Infinity)) { D.set(m, bd + l.len); from.set(m, [n, l]); } } }
    if (!b) return D; const pts = [], nodes = [b]; let n = b.id; while (n !== a.id && from.has(n)) { const [m, l] = from.get(n); pts.unshift(...(l.a === m ? l.pts : [...l.pts].reverse())); nodes.unshift(L.byId.get(m)); n = m; } return { len: D.get(b.id) ?? Infinity, pts, nodes };
  }
  const diffOf = (id) => (Object.hasOwn(DIFF, id) ? id : 'normal');

  /* ───────── 강아지 동료 4종 ───────── */
  const buddies = [
    { id: 'pome', name: '포메', kind: '포메라니안', trait: '바람 공격 · 적 밀쳐냄', color: '#eb9a48', dark: '#d5813a', light: '#fff0d2', glow: '#ffc066',
      hp: 115, speed: 196, damage: 17, cadence: 1.05, range: 138, first: '왈왈', last: '합창', joint: '모든 경험치 흡수' },
    { id: 'malti', name: '말티푸', kind: '흰 말티푸', trait: '비눗방울 공격 · 적 속박', color: '#fbf5ea', dark: '#eadcc4', light: '#d9fbff', glow: '#a8f0fb',
      hp: 100, speed: 208, damage: 14, cadence: .33, range: 450, first: '몽실', last: '거품', joint: '파티 체력 회복' },
    { id: 'poodle', name: '푸들', kind: '갈색 푸들', trait: '화염 공격 · 지속 피해', color: '#8d5636', dark: '#6d3f26', light: '#fff1d4', glow: '#f0b27a',
      hp: 130, speed: 190, damage: 17, cadence: .74, range: 330, first: '곱슬', last: '간식파티', joint: '적 2초 기절' },
    { id: 'husky', name: '허스키', kind: '시베리안 허스키', trait: '얼음 공격 · 적 미끄러짐', color: '#66717f', dark: '#4a5462', light: '#eef8ff', glow: '#bfe4ff',
      hp: 110, speed: 200, damage: 27, cadence: .92, range: 430, first: '눈보라', last: '썰매', joint: '광역 피해' }
  ];
  const buddyOf = (id) => buddies.find((b) => b.id === id) || buddies[0];

  /* ───────── 저장 ───────── */
  const KEY = 'little-keepers-duo-v1';
  const blank = { names: ['', ''], picks: ['pome', 'malti'], mode: 'online', level: 'normal', trip: null, go: false, far: 0, bests: {}, clears: {}, sound: true, plays: 0, wins: 0, stamps: {}, best: 0, revives: 0, joints: 0, log: [] };
  let save = { ...blank };
  try { // 예전 주소에서 넘어온 저장 기록. 이 주소에 기록이 없을 때만 받음
    if (location.hash.startsWith('#s=')) { const moved = JSON.parse(decodeURIComponent(location.hash.slice(3))); if (moved && typeof moved === 'object' && !Array.isArray(moved) && !localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify(moved)); history.replaceState(null, '', location.pathname + location.search); }
  } catch (_) { /* 새 기록으로 시작 */ }
  try { save = { ...blank, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (_) { /* 저장이 막힌 브라우저 */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) { /* 저장 없이 진행 */ } };
  const nameOf = (i) => ((S.online && S.names ? S.names[i] : save.names[i]) || '').trim() || (S.online ? (i === ME() ? '나' : '파트너') : i ? '2P' : '1P');

  /* ───────── 상태 ───────── */
  const S = {
    mode: 'menu', duo: true, players: [], foes: [], shots: [], gems: [], bits: [], rings: [], notes: [],
    time: 0, kills: 0, level: 1, xp: 0, nextXp: 6, boss: null, bossStage: 0,
    gauge: 0, bond: 1, reviveBoost: 1, near: false, nearFor: 0, spawn: 0, shake: 0, toast: 0, last: 0, lock: 0,
    cam: { x: 0, y: 0, z: 1 }, stats: null, offer: null, queue: [], moves: ['cross'], swings: [], pair: null, taught: false, votes: [null, null], cursors: [0, 0],
    online: false, names: null, remote: { x: 0, y: 0 }, ev: [], round: 0, run: 0, uid: 0, raf: 0,
    forest: null, freeze: 0, lures: [], shot: null, want: null, ropeWait: 0,
    diff: 'normal', D: DIFF.normal, zones: [], later: [], slowmo: 0, revives: 0, warned: 0,
    map: 'hangang', leg: 0, seed: 1, land: null, seen: new Set(), legT: 0, done: 0, doors: 0, again: null, gate: 0, inGate: 0, warp: 0, saved: false, quest: null, questWait: 0, windFor: 0, windA: 0, windWait: 0, px: 0, py: 0
  };
  const N = { role: null, peer: null, conn: null, mate: null, code: '', ready: false, invite: '', error: '', token: '' };
  const ME = () => (N.role === 'guest' ? 1 : 0);
  let W = 0, H = 0, activeSlot = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, R.dpr || 2);
    W = window.innerWidth; H = window.innerHeight;
    if (R.gl) { R.gl.setPixelRatio(dpr); R.gl.setSize(W, H, false); R.cam.aspect = W / H; R.cam.updateProjectionMatrix(); }
    overlay.width = Math.round(W * dpr); overlay.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (S.mode !== 'playing') render();
  }

  /* ───────── 소리 ───────── */
  let audio = null; const soundAt = {};
  function soundOn() { // 휴대폰은 화면을 누른 순간에만 소리를 켤 수 있음
    const Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return null;
    if (!audio) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) { /* 없는 기기 */ }
      audio = new Ctor(); const g = audio.createGain(), c = audio.createDynamicsCompressor(); g.gain.value = 3.2; g.connect(c); c.connect(audio.destination); soundOn.to = g;
    }
    if (audio.state !== 'running') { const p = audio.resume(); if (p) p.catch(() => {}); }
    return audio;
  }
  for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(k, () => { if (save.sound && (!TEST || window.__air) && (!audio || audio.state !== 'running')) try { soundOn(); } catch (_) { /* 소리는 없어도 진행 */ } }, { capture: true, passive: true });
  function beep(kind) {
    if (kind === 'joint' || kind === 'boss' || kind === 'down' || kind === 'up' || kind === 'gem' || kind === 'hit') emit(['s', kind]);
    if (!save.sound || TEST) return;
    const table = { hit: [155, .08, 'triangle', .03], gem: [620, .07, 'sine', .014], level: [660, .2, 'sine', .04], pick: [520, .08, 'sine', .03],
      down: [220, .5, 'triangle', .05], up: [480, .35, 'sine', .05], joint: [330, .7, 'triangle', .06], win: [780, .8, 'triangle', .05], boss: [90, .7, 'sawtooth', .03] };
    const now = performance.now();
    if (now - (soundAt[kind] || 0) < 60) return;
    soundAt[kind] = now;
    try {
      if (!soundOn()) return;
      const [f, d, type, vol] = table[kind];
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.type = type; o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * (kind === 'down' || kind === 'boss' ? .5 : kind === 'hit' ? .8 : 1.5), t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(soundOn.to); o.start(t); o.stop(t + d);
    } catch (_) { /* 소리는 없어도 진행 */ }
  }

  /* 배경 음악: 저작권이 끝난 곡과 민요를 파일 없이 바로 연주. 표기는 음높이:박 (r은 쉼, *n은 반복) */
  const TUNES = (() => {
    const q = (s, d) => s.split(' ').map((n) => `${n}:${d}`).join(' '), rep = (s, n) => Array(n).fill(s).join(' ');
    const trio = (s, n = 1) => rep(q(s, 1 / 3), n), waltz = (s) => s.split(' ').map((c) => { const [a, b] = { D: ['D3', 'F#3'], A: ['A2', 'E3'], G: ['G2', 'D3'], E: ['E3', 'G3'] }[c]; return `${a}:1 ${b}:1 ${b}:1`; }).join(' ');
    const danube = (a, b, c, d, hi, lo, next) => `${a}:1 ${b}:1 ${c}:1 ${d}:2 ${hi}:1 ${hi}:1 r:1 ${lo}:1 ${lo}:1 r:1 ${next}:1`;
    const turk = 'B4:.25 A4:.25 G#4:.25 A4:.25 C5:.5 r:.5 D5:.25 C5:.25 B4:.25 C5:.25 E5:.5 r:.5 F5:.25 E5:.25 D#5:.25 E5:.25 B5:.25 A5:.25 G#5:.25 A5:.25 B5:.25 A5:.25 G#5:.25 A5:.25', am = rep('A2:.5 C4:.5 C4:.5 C4:.5', 3);
    const plum = (o) => `G${o}:.25 E${o}:.25 G${o}:.5 F#${o}:.5 D#${o}:.5 E${o}:.5 D${o}:.25 D${o}:.25 D${o}:.5 C#${o}:.25 C#${o}:.25 C#${o}:.5 C${o}:.25 C${o}:.25 C${o}:.5 B${o - 1}:.25 E${o}:.25 C${o}:.25 E${o}:.25 B${o - 1}:1`, vamp = 'E3:.5 B3:.5 E3:.5 B3:.5';
    const dawn = (o) => `${q(`B${o} G#${o} F#${o} E${o} F#${o} G#${o} B${o} G#${o} F#${o} E${o}`, .5)} ${q(`F#${o} G#${o} F#${o} G#${o}`, .25)} ${q(`B${o} G#${o} B${o} C#${o + 1} G#${o} C#${o + 1} B${o} G#${o} F#${o}`, .5)} E${o}:1.5`;
    const king = (a, b, c, d, e) => `${q(`${a} ${b} ${c} ${d} ${e} ${c}`, .5)} ${e}:1`;
    const spring = 'G#5:.5 G#5:.5 G#5:.5 F#5:.25 E5:.25 B5:1.5 B5:.25 A5:.25', spring2 = 'B5:.5 A5:.25 G#5:.25 A5:.5 B5:.5 C#6:.5 B5:1 E5:.5';
    return { // [빠르기, 소리 길이, 가락, 받침 ...]
      menu: [58, 1.5, // 파헬벨, 캐논
        `${q('F#5 E5 D5 C#5 B4 A4 B4 C#5', 2)} ${q('D5 C#5 B4 A4 G4 F#4 G4 E4', 2)} A5:.5 F#5:.25 G5:.25 A5:.5 F#5:.25 G5:.25 ${q('A5 A4 B4 C#5 D5 E5 F#5 G5', .25)} F#5:.5 D5:.25 E5:.25 F#5:.5 F#4:.25 G4:.25 ${q('A4 B4 A4 G4 A4 F#4 G4 A4', .25)} G4:.5 B4:.25 A4:.25 G4:.5 F#4:.25 E4:.25 ${q('F#4 E4 D4 E4 F#4 G4 A4 B4', .25)} G4:.5 B4:.25 A4:.25 B4:.5 C#5:.25 D5:.25 ${q('A4 B4 C#5 D5 E5 F#5 G5 A5', .25)}`,
        rep(q('D3 A3 D4 F#3 A2 E3 A3 C#4 B2 F#3 B3 D4 F#2 C#3 F#3 A3 G2 D3 G3 B3 D3 F#3 A3 D4 G2 D3 G3 B3 A2 E3 A3 C#4', .5), 3)],
      hangang: [92, .8, // 비발디, 사계 중 봄
        `r:3.5 E5:.5 ${spring} ${spring} G#5:.5 A5:.25 B5:.25 A5:.5 G#5:.5 F#5:.5 D#5:.5 B4:.5 E5:.5 ${spring2} ${spring2} C#6:.5 B5:.5 A5:.5 G#5:.5 F#5:.5 F#5:.5 E5:1`,
        `r:4 ${rep('E3:1 B3:1 G#3:1 B3:1', 2)} E3:1 A3:1 B2:1 B3:1 ${rep('E3:1 B3:1 A3:1 G#3:1', 2)} A2:1 E3:1 B2:1 E3:1`],
      myeong: [112, .7, // 모차르트, 터키 행진곡
        `${turk} C6:1 A5:.5 C6:.5 ${q('B5 A5 G5 A5 B5 A5 G5 A5 B5 A5 G5 F#5', .5)} E5:1 ${rep('E5:.5 F5:.5 G5:.5 G5:.5 A5:.25 G5:.25 F5:.25 E5:.25 D5:1', 2)} ${rep('C5:.5 D5:.5 E5:.5 E5:.5 F5:.25 E5:.25 D5:.25 C5:.25 B4:1', 2)} ${turk} C6:1 A5:.5 B5:.5 ${q('C6 B5 A5 G#5 A5 E5 F5 D5', .5)} C5:1 B4:1 A4:1`,
        `r:1 ${am} ${q('A2 C4 A2 C4', .5)} ${q('E3 B3 E3 B3 E3 B3 E3 B3 B2 B3 B2 B3', .5)} E3:1 r:1 ${rep(q('C3 G3 E3 G3 G2 D3 B2 D3', .5), 2)} ${q('A2 E3 C3 E3 E3 G#3 E3 G#3 A2 E3 C3 E3', .5)} E3:1 r:1 ${am} ${q('F2 A3 F2 A3 E3 B3 E3 B3 A2 C4 D3 F3', .5)} E3:1 E2:1 A2:1`],
      palace: [84, 1.7, // 아리랑
        'D4:1.5 E4:.5 D4:.5 E4:.5 G4:1.5 A4:.5 G4:.5 A4:.5 B4:1 A4:.5 B4:.5 G4:.5 E4:.5 D4:1.5 E4:.5 D4:.5 E4:.5 G4:1.5 A4:.5 G4:.5 A4:.5 B4:.5 A4:.5 G4:.5 E4:.5 D4:.5 E4:.5 G4:1.5 A4:.5 G4:1 G4:3 D5:2 D5:1 D5:1 B4:1 A4:1 B4:1 A4:.5 B4:.5 G4:.5 E4:.5 D4:1.5 E4:.5 D4:.5 E4:.5 G4:1.5 A4:.5 G4:.5 A4:.5 B4:.5 A4:.5 G4:.5 E4:.5 D4:.5 E4:.5 G4:1.5 A4:.5 G4:1 G4:3',
        rep('G2:1 D3:1 G3:1 G2:1 D3:1 G3:1 E3:1 B3:2 G2:1 D3:1 G3:1 G2:1 D3:1 G3:1 E3:1 B3:2 D3:1 A3:2 G2:1 D3:1 G3:1', 2)],
      snow: [76, .8, // 차이콥스키, 사탕 요정의 춤
        `r:3.5 ${plum(6)} r:4.5 ${plum(5)} r:1`, rep(`${vamp} ${vamp} ${vamp} ${q('G3 D4 F#3 A#3 A3 C4 E3 B3 B2 B3 E3 B3', .5)}`, 2)],
      busan: [156, 1.1, // 요한 슈트라우스 2세, 아름답고 푸른 도나우
        `r:2 D4:1 ${danube('D4', 'F#4', 'A4', 'A4', 'A5', 'F#5', 'D4')} ${danube('D4', 'F#4', 'A4', 'A4', 'A5', 'G5', 'C#4')} ${danube('C#4', 'E4', 'B4', 'B4', 'B5', 'G5', 'C#4')} ${danube('C#4', 'E4', 'B4', 'B4', 'B5', 'F#5', 'D4')} ${danube('D4', 'F#4', 'A4', 'D5', 'D6', 'A5', 'D4')} ${danube('D4', 'F#4', 'A4', 'D5', 'D6', 'B5', 'E4')} E4:1 G4:1 B4:1 B4:4 G#4:1 A4:1 F#5:4 D5:1 F#4:1 F#4:2 E4:1 B4:2 A4:1 D4:3`,
        `r:3 ${waltz('D D D D D D A A A A A A A A A D D D D D D D G G G G G D D A A D')}`],
      jeju: [66, 1.4, `${dawn(5)} ${dawn(4)}`, rep('E3:1.5 B3:1.5 E3:1.5 B3:1.5 C#3:1.5 G#3:1.5 E3:1.5 B2:1.5', 2)], // 그리그, 아침의 기분
      forest: [54, 1.6, // 베토벤, 월광 소나타
        'r:19 G#4:.75 G#4:.25 G#4:3 G#4:.75 G#4:.25 G#4:2 A4:2 G#4:2 F#4:1 B4:1 E4:4',
        `${trio('G#3 C#4 E4', 8)} ${trio('A3 C#4 E4', 2)} ${trio('A3 D4 F#4', 2)} ${trio('G#3 C4 F#4 G#3 C#4 E4 G#3 C#4 D#4 F#3 C4 D#4')} ${trio('E3 G#3 C#4')} ${trio('G#3 C#4 E4', 3)} ${trio('G#3 D#4 F#4', 4)} ${trio('G#3 C#4 E4', 2)} ${trio('A3 C#4 F#4', 2)} ${trio('G#3 B3 E4', 2)} ${trio('A3 B3 D#4', 2)} ${trio('G#3 B3 E4', 4)}`,
        'C#3:4 B2:4 A2:2 F#2:2 G#2:4 C#3:4 C3:4 C#3:2 F#2:2 B2:4 E3:4'],
      boss: [138, .6, // 그리그, 산왕의 궁전에서
        `${rep(`${king('B3', 'C#4', 'D4', 'E4', 'F#4')} F4:.5 C#4:.5 F4:1 E4:.5 C4:.5 E4:1 ${q('B3 C#4 D4 E4 F#4 D4 F#4 B4', .5)} A4:.5 F#4:.5 D4:.5 F#4:.5 A4:2`, 2)} ${rep(`${king('F#4', 'G#4', 'A#4', 'B4', 'C#5')} D5:.5 A#4:.5 D5:1 C#5:.5 A#4:.5 C#5:1 ${king('F#4', 'G#4', 'A#4', 'B4', 'C#5')} D5:.5 A#4:.5 D5:1 C#5:2`, 2)}`,
        `${rep('B2:1 F#3:1', 16)} ${rep('F#2:1 C#3:1', 16)}`]
    };
  })();
  const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const score = (id) => { // 글로 적은 곡을 [시작 박, 높이, 길이, 가락인지] 목록으로
    const t = TUNES[id]; if (t.list) return t; const list = []; t.ends = [];
    t.slice(2).forEach((line, k) => { let at = 0; for (const w of line.split(' ')) { const [n, d] = w.split(':'), len = +d; if (n !== 'r') { const oct = +n[n.length - 1], semi = PITCH[n[0]] + (n[1] === '#' ? 1 : 0) + (oct - 4) * 12 - 9; list.push([at, 440 * 2 ** (semi / 12), len, k === 0]); } at += len; } t.ends.push(Math.round(at * 1000) / 1000); });
    t.list = list.sort((a, b) => a[0] - b[0]); t.len = Math.round(Math.max(...t.ends)); return t;
  };
  let air = null; const airAt = {};
  function airStop() { if (!air) return; const a = air; air = null; const t = audio.currentTime; airAt[a.id] = Math.max(0, (t - a.start) / a.beat); a.out.gain.cancelScheduledValues(t); a.out.gain.setTargetAtTime(0, t, .2); setTimeout(() => a.out.disconnect(), 1500); }
  function pluck(out, t, f, d, lead) { // 오르골과 피아노 사이 소리
    const g = audio.createGain(), vol = lead ? .034 : .017; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(vol * .35, t + d * .5); g.gain.exponentialRampToValueAtTime(.0001, t + d); g.connect(out);
    for (const [k, type, v] of [[1, 'triangle', 1], [2, 'sine', lead ? .28 : .5]]) { const o = audio.createOscillator(), h = audio.createGain(); o.type = type; o.frequency.value = f * k; h.gain.value = v; o.connect(h); h.connect(g); o.start(t); o.stop(t + d + .02); }
  }
  function airTick() {
    try {
      const on = save.sound && (!TEST || window.__air) && !document.hidden, m = S.mode;
      const id = !on || m === 'paused' ? '' : m === 'menu' || m === 'ended' || !S.players.length ? 'menu' : S.boss && S.boss.final ? 'boss' : S.map;
      if (air && air.id !== id) airStop();
      if (!id || !audio || audio.state !== 'running') return;
      const s = score(id), now = audio.currentTime;
      if (!air) { const beat = 60 / s[0], from = Math.floor((airAt[id] || 0) % s.len), out = audio.createGain(); out.gain.value = 1; out.connect(soundOn.to); air = { id, out, beat, start: now + .15 - from * beat, loop: 0, i: s.list.findIndex((n) => n[0] >= from) }; if (air.i < 0) { air.i = 0; air.loop = 1; } }
      for (let guard = 0; guard < 200; guard++) { // 1.6초 앞까지 미리 적어 둠
        if (air.i >= s.list.length) { air.i = 0; air.loop++; }
        const [at, f, d, lead] = s.list[air.i], t = air.start + (at + air.loop * s.len) * air.beat; if (t > now + 1.6) break;
        air.i++; if (t > now - .05) pluck(air.out, Math.max(t, now), f, Math.max(.28, d * air.beat * s[1]), lead);
      }
    } catch (_) { /* 소리는 없어도 진행 */ }
  }
  setInterval(airTick, 400);

  /* ───────── 입력: 키보드(한글 입력 상태에서도 동작) · 패드 · 터치 ───────── */
  const keys = new Set();
  const sticks = [null, null];
  const padPrev = {};
  const MOVE = [
    { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS' },
    { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown' }
  ];
  const SKILL_KEYS = [['Space', 'KeyQ', 'KeyE', 'KeyR'], ['Enter', 'Comma', 'Period', 'Slash']], KEY_NAMES = [['Space', 'Q', 'E', 'R'], ['Enter', ',', '.', '/']]; // 구르기, 기술 1, 기술 2, 필살기
  function pads() {
    if (!navigator.getGamepads) return [];
    return [...navigator.getGamepads()].filter(Boolean);
  }
  function padFor(i) {
    const list = pads(); if (!list.length) return null;
    if (S.online) return i === ME() ? list[0] : null;
    if (!S.duo) return i === 0 ? list[0] : null;
    return list.length > 1 ? list[i] || null : (i === 1 ? list[0] : null);
  }
  function moveOf(i) {
    if (S.players[i].auto) return S.players[i].auto(S.players[i]);
    if (S.online && i !== ME()) return S.remote;
    let x = 0, y = 0;
    for (const m of (S.duo && !S.online ? [MOVE[i]] : MOVE)) {
      if (keys.has(m.l)) x -= 1; if (keys.has(m.r)) x += 1; if (keys.has(m.u)) y -= 1; if (keys.has(m.d)) y += 1;
    }
    const st = sticks[S.online ? 0 : i]; if (st) { x += st.dx; y += st.dy; }
    const pad = padFor(i);
    if (pad) {
      if (Math.hypot(pad.axes[0] || 0, pad.axes[1] || 0) > .22) { x += pad.axes[0]; y += pad.axes[1]; }
      const b = pad.buttons; if (b[14]?.pressed) x -= 1; if (b[15]?.pressed) x += 1; if (b[12]?.pressed) y -= 1; if (b[13]?.pressed) y += 1;
    }
    const len = Math.hypot(x, y); return len > 1 ? { x: x / len, y: y / len } : { x, y };
  }
  function pollPads() {
    pads().forEach((pad, order) => {
      const i = S.online ? ME() : S.duo && pads().length === 1 ? 1 : Math.min(order, 1);
      const ax = pad.axes[0] || 0;
      const now = { l: pad.buttons[14]?.pressed || ax < -.6, r: pad.buttons[15]?.pressed || ax > .6, a: pad.buttons[0]?.pressed, b: pad.buttons[1]?.pressed, x: pad.buttons[2]?.pressed, y: pad.buttons[3]?.pressed, s: pad.buttons[9]?.pressed };
      const was = padPrev[pad.index] || {};
      if (S.mode === 'levelup') { if (now.l && !was.l) moveCursor(i, -1); if (now.r && !was.r) moveCursor(i, 1); if (now.a && !was.a) vote(i, S.cursors[i]); }
      else if (S.mode === 'playing') ['a', 'x', 'y', 'b'].forEach((k, s) => { if (now[k] && !was[k]) useSkill(i, s); });
      if (now.s && !was.s) togglePause();
      padPrev[pad.index] = now;
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code.startsWith('Arrow') || (e.code === 'Space' && S.mode !== 'menu')) e.preventDefault();
    if (e.code === 'Escape') { togglePause(); return; }
    if (S.mode === 'levelup' && !e.repeat) {
      const first = S.online ? ME() : 0, second = S.online ? ME() : S.duo ? 1 : 0;
      if (e.code === 'KeyA') moveCursor(first, -1); else if (e.code === 'KeyD') moveCursor(first, 1);
      else if (e.code === 'KeyW' || e.code === 'Space') { e.preventDefault(); vote(first, S.cursors[first]); }
      else if (e.code === 'ArrowLeft') moveCursor(second, -1); else if (e.code === 'ArrowRight') moveCursor(second, 1);
      else if (e.code === 'ArrowUp' || e.code === 'Enter') { e.preventDefault(); vote(second, S.cursors[second]); }
      else if (!S.duo && /^Digit[1-3]$/.test(e.code)) vote(0, Number(e.code.slice(5)) - 1);
    }
    if (S.mode === 'playing') {
      const a = SKILL_KEYS[0].indexOf(e.code), b = SKILL_KEYS[1].indexOf(e.code);
      if (a >= 0 || b >= 0) { e.preventDefault(); if (!e.repeat) useSkill(S.online ? ME() : b >= 0 && S.duo ? 1 : 0, a >= 0 ? a : b); }
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); if (S.mode === 'playing' && !TEST && !S.online) togglePause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'playing' && !TEST) togglePause(); else if (!document.hidden) stayAwake(); });

  canvas.addEventListener('pointerdown', (e) => {
    if (S.mode !== 'playing' || e.pointerType === 'mouse') return;
    const i = S.duo && !S.online && e.clientX > W / 2 ? 1 : 0;
    if (sticks[i]) return;
    canvas.setPointerCapture(e.pointerId);
    sticks[i] = { id: e.pointerId, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0 };
  });
  canvas.addEventListener('pointermove', (e) => {
    const st = sticks.find((s) => s && s.id === e.pointerId); if (!st) return;
    const dx = e.clientX - st.ox, dy = e.clientY - st.oy, len = Math.hypot(dx, dy) || 1, n = Math.min(len, 46) / 46;
    st.dx = dx / len * n; st.dy = dy / len * n;
  });
  for (const type of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(type, (e) => { for (let i = 0; i < 2; i++) if (sticks[i]?.id === e.pointerId) sticks[i] = null; });
  }

  /* ───────── 3D 도구 ───────── */
  const T3 = window.THREE;
  const GEO = T3 ? { ball: new T3.SphereGeometry(1, 18, 13), tiny: new T3.SphereGeometry(1, 8, 6), cone: new T3.ConeGeometry(1, 1, 12), tube: new T3.CylinderGeometry(1, 1, 1, 9), gem: new T3.OctahedronGeometry(1), mid: new T3.SphereGeometry(1, 12, 8), low: new T3.SphereGeometry(1, 6, 4), leaf: new T3.SphereGeometry(1, 7, 5) } : null;
  let lean = false; // 배경을 만들 때만 켬: 작은 공 모양을 면이 적은 것으로 바꿔 휴대폰 부담을 줄임
  const v3 = (x, y, z) => new T3.Vector3(x, y, z);
  // 여러 덩어리를 색이 칠해진 하나의 모양으로 합침 (휴대폰에서 가볍게)
  function fuse(parts) {
    const pos = [], nor = [], col = [], c = new T3.Color(), m = new T3.Matrix4();
    for (const [full, color, at, size, rot] of parts) {
      const geo = lean && full === GEO.tiny ? GEO.low : lean && full === GEO.ball && Math.max(...size) < 45 ? GEO.mid : full;
      const q = rot && rot.isQuaternion ? rot : new T3.Quaternion().setFromEuler(new T3.Euler(...(rot || [0, 0, 0])));
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(m.compose(v3(...at), q, v3(...size))); c.set(color);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
    }
    const out = new T3.BufferGeometry();
    out.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new T3.Float32BufferAttribute(col, 3));
    return out;
  }
  const ball = (color, at, size, rot) => [GEO.ball, color, at, size, rot];
  const dot = (color, at, size) => [GEO.tiny, color, at, size];
  function stick(color, a, b, r) {
    const p = v3(...a), q = v3(...b), d = q.clone().sub(p), n = d.length();
    return [GEO.tube, color, p.add(q).multiplyScalar(.5).toArray(), [r, n, r], new T3.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize())];
  }
  const both = (fn) => [fn(-1), fn(1)].flat();
  const eyes = (y, z, gap, r = 2.3) => both((s) => [dot('#22302c', [s * gap, y, z], [r, r * 1.25, r * .7]), dot('#ffffff', [s * gap + r * .35, y + r * .5, z + r * .6], [r * .34, r * .34, r * .3]), dot('#ee8f7c', [s * (gap + 4), y - 4, z - .8], [2.3, 1.4, 1])]);
  const clay = () => new T3.MeshStandardMaterial({ vertexColors: true, roughness: .72 });

  /* ───────── 3D 강아지 동료 (발은 0, 얼굴은 +z) ───────── */
  const FINE = T3 ? new T3.SphereGeometry(1, 26, 18) : null;
  const smooth = (color, at, size, rot) => [FINE, color, at, size, rot];
  // 둥근 덩어리 겉에 털 뭉치를 고르게 붙임. droop: 아래로 눕는 정도, long: 길쭉한 정도
  function fluff(colors, c, s, n, r, o = {}) {
    const out = [], { droop = 0, long = 1, skip } = o;
    for (let i = 0; i < n; i++) {
      const y = 1 - (i + .5) / n * 2, a = i * 2.39996, w = Math.sqrt(1 - y * y), d = v3(Math.cos(a) * w, y, Math.sin(a) * w), p = [c[0] + d.x * s[0], c[1] + d.y * s[1], c[2] + d.z * s[2]];
      if (skip && skip(d, p)) continue;
      const k = r * (.86 + ((i * 37) % 11) / 34), dir = d.clone().add(v3(0, -droop, -droop * .3)).normalize();
      out.push([GEO.tiny2, colors[i % colors.length], p, [k, k * long, k], new T3.Quaternion().setFromUnitVectors(v3(0, 1, 0), dir)]);
    }
    return out;
  }
  if (T3) GEO.tiny2 = new T3.SphereGeometry(1, 8, 6);
  function dogParts(b) {
    const { id, color: C, dark: D, light: L } = b, body = [], tail = [], ear = [];
    const face = (y, z, gap, r, iris) => { for (const s of [-1, 1]) { body.push(ball(iris ? '#1d2126' : '#2a2022', [s * gap, y, z], [r, r * 1.14, r * .62])); if (iris) body.push(ball(iris, [s * gap, y, z + r * .22], [r * .8, r * .92, r * .52]), ball('#15181c', [s * gap, y, z + r * .5], [r * .56, r * .66, r * .3])); body.push(dot('#ffffff', [s * gap + r * .34, y + r * .5, z + r * .66], [r * .32, r * .32, r * .24])); } };
    const muzzle = (y, z, w, h, d, color, open) => { body.push(smooth(color, [0, y, z], [w, h, d]), ball('#2a2022', [0, y + h * .55, z + d * .9], [w * .36, h * .32, d * .24])); if (open) body.push(ball('#e8737a', [0, y - h * .8, z + d * .5], [w * .36, h * .62, d * .32], [.35, 0, 0])); else body.push(...both((s) => [stick('#4a3430', [0, y - h * .1, z + d * .98], [s * w * .38, y - h * .42, z + d * .78], .32)])); };
    let legs, shoulder;
    if (id === 'pome') { // 포메라니안: 동그란 털 뭉치, 작은 귀, 등에 얹힌 꼬리
      const M = ['#f0a24f', '#ea9440', '#f4b061'], W = ['#fbdca8', '#fff0d2', '#f8cf92'];
      body.push(smooth(C, [0, 14, -4], [12, 10.5, 13]), ...fluff(M, [0, 14, -4], [11.6, 10, 12.6], 170, 2.2, { droop: 1, long: 2.1 }));
      body.push(...fluff(W, [0, 16, 5], [11, 10, 7], 130, 2.1, { droop: 1, long: 2.1, skip: (d) => d.z < -.1 }));
      body.push(smooth(C, [0, 27, 8], [10.6, 9.6, 9.6]), ...fluff(M, [0, 26.5, 6], [10.6, 9, 8.4], 170, 1.9, { droop: .5, long: 1.9, skip: (d) => d.z > .4 }), ...both((s) => fluff(W, [s * 7.4, 23, 10], [3.4, 4, 3.6], 34, 1.4, { droop: .8, long: 1.9, skip: (d) => d.z < -.5 })));
      ear.push([GEO.cone, D, [6.6, 37.6, 7], [4, 9.4, 2.8], [0, .2, -.3]], [GEO.cone, '#f7b9a0', [6.6, 37.4, 8.7], [2.4, 6.6, 1.5], [0, .2, -.3]]);
      face(28, 16.7, 4.5, 2.1); muzzle(23.6, 16.6, 4, 3, 4.2, '#fff0d2', true);
      tail.push(...fluff(['#fbdca8', '#f4b061', '#fff0d2'], [0, 26, -13], [6.4, 7, 5.6], 110, 2.1, { long: 2.3 }), ball('#fbdca8', [0, 26, -13], [6, 6.6, 5]));
      legs = ['#fbdca8', 5.6, 6, -11, 3.1, 7];
    } else if (id === 'malti') { // 흰 말티푸: 몽실몽실한 곱슬, 늘어진 귀
      const M = ['#fffdf6', '#f8f1e4', '#fffaf0'];
      body.push(smooth(C, [0, 13.5, -4], [9.6, 8.8, 12.4]), ...fluff(M, [0, 13.5, -4], [9.4, 8.6, 12.2], 110, 2.7));
      body.push(smooth(C, [0, 27, 7], [11, 10.4, 10]), ...fluff(M, [0, 27.4, 6], [11.2, 10.6, 9.6], 130, 2.6, { skip: (d) => d.z > .55 && d.y < .5 }), ...fluff(M, [0, 35, 8.6], [6, 3.4, 5], 24, 2.6));
      ear.push(...fluff(['#f6ead6', '#fbf3e4', '#f1e2c8'], [12, 25, 5], [3.4, 8.4, 4.6], 46, 2.5), ball('#f6ead6', [12, 25, 5], [3.2, 8, 4.4]));
      face(27.6, 15.8, 4.6, 2.35); body.push(...fluff(M, [0, 22.6, 16], [4.6, 2.8, 3], 26, 2.1, { skip: (d) => d.y > .55 })); muzzle(23.6, 17, 3.7, 2.7, 3.6, '#fffdf6');
      body.push(...both((s) => [dot('#f7b4ac', [s * 8, 23.6, 14.6], [2, 1.3, .9])]), [new T3.TorusGeometry(8.6, 1.5, 8, 26), '#6fb7e8', [0, 18.6, 3], [1, 1, 1], [Math.PI / 2 - .35, 0, 0]], ball('#ffd24d', [0, 15.2, 11.4], [1.9, 1.9, 1.5]));
      tail.push(...fluff(M, [0, 23, -16.5], [3.6, 4.6, 3.6], 30, 2.4), ball(C, [0, 23, -16.5], [3.4, 4.4, 3.4]));
      legs = ['#fffaf0', 5, 4.4, -11, 3.3, 8, M];
    } else if (id === 'poodle') { // 갈색 푸들: 촘촘한 곱슬, 정수리 볼륨, 긴 귀, 방울 꼬리
      const M = ['#8d5636', '#9b6242', '#7d4a2d'];
      body.push(smooth(C, [0, 16, -4], [8, 8, 11]), ...fluff(M, [0, 16, -4], [7.9, 7.9, 10.9], 150, 1.75), ...fluff(M, [0, 18, 5], [7, 7.6, 5], 70, 1.9));
      body.push(smooth(C, [0, 29, 8], [8.2, 8.4, 8.4]), ...fluff(M, [0, 37, 6], [8.8, 6.6, 8], 110, 2), smooth(C, [0, 36.6, 6], [8.6, 6.4, 7.8]));
      ear.push(...fluff(['#7d4a2d', '#6d3f26', '#8d5636'], [10.6, 26, 5], [3.2, 9.4, 4.4], 74, 1.9), ball('#7d4a2d', [10.6, 26, 5], [3, 9, 4.2]));
      face(29.6, 15.4, 3.9, 2.1); muzzle(24.6, 17.4, 3.4, 2.9, 5.4, '#a56d4b');
      body.push([new T3.TorusGeometry(7.4, 1.9, 9, 26), '#e2574c', [0, 21, 4], [1, 1, 1], [Math.PI / 2 - .3, 0, 0]], [GEO.cone, '#e2574c', [0, 15.6, 11.6], [5.4, 9, 1.6], [Math.PI - .25, 0, 0]], dot('#ffe3b0', [0, 16.4, 12.8], [1, 1, .5]));
      tail.push(stick('#8d5636', [0, 20, -13], [0, 28, -17], 1.4), ...fluff(M, [0, 31, -18], [4, 4, 4], 44, 1.8), ball(C, [0, 31, -18], [3.9, 3.9, 3.9]));
      legs = ['#8d5636', 4.6, 4.4, -10, 2.5, 11, M];
    } else { // 시베리안 허스키: 매끈한 두 색 털, 하얀 얼굴 무늬, 선 귀, 푸른 눈
      body.push(smooth(C, [0, 16, -4], [9.4, 9, 14]), smooth(L, [0, 13.4, -2], [8.6, 7.6, 13.4]), smooth(L, [0, 17, 6], [8, 8.6, 6.4]), ...fluff([L, '#e9eef2'], [0, 18, 7], [7.4, 7, 5.6], 40, 2.3, { droop: .9, long: 1.8, skip: (d) => d.z < .1 || d.y > .5 }));
      body.push(smooth(C, [0, 29, 7], [11, 10, 9.8]), ...both((s) => [smooth(L, [s * 5.2, 26.4, 10.4], [6.2, 6.4, 6.8]), ball(L, [s * 4.6, 33.4, 13.6], [2.5, 1.7, 2], [-.5, 0, s * .3])]), smooth(L, [0, 23.6, 9.6], [8.6, 5, 7.4]), smooth(C, [0, 33.4, 12.6], [2.5, 5.8, 4.2], [-.32, 0, 0]), ...both((s) => fluff([L, '#e9eef2'], [s * 9, 24.6, 7.4], [2.6, 3.8, 3.6], 12, 2, { droop: .8, long: 1.8, skip: (d) => d.x * s < -.1 })));
      ear.push([GEO.cone, D, [7, 39.6, 5], [5, 10.6, 3.4], [0, .15, -.2]], [GEO.cone, '#f4c1b4', [6.9, 39, 7], [3, 7.6, 1.7], [0, .15, -.2]]);
      face(29.2, 16.2, 4.7, 2.3, '#63c1f2'); muzzle(24.4, 17.2, 4.2, 3.2, 5.2, '#ffffff', true);
      body.push(...both((s) => [ball(C, [s * 6.4, 13, -13], [4.4, 6.4, 5.6]), ball(C, [s * 6.4, 14, 5], [3.6, 5.4, 4])]));
      const c = new T3.CatmullRomCurve3([v3(0, 19, -16), v3(0, 28, -21), v3(0, 34, -16), v3(0, 32, -10)]); for (let i = 0; i <= 14; i++) { const p = c.getPoint(i / 14), q = 2.8 + Math.sin(i / 14 * Math.PI) * 2.1; tail.push(ball(i > 9 ? L : C, p.toArray(), [q, q, q])); }
      legs = [L, 5.4, 5.6, -13, 3, 11];
    }
    const [lc, lx, fz, bz, lr, lh, curl] = legs, leg = [[GEO.tube, lc, [0, -lh * .3, 0], [lr * .82, lh, lr * .82]], ball(lc, [0, -lh * .82, lr * .35], [lr * 1.08, lr * .8, lr * 1.3]), ...(curl ? fluff(curl, [0, -lh * .62, .3], [lr * .9, lr * 1.15, lr], 26, 1.5) : [])];
    const ROOT = { pome: [0, 19, -13], malti: [0, 17, -15], poodle: [0, 20, -13], husky: [0, 18, -16] }[id], EAR = { pome: [6, 33, 6], malti: [10, 32, 5], poodle: [9, 34, 5], husky: [6.6, 35, 5] }[id];
    return { body, tail, ear, tailAt: ROOT, earAt: EAR, leg, legAt: [[lx, fz], [-lx, fz], [lx, bz], [-lx, bz]], legY: lh * .82 + lr * .72 };
  }
  function makeBuddy(b) {
    const p = dogParts(b), g = new T3.Group(), mat = clay(), inner = new T3.Group(); mat.roughness = .85; mat.side = T3.DoubleSide; g.add(inner);
    const add = (list, x, y, z, parent = inner) => { const o = new T3.Mesh(fuse(list), mat); o.castShadow = true; o.position.set(x, y, z); parent.add(o); return o; };
    const root = p.tailAt, u = g.userData = { mat, inner, id: b.id }; add(p.body, 0, 0, 0);
    u.tail = new T3.Group(); u.tail.position.set(...root); inner.add(u.tail); add(p.tail, -root[0], -root[1], -root[2], u.tail);
    u.ears = [1, -1].map((s) => { const e = new T3.Group(), m = new T3.Group(), [x, y, z] = p.earAt; e.scale.x = s; m.position.set(x, y, z); e.add(m); inner.add(e); add(p.ear, -x, -y, -z, m); return m; });
    u.legs = p.legAt.map(([x, z]) => add(p.leg, x, p.legY, z)); return g;
  }
  function poseBuddy(g, o) {
    const u = g.userData, t = o.t || 0, k = o.moving || 0, w = (o.walk || 0) * 1.15, hop = Math.abs(Math.sin(w)) * 4.5 * k;
    u.inner.position.y = o.down ? 9 : hop; u.inner.rotation.set(o.down ? 0 : Math.sin(w * 2) * .05 * k, 0, o.down ? 1.42 : Math.sin(w) * .05 * k);
    u.inner.position.z = 0; if (o.spin > 0 && !o.down) { const q = o.spin * TAU, c = 17; u.inner.rotation.set(q, 0, 0); u.inner.position.y = c - c * Math.cos(q) + Math.sin(o.spin * Math.PI) * 10; u.inner.position.z = -c * Math.sin(q); }
    const sq = 1 + Math.sin(t * 4) * .012; u.inner.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    u.legs.forEach((l, i) => { l.rotation.x = o.down ? (i < 2 ? -.5 : .5) : Math.sin(w + (i === 0 || i === 3 ? 0 : Math.PI)) * .75 * k; });
    u.tail.rotation.set(0, 0, o.down ? 0 : Math.sin(t * (k ? 15 : 9)) * .3); const flop = u.id === 'malti' || u.id === 'poodle';
    u.ears.forEach((e) => { e.rotation.z = flop ? Math.abs(Math.sin(w)) * .34 * k : Math.sin(t * 2.3) * .04; });
    u.mat.emissive.set(o.flash ? '#a08a60' : '#000000');
  }

  /* ───────── 동료 사진 (메뉴 · 점수판 · 결과 카드) ───────── */
  const photos = {};
  function photo(b, yaw = -.35) {
    const key = b.id + yaw; if (photos[key] || !T3) return photos[key];
    try {
      if (!photo.gl) {
        photo.gl = new T3.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); photo.gl.setSize(560, 560, false);
        photo.scene = new T3.Scene(); lights(photo.scene); photo.cam = new T3.PerspectiveCamera(26, 1, 1, 500); photo.cam.position.set(0, 52, 142); photo.cam.lookAt(0, 23.5, 0);
      }
      const g = makeBuddy(b); poseBuddy(g, { t: .3 }); g.rotation.y = yaw; photo.scene.add(g); photo.gl.render(photo.scene, photo.cam); photo.scene.remove(g);
      const c = document.createElement('canvas'); c.width = c.height = 560; c.getContext('2d').drawImage(photo.gl.domElement, 0, 0); photos[key] = c;
    } catch (_) { return null; }
    return photos[key];
  }
  function lights(scene) {
    scene.add(new T3.HemisphereLight('#f4f7e4', '#55705a', 2.1));
    const sun = new T3.DirectionalLight('#fff0d2', 2.5); sun.position.set(-90, 190, 110); scene.add(sun, sun.target); return sun;
  }

  /* ───────── 메뉴 ───────── */
  function drawMenu() {
    S.online = save.mode === 'online'; S.duo = save.mode !== 'solo';
    const joined = S.online && N.mate, two = save.mode === 'duo' || joined;
    document.body.classList.toggle('solo', !two); document.body.classList.toggle('online', S.online);
    for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === save.mode));
    if (save.mode !== 'duo') activeSlot = 0;
    const picks = [save.picks[0], joined ? N.mate.pick : save.picks[1]];
    for (let i = 0; i < 2; i++) {
      const slot = $(`slot${i}`), b = buddyOf(picks[i]);
      slot.classList.toggle('active', activeSlot === i);
      slot.querySelector('.slot-name').textContent = b.name;
      slot.querySelector('.slot-trait').textContent = `${b.trait} / 스킬: ${SK[b.id].slice(1).map((k) => k.name).join(', ')}`;
      paintPortrait(slot.querySelector('canvas'), b);
    }
    const lv = diffOf(N.role === 'guest' && N.mate ? N.mate.level : save.level);
    for (const b of document.querySelectorAll('[data-level]')) { b.setAttribute('aria-pressed', String(b.dataset.level === lv)); b.disabled = N.role === 'guest'; }
    $('levelNote').textContent = N.role === 'guest' ? `${DIFF[lv].text} (방장이 선택)` : DIFF[lv].text;
    const guest = N.role === 'guest', trip = guest ? null : myTrip(), leg = guest && N.mate ? N.mate.leg : trip && save.go ? trip.leg : 0; if (!S.players.length && S.map !== TRIP[leg]) { S.map = TRIP[leg]; S.land = null; render(); }
    $('tripRow').classList.toggle('hidden', !trip); for (const b of document.querySelectorAll('[data-trip]')) b.setAttribute('aria-pressed', String((b.dataset.trip === 'go') === !!save.go));
    $('tripLine').replaceChildren(...TRIP.map((id, i) => { const o = document.createElement('span'); o.textContent = i > save.far && i > leg ? '?' : MAPS[id].name.replace(' 밤거리', ''); o.className = i === leg ? 'now' : i <= save.far ? 'seen' : ''; return o; }));
    $('mapNote').textContent = guest ? `출발 지역: ${MAPS[TRIP[leg]].name} (방장이 선택)` : trip && save.go ? `${MAPS[TRIP[leg]].name}부터 시작 · 레벨 ${trip.level} · ${DIFF[trip.diff].name} · ${trip.ps.map((p) => buddyOf(p.id).name).join(', ')} (저장된 캐릭터로 진행)` : '';
    $('name0').placeholder = S.online ? '내 이름' : '1P 이름';
    $('name1').readOnly = S.online; $('name1').value = joined ? N.mate.name || '파트너' : save.names[1] || '';
    const holder = $('roster'); holder.replaceChildren();
    for (const b of buddies) {
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'roster-item';
      const c = document.createElement('canvas'); c.width = 132; c.height = 120; paintPortrait(c, b);
      const n = document.createElement('strong'); n.textContent = b.name;
      btn.append(c, n);
      picks.forEach((id, i) => { if (id === b.id && (two || i === 0)) { const tag = document.createElement('i'); tag.className = `tag p${i}`; tag.textContent = S.online ? (i ? '파트너' : '나') : `${i + 1}P`; btn.append(tag); } });
      btn.setAttribute('aria-label', `${b.name}, ${b.kind}, ${b.trait}`);
      btn.addEventListener('click', () => { save.picks[activeSlot] = b.id; persist(); beep('pick'); if (save.mode === 'duo') activeSlot = 1 - activeSlot; hello(); drawMenu(); });
      holder.append(btn);
    }
    const [a, z] = picks.map(buddyOf);
    $('jointNote').textContent = two ? `합동기 추가 효과: ${a.id === z.id ? a.joint : `${a.joint}, ${z.joint}`}` : S.online ? '파트너 입장 시 합동기 표시' : '부활, 합동기는 2인 플레이 전용';
    $('record').textContent = save.plays ? `플레이 ${save.plays}회 · 승리 ${save.wins}회${Object.keys(DIFF).filter((k) => save.clears[k]).map((k) => ` · ${DIFF[k].name} ${save.clears[k]}회`).join('')} · 부활 지원 ${save.revives}회` : '플레이 기록 없음';
    $('soundButton').classList.toggle('off', !save.sound); $('soundButton').setAttribute('aria-label', save.sound ? '소리 켜짐' : '소리 꺼짐');
    drawRoom();
  }
  function drawRoom() {
    const hosting = N.role === 'host', guest = N.role === 'guest', start = $('startButton');
    $('joinRow').classList.toggle('hidden', !S.online || !!N.role || !!N.invite);
    $('roomBox').classList.toggle('hidden', !S.online || !hosting); $('leaveRoom').classList.toggle('hidden', !S.online || (!N.role && !N.invite));
    $('roomCode').textContent = N.code || '····'; $('shareRoom').disabled = !N.ready;
    start.disabled = S.online && ((hosting && !N.mate) || guest);
    start.textContent = !S.online ? '게임 시작' : hosting ? (N.mate ? '게임 시작' : N.ready ? '파트너 대기 중' : '방 생성 중') : guest ? (N.mate ? '방장의 시작 대기 중' : '입장 중') : N.invite ? `${N.invite}번 방 입장` : '방 만들기';
    $('roomNote').textContent = !S.online ? '승리 조건: 마지막 지역의 최종 보스 처치' : N.error || (hosting ? (N.mate ? `${N.mate.name || '파트너'} 입장 완료. 게임 시작 가능` : '초대 링크 또는 방 번호 공유 (화면 유지 필요)') : guest ? (N.mate ? `${N.mate.name || '방장'}의 방 입장 완료. 캐릭터 선택 가능` : '잠시 대기') : N.invite ? '이름 입력, 캐릭터 선택 후 입장' : '방 생성 후 링크 또는 방 번호로 파트너 초대');
  }
  function paintPortrait(c, b) {
    const g = c.getContext('2d'), im = photo(b); g.clearRect(0, 0, c.width, c.height); if (!im) return;
    const s = Math.min(c.width, c.height) * 1.06; g.drawImage(im, (c.width - s) / 2, (c.height - s) / 2, s, s);
  }
  const myTrip = () => { const t = save.trip; return t && TRIP[t.leg] && Array.isArray(t.ps) && t.ps.length === (save.mode === 'solo' ? 1 : 2) ? t : null; };

  function show(id) {
    if (id === 'pauseScreen') $('pauseJoint').textContent = S.duo ? `합동기: ${S.moves.map((m) => `${JOINTS[m].name}(${JOINTS[m].how})`).join(', ')}` : '공격은 자동 · 가까운 적부터 공격';
    for (const s of ['menuScreen', 'levelScreen', 'pauseScreen', 'endScreen', 'linkScreen', 'storyScreen']) $(s).classList.toggle('hidden', s !== id);
    $('hud').classList.toggle('hidden', id === 'menuScreen' || id === 'endScreen' || id === 'storyScreen');
    document.querySelector('.skills').classList.toggle('hidden', id === 'menuScreen' || id === 'endScreen' || id === 'storyScreen'); // 시작 화면에 스킬 버튼이 남지 않게
    $('topbar').classList.toggle('hidden', id !== 'menuScreen');
  }

  /* ───────── 온라인: 방장 기기가 계산하고, 짝 기기는 조작을 보내고 결과를 받음 ───────── */
  const KINDS = ['mote', 'runner', 'bramble', 'spitter', 'thief', 'bomb', 'shaman', 'crab', 'twin', 'nest'], SHOTS = ['malti', 'husky', 'poodle', 'foe', 'blade'];
  const roomId = (code) => `little-keepers-duo-${code}`;
  const isGuest = () => S.online && N.role === 'guest';
  const emit = (e) => { if (S.online && N.role === 'host' && S.ev.length < 70) S.ev.push(e); };
  const send = (m) => { if (N.conn && N.conn.open) { try { N.conn.send(m); } catch (_) { /* 다음 번에 다시 보냄 */ } } };
  const hello = () => { if (N.role) send({ k: 'hi', name: (save.names[0] || '').trim(), pick: save.picks[0], level: myTrip() && save.go ? myTrip().diff : save.level, leg: myTrip() && save.go ? myTrip().leg : 0, ver: VER }); };

  function newPeer(id) {
    const local = TEST && new URLSearchParams(location.search).get('peer');
    const o = local ? { host: '127.0.0.1', port: Number(local), path: '/', secure: false } : {};
    return id ? new window.Peer(id, o) : new window.Peer(o);
  }
  function fail(text) { leaveRoom(); N.error = text; drawMenu(); }
  function hostRoom(retry = 0) {
    if (!window.Peer) { fail('접속 기능 로딩 실패. 인터넷 확인 후 새로고침 필요'); return; }
    Object.assign(N, { role: 'host', ready: false, mate: null, error: '', code: String(Math.floor(1000 + Math.random() * 9000)) });
    const peer = N.peer = newPeer(roomId(N.code)); drawMenu();
    peer.on('open', () => { if (N.peer === peer) { N.ready = true; drawMenu(); } });
    peer.on('connection', (conn) => {
      const token = conn.metadata && conn.metadata.token;
      if (N.token && token !== N.token && N.conn && N.conn.open) { conn.on('open', () => { conn.send({ k: 'full' }); setTimeout(() => conn.close(), 400); }); return; }
      N.token = token; wire(conn);
    });
    peer.on('disconnected', () => { if (N.peer === peer && !peer.destroyed) setTimeout(() => { if (N.peer === peer && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 1500); });
    peer.on('error', (e) => {
      if (N.peer !== peer) return;
      if (e.type === 'unavailable-id' && retry < 4) { peer.destroy(); hostRoom(retry + 1); }
      else if (!N.ready) fail('방 생성 실패. 인터넷 확인 후 재시도 필요');
    });
  }
  function joinRoom(code) {
    if (!window.Peer) { fail('접속 기능 로딩 실패. 인터넷 확인 후 새로고침 필요'); return; }
    Object.assign(N, { role: 'guest', code, mate: null, error: '', token: N.token || Math.random().toString(36).slice(2), tries: 0 });
    drawMenu(); dial();
  }
  function dial() {
    if (N.role !== 'guest' || (N.conn && N.conn.open)) return;
    if (++N.tries > (N.mate ? 25 : 5)) { N.mate ? fail('파트너와 연결 종료') : fail('입장 실패. 방 번호와 방장 화면 상태 확인 필요. 반복 시 같은 와이파이 사용 권장'); if (S.mode !== 'menu') goHome(); return; }
    clearTimeout(N.redial); N.redial = setTimeout(dial, 5000);
    if (N.peer) N.peer.destroy();
    const peer = N.peer = newPeer();
    peer.on('open', () => { if (N.peer === peer) wire(peer.connect(roomId(N.code), { serialization: 'json', reliable: true, metadata: { token: N.token } })); });
    peer.on('error', () => { /* 위 시간표대로 다시 시도 */ });
  }
  function wire(conn) {
    if (N.conn && N.conn !== conn) { const old = N.conn; N.conn = null; old.close(); }
    N.conn = conn;
    conn.on('open', () => {
      if (N.conn !== conn) return;
      N.heard = performance.now(); N.tries = 0; clearTimeout(N.redial); hello();
      if (N.role === 'host' && S.mode !== 'menu') { send(startMsg()); N.stAt = 0; }
    });
    conn.on('data', (m) => { if (N.conn === conn && m && typeof m === 'object') { N.heard = performance.now(); hear(m); } });
    conn.on('close', () => { if (N.conn === conn) lost(); });
    conn.on('error', () => { if (N.conn === conn) lost(); });
  }
  function lost() {
    if (!N.role) return;
    N.conn = null; S.remote = { x: 0, y: 0 };
    if (S.mode === 'menu' || S.mode === 'ended') { if (N.role === 'host') { N.mate = null; if (S.mode === 'menu') drawMenu(); } else dial(); return; }
    if (N.role === 'host' && S.mode === 'playing') { S.mode = 'paused'; N.cut = true; }
    show('linkScreen'); if (N.role === 'guest') dial();
  }
  function leaveRoom() {
    send({ k: 'bye' }); clearTimeout(N.redial); const { peer } = N;
    Object.assign(N, { role: null, conn: null, peer: null, mate: null, code: '', ready: false, invite: '', error: '', token: '' });
    if (peer) setTimeout(() => peer.destroy(), 250);
  }
  const startMsg = () => ({ k: 'start', picks: S.players.map((p) => p.b.id), names: S.names, run: S.run, diff: S.diff, leg: S.leg, seed: S.seed });

  function hear(m) {
    if (m.k === 'hi') {
      if (m.ver !== VER) { fail('게임 버전 불일치. 두 기기 모두 새로고침 후 재입장 필요'); if (S.mode !== 'menu') goHome(true); return; }
      const first = !N.mate; N.mate = { name: String(m.name || '').slice(0, 8), pick: buddyOf(m.pick).id, level: diffOf(m.level), leg: clamp(m.leg | 0, 0, LAST) };
      if (S.mode === 'menu') { if (first) beep('up'); drawMenu(); }
    } else if (m.k === 'full') fail('정원이 가득 찬 방');
    else if (m.k === 'bye') { const text = `${(N.mate && N.mate.name) || '파트너'} 퇴장`; fail(text); if (S.mode !== 'menu') goHome(true); N.error = text; drawMenu(); }
    else if (N.role === 'host') {
      if (m.k === 'i') S.remote = { x: clamp(+m.x || 0, -1, 1), y: clamp(+m.y || 0, -1, 1) };
      else if (m.k === 'v' && m.r === S.round) vote(1, clamp(m.c | 0, 0, 2), true);
      else if (m.k === 'k') useSkill(1, clamp(m.n | 0, 0, 3));
      else if (m.k === 'pz') { if (S.mode === 'playing') togglePause(); } else if (m.k === 'go') { if (S.mode === 'paused') togglePause(); }
      else if (m.k === 'again' && S.mode === 'ended') startRun();
    } else if (m.k === 'start') { if (S.run !== m.run) { S.run = m.run; S.names = m.names; S.diff = diffOf(m.diff); S.leg = clamp(m.leg | 0, 0, LAST); S.seed = m.seed | 0; startRun(null, m.picks); } }
    else if (m.k === 's') applySnap(m);
    else if (m.k === 'st') applyState(m);
  }

  /* 방장 → 짝: 움직임 묶음 */
  function snapshot() {
    const q = Math.round, d = (n) => Math.round(n * 100) / 100, b = S.boss, e = S.ev; S.ev = [];
    return { k: 's', t: d(S.time), h: [S.kills, S.level, d(S.xp / S.nextXp), q(S.gauge), S.near ? 1 : 0, q(S.shake), S.bossStage, S.forest.wave, S.forest.houses, S.forest.trees, S.forest.lamps, S.forest.lit, S.revives, d(S.slowmo), d(S.windFor), d(S.windA), S.leg, d(S.legT), S.done, S.gate, d(S.inGate), S.doors], e,
      u: S.quest ? [QKINDS.indexOf(S.quest.type), d(S.quest.t || 0), q(S.quest.x), q(S.quest.y), q(S.quest.gx), q(S.quest.gy), S.quest.by, d(S.quest.prog), S.quest.on, ...S.quest.pts.flatMap((c) => [q(c.x), q(c.y), c.s])] : 0,
      z: S.zones.flatMap((z) => [z.uid, ZONES.indexOf(z.type), q(z.x), q(z.y), d(z.life), d(z.a), q(z.r)]),
      l: S.lures.flatMap((l) => [l.uid, 0, q(l.x), q(l.y), d(l.life)]),
      p: S.players.map((p) => [q(p.x), q(p.y), d(p.hp), d(p.maxHp), p.down ? 1 : 0, d(p.revive), d(p.safe), p.flash > 0 ? 1 : 0, d(p.yaw), q(p.range), p.extra, q(p.speed), d(p.cadence), d(p.moving || 0), d(p.cd[1]), p.fly ? 3 : p.roll > 0 ? 2 : p.dash > 0 ? 1 : 0, d(p.cd[0]), d(p.cd[2]), d(p.cd[3]), q(p.shield), p.counter > 0 ? 1 : 0, WEAPONS.indexOf(p.wp), p.up[1] + 1 + (p.up[2] + 1) * 4 + (p.up[3] + 1) * 16, d(p.big), p.fl]), j: S.moves,
      f: S.foes.flatMap((f) => [f.id, KINDS.indexOf(f.kind), q(f.x), q(f.y), q(f.hp / f.maxHp * 100), (f.hit > 0 ? 1 : 0) + (f.ice > 0 ? 2 : 0) + (f.burn > 0 ? 4 : 0) + (f.bub > 0 ? 8 : 0) + (f.mad > 0 ? 16 : 0) + (f.elite ? 32 : 0) + (f.sp > 0 ? 64 : 0), q(f.h || 0)]),
      s: S.shots.slice(-110).flatMap((s) => [s.uid, SHOTS.indexOf(s.foe ? 'foe' : s.id), q(s.x), q(s.y), q(s.vx), q(s.vy)]),
      g: S.gems.filter((g) => dist(g, S.players[1]) < 1000).slice(-200).flatMap((g) => [g.uid, g.heart ? 2 : g.xp > 1 ? 1 : 0, q(g.x), q(g.y)]),
      b: b ? [b.final ? 1 : 0, q(b.x), q(b.y), q(b.hp), q(b.maxHp), d(b.windup), b.hit > 0 ? 1 : 0] : 0 };
  }
  function follow(list, flat, n, make, set) {
    const old = new Map(list.map((o) => [o.uid, o])), out = [];
    for (let i = 0; i < flat.length; i += n) { let o = old.get(flat[i]); if (!o) { o = make(flat, i); o.uid = flat[i]; o.x = flat[i + 2]; o.y = flat[i + 3]; } o.tx = flat[i + 2]; o.ty = flat[i + 3]; if (set) set(o, flat, i); out.push(o); }
    return out;
  }
  function applySnap(m) {
    if (!S.players.length) return;
    if (S.mode !== 'playing' || linking()) { S.mode = 'playing'; show(null); run(); }
    if (m.h[16] !== S.leg) enterLeg(m.h[16]);
    [S.legT, S.done, S.gate, S.inGate, S.doors] = m.h.slice(17); S.time = m.t; [S.kills, S.level, S.xp, S.gauge] = m.h; S.nextXp = 1; S.near = !!m.h[4]; S.shake = Math.max(S.shake, m.h[5] - 1); S.bossStage = m.h[6];
    m.p.forEach((a, i) => { const p = S.players[i]; [p.tx, p.ty, p.hp, p.maxHp] = a; p.down = !!a[4]; p.revive = a[5]; p.safe = a[6]; if (a[7]) p.flash = .12; p.range = a[9]; p.extra = a[10]; p.speed = a[11]; p.cadence = a[12]; p.cd = [a[16], a[14], a[17], a[18]]; p.dash = a[15]; p.shield = a[19]; p.counter = a[20]; p.wp = WEAPONS[a[21]] || 'range'; p.up = [-1, (a[22] & 3) - 1, (a[22] >> 2 & 3) - 1, (a[22] >> 4 & 3) - 1]; p.big = a[23]; p.fl = a[24]; if (i !== ME() || p.dash) { p.yawTo = a[8]; p.moving = a[13]; } });
    S.foes = follow(S.foes, m.f, 7, (a, i) => ({ kind: KINDS[a[i + 1]], ...FOE_LOOK[KINDS[a[i + 1]]], maxHp: 100, phase: rand(0, 7), hit: 0, born: performance.now() }), (o, a, i) => { o.hp = a[i + 4]; const z = a[i + 5]; if (z & 1) o.hit = .12; o.ice = z & 2 ? .2 : 0; o.burn = z & 4 ? .2 : 0; o.bub = z & 8 ? .2 : 0; o.mad = z & 16 ? .2 : 0; o.elite = !!(z & 32); o.sp = z & 64 ? 1 : 0; if (o.h > 0 && !a[i + 6]) o.land = .16; o.h = a[i + 6]; });
    S.moves = m.j; S.revives = m.h[12]; S.slowmo = m.h[13]; S.windFor = m.h[14]; S.windA = m.h[15];
    if (m.u) { const o = S.quest || { x: m.u[2], y: m.u[3] }; [, o.t, o.tx, o.ty, o.gx, o.gy, o.by, o.prog, o.on] = m.u; o.pts = []; for (let i = 9; i < m.u.length; i += 3) o.pts.push({ x: m.u[i], y: m.u[i + 1], s: m.u[i + 2] }); if (o.type !== QKINDS[m.u[0]]) { o.type = QKINDS[m.u[0]]; o.x = o.tx; o.y = o.ty; } if (Math.hypot(o.tx - o.x, o.ty - o.y) > 200) { o.x = o.tx; o.y = o.ty; } S.quest = o; } else S.quest = null;
    S.zones = follow(S.zones, m.z || [], 7, (a, i) => ({ type: ZONES[a[i + 1]] }), (o, a, i) => { o.life = a[i + 4]; o.a = a[i + 5]; o.r = a[i + 6]; });
    S.lures = follow(S.lures, m.l || [], 5, () => ({}), (o, a, i) => { o.life = a[i + 4]; });
    [S.forest.wave, S.forest.houses, S.forest.trees, S.forest.lamps, S.forest.lit] = m.h.slice(7, 12);
    S.shots = follow(S.shots, m.s, 6, (a, i) => { const id = SHOTS[a[i + 1]]; return { id, foe: id === 'foe', r: id === 'blade' ? 24 : id === 'husky' || id === 'foe' ? 8 : 6 }; }, (o, a, i) => { o.vx = a[i + 4]; o.vy = a[i + 5]; });
    S.gems = follow(S.gems, m.g, 4, (a, i) => ({ heart: a[i + 1] === 2, xp: a[i + 1] === 1 ? 2 : 1, phase: rand(0, 7) }));
    if (m.b) { const b = S.boss || { x: m.b[1], y: m.b[2], hit: 0 }; if (!S.boss) S.boss = bossLook(b, !!m.b[0]); b.tx = m.b[1]; b.ty = m.b[2]; b.hp = m.b[3]; b.maxHp = m.b[4]; b.windup = m.b[5]; if (m.b[6]) b.hit = .1; } else S.boss = null;
    $('bossHud').classList.toggle('hidden', !S.boss);
    for (const e of m.e) {
      if (e[0] === 'b') burst(e[1], e[2], e[3], e[4], e[5]); else if (e[0] === 'r') ring(e[1], e[2], e[3], e[4], e[5], e[6]);
      else if (e[0] === 'n') note(e[1], e[2], e[3], e[4]); else if (e[0] === 't') toast(e[1]); else if (e[0] === 's') beep(e[1]); else if (e[0] === 'z') { S.freeze = e[1]; S.shake = Math.max(S.shake, e[2]); } else if (e[0] === 'w') S.forest.fresh = 1.2; else if (e[0] === 'd') S.forest.dim = .5; else if (e[0] === 'm') moment(e[1], e[2], e[3], e[4]); else if (e[0] === 'h') S.swings.push({ i: e[1], a: e[2], kind: e[3], n: e[4], reach: e[5], x: e[6], y: e[7], life: .2, full: .2 });
    }
    updateHud();
  }
  /* 방장 → 짝: 멈춤 · 카드 고르기 · 결과 */
  const stateMsg = () => ({ k: 'st', m: S.mode === 'closing' ? 'levelup' : S.mode, r: S.round, o: S.mode === 'levelup' || S.mode === 'closing' ? S.offer : 0, v: S.votes, end: S.mode === 'ended' ? { won: S.won, t: S.time, kills: S.kills, stage: S.bossStage, stats: S.stats, forest: S.forest, ps: S.players.map((p) => [p.kills, p.saves, p.downs]) } : 0 });
  function applyState(m) {
    if (!S.players.length) return;
    if (m.m === 'paused') { if (S.mode !== 'paused' || !$('linkScreen').classList.contains('hidden')) { S.mode = 'paused'; show('pauseScreen'); } }
    else if (m.m === 'levelup') {
      if (S.round !== m.r || S.mode !== 'levelup') { S.round = m.r; S.mode = 'levelup'; S.offer = m.o; S.votes = [m.v[0], m.v[1]]; S.cursors = [0, 0]; S.lock = performance.now() + 350; beep('level'); renderLevel(); }
      else { S.votes[0] = m.v[0]; if (linking()) show('levelScreen'); paintVotes(); }
    } else if (m.m === 'ended' && S.mode !== 'ended') {
      const e = m.end; Object.assign(S, { time: e.t, kills: e.kills, bossStage: e.stage, stats: e.stats, forest: { ...S.forest, ...e.forest } }); S.players.forEach((p, i) => { [p.kills, p.saves, p.downs] = e.ps[i]; }); finish(e.won);
    }
  }
  const linking = () => !$('linkScreen').classList.contains('hidden');
  function netTick() {
    cardClock(); if (!N.role) return; const now = performance.now();
    if (N.conn && N.conn.open) {
      if (now - N.heard > 8000) { const c = N.conn; lost(); c.close(); return; }
      if (N.role === 'host') {
        if (S.mode === 'playing') { const ch = N.conn.dataChannel; if (!ch || ch.bufferedAmount < 60000) send(snapshot()); } // 회선이 밀리면 쌓지 않고 건너뜀
        else if (now - (N.stAt || 0) > 600 || N.stMode !== S.mode + S.round + S.votes) { N.stAt = now; N.stMode = S.mode + S.round + S.votes; send(S.mode === 'menu' ? { k: 'p' } : stateMsg()); }
      } else if (S.mode === 'playing') { const m = moveOf(1); send({ k: 'i', x: Math.round(m.x * 100) / 100, y: Math.round(m.y * 100) / 100 }); }
      else if (now - (N.stAt || 0) > 1000) { N.stAt = now; send({ k: 'p' }); }
      if (N.role === 'host' && linking()) {
        if (S.mode === 'levelup') show('levelScreen');
        else if (S.mode === 'paused') { show('pauseScreen'); if (N.cut && !document.hidden) { togglePause(); for (const p of S.players) p.safe = Math.max(p.safe, 2); toast('재접속 완료'); } N.cut = false; }
      }
    }
  }
  /* 짝 기기: 내 움직임은 바로 보여 주고, 나머지는 받은 위치로 부드럽게 */
  function guestFrame(dt) {
    S.time += dt; S.legT += dt; S.shake = Math.max(0, S.shake - dt * 24); lookAround(); const ease = 1 - Math.exp(-dt * 13);
    S.players.forEach((p, i) => {
      if (p.tx === undefined) return; let k = ease; const ox = p.x, oy = p.y;
      if (i === ME() && !p.down && (!p.dash || p.pred > 0)) { const m = moveOf(i); p.moving = Math.hypot(m.x, m.y); if (p.pred > 0) { p.pred -= dt; p.x += Math.sin(p.rollAng) * 560 * dt; p.y += Math.cos(p.rollAng) * 560 * dt; stay(p); } else walk(p, m, dt); if (p.moving > .1) p.yawTo = Math.atan2(m.x, m.y); k = 1 - Math.exp(-dt * (p.pred > 0 ? 1 : p.moving ? 2.2 : 7)); }
      if (Math.hypot(p.tx - p.x, p.ty - p.y) > 170) k = 1;
      p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.walk += (p.moving || 0) * dt * 11; p.flash = Math.max(0, p.flash - dt); p.safe = Math.max(0, p.safe - dt); turn(p, dt);
      if (Math.hypot(p.x - ox, p.y - oy) > 400) S.cam.x = p.x;
    });
    for (const p of S.players) { p.cd = p.cd.map((c) => Math.max(0, c - dt)); if (p.pred > 0) { p.spin = 1 - p.pred / ROLL; p.rolled = true; } else if (p.dash !== 2) { p.spin = 0; if (performance.now() > (p.predAt || 0) + 500) p.rolled = false; } else p.spin = p.rolled ? 0 : Math.min(1, (p.spin || 0) + dt / ROLL); }
    for (const f of S.foes) faceUp(f, dt);
    for (const z of S.zones) z.life = Math.max(0, z.life - dt);
    for (const o of [...S.foes, ...S.gems, ...S.lures, ...S.zones, ...(S.quest ? [S.quest] : []), ...(S.boss ? [S.boss] : [])]) { o.x += (o.tx - o.x) * ease; o.y += (o.ty - o.y) * ease; if (o.hit) o.hit = Math.max(0, o.hit - dt); if (o.phase !== undefined) o.phase += dt * 3; }
    for (const s of S.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.tx += s.vx * dt; s.ty += s.vy * dt; s.x += (s.tx - s.x) * ease * .5; s.y += (s.ty - s.y) * ease * .5; }
    if (S.boss && S.boss.windup > 0) S.boss.windup = Math.max(0, S.boss.windup - dt);
    effects(dt); updateCamera(dt);
  }

  /* ───────── 판 시작 ───────── */
  function startRun(_, given) {
    if (isGuest() && !given) { send({ k: 'again' }); return; }
    const n = S.duo ? 2 : 1, picks = given || (S.online ? [save.picks[0], N.mate ? N.mate.pick : 'malti'] : [...save.picks]);
    if (S.online && !given) { S.names = [(save.names[0] || '').trim() || '방장', (N.mate && N.mate.name) || '파트너']; S.run++; } else if (!S.online) S.names = null;
    const back = !given && save.go ? myTrip() : null; if (back) picks.splice(0, 9, ...back.ps.map((p) => p.id));
    if (!given) { S.diff = diffOf(back ? back.diff : save.level); S.leg = back ? back.leg : 0; S.seed = back ? back.seed : Math.floor(Math.random() * 1e9); } S.saved = !!back; S.D = DIFF[S.diff];
    S.ev = []; S.remote = { x: 0, y: 0 }; S.round++; S.won = false; $('bossHud').classList.add('hidden'); stayAwake();
    Object.assign(S, { mode: 'playing', foes: [], shots: [], gems: [], bits: [], rings: [], notes: [], time: 0, kills: 0, level: 1, xp: 0, nextXp: 6, offer: null, queue: [], owe: false, moves: ['cross'], swings: [], pair: newPair(), taught: false,
      boss: null, bossStage: 0, gauge: 0, bond: 1, reviveBoost: 1, near: false, nearFor: 0, spawn: .4, shake: 0, toast: 0,
      stats: { together: 0, joints: 0, agree: 0, votes: 0, rope: 0, dodges: 0, quests: 0 }, forest: newForest(), freeze: 0, lures: [], shot: null, want: null, ropeWait: 0,
      zones: [], later: [], slowmo: 0, revives: S.D.revives, warned: 0,
      quest: null });
    S.players = Array.from({ length: n }, (_, i) => {
      const b = buddyOf(picks[i]);
      return { i, b, yaw: 0, yawTo: 0, x: n > 1 ? (i ? 45 : -45) : 0, y: 20, r: 14, cd: [0, 2, 0, 0], up: [-1, -1, -1, -1], cdr: 1, cdk: [1, 1, 1, 1], wp: 'range', own: {}, rel: [], big: 1, fl: 0, combo: 0, rollAt: -9, rollTo: 0, dashDmg: 0, dashMode: -1, trail: 0, storm: 0, dash: 0, roll: 0, shield: 0, shieldFor: 0, counter: 0, cheer: 0, sharp: 0, hp: b.hp * (n > 1 ? 1 : 1.35), maxHp: b.hp * (n > 1 ? 1 : 1.35), regen: n > 1 ? 0 : .8, speed: b.speed, damage: b.damage, cadence: b.cadence, range: b.range,
        magnet: 72, extra: 0, armor: 0, cool: .3 + i * .15, safe: 1.5, flash: 0, walk: 0, down: false, revive: 0, kills: 0, downs: 0, saves: 0 };
    });
    if (back) { for (const k of ['level', 'xp', 'nextXp', 'bond', 'reviveBoost', 'time', 'kills', 'revives']) if (typeof back[k] === 'number') S[k] = back[k]; if (Array.isArray(back.moves)) S.moves = [...back.moves]; S.taught = !!back.taught; Object.assign(S.stats, back.stats); S.players.forEach((p, i) => { const { id, ...rest } = JSON.parse(JSON.stringify(back.ps[i])); Object.assign(p, rest, { hp: rest.maxHp }); }); if (!back.ps[0].wp && S.level > 1) S.owe = true; }
    enterLeg(S.leg); S.cam.z = baseZoom();
    sticks[0] = sticks[1] = null; keys.clear();
    for (let i = 0; i < 2; i++) {
      $(`p${i}Panel`).classList.toggle('hidden', i >= n);
      if (i < n) { $(`p${i}Name`).textContent = n > 1 ? nameOf(i) : S.players[i].b.name; paintPortrait($(`p${i}Face`), S.players[i].b); }
    }
    $('jointBox').classList.toggle('hidden', n < 2);
    show(null); updateHud();
    guide();
    if (S.online && !given) send(startMsg());
    run();
  }
  function guide() { // 적이 나오기 전 몇 초 동안 게임 방법
    $('guideGate').textContent = S.duo ? '둘이 함께 포털 입장' : '광장의 포털 입장'; $('guide').classList.remove('hidden'); clearTimeout(guide.off); guide.off = setTimeout(() => $('guide').classList.add('hidden'), 3000);
  }
  /* ───────── 지역 이동 ───────── */
  function enterLeg(n) {
    if (n && S.leg !== n) $('guide').classList.add('hidden');
    Object.assign(S, { leg: n, map: TRIP[n], seen: new Set(), legT: 0, done: 0, doors: 0, again: null, gate: 0, inGate: 0, warp: 2.8, quest: null, questWait: 3, boss: null, bossStage: 0, fails: 0, foes: [], shots: [], gems: [], bits: [], rings: [], notes: [], zones: [], lures: [], later: [], forest: newForest(), windFor: 0, windA: 0, windWait: 14, spawn: 3, near: false, nearFor: 0, ropeWait: 0, slowmo: 0, swings: [], pair: newPair() });
    S.land = makeLand(S.seed * 31 + n, here().top); const c = S.land.start; S.seen.add(c.id); $('bossHud').classList.add('hidden');
    S.players.forEach((p, i) => { Object.assign(p, { x: c.x + (S.duo ? (i ? 45 : -45) : 0), y: c.y + 20, yaw: Math.PI, yawTo: Math.PI, vx: 0, vy: 0, roll: 0, dash: 0, trail: 0, pred: 0, fly: null, lift: 0, safe: 3.6 }); p.tx = p.x; p.ty = p.y; });
    S.cam.x = c.x; S.cam.y = c.y;
  }
  function travel() {
    for (const p of S.players) { p.hp = p.down ? p.maxHp * .5 : Math.min(p.maxHp, p.hp + p.maxHp * .4); p.down = false; p.revive = 0; }
    S.ev = []; S.revives = Math.max(S.revives, S.D.revives); (S.stats.splits = S.stats.splits || [])[S.leg] = Math.round(S.time * 10) / 10; enterLeg(S.leg + 1); beep('joint'); toast(`${here().name} 도착 · 자동 저장 완료`);
    const keep = ['maxHp', 'regen', 'speed', 'damage', 'cadence', 'range', 'magnet', 'extra', 'armor', 'cdr', 'cdk', 'wp', 'own', 'rel', 'big', 'kills', 'downs', 'saves'];
    save.trip = { leg: S.leg, seed: S.seed, diff: S.diff, level: S.level, xp: S.xp, nextXp: S.nextXp, bond: S.bond, reviveBoost: S.reviveBoost, time: S.time, kills: S.kills, revives: S.revives, moves: [...S.moves], taught: S.taught, stats: { ...S.stats }, ps: S.players.map((p) => ({ id: p.b.id, up: [...p.up], ...Object.fromEntries(keep.map((k) => [k, p[k]])) })) }; save.trip = JSON.parse(JSON.stringify(save.trip));
    S.saved = save.go = true; save.far = Math.max(save.far || 0, S.leg); persist();
  }
  function openGate() { S.gate = 1; S.forest.lit = S.forest.lamps; for (const g of S.gems) g.pull = true; toast(`포털 개방 · 다음 지역: ${MAPS[TRIP[S.leg + 1]].name}`); beep('joint'); ring(GATE.x, GATE.y, 300, .9, '#ffe08a', true); }
  function updateGate(dt) {
    const live = alive();
    if (S.done >= need() && !S.gate && !S.boss) { if (!GUARD.includes(S.leg) || S.bossStage) openGate(); else if (live.some((p) => Math.hypot(p.x, p.y) < 300)) { S.bossStage = S.leg === LAST ? 2 : 1; spawnBoss(S.leg === LAST); } return; }
    if (!S.gate) return; const inside = live.filter((p) => dist(p, GATE) < 78);
    if (inside.length && inside.length === live.length) { if ((S.inGate += dt) > 1) travel(); } else { S.inGate = 0; if (inside.length && (S.gateSay = (S.gateSay || 0) - dt) <= 0) { S.gateSay = 2.5; note(GATE.x, GATE.y + 40, '파트너 대기', 1.6); } }
  }
  function lookAround() { // 지나간 길은 지도에 남고, 처음 가 본 곳에는 보상
    if (!S.land || (S.lookIn = (S.lookIn || 0) - 1) > 0) return; S.lookIn = 6;
    for (const p of S.players) {
      for (const c of S.land.nodes) if (!S.seen.has(c.id) && !c.plain && nodeGap(c, p.x, p.y) < (c.hw ? -20 : 10)) {
        S.seen.add(c.id); if (isGuest() || c.id === PZ || c.court) continue; note(c.x, c.y - 40, '새로운 장소 발견', 1.6); beep('up'); ring(c.x, c.y, c.r, .6, '#ffe08a');
        for (let i = 0; i < 5; i++) gem(c.x + rand(-60, 60), c.y + rand(-60, 60), 1 + Math.floor(S.leg / 2)); if (Math.random() < .4) S.gems.push({ uid: ++S.uid, x: c.x, y: c.y, heart: true, phase: 0 });
      }
      for (const g of S.land.segs) { const k = 'r' + g.id; if (S.seen.has(k)) continue; if (onSeg(p, g)) S.seen.add(k); }
    }
  }
  const onSeg = (p, g) => { const vx = g.b.x - g.a.x, vy = g.b.y - g.a.y, u = ((p.x - g.a.x) * vx + (p.y - g.a.y) * vy) / (vx * vx + vy * vy || 1); return u > .3 && u < .7 && Math.hypot(p.x - g.a.x - vx * u, p.y - g.a.y - vy * u) < g.w; };
  function toast(text) {
    emit(['t', text]);
    $('toast').textContent = text; $('toast').classList.remove('hidden'); S.toast = 2.6; }

  const alive = () => S.players.filter((p) => !p.down);
  function nearestPlayer(o) { let best = null, bd = Infinity; for (const p of S.players) { if (p.down) continue; const d = dist(p, o); if (d < bd) { bd = d; best = p; } } return best; }
  const targets = () => (S.boss ? [...S.foes, S.boss] : S.foes);

  /* ───────── 적 ───────── */
  const FOE_LOOK = { mote: { r: 12, color: '#e0796b', dark: '#8f4452' }, runner: { r: 10, color: '#eab04e', dark: '#8b5734' }, bramble: { r: 19, color: '#9a8fd6', dark: '#4c4270' }, spitter: { r: 14, color: '#5fb3a1', dark: '#24584f' },
    thief: { r: 13, color: '#8f8a9c', dark: '#3f3b4d' }, bomb: { r: 13, color: '#f59a36', dark: '#7a4a1c' }, shaman: { r: 15, color: '#5d9bd0', dark: '#2b4a78' }, crab: { r: 17, color: '#e8705a', dark: '#c9a070' }, nest: { r: 22, color: '#8a5a3c', dark: '#5b3a2a' }, twin: { r: 14, color: '#f3f8fc', dark: '#5b7fa8' } };
  const bossLook = (b, final) => Object.assign(b, { final, r: final ? 46 : 33, reach: final ? 150 : 112, color: final ? '#b85c50' : '#c98560', dark: final ? '#5b2c3b' : '#6f4236', name: here().bosses[+final] });
  const edgePoint = (extra) => edgeAt(extra);
  function edgeAt(extra = 30) {
    if (S.online) { // 각자 화면을 보므로 한 명 둘레에서, 다른 한 명 코앞은 피해서
      const c = pick(alive()) || S.players[0]; let q;
      for (let k = 0; k < 6; k++) { const a = rand(0, TAU); q = { x: c.x + Math.cos(a) * 640, y: c.y + Math.sin(a) * 640 }; if (S.players.every((p) => dist(p, q) > 420)) break; }
      return q;
    }
    const a = rand(0, TAU), r = Math.min(900, Math.hypot(W, H) / 2 / S.cam.z + extra);
    return { x: S.cam.x + Math.cos(a) * r, y: S.cam.y + Math.sin(a) * r };
  }
  function spawnFoe(force) {
    if (S.foes.length > 130) return;
    const T = threat(), t = T * PACE, roll = Math.random(), D = S.D;
    let kind = 'mote';
    if (t > 28 && roll > .62) kind = 'runner';
    if (t > 52 && roll > .86) kind = 'bramble';
    if (t > 60 && roll > .9) kind = 'spitter';
    if (S.legT > (S.leg ? 20 : 45) && Math.random() < .075 && S.foes.filter((f) => f.kind === here().foe).length < 6) kind = here().foe; if (force) kind = force;
    const base = {
      thief: { hp: 44 + t * .3, speed: 104, damage: 5, xp: 4 }, bomb: { hp: 34 + t * .25, speed: 72, damage: 17, xp: 3 }, shaman: { hp: 74 + t * .5, speed: 46, damage: 8, xp: 5 }, crab: { hp: 62 + t * .5, speed: 44, damage: 13, xp: 4 }, nest: { hp: 60 + t * .5, speed: 0, damage: 0, xp: 5 }, twin: { hp: 52 + t * .35, speed: 58, damage: 11, xp: 3 },
      mote: { hp: 22 + t * .2, speed: 50 + Math.min(26, t * .12), damage: 9, xp: 1 },
      runner: { hp: 15 + t * .14, speed: 92 + Math.min(28, t * .11), damage: 7, xp: 1 },
      bramble: { hp: 78 + t * .6, speed: 36 + Math.min(15, t * .07), damage: 16, xp: 4 },
      spitter: { hp: 46 + t * .3, speed: 44, damage: 10, xp: 3 }
    }[kind];
    const elite = T > 60 && Math.random() < D.elite, big = elite ? 3 : 1; if (elite) base.xp *= 4;
    base.hp *= 1 + S.leg * .14; base.damage *= 1 + S.leg * .07; // 뒤 지역일수록 세짐
    const make = () => ({ kind, id: ++S.uid, ...edgePoint(), ...FOE_LOOK[kind], ...base, elite, r: FOE_LOOK[kind].r * (elite ? 1.4 : 1), hp: base.hp * (S.duo ? 1.3 : 1) * D.hp * big, damage: base.damage * (S.duo ? 1.6 : 1) * D.dmg * (elite ? 1.4 : 1), speed: base.speed * (S.duo ? 1.22 : 1) * D.speed, maxHp: base.hp * (S.duo ? 1.3 : 1) * D.hp * big, hit: 0, bite: rand(0, .4), phase: rand(0, 7), stun: 0, kx: 0, ky: 0, shoot: rand(1, 3), sp: 0 });
    const f = make(); S.foes.push(f); if (kind === 'twin') { const g = make(); g.x = f.x + 34; g.y = f.y; f.mate = g; g.mate = f; S.foes.push(g); }
  }
  /* 맵마다 다른 몬스터: 도둑 · 폭탄 · 주술사 · 방패 소라게 · 쌍둥이 */
  function faceUp(f, dt) { if (f.kind !== 'crab') return; const p = nearestPlayer(f); if (!p) return; const to = Math.atan2(p.x - f.x, p.y - f.y); if (f.face === undefined) f.face = to; const d = Math.atan2(Math.sin(to - f.face), Math.cos(to - f.face)); f.face += clamp(d, -1.1 * dt, 1.1 * dt); }
  function boom(f, all) { ring(f.x, f.y, 100, .35, '#ffb347', true); burst(f.x, f.y, '#ff9a3d', 16, 240); S.shake = Math.max(S.shake, 5); beep('hit'); const n = area(f.x, f.y, 100, (o) => { if (o !== f) { hurt(o, pow(70, 8), f.by); react(o, 'wind', f, 1); } }); if (S.mode !== 'playing') return; if (all) for (const p of S.players) if (dist(p, f) < 100) { strike(p, f.damage); if (S.mode !== 'playing') return; } moment(n * 4, `폭탄 ${n}마리 적중`, f.x, f.y); }
  function special(f, p, d, ux, uy, dt) { // true면 이번 움직임을 스스로 끝냄
    if (f.kind === 'nest' || f.q === 2) return true;
    if (f.kind === 'bomb') { if (f.sp > 0) { f.sp -= dt; if (f.sp <= 0) { f.dead = true; S.kills++; boom(f, true); } return true; } if (d < 62) { f.sp = .95; note(f.x, f.y - 24, '폭발 주의', .8); } return false; }
    if (f.kind === 'thief') { // 경험치를 훔쳐 달아남. 잡으면 두 배로 돌려받음
      if (f.sp > 0) { f.x -= ux * f.speed * 1.12 * dt; f.y -= uy * f.speed * 1.12 * dt; if (d > 640) { f.dead = true; toast('경험치 도난'); } return true; }
      if (d < f.r + p.r + 4) { f.sp = 1; f.bite = 1.2; f.loot = Math.min(6 + S.leg * 2, Math.floor(S.xp)); S.xp -= f.loot; note(f.x, f.y - 26, '경험치 도난 · 추격 필요', 1.4); beep('down'); return true; } return false;
    }
    if (f.kind === 'shaman') { if ((f.shoot -= dt) <= 0) { f.shoot = 3; let n = 0; for (const o of S.foes) if (o !== f && !o.dead && o.hp < o.maxHp && dist(o, f) < 170) { n++; o.hp = Math.min(o.maxHp, o.hp + o.maxHp * .22); } ring(f.x, f.y, 170, .5, '#9fe0a0'); if (n) note(f.x, f.y - 30, '적 회복', .8); } if (d < 210) { f.x -= ux * f.speed * .5 * dt; f.y -= uy * f.speed * .5 * dt; return true; } return false; }
    if (f.kind === 'twin' && f.sp > 0) { f.sp -= dt; if (f.sp <= 0 && S.foes.length < 125) { const g = { ...f, id: ++S.uid, x: f.x + rand(-30, 30), y: f.y + 24, hp: f.maxHp * .6, xp: 0, sp: 0, mate: f, dead: false, kx: 0, ky: 0, born: 0 }; f.mate = g; f.sp = 0; S.foes.push(g); ring(f.x, f.y, 60, .4, '#cfeaff', true); note(f.x, f.y - 28, '쌍둥이 부활', 1); } }
    return false;
  }
  function pushWall(f, dt) { // 제주 돌담: 적은 돌아가고 강아지는 뛰어넘음
    for (const w of WALLS) { const sn = Math.sin(w.a), cs = Math.cos(w.a), along = (f.x - w.x) * cs - (f.y - w.y) * sn, off = (f.x - w.x) * sn + (f.y - w.y) * cs, gap = f.r + 12; if (Math.abs(along) > w.r + f.r || Math.abs(off) > gap) continue; const k = (off < 0 ? -gap : gap) - off, s = (along < 0 ? -1 : 1) * f.speed * .8 * dt; f.x += sn * k + cs * s; f.y += cs * k - sn * s; }
  }
  function spawnBoss(final) {
    const hp = (final ? 2600 : 820) * (S.duo ? 1.8 : .4) * (1 + S.level * .02) * (1 + S.leg * .12) * S.D.boss;
    S.boss = { kind: 'boss', ...bossLook({}, final), x: 0, y: -70, hp, maxHp: hp, speed: (final ? 60 : 54) * S.D.speed, damage: (final ? 22 : 17) * S.D.dmg, xp: 14, hit: 0, bite: 1, slam: 3.4, windup: 0,
      dash: 6, dashing: 0, stun: 0, kx: 0, ky: 0 };
    $('bossHud').classList.remove('hidden');
    toast(final ? `최종 보스 출현: ${here().bosses[1]}` : `문지기 출현: ${here().bosses[0]}`); beep('boss'); S.shake = 6;
  }

  /* ───────── 공격 ───────── */
  function hurt(foe, amount, owner, from) {
    if (foe.dead) return;
    if (owner) amount *= (owner.counter > 0 ? 2 : 1) * (owner.cheer > 0 ? owner.cheerX || 1.4 : 1) * (owner.rel.includes('rage') ? 1 + 1.2 * (1 - owner.hp / owner.maxHp) : 1) * (S.near && owner.rel.includes('twin') ? 1.8 : 1); if (owner && owner.own.reach >= 2) foe.slow = .8;
    if (foe.kind === 'crab' && owner && foe.face !== undefined && !(foe.stun > 0 || foe.ice > 0 || foe.bub > 0 || foe.h > 0)) { const a = Math.atan2(owner.x - foe.x, owner.y - foe.y) - foe.face; if (Math.cos(a) > .3) { amount *= .22; if (Math.random() < .25) note(foe.x, foe.y - 26, '방어', .5); } }
    foe.hp -= amount; foe.hit = .12; if (owner) foe.by = owner;
    if (from && foe !== S.boss) { const d = dist(foe, from) || 1; foe.kx += (foe.x - from.x) / d * 55; foe.ky += (foe.y - from.y) / d * 55; } if (foe.q) foe.hold = 0;
    if (foe.hp <= 0) defeat(foe);
  }
  function defeat(foe) {
    foe.dead = true; S.kills++; const by = foe.by; if (by) { by.kills++; if (by.rel.includes('drain') && !by.down) by.hp = Math.min(by.maxHp, by.hp + 2); if (by.own.power >= 2 && !foe.chain) S.later.push({ t: .06, fn: () => { ring(foe.x, foe.y, 78, .3, '#ffb347', true); area(foe.x, foe.y, 78, (o) => { o.chain = o.hp < pow(16, 5); hurt(o, pow(16, 5), by); }); } }); if (by.rel.includes('storm') && ++by.storm % 25 === 0) S.later.push({ t: .05, fn: () => bolts(by, by, 6, 520, pow(70, 15)) }); }
    if (foe.kind === 'thief' && foe.sp > 0) { for (let k = 0; k < 4; k++) gem(foe.x + rand(-20, 20), foe.y + rand(-20, 20), Math.ceil((foe.loot || 2) / 2)); note(foe.x, foe.y - 20, '경험치 회수', 1.2); beep('up'); }
    if (foe.kind === 'twin' && foe.mate && !foe.mate.dead) foe.mate.sp = 3;
    if (foe.kind === 'bomb') { S.later.push({ t: .05, fn: () => boom(foe, false) }); }
    burst(foe.x, foe.y, foe.color, foe.r > 16 ? 14 : 7, 130);
    if (S.duo && alive().length === 2) S.gauge = Math.min(100, S.gauge + (S.near ? .62 : .25) * S.bond);
    if (foe === S.boss) {
      S.boss = null; $('bossHud').classList.add('hidden'); S.shake = 10;
      if (foe.final) { moment(34, `최종 보스 ${here().bosses[1]} 처치`, foe.x, foe.y); render(); finish(true); return; }
      for (let k = 0; k < 10; k++) gem(foe.x + rand(-50, 50), foe.y + rand(-50, 50), 2);
      S.gems.push({ uid: ++S.uid, x: foe.x, y: foe.y, heart: true, phase: 0 }); openGate();
      return;
    }
    if (Math.random() < .028) S.gems.push({ uid: ++S.uid, x: foe.x, y: Math.max(here().top + 8, foe.y), heart: true, phase: 0 }); else if (foe.xp) gem(foe.x, foe.y, foe.xp);
  }
  function bolts(p, at, n, r, dmg) { // 하늘에서 떨어지는 번개
    const near = targets().filter((f) => !f.dead && dist(f, at) < r).sort(() => Math.random() - .5).slice(0, n); if (near.length) { beep('hit'); S.shake = Math.max(S.shake, 4); }
    for (const f of near) { swing(p, 0, 'b', 0, 60, f.x, f.y); ring(f.x, f.y, 52, .3, '#bfe0ff', true); hurt(f, dmg, p); f.stun = Math.max(f.stun, .3); if (S.mode !== 'playing') return; }
  }
  const gem = (x, y, xp) => S.gems.push({ uid: ++S.uid, x, y: Math.max(here().top + 8, y), xp, phase: rand(0, 7) });

  function attack(p, dt) {
    const id = p.b.id;
    p.cool -= dt; if (p.cool > 0) return; if (armed(p)) { melee(p); return; }
    let foe = null, bd = p.range;
    for (const f of targets()) { const d = dist(f, p) - f.r; if (d < bd) { bd = d; foe = f; } }
    if (!foe) return;
    p.cool = p.cadence * quick(p);
    if (id === 'pome') {
      ring(p.x, p.y, p.range * (1 + p.extra * .12), .32, p.b.glow); if (Math.random() < .3) note(p.x, p.y - 30, '짖기', .6);
      const reach = p.range * (1 + p.extra * .12);
      for (const f of targets()) if (dist(f, p) < reach + f.r) { hurt(f, p.damage * (1 + p.extra * .25), p, p); react(f, 'wind', p, .8); if (S.mode !== 'playing') return; }
      return;
    }
    const a = Math.atan2(foe.y - p.y, foe.x - p.x);
    const count = { husky: 1, malti: 1, poodle: 3 }[id] + p.extra;
    const gap = id === 'poodle' ? .2 : .13;
    for (let k = 0; k < count; k++) {
      const b = a + (k - (count - 1) / 2) * gap, v = { husky: 360, malti: 540, poodle: 500 }[id];
      S.shots.push({ uid: ++S.uid, p, id, x: p.x, y: p.y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, a: b, r: (id === 'husky' ? 8 : 6) * p.big, damage: p.damage, pierce: p.own.many >= 2 ? 2 : 0, life: p.range / v + .15, hits: new Set() });
    }
  }
  function ring(x, y, max, life, color, wide) { S.rings.push({ x, y, r: 10, max, life, full: life, color, wide }); emit(['r', Math.round(x), Math.round(y), Math.round(max), life, color, wide ? 1 : 0]); }
  function note(x, y, text, life) { S.notes.push({ x, y, text, life }); emit(['n', Math.round(x), Math.round(y), text, life]); }
  function burst(x, y, color, n, power) {
    if (n > 4) emit(['b', Math.round(x), Math.round(y), color, n, power]);
    if (S.bits.length > 420) return;
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(power * .3, power); S.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(.25, .55), r: rand(1.5, 3.6), color }); }
  }

  /* ───────── 광장: 퀘스트를 깰 때마다 등불이 켜짐 ───────── */
  const newForest = () => ({ wave: 1, houses: 2, trees: 6, lamps: 12, lit: 2 });
  const slot = (i, n, r, turnBy = 0) => { const a = i / n * TAU + turnBy; return { x: Math.cos(a) * r, y: Math.sin(a) * r * .92 }; };
  const HOUSE_AT = [4, 2, 6, 0, 5, 1, 3].map((i) => { const a = Math.PI * (.93 + i / 6 * 1.14); return { x: Math.cos(a) * 128, y: Math.sin(a) * 104 + 8 }; }), LAMP_AT = Array.from({ length: 30 }, (_, i) => (i < 12 ? slot(i, 12, 64, .26) : slot(i - 12, 18, 158, .1)));
  const TREE_AT = Array.from({ length: 30 }, (_, k) => { const i = k * 11 % 30, a = Math.PI * (.9 + (i % 10) / 9 * 1.2 + (i % 3) * .03), q = 222 + Math.floor(i / 10) * 52; return { x: Math.cos(a) * q * 1.08, y: Math.sin(a) * q * .84 }; }); // 앞쪽은 비워 둬서 싸움이 보이게

  /* ───────── 맞은 느낌: 스킬마다 다른 반응 ───────── */
  const freeze = (sec, shake) => { S.freeze = sec; S.shake = Math.max(S.shake, shake); emit(['z', sec, shake]); };
  function react(foe, kind, from, power = 1) {
    const d = dist(foe, from) || 1, ux = (foe.x - from.x) / d, uy = (foe.y - from.y) / d;
    if (foe === S.boss) { if (kind === 'fire') foe.burn = 1.6; if (kind === 'ice') foe.ice = .35; return; }
    if (kind === 'ice') { foe.ice = .95 * Math.min(1.5, power); foe.kx = ux * 190 * power; foe.ky = uy * 190 * power; }
    else if (kind === 'wind') { foe.vz = 165 * Math.sqrt(power); foe.h = Math.max(1, foe.h || 0); foe.kx = ux * 150 * power; foe.ky = uy * 150 * power; }
    else if (kind === 'fire') { foe.burn = 2.2; foe.kx += ux * 45; foe.ky += uy * 45; }
    else if (kind === 'bubble' && Math.random() < .24 * power) foe.bub = .85;
    if (foe.dead) foe.dead = true;
  }
  function suffer(f, dt) { // 이어지는 반응. true면 이번엔 스스로 못 움직임
    let stuck = false;
    if (f.ice > 0) { f.ice -= dt; stuck = f !== S.boss; if (Math.random() < dt * 9) puff(f, '#dff6ff'); }
    if (f.burn > 0) { f.burn -= dt; f.tick = (f.tick || 0) - dt; if (f.tick <= 0) { f.tick = .4; hurt(f, 3 + S.level * .6, f.by); } }
    if (f.bub > 0) { f.bub -= dt; stuck = true; }
    if (f.h > 0) { f.h += f.vz * dt; f.vz -= 520 * dt; stuck = true; if (f.h <= 0) { f.h = 0; f.land = .16; burst(f.x, f.y, '#dfe9c4', 4, 70); hurt(f, (f.fall || 0) + 6 + S.level, f.by); f.fall = 0; } }
    return stuck;
  }
  const puff = (f, color) => { if (S.bits.length < 400) S.bits.push({ x: f.x + rand(-8, 8), y: f.y + rand(-6, 6), vx: rand(-14, 14), vy: rand(-46, -18), life: rand(.35, .7), r: rand(2.4, 4.6), color }); };

  /* ───────── 버튼 4개: 구르기 · 기술 1 · 기술 2 · 필살기 ───────── */
  const ROLL = .28, UNLOCK = [1, 1, 3, 6]; // 구르는 시간, 열리는 레벨
  const ZONES = ['whirl', 'fire', 'wall', 'typhoon', 'dome', 'bones', 'snow', 'spark', 'hole', 'storm', 'lawn', 'ember', 'orbit', 'volcano', 'bigbone', 'rime', 'cage', 'roll', 'tower', 'ball', 'spin', 'flurry', 'reel', 'guardian'];
  const rollDef = { name: '구르기', short: '구르기', wait: 1.5 };
  const SK = { // ups: [이름, 설명, 버튼 글자]
    pome: [rollDef, { name: '크게 짖기', short: '짖기', wait: 9, ups: [['직선 음파', '멀리까지 뻗어 적을 한 줄로 날려 버림', '음파'], ['세 번 메아리', '점점 커지는 짖기 3번', '메아리'], ['호통', '4초 동안 적끼리 싸움', '호통']] },
      { name: '회오리', short: '회오리', wait: 13, ups: [['블랙홀', '넓은 범위의 적을 빨아들인 뒤 폭발', '블랙홀'], ['따라오는 회오리', '7초 동안 내 주변을 지키는 회오리', '동행'], ['갈라지는 회오리', '앞으로 퍼져 나가는 회오리 3개', '세 갈래']] }, { name: '태풍', short: '태풍', wait: 40, ups: [['번개 태풍', '태풍이 도는 동안 번개가 계속 낙하', '번개'], ['태풍 비행', '모두 무적 상태로 빠르게 이동', '비행']] }],
    malti: [rollDef, { name: '삑삑이 장난감', short: '삑삑이', wait: 12, ups: [['튕기는 공', '적 사이를 12번 튕기는 공', '탱탱볼'], ['붙는 폭탄', '가까운 적 5마리에 폭탄 부착', '폭탄'], ['춤추는 인형', '모여든 적을 5초 동안 춤추게 함', '인형']] },
      { name: '거품 방패', short: '방패', wait: 14, ups: [['반사 방패', '막을 때마다 주변 적에게 큰 피해', '반사'], ['둘이 쓰는 큰 방패', '방어량 2배, 모두 체력 회복', '큰 방패'], ['터지는 방패', '방패가 끝날 때 크게 폭발', '폭발']] }, { name: '거대 비눗방울', short: '큰 방울', wait: 42, ups: [['띄우는 방울', '화면의 적을 모두 띄웠다가 떨어뜨림', '띄우기'], ['시간 정지', '4초 동안 모든 적 정지', '정지']] }],
    poodle: [rollDef, { name: '핥기', short: '핥기', wait: 14, ups: [['회복 꽃밭', '8초 동안 체력을 채우는 꽃밭', '꽃밭'], ['불붙은 공격', '모두 7초 동안 공격력 90% 증가', '불꽃'], ['응급 처치', '파트너 즉시 부활 또는 체력 60% 회복', '응급']] },
      { name: '불길', short: '불길', wait: 12, ups: [['불타는 발자국', '6초 동안 지나간 길에 불길', '발자국'], ['불 고리', '7초 동안 몸을 도는 불', '불 고리'], ['화산', '땅에서 솟아 주변에 불덩이 발사', '화산']] }, { name: '뼈다귀 비', short: '뼈다귀 비', wait: 40, ups: [['거대 뼈다귀', '하늘에서 떨어지는 초대형 한 방', '초대형'], ['쫓아가는 불뼈', '적을 따라가는 불뼈다귀 18개', '유도탄']] }],
    husky: [rollDef, { name: '썰매 돌진', short: '썰매', wait: 7, ups: [['튕기는 썰매', '다음 적에게 방향을 바꿔 4번 돌진', '4연속'], ['얼음길', '지나간 길에 적을 얼리는 빙판', '얼음길'], ['함께 썰매', '가까운 파트너와 함께 2배 피해로 돌진', '함께']] },
      { name: '얼음벽', short: '얼음벽', wait: 13, ups: [['얼음 감옥', '앞쪽의 적을 가두고 얼림', '감옥'], ['굴러가는 눈덩이', '점점 커지며 적을 깔아뭉갬', '눈덩이'], ['얼음탑', '10초 동안 자동으로 공격하는 탑', '얼음탑']] }, { name: '눈사태', short: '눈사태', wait: 40, ups: [['사방 눈사태', '네 방향으로 동시에 눈사태', '사방'], ['모두 얼리기', '주변의 모든 적을 5초 동안 얼림', '빙하기']] }]
  };
  const ahead = (p, a, d) => ({ x: p.x + Math.sin(a) * d, y: p.y + Math.cos(a) * d });
  function aim(p) { // 가장 가까운 적 쪽으로. 없으면 보는 쪽
    let best = null, bd = 460; for (const f of targets()) { const d = dist(f, p); if (!f.dead && d < bd) { bd = d; best = f; } }
    return best ? Math.atan2(best.x - p.x, best.y - p.y) : p.yaw;
  }
  function area(x, y, r, fn) { let n = 0; for (const f of targets()) { if (f.dead || Math.hypot(f.x - x, f.y - y) > r + f.r) continue; n++; fn(f); if (S.mode !== 'playing') break; } return n; }
  const zone = (type, at, by, o) => S.zones.push({ uid: ++S.uid, type, x: at.x, y: at.y, a: 0, tick: 0, every: .4, by, hits: new Set(), ...o });
  const pow = (base, per) => base + S.level * per;
  function bark(p, r) {
    ring(p.x, p.y, r, .45, '#eafbe0', true); ring(p.x, p.y, r * .64, .32, p.b.glow, true); beep('joint');
    const n = area(p.x, p.y, r, (f) => { hurt(f, pow(26, 7), p); react(f, 'wind', p, 2.1); }); if (S.mode !== 'playing') return;
    freeze(.1, 9); moment(n * 4, `${nameOf(p.i)} · 크게 짖기 ${n}마리 적중`, p.x, p.y);
  }
  function giveShield(p, amount, pop) { p.shield = Math.max(p.shield, amount); p.shieldFor = 7; p.shieldPop = pop === 2; p.shieldRe = pop === 0; ring(p.x, p.y, 60, .5, '#a8f0fb', true); note(p.x, p.y - 30, '거품 방패', 1); }
  function endShield(p) { p.shield = 0; p.shieldFor = 0; burst(p.x, p.y, '#d9fbff', 12, 150); if (p.shieldPop) { ring(p.x, p.y, 210, .4, '#a8f0fb', true); area(p.x, p.y, 210, (f) => { hurt(f, pow(70, 16), p); react(f, 'wind', p, 1.8); }); } }
  const CAST = { // u: 고른 진화. -1이면 처음 기술
    pome: [null, (p, u) => {
      if (u === 0) { const a = aim(p); for (let k = 1; k < 7; k++) { const c = ahead(p, a, k * 82); ring(c.x, c.y, 40 + k * 7, .28 + k * .05, k % 2 ? '#eafbe0' : p.b.glow, true); } beep('joint'); const n = lineHit(p, a, 520, 62, pow(85, 22), 'wind', 2.4); if (S.mode !== 'playing') return; freeze(.1, 10); moment(n * 4, `${nameOf(p.i)} · 직선 음파 ${n}마리 적중`, p.x, p.y); return; }
      if (u === 1) { bark(p, 200); for (const [q, r] of [[.55, 290], [1.1, 390]]) S.later.push({ t: q, fn: () => { if (!p.down) bark(p, r); } }); return; }
      if (u === 2) { ring(p.x, p.y, 330, .5, '#e08bff', true); beep('joint'); const n = area(p.x, p.y, 330, (f) => { hurt(f, pow(14, 4), p); if (f !== S.boss) f.mad = 4; }); if (S.mode !== 'playing') return; freeze(.08, 8); moment(n * 3, `호통 · ${n}마리 혼란`, p.x, p.y); return; }
      bark(p, 235); },
      (p, u) => { beep('up'); const a = aim(p), at = ahead(p, a, 150); if (u === 0) zone('hole', at, p, { life: 3.4, r: 320, dmg: pow(8, 2.2) }); else if (u === 1) zone('whirl', p, p, { life: 7, r: 170, dmg: pow(9, 2.4), on: p }); else if (u === 2) for (const d of [-.55, 0, .55]) zone('whirl', ahead(p, a + d, 60), p, { life: 2.8, r: 150, dmg: pow(9, 2.4), vx: Math.sin(a + d) * 170, vy: Math.cos(a + d) * 170 }); else zone('whirl', at, p, { life: 3.2, r: 185, dmg: pow(7, 1.8) }); },
      (p, u) => { zone(u === 0 ? 'storm' : 'typhoon', p, p, { life: u === 1 ? 6 : 5, r: u === 0 ? 320 : 290, dmg: pow(14, 4), every: .45, fly: u === 1 }); beep('boss'); freeze(.08, 9); }],
    malti: [null, (p, u) => {
      if (u === 0) { zone('ball', p, p, { life: 6, r: 20, dmg: pow(30, 8), hop: 12 }); beep('up'); return; }
      if (u === 1) { const near = targets().filter((f) => !f.dead && dist(f, p) < 420).sort((x, y) => dist(x, p) - dist(y, p)).slice(0, 5); for (const f of near) S.lures.push({ uid: ++S.uid, x: f.x, y: f.y, life: 1.3, by: p, big: 1.25, on: f }); beep('pick'); if (!near.length) p.cd[1] = 1; return; }
      S.lures.push({ uid: ++S.uid, ...ahead(p, p.yaw, 95), life: u === 2 ? 5 : 4.2, by: p, big: u === 2 ? 1.5 : 1, dance: u === 2 }); beep('pick'); },
      (p, u) => { const mate = S.players.find((q) => q !== p && !q.down), n = pow(45, 6), full = u === 1; giveShield(p, full ? n * 2 : mate ? n * .5 : n, u); if (mate) giveShield(mate, full ? n * 2 : n, u); if (full) for (const q of S.players) if (!q.down) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * .25); beep('up'); },
      (p, u) => { beep('joint');
        if (u === 0) { ring(p.x, p.y, 560, .8, '#d9fbff', true); const n = area(p.x, p.y, 560, (f) => { hurt(f, pow(46, 12), p); if (f !== S.boss) { f.vz = 330; f.h = Math.max(1, f.h || 0); f.fall = pow(60, 14); } }); if (S.mode !== 'playing') return; freeze(.12, 12); moment(n * 4, `띄우는 방울 ${n}마리 적중`, p.x, p.y); return; }
        if (u === 1) { ring(p.x, p.y, 900, 1, '#bfe0ff', true); ring(p.x, p.y, 600, .8, '#ffffff', true); for (const f of targets()) f.stun = f === S.boss ? 2.4 : 4; for (const s of S.shots) if (s.foe) s.life = 0; S.slowmo = Math.max(S.slowmo, 1); freeze(.15, 8); toast('시간 정지'); return; }
        zone('dome', p, p, { life: 4, r: 230, every: .3 }); freeze(.08, 6); }],
    poodle: [null, (p, u) => { beep('up');
      if (u === 0) { zone('lawn', p, p, { life: 8, r: 150, every: .5 }); ring(p.x, p.y, 150, .6, '#ffb3bd', true); return; }
      for (const q of S.players) {
        if (q.down) { if (S.revives > 0) q.revive = u === 2 ? .999 : Math.min(.95, q.revive + .5); if (u === 2 && S.revives > 0) q.aid = .3; continue; }
        const k = u === 2 ? .6 : .3; q.hp = Math.min(q.maxHp, q.hp + q.maxHp * k); if (u === 1) { q.cheer = 7; q.cheerX = 1.9; } if (u === 2) q.safe = Math.max(q.safe, 2); ring(q.x, q.y, 70, .6, u === 1 ? '#ff9a4d' : '#ffb3bd', true); burst(q.x, q.y, u === 1 ? '#ff9a3d' : '#ff9fae', 14, 130); note(q.x, q.y + 74, u === 1 ? '공격력 90% 증가' : `체력 +${Math.round(k * 100)}%`, 1.1); } },
      (p, u) => { const a = aim(p); beep('boss'); if (u === 0) { p.trail = 6; p.trailKind = 'ember'; } else if (u === 1) zone('orbit', p, p, { life: 7, r: 105, dmg: pow(13, 3.4), every: .3 }); else if (u === 2) { const at = ahead(p, a, 150); zone('volcano', at, p, { life: 5, r: 270, dmg: pow(32, 8), every: .28 }); area(at.x, at.y, 110, (f) => { hurt(f, pow(50, 12), p); react(f, 'wind', at, 1.6); }); ring(at.x, at.y, 110, .4, '#ff9a3d', true); freeze(.08, 10); } else zone('fire', ahead(p, a, 24), p, { a, life: 4.5, r: 270, dmg: pow(9, 2.2) }); },
      (p, u) => { beep('boss'); if (u === 0) { const c = targets().filter((f) => !f.dead && dist(f, p) < 420).sort((x, y) => dist(x, p) - dist(y, p))[0] || ahead(p, p.yaw, 120); zone('bigbone', c, p, { life: 1, r: 300, dmg: pow(210, 48) }); } else if (u === 1) for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; S.shots.push({ uid: ++S.uid, p, id: 'poodle', home: true, x: p.x, y: p.y, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, r: 11, damage: pow(58, 13), pierce: 2, life: 2.6, hits: new Set() }); } else zone('bones', p, p, { life: 3.4, r: 430, dmg: pow(26, 6), every: .13 }); }],
    husky: [null, (p, u) => { beep('boss'); dashOff(p, p.yaw, .34, pow(34, 8) * (u === 2 ? 2 : u >= 0 ? 1.4 : 1), { dashMode: u, hops: u === 0 ? 3 : 0 }); if (u === 2) { const m = S.players.find((q) => q !== p && !q.down && dist(p, q) < 260); if (m) { m.x = p.x - Math.sin(p.yaw) * 34; m.y = p.y - Math.cos(p.yaw) * 34; dashOff(m, p.yaw, .5, pow(34, 8) * 2); p.dash = .5; } } },
      (p, u) => { const a = aim(p); beep('pick'); if (u === 0) zone('cage', ahead(p, a, 150), p, { life: 3.4, r: 150, every: .5, dmg: pow(12, 3.2) }); else if (u === 1) zone('roll', ahead(p, a, 40), p, { a, life: 2.4, r: 30, dmg: pow(44, 11), every: 9 }); else if (u === 2) zone('tower', ahead(p, a, 80), p, { life: 10, r: 420, every: .45, dmg: pow(24, 6) }); else zone('wall', ahead(p, a, 95), p, { a, life: 5, r: 145, every: .7 }); },
      (p, u) => { const a = aim(p); beep('boss'); freeze(.08, 11); if (u === 0) for (let k = 0; k < 4; k++) zone('snow', ahead(p, a + k * TAU / 4, 20), p, { a: a + k * TAU / 4, life: 1.2, r: 190, dmg: pow(75, 17) }); else if (u === 1) { ring(p.x, p.y, 700, .8, '#dff4ff', true); const n = area(p.x, p.y, 700, (f) => { hurt(f, pow(50, 12), p); f.ice = f === S.boss ? 1.5 : 5; f.kx = f.ky = 0; }); if (S.mode !== 'playing') return; moment(n * 3, `${n}마리 빙결`, p.x, p.y); } else zone('snow', ahead(p, a, -140), p, { a, life: 1.5, r: 250, dmg: pow(70, 15) }); }]
  };
  /* ───────── 무기: 원거리 · 칼 · 주먹 ───────── */
  const WEAPONS = ['range', 'sword', 'fist'], ELEMENT = { pome: 'wind', malti: 'bubble', poodle: 'fire', husky: 'ice' };
  const WEAPON_CARDS = [{ id: 'sword', name: '칼', label: '근접 무기', text: '앞을 넓게 베는 3연속 공격. 세 번째는 회전 베기' }, { id: 'fist', name: '주먹', label: '근접 무기', text: '아주 가까이서 빠른 연타. 세 번째는 적을 날려 보냄' }, { id: 'range', name: '원거리', label: '지금 방식 강화', text: '지금 공격 유지. 공격력 35% 증가' }];
  const WSK = { // 칼과 주먹을 고른 강아지가 레벨 4에 배우는 기술
    sword: [['회전 베기', '칼을 돌려 주변의 적을 계속 베기', '회전'], ['돌진 베기', '앞으로 빠르게 지나가며 크게 베기', '돌진'], ['칼날 날리기', '적을 뚫고 가는 칼날 3개 발사', '칼날']],
    fist: [['연속 펀치', '눈앞의 적에게 12번 연속 펀치', '연타'], ['어퍼컷', '앞의 적을 하늘로 띄우는 강한 한 방', '어퍼컷'], ['땅 내려찍기', '주변의 적에게 큰 피해와 기절', '내려찍기']]
  };
  const armed = (p) => p.wp === 'sword' || p.wp === 'fist';
  function skillOf(p, s) {
    const def = SK[p.b.id][s], u = s ? p.up[s] : -1; if (!s || !(u >= 0)) return { ...def, ic: s ? p.b.id + s : 'roll' };
    const arm = s === 1 && armed(p), up = (arm ? WSK[p.wp] : def.ups)[u] || def.ups[0]; return { name: up[0], short: up[2], wait: arm ? 7.5 : def.wait, ic: arm ? `${p.wp}${u}` : `e-${p.b.id}${s}${u}` };
  }
  function swing(p, a, kind, n, reach, x = p.x, y = p.y) { S.swings.push({ i: p.i, x, y, a, kind, n, reach, life: .2, full: .2 }); emit(['h', p.i, Math.round(a * 100) / 100, kind, n, Math.round(reach), Math.round(x), Math.round(y)]); }
  function melee(p) {
    const fist = p.wp === 'fist', k = p.range / p.b.range, reach = (fist ? 62 : 92) * Math.min(1.9, k) + (fist ? 0 : p.extra * 9); let foe = null, bd = reach + 26;
    for (const f of targets()) { const d = dist(f, p) - f.r; if (!f.dead && d < bd) { bd = d; foe = f; } } if (!foe) { p.cool = .05; return; }
    p.combo = S.time - (p.comboAt || 0) > 1.1 ? 0 : ((p.combo || 0) + 1) % 3; p.comboAt = S.time; const last = p.combo === 2, a = Math.atan2(foe.x - p.x, foe.y - p.y), wide = fist ? .75 : last ? 3.2 : 1.25;
    p.cool = (fist ? .25 : .5) * (p.cadence / p.b.cadence) * (last ? 1.35 : 1) * quick(p); if (!(p.moving > .1)) p.yawTo = a; const far = last && !fist ? reach * 1.25 : reach;
    const dmg = (fist ? 18 : 34) * (p.damage / p.b.damage) * (last ? fist ? 2.6 : 1.7 : 1) * (1 + (fist ? p.extra * .18 : 0)); swing(p, a, fist ? 'f' : 's', p.combo, far); let n = 0;
    for (const f of targets()) {
      if (f.dead || dist(f, p) > far + f.r) continue; const q = Math.atan2(f.x - p.x, f.y - p.y) - a; if (Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) > wide && dist(f, p) > f.r + 18) continue;
      n++; hurt(f, dmg, p, p); react(f, ELEMENT[p.b.id], p, last ? 1.1 : .35); if (last && fist && f !== S.boss) { f.vz = 190; f.h = Math.max(1, f.h || 0); f.kx = Math.sin(a) * 330; f.ky = Math.cos(a) * 330; } burst(f.x, f.y, p.b.light, last ? 7 : 3, last ? 190 : 110); if (S.mode !== 'playing') return;
    }
    if (!n) return; if (S.duo) S.gauge = Math.min(100, S.gauge + .55 * S.bond); beep(last ? 'hit' : 'pick'); if (last) freeze(fist ? .03 : .04, fist ? 3 : 4); else S.shake = Math.max(S.shake, 1.5);
  }
  const quick = (p) => (p.rel.includes('glass') ? .55 : 1) * (p.own.tempo >= 2 && Math.random() < .25 ? .15 : 1);
  function lineHit(p, a, len, w, dmg, kind, power) { const sn = Math.sin(a), cs = Math.cos(a); let n = 0; for (const f of targets()) { const u = clamp((f.x - p.x) * sn + (f.y - p.y) * cs, 0, len); if (f.dead || Math.hypot(f.x - p.x - sn * u, f.y - p.y - cs * u) > w + f.r) continue; n++; hurt(f, dmg, p); react(f, kind, p, power); if (S.mode !== 'playing') break; } return n; }
  const CASTW = {
    sword: [(p) => { zone('spin', p, p, { life: 1.5, r: 125, dmg: pow(17, 4.2) * might(p), every: .14 }); beep('up'); },
      (p) => { dashOff(p, aim(p), .27, pow(64, 15) * might(p)); beep('boss'); },
      (p) => { const a = aim(p); for (const d of [-.3, 0, .3]) S.shots.push({ uid: ++S.uid, p, id: 'blade', x: p.x, y: p.y, vx: Math.sin(a + d) * 520, vy: Math.cos(a + d) * 520, r: 24, damage: pow(40, 9) * might(p), pierce: 99, life: .95, hits: new Set() }); swing(p, a, 's', 2, 110); beep('up'); }],
    fist: [(p) => { zone('flurry', p, p, { life: 1.05, r: 74, dmg: pow(16, 3.6) * might(p), every: .085 }); beep('boss'); },
      (p) => { const a = aim(p), at = ahead(p, a, 60); swing(p, a, 'f', 2, 110); ring(at.x, at.y, 100, .35, '#ffe0b0', true); const n = area(at.x, at.y, 96, (f) => { hurt(f, pow(70, 16) * might(p), p); react(f, 'wind', p, 3.2); }); if (S.mode !== 'playing') return; freeze(.1, 10); beep('joint'); moment(n * 5, `${nameOf(p.i)} · 어퍼컷 ${n}마리 적중`, at.x, at.y); },
      (p) => { for (const [r, t] of [[200, .5], [140, .4], [80, .3]]) ring(p.x, p.y, r, t, '#ffd08a', true); burst(p.x, p.y, '#c9b48a', 18, 280); p.safe = Math.max(p.safe, .5); const n = area(p.x, p.y, 195, (f) => { hurt(f, pow(54, 13) * might(p), p); react(f, 'wind', p, 1); f.stun = f === S.boss ? .7 : 1.9; }); if (S.mode !== 'playing') return; freeze(.1, 12); beep('joint'); moment(n * 4, `${nameOf(p.i)} · 땅 내려찍기 ${n}마리 적중`, p.x, p.y); }]
  };
  const might = (p) => Math.sqrt(p.damage / p.b.damage); // 공격력 카드가 기술에도 절반쯤 먹힘
  function dashOff(p, a, time, dmg, o = {}) { Object.assign(p, { dash: time, dashAng: a, dashDmg: dmg, dashHit: new Set(), dashMode: -1, roll: 0, ...o }); p.safe = Math.max(p.safe, time + .25); freeze(.05, 5); }

  /* ───────── 성장 창: 무기 · 능력치 · 스킬 진화 · 쿨타임 · 합동기 · 유물 ───────── */
  const R2 = (n) => (n < 10 ? Math.round(n * 10) / 10 : Math.round(n));
  const stats = [ // show: 고르기 전후 값, two: 두 번 모으면 붙는 보너스
    { id: 'power', name: '공격력', text: '공격 피해 60% 증가, 공격 크기 증가', show: (p) => [`공격력 ${R2(p.damage)}`, R2(p.damage * 1.6)], two: '처치한 적 폭발', apply: (p) => { p.damage *= 1.6; p.big += .35; } },
    { id: 'tempo', name: '공격 속도', text: '공격 속도 45% 증가', show: (p) => [`초당 ${R2(1 / p.cadence)}회`, `${R2(1.45 / p.cadence)}회`], two: '네 번에 한 번 즉시 추가 공격', apply: (p) => { p.cadence /= 1.45; } },
    { id: 'haste', name: '이동 속도', text: '이동 속도 20% 증가, 빛나는 발자국', show: (p) => [`속도 ${R2(p.speed)}`, R2(p.speed * 1.2)], two: '구르기 쿨타임 절반', apply: (p) => { p.speed *= 1.2; if (p.own.haste === 2) p.cdk[0] *= .5; } },
    { id: 'heart', name: '체력', text: '최대 체력 +70, 체력 전부 회복', show: (p) => [`체력 ${R2(p.maxHp)}`, R2(p.maxHp + 70)], two: '초당 체력 3 회복', apply: (p) => { p.maxHp += 70; if (!p.down) p.hp = p.maxHp; if (p.own.heart === 2) p.regen += 3; } },
    { id: 'reach', name: '사거리', text: '공격 거리 30%, 획득 범위 2배 증가', show: (p) => [`거리 ${R2(p.range)}`, R2(p.range * 1.3)], two: '맞은 적 이동 속도 감소', apply: (p) => { p.range *= 1.3; p.magnet += 75; } },
    { id: 'many', name: '추가 공격', text: '한 번에 나가는 공격 +2', show: (p) => [`추가 ${p.extra}`, p.extra + 2], two: '원거리 공격 적 2마리 관통', apply: (p) => { p.extra += 2; } },
    { id: 'guard', name: '방어력', text: '받는 피해 22% 감소', show: (p) => [`피해 감소 ${Math.round(p.armor * 100)}%`, `${Math.round(Math.min(.6, p.armor + .22) * 100)}%`], two: '피격 시 주변 적 밀쳐냄', apply: (p) => { p.armor = Math.min(.6, p.armor + .22); } },
    { id: 'bond', duo: true, name: '빛줄 강화', text: '합동기 충전 속도 70% 증가', show: () => [`충전 ${Math.round(S.bond * 100)}%`, `${Math.round((S.bond + .7) * 100)}%`], two: '빛줄 피해 3배', apply: () => { S.bond += .7; } }
  ];
  const relics = [
    { id: 'bomb', name: '구르기 폭탄', text: '구르기한 자리에 폭탄 설치' }, { id: 'phoenix', name: '불사조 깃털', text: '쓰러질 때 한 번 체력 60%로 부활' },
    { id: 'twin', duo: true, name: '쌍둥이 목걸이', text: '빛줄로 이어진 동안 공격력 80% 증가' }, { id: 'glass', name: '유리 대포', text: '최대 체력 절반, 공격 속도 80% 증가', apply: (p) => { p.maxHp = Math.round(p.maxHp / 2); p.hp = Math.min(p.hp, p.maxHp); } },
    { id: 'storm', name: '번개 방울', text: '25마리 처치마다 적 6마리에 번개' }, { id: 'rage', name: '붉은 스카프', text: '체력이 낮을수록 공격력 최대 2.2배' }, { id: 'drain', name: '하트 간식', text: '적 처치 시 체력 2 회복' }
  ];
  const JOINTS = {
    cross: { name: '교차 베기', how: '마주 보고 동시에 구르기', text: '마주 보고 동시에 구르면 X자로 크게 베기' }, sling: { name: '새총', how: '끝까지 벌렸다가 동시에 마주 구르기', text: '빛줄을 끝까지 당긴 뒤 동시에 마주 구르면 적을 뚫고 발사' },
    spin: { name: '회오리 줄', how: '한 명은 멈추고 한 명이 한 바퀴 돌기', text: '한 명은 멈추고 한 명이 한 바퀴 돌면 주변을 쓸어버림' }, wrap: { name: '포위 묶기', how: '적을 사이에 두고 갈라졌다 만나기', text: '양쪽으로 갈라졌다가 만나면 안에 든 적을 묶고 폭발' },
    back: { name: '등 맞대기', how: '등을 맞대고 1초 멈추기', text: '등을 맞대고 1초 버티면 5초 동안 공격을 튕겨 냄' }
  };
  const TITLES = { weapon: ['무기 선택', '이제부터 쓸 공격 방식 선택'], stat: ['능력치 선택', '같은 카드 2번 선택 시 보너스 효과'], evo: ['스킬 진화', '스킬이 새로운 기술로 변경'], cool: ['쿨타임 감소', '더 자주 쓸 스킬 선택'], joint: ['합동기 배우기', '서로 다른 카드를 고르면 둘 다 획득'], relic: ['유물 선택', '게임 종료까지 유지되는 특별한 효과'], learn: ['합동기 준비 완료', '둘의 동작으로 발동하는 기술'] };
  const windowAt = (lv) => ({ 2: 'weapon', 4: 'evo1', 6: 'stat', 8: 'evo2', 10: 'cool', 12: 'evo3', 14: 'stat', 16: 'cool' })[lv] || 'stat';
  function levelGain() { // 창은 짝수 레벨에만. 사이 레벨에는 조금씩 저절로 강해짐
    for (const p of S.players) { p.damage *= 1.05; p.maxHp *= 1.03; if (!p.down) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .12); note(p.x, p.y - 44, `레벨 ${S.level}`, 1.1); ring(p.x, p.y, 60, .4, '#ffe08a'); }
    if (S.owe || S.level % 2 === 0) { S.queue.push({ k: S.owe ? 'weapon' : windowAt(S.level), lv: S.level }); S.owe = false; } else beep('up');
    if (S.level === UNLOCK[2]) toast('새 스킬 해금'); else if (S.level === UNLOCK[3]) toast('필살기 해금');
  }
  const some = (pool, n) => { const out = []; while (out.length < Math.min(n, pool.length)) { const u = pick(pool); if (!out.includes(u)) out.push(u); } return out; };
  function offers(k) { // [1P 카드, 2P 카드, 둘이 같은 카드인지]
    const both2 = (list) => [list, list, true];
    if (k === 'weapon') return both2(WEAPON_CARDS.map((c) => ({ ...c, ic: c.id })));
    if (k === 'learn') return both2([{ id: 'cross', name: JOINTS.cross.name, label: '첫 합동기', text: '막대가 가득 차면 마주 보고 동시에 구르기. 0.2초 안에 맞으면 위력 2배', ic: 'cross' }]);
    if (k === 'joint') return both2(some(Object.keys(JOINTS).filter((id) => !S.moves.includes(id)), 3).map((id) => ({ id, name: JOINTS[id].name, label: '합동기', text: JOINTS[id].text, ic: id })));
    if (k === 'relic') return both2(some(relics.filter((r) => (S.duo || !r.duo) && !S.players.some((p) => p.rel.includes(r.id))), 3).map((r) => ({ id: r.id, name: r.name, label: '유물', text: r.text, ic: `x-${r.id}` })));
    if (k === 'stat') return both2(some(stats.filter((u) => S.duo || !u.duo), 3).map((u) => ({ id: u.id, name: u.name, label: '능력치', text: u.text, ic: u.id, sub: S.players.map((p) => { const [a, b] = u.show(p), n = p.own[u.id] || 0; return [`${a} → ${b}`, n === 1 ? `보너스 획득: ${u.two}` : n ? '' : `2번 모으면: ${u.two}`]; }) })));
    const each = S.players.map((p) => {
      if (k === 'cool') return [1, 2, 3].map((s) => { const d = skillOf(p, s), w = R2(d.wait * p.cdr * p.cdk[s]); return { id: s, name: d.name, label: '쿨타임 45% 감소', text: `${w}초 → ${R2(w * .55)}초`, ic: d.ic }; });
      const s = +k[3], arm = s === 1 && armed(p), def = SK[p.b.id][s]; return (arm ? WSK[p.wp] : def.ups).map(([name, text], n) => ({ id: n, name, label: arm ? '새 무기 기술' : `${def.name} 진화`, text, ic: arm ? `${p.wp}${n}` : `e-${p.b.id}${s}${n}` }));
    });
    return [each[0], each[1] || each[0], false];
  }
  function gain(k, p, id) { // 고른 카드를 적용
    if (k === 'weapon') { p.wp = id; if (id === 'range') p.damage *= 1.35; else { p.armor = Math.min(.6, p.armor + .15); p.maxHp += 20; p.hp = Math.min(p.maxHp, p.hp + 20); } }
    else if (k === 'stat') { p.own[id] = (p.own[id] || 0) + 1; stats.find((u) => u.id === id).apply(p); }
    else if (k === 'joint') { if (!S.moves.includes(id)) S.moves.push(id); } else if (k === 'relic') { p.rel.push(id); const r = relics.find((u) => u.id === id); if (r.apply) r.apply(p); }
    else if (k === 'cool') { p.cdk[id] *= .55; p.cd[id] *= .55; } else if (k.startsWith('evo')) { p.up[+k[3]] = id; p.cd[+k[3]] = 0; }
  }

  /* ───────── 합동기: 막대가 찬 뒤 둘의 동작으로 발동 ───────── */
  const newPair = () => ({ trail: [[], []], maxD: 0, trailIn: 0, trailT: 0, taut: 0, tautAt: -9, circ: [0, 0], circT: [0, 0], ang: [null, null], back: 0, last: null });
  const inLoop = (o, poly) => { let hit = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > o.y) !== (b.y > o.y) && o.x < (b.x - a.x) * (o.y - a.y) / (b.y - a.y) + a.x) hit = !hit; } return hit; };
  function updateJoint(dt) {
    const [a, b] = S.players; if (S.gauge < 100 || a.down || b.down) { S.pair = newPair(); a.rollAt = b.rollAt = -9; return; }
    if (!S.taught) { S.taught = true; S.queue.push({ k: 'learn', lv: S.level }); return; }
    const G = S.pair, d = dist(a, b) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, now = S.time, has = (id) => S.moves.includes(id), prev = G.last || [a, b], v = S.players.map((p, i) => Math.hypot(p.x - prev[i].x, p.y - prev[i].y) / Math.max(dt, .001)); G.last = [{ x: a.x, y: a.y }, { x: b.x, y: b.y }];
    if (d > 205 && S.near) { G.taut += dt; if (G.taut > .5) { if (now - G.tautAt > 1 && has('sling')) note((a.x + b.x) / 2, (a.y + b.y) / 2 - 20, '장전 완료', .8); G.tautAt = now; } } else G.taut = 0;
    if (a.rollAt > now - 1 && b.rollAt > now - 1 && a.rollTo > .55 && b.rollTo > .55) {
      const gap = Math.abs(a.rollAt - b.rollAt); a.rollAt = b.rollAt = -9;
      if (gap <= .5) { castJoint(has('sling') && now - G.tautAt < 1.2 ? 'sling' : 'cross', gap <= (S.online ? .3 : .2)); return; } S.gauge = 50; note((a.x + b.x) / 2, (a.y + b.y) / 2 - 20, '타이밍 실패 · 막대 절반 유지', 1.4); beep('down'); return;
    }
    if (has('spin')) for (const i of [0, 1]) { const c = S.players[i], o = S.players[1 - i], g = Math.atan2(o.y - c.y, o.x - c.x), was = G.ang[i]; G.ang[i] = g; if (!S.near || v[i] > 45 || d < 42 || was === null) { G.circ[i] = G.circT[i] = 0; continue; } const q = Math.atan2(Math.sin(g - was), Math.cos(g - was)); if (q * G.circ[i] < -.02) G.circ[i] = G.circT[i] = 0; G.circ[i] += q; if (Math.abs(G.circ[i]) > .2) G.circT[i] += dt; if (Math.abs(G.circ[i]) > 5.8) { castJoint('spin', G.circT[i] < 2.6, c); return; } }
    if (has('wrap')) {
      G.trailT += dt; if ((G.trailIn -= dt) <= 0) { G.trailIn = .1; G.trail[0].push({ x: a.x, y: a.y }); G.trail[1].push({ x: b.x, y: b.y }); if (G.trail[0].length > 80) for (const t of G.trail) t.shift(); } G.maxD = Math.max(G.maxD, d);
      if (d < 60) { if (G.maxD > 130) { const poly = [...G.trail[0], ...G.trail[1].reverse()], inside = targets().filter((f) => !f.dead && inLoop(f, poly)); if (inside.length >= 3 || (S.boss && inside.includes(S.boss))) { castJoint('wrap', G.trailT < 3.2, null, inside); return; } } Object.assign(G, { trail: [[], []], maxD: 0, trailT: 0, trailIn: 0 }); }
    }
    if (has('back')) { const off = [-(Math.sin(a.yaw) * ux + Math.cos(a.yaw) * uy), Math.sin(b.yaw) * ux + Math.cos(b.yaw) * uy], ok = S.players.map((p, i) => { const k = d < 62 && off[i] > .5 && v[i] < 30; p.backAt = k ? p.backAt || now : 0; return k; }); G.back = ok[0] && ok[1] ? G.back + dt : 0; if (G.back > 1) castJoint('back', Math.abs(a.backAt - b.backAt) < .2); }
  }
  function castJoint(id = 'cross', perfect = false, center = null, inside = null) {
    const [a, b] = S.players, x = center ? center.x : (a.x + b.x) / 2, y = center ? center.y : (a.y + b.y) / 2, kinds = [a.b.id, b.b.id], J = JOINTS[id]; S.gauge = 0; S.pair = newPair(); S.stats.joints++; if (perfect) S.stats.perfect = (S.stats.perfect || 0) + 1; beep('joint');
    const power = (95 + S.level * 19) * (kinds.includes('husky') ? 1.35 : 1) * (perfect ? 2 : 1), el = kinds.includes('husky') ? 'ice' : kinds.includes('pome') ? 'wind' : 'fire', yaw = Math.atan2(b.x - a.x, b.y - a.y); let n = 0;
    const smite = (f, k = 1) => { n++; if (kinds.includes('poodle')) f.stun = f === S.boss ? .8 : 1.6; hurt(f, power * k, pick(S.players)); react(f, el, { x, y }, 1.5); };
    for (const p of S.players) { p.safe = Math.max(p.safe, 1); if (kinds.includes('malti')) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .22); burst(p.x, p.y, p.b.light, 14, 220); } if (kinds.includes('pome')) for (const g of S.gems) if (dist(g, { x, y }) < 900) g.pull = true;
    if (id === 'cross') { for (const s of [-1, 1]) swing(a, yaw + s * .7, 'x', 2, 240, x, y); ring(x, y, 240, .5, '#fff3b8', true); for (const f of targets()) if (!f.dead && dist(f, { x, y }) < 240 + f.r) { smite(f); if (S.mode !== 'playing') return; } }
    else if (id === 'sling') { S.players.forEach((p, i) => dashOff(p, i ? yaw + Math.PI : yaw, .62, power * .9)); n = 3; }
    else if (id === 'spin') zone('reel', { x, y }, a, { life: 2.2, r: 210, dmg: power * .36, every: .22 });
    else if (id === 'wrap') { for (const f of inside) { f.bub = f === S.boss ? 0 : 1; f.kx = (x - f.x) * 2; f.ky = (y - f.y) * 2; } S.later.push({ t: .75, fn: () => { ring(x, y, 220, .5, '#ffe08a', true); burst(x, y, '#ffd24d', 30, 340); freeze(.1, 12); for (const f of inside) if (!f.dead && (f === S.boss || S.foes.includes(f))) { smite(f, 1.5); if (S.mode !== 'playing') return; } moment(n * 5, `포위 묶기 ${n}마리 적중`, x, y); } }); ring(x, y, 160, .7, '#fff3b8'); }
    else zone('guardian', { x, y }, a, { life: perfect ? 8 : 5, r: 185, dmg: power * .2, every: .3 });
    freeze(.12, 11); if (n) moment(n * 4 + 6, `${J.name} ${n}마리 적중`, x, y); note(x, y - 50, `${perfect ? '완벽! ' : ''}${J.name}`, 1.7);
  }
  const can = (p, s) => !!p && !p.down && !p.fly && S.level >= UNLOCK[s] && p.cd[s] <= 0 && !(p.dash > 0) && !(p.roll > 0);
  function useSkill(i, s = 1) {
    if (S.mode !== 'playing') return; if (isGuest()) { send({ k: 'k', n: s }); const q = S.players[1]; if (s === 0 && can(q, 0) && !(q.pred > 0)) { const m = moveOf(1); q.rollAng = Math.hypot(m.x, m.y) > .15 ? Math.atan2(m.x, m.y) : q.yaw; q.yawTo = q.yaw = q.rollAng; q.pred = ROLL; q.predAt = performance.now(); q.cd[0] = 1.5; } return; }
    const p = S.players[i]; if (!can(p, s)) return; const def = skillOf(p, s);
    if (s === 0) { const m = moveOf(i); p.rollAng = Math.hypot(m.x, m.y) > .15 ? Math.atan2(m.x, m.y) : p.yaw; p.roll = ROLL; p.cd[0] = def.wait * p.cdk[0]; p.rollAt = S.time; { const o = S.players[1 - i], d = o ? dist(p, o) || 1 : 1; p.rollTo = o && d < 380 ? (Math.sin(p.rollAng) * (o.x - p.x) + Math.cos(p.rollAng) * (o.y - p.y)) / d : 0; } if (p.rel.includes('bomb')) { const at = { x: p.x, y: p.y }; S.lures.push({ uid: ++S.uid, ...at, life: .75, by: p, big: 1.3, quiet: true }); } burst(p.x, p.y, '#e6e3c4', 6, 90); return; }
    p.cd[s] = def.wait * p.cdr * p.cdk[s]; note(p.x, p.y - 44, def.name, 1); if (s === 1 && armed(p) && p.up[1] >= 0) CASTW[p.wp][p.up[1]](p); else CAST[p.b.id][s](p, p.up[s]);
  }
  function perfect(p) { // 맞기 직전에 구르면 적이 느려지고 잠깐 두 배로 세짐
    S.slowmo = 1.1; p.counter = 1.6; p.sharp = 4; S.stats.dodges++; note(p.x, p.y - 40, '완벽 회피! 반격', 1.2); ring(p.x, p.y, 120, .4, '#ffe08a', true); beep('up'); moment(9, `${nameOf(p.i)} · 완벽 회피`, p.x, p.y);
  }
  function updateSkills(dt) {
    for (const l of S.later) { l.t -= dt; if (l.t <= 0) { l.fn(); if (S.mode !== 'playing') return; } } S.later = S.later.filter((l) => l.t > 0);
    for (const p of S.players) {
      p.cd = p.cd.map((c) => Math.max(0, c - dt)); for (const k of ['counter', 'cheer', 'sharp']) p[k] = Math.max(0, p[k] - dt);
      p.fl = (p.own.haste ? 1 : 0) | (p.cheer > 0 ? 2 : 0); if (p.down) { p.shield = p.roll = p.dash = p.trail = 0; continue; }
      if (p.trail > 0) { p.trail -= dt; if ((p.trailIn = (p.trailIn || 0) - dt) <= 0) { p.trailIn = .16; zone('ember', p, p, { life: 2.6, r: 40, dmg: pow(13, 3.2), every: .35 }); } }
      if (p.shield > 0 && (p.shieldFor -= dt) <= 0) { endShield(p); if (S.mode !== 'playing') return; }
      if (!(p.dash > 0)) continue;
      p.dash -= dt; p.x += Math.sin(p.dashAng) * 760 * dt; p.y += Math.cos(p.dashAng) * 760 * dt; stay(p); if (p.dashMode === 1 && (p.trailIn = (p.trailIn || 0) - dt) <= 0) { p.trailIn = .05; zone('rime', p, p, { life: 4, r: 46, dmg: pow(6, 1.6), every: .5 }); } p.yaw = p.yawTo = p.dashAng; p.moving = 1; puff(p, '#e8f7ff'); puff(p, '#bfe4ff');
      for (const f of targets()) if (!p.dashHit.has(f) && dist(f, p) < f.r + 34) { p.dashHit.add(f); hurt(f, p.dashDmg, p); react(f, p.b.id === 'husky' ? 'ice' : ELEMENT[p.b.id] === 'fire' ? 'fire' : 'wind', ahead(p, p.dashAng, -20), 1.7); burst(f.x, f.y, '#ffffff', 5, 200); if (S.mode !== 'playing') return; if (p.dashHit.size === 1) freeze(.1, 8); }
      if (p.dash <= 0 && p.hops > 0) { const next = targets().filter((f) => !f.dead && dist(f, p) < 420 && dist(f, p) > 60).sort((x, y) => dist(x, p) - dist(y, p))[0]; p.hops--; if (next) { p.dashAng = Math.atan2(next.x - p.x, next.y - p.y); p.dash = .3; p.dashHit = new Set(); p.safe = Math.max(p.safe, .5); ring(p.x, p.y, 60, .25, '#dff4ff', true); continue; } }
      if (p.dash <= 0) { ring(p.x, p.y, 90, .3, '#dff4ff', true); moment(p.dashHit.size * 5, `${nameOf(p.i)} · 돌진 ${p.dashHit.size}마리 적중`, p.x, p.y); }
    }
    for (const l of S.lures) {
      l.life -= dt; if (l.on && !l.on.dead) { l.x = l.on.x; l.y = l.on.y; } if (l.dance) for (const f of S.foes) if (dist(f, l) < 175) { f.stun = Math.max(f.stun, .12); f.phase += dt * 9; } if (l.life > 0) continue; const r = 95 * (l.big || 1); ring(l.x, l.y, r, .35, '#ffd9f0', true); burst(l.x, l.y, '#ffd24d', 12, 170);
      const n = area(l.x, l.y, r, (f) => { hurt(f, pow(22, 6) * (l.big || 1), l.by); f.bub = f === S.boss ? 0 : 1.1; }); if (S.mode !== 'playing') return; if (n) freeze(.08, 6); moment(n * 4, `삑삑이 ${n}마리 적중`, l.x, l.y);
    }
    S.lures = S.lures.filter((l) => l.life > 0);
    for (const z of S.zones) { updateZone(z, dt); if (S.mode !== 'playing') return; }
    S.zones = S.zones.filter((z) => z.life > 0);
  }
  function updateZone(z, dt) {
    const p = z.by, sn = Math.sin(z.a), cs = Math.cos(z.a); z.life -= dt; z.tick -= dt; const beat = z.tick <= 0; if (beat) z.tick += z.every; const over = z.life <= 0;
    if (z.on) { z.x = z.on.x; z.y = z.on.y; if (z.on.down) z.life = 0; } if (z.vx) { z.x += z.vx * dt; z.y += z.vy * dt; }
    const hit = (r, kind, k = 1) => area(z.x, z.y, r, (f) => { hurt(f, z.dmg, p); if (kind) react(f, kind, z, k); });
    if (z.type === 'hole') {
      for (const f of S.foes) { const d = dist(f, z) || 1; if (d < z.r) { const v = Math.min(d, 330 * dt); f.x += (z.x - f.x) / d * v; f.y += (z.y - f.y) / d * v; f.slow = .2; } }
      if (beat) hit(z.r * .45); if (S.mode !== 'playing') return; if (over) { ring(z.x, z.y, 210, .45, '#c79bff', true); burst(z.x, z.y, '#c79bff', 30, 360); beep('joint'); z.dmg = pow(85, 20); const n = hit(210, 'wind', 1.8); if (S.mode !== 'playing') return; freeze(.1, 12); moment(n * 4, `블랙홀 ${n}마리 적중`, z.x, z.y); }
    } else if (z.type === 'lawn') { if (beat) for (const q of S.players) if (!q.down && dist(q, z) < z.r) { q.hp = Math.min(q.maxHp, q.hp + q.maxHp * .05); note(q.x, q.y - 30, '회복', .5); }
    } else if (z.type === 'ember') { if (beat) hit(z.r, 'fire', .4);
    } else if (z.type === 'rime') { if (beat) area(z.x, z.y, z.r, (f) => { hurt(f, z.dmg, p); f.ice = Math.max(f.ice || 0, f === S.boss ? .2 : .7); });
    } else if (z.type === 'orbit') { z.x = p.x; z.y = p.y; if (p.down) z.life = 0; if (beat) area(z.x, z.y, z.r + 24, (f) => { if (dist(f, z) < z.r - 46 - f.r) return; hurt(f, z.dmg, p); react(f, 'fire', z, .7); });
    } else if (z.type === 'volcano') { if (beat) { const near = targets().filter((f) => !f.dead && dist(f, z) < z.r), f = near.length ? pick(near) : ahead(z, rand(0, TAU), rand(60, z.r)), at = { x: f.x, y: f.y }; S.later.push({ t: .32, fn: () => { ring(at.x, at.y, 62, .3, '#ff9a3d', true); burst(at.x, at.y, '#ff7a2e', 6, 170); area(at.x, at.y, 62, (o) => { hurt(o, z.dmg, p); react(o, 'fire', at, 1); }); } }); burst(z.x, z.y, '#ffb03d', 5, 150); }
    } else if (z.type === 'bigbone') { if (over) { for (const k of [1, .66, .33]) ring(z.x, z.y, z.r * k, .6, '#ffb469', true); burst(z.x, z.y, '#ff9a4d', 34, 420); beep('joint'); const n = hit(z.r, 'wind', 2); if (S.mode !== 'playing') return; freeze(.16, 18); moment(n * 5, `거대 뼈다귀 ${n}마리 적중`, z.x, z.y); }
    } else if (z.type === 'cage') { for (const f of S.foes) { const d = dist(f, z); if (d < z.r) f.ice = Math.max(f.ice || 0, .3); } if (beat) hit(z.r); if (S.mode !== 'playing') return; if (over) { ring(z.x, z.y, z.r, .4, '#dff4ff', true); z.dmg = pow(60, 14); hit(z.r, 'ice', 1.4); if (S.mode === 'playing') freeze(.08, 9); }
    } else if (z.type === 'roll') { z.r = Math.min(105, z.r + dt * 42); z.x += sn * 250 * dt; z.y += cs * 250 * dt; for (const f of targets()) { if (f.dead || dist(f, z) > z.r + f.r) continue; if (f !== S.boss) { f.x += sn * 250 * dt; f.y += cs * 250 * dt; } if (z.hits.has(f)) continue; z.hits.add(f); hurt(f, z.dmg, p); f.ice = f === S.boss ? .3 : 1.2; if (S.mode !== 'playing') return; } if (over) { ring(z.x, z.y, z.r * 1.6, .4, '#ffffff', true); burst(z.x, z.y, '#ffffff', 26, 320); hit(z.r * 1.6, 'ice', 1.6); if (S.mode === 'playing') moment(z.hits.size * 4, `눈덩이 ${z.hits.size}마리 적중`, z.x, z.y); }
    } else if (z.type === 'tower') { if (beat) { let f = null, bd = z.r; for (const o of targets()) { const d = dist(o, z); if (!o.dead && d < bd) { bd = d; f = o; } } if (f) { const a = Math.atan2(f.y - z.y, f.x - z.x); S.shots.push({ uid: ++S.uid, p, id: 'husky', x: z.x, y: z.y, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, r: 9, damage: z.dmg, pierce: 0, life: 1, hits: new Set() }); } }
    } else if (z.type === 'ball') {
      if (!z.to || z.to.dead) { let bd = 420; z.to = null; for (const o of targets()) { const d = dist(o, z); if (!o.dead && o !== z.was && d < bd) { bd = d; z.to = o; } } if (!z.to && z.was && !z.was.dead) z.to = z.was; }
      const f = z.to; if (f) { const d = dist(f, z) || 1, v = Math.min(d, 640 * dt); z.x += (f.x - z.x) / d * v; z.y += (f.y - z.y) / d * v; if (d < f.r + 22) { z.was = f; z.to = null; ring(z.x, z.y, 46, .25, '#ffd9f0', true); beep('pick'); hurt(f, z.dmg, p); react(f, 'wind', p, .8); if (--z.hop <= 0) z.life = 0; if (S.mode !== 'playing') return; } } else if (p) { const d = dist(p, z) || 1; if (d > 60) { z.x += (p.x - z.x) / d * 300 * dt; z.y += (p.y - z.y) / d * 300 * dt; } }
    } else if (z.type === 'spin') { z.x = p.x; z.y = p.y; if (p.down) z.life = 0; if (beat) { z.turn = (z.turn || 0) + 1.9; swing(p, z.turn, 's', 1, z.r); hit(z.r, ELEMENT[p.b.id], .5); }
    } else if (z.type === 'flurry') { const q = ahead(p, p.yaw, 46); z.x = q.x; z.y = q.y; if (p.down) z.life = 0; if (beat) { z.turn = (z.turn || 0) + 1; swing(p, p.yaw, 'f', z.turn % 2, 74); const n = hit(z.r, ELEMENT[p.b.id], .25); S.shake = Math.max(S.shake, 3); if (S.mode !== 'playing') return; if (over) { hit(z.r * 1.2, 'wind', 2); freeze(.06, 8); } else if (n) beep('pick'); }
    } else if (z.type === 'reel') { if (beat) { z.turn = (z.turn || 0) + 1.3; for (const q of [0, Math.PI]) swing(p, z.turn + q, 'x', 1, z.r, z.x, z.y); const n = hit(z.r, 'wind', .9); if (S.mode === 'playing') moment(n * 4, `회오리 줄 ${n}마리 적중`, z.x, z.y); }
    } else if (z.type === 'guardian') { for (const q of S.players) if (!q.down && dist(q, z) < z.r) q.safe = Math.max(q.safe, .2); for (const s of S.shots) if (s.foe && dist(s, z) < z.r) { s.life = 0; burst(s.x, s.y, '#fff3b8', 4, 120); } for (const f of S.foes) { const d = dist(f, z) || 1; if (d < z.r + f.r) { f.x += (f.x - z.x) / d * 260 * dt; f.y += (f.y - z.y) / d * 260 * dt; } } if (beat) hit(z.r + 20);
    } else if (z.type === 'whirl') {
      for (const f of S.foes) { const d = dist(f, z) || 1; if (d < z.r) { const v = Math.min(d, 190 * dt); f.x += (z.x - f.x) / d * v; f.y += (z.y - f.y) / d * v; } }
      if (beat) { const n = area(z.x, z.y, z.r * .6, (f) => hurt(f, z.dmg, p)); if (S.mode === 'playing') moment(n * 3, `${nameOf(p.i)} · 회오리 ${n}마리 적중`, z.x, z.y); }
    } else if (z.type === 'typhoon' || z.type === 'storm') {
      if (z.fly) for (const q of S.players) if (!q.down) { q.safe = Math.max(q.safe, .25); const m = moveOf(q.i); q.x += m.x * q.speed * .8 * dt; q.y += m.y * q.speed * .8 * dt; stay(q); } if (z.type === 'storm' && beat) bolts(p, p, 3, 440, pow(48, 12)); if (S.mode !== 'playing') return;
      z.x = p.x; z.y = p.y; if (p.down) z.life = 0; if (beat) { ring(z.x, z.y, z.r, .4, '#dff3d8'); const n = area(z.x, z.y, z.r, (f) => { hurt(f, z.dmg, p); react(f, 'wind', z, 1.1); }); if (S.mode === 'playing') moment(n * 3, `${nameOf(p.i)} · 태풍 ${n}마리 적중`, z.x, z.y); }
    } else if (z.type === 'spark') {
      if (over) { for (const c of ['#ff8fb2', '#ffe08a', '#8fd8ff']) burst(z.x, z.y, c, 10, 300); ring(z.x, z.y, z.r, .4, '#ffe08a', true); beep('hit'); S.shake = Math.max(S.shake, 4); const n = area(z.x, z.y, z.r, (f) => { hurt(f, z.dmg, p); react(f, 'wind', z, 1.2); }); if (S.mode === 'playing') moment(n * 4, `불꽃 ${n}마리 적중`, z.x, z.y); }
    } else if (z.type === 'fire') {
      if (beat) for (const f of targets()) { const u = clamp((f.x - z.x) * sn + (f.y - z.y) * cs, 0, z.r); if (f.dead || Math.hypot(f.x - z.x - sn * u, f.y - z.y - cs * u) > 26 + f.r) continue; hurt(f, z.dmg, p); f.burn = 1.8; if (S.mode !== 'playing') return; }
    } else if (z.type === 'wall') {
      for (const f of S.foes) { const along = (f.x - z.x) * cs - (f.y - z.y) * sn, off = (f.x - z.x) * sn + (f.y - z.y) * cs, gap = f.r + 13; if (Math.abs(along) > z.r + f.r || Math.abs(off) > gap) continue; const push = (off < 0 ? -gap : gap) - off; f.x += sn * push; f.y += cs * push; if (beat) { hurt(f, pow(5, 1.5), p); f.ice = Math.max(f.ice || 0, .4); } }
      for (const s of S.shots) if (s.foe && Math.abs((s.x - z.x) * cs - (s.y - z.y) * sn) < z.r && Math.abs((s.x - z.x) * sn + (s.y - z.y) * cs) < 16) { s.life = 0; burst(s.x, s.y, '#dff6ff', 4, 80); }
      if (over && z.boom) { for (const k of [-.7, 0, .7]) ring(z.x + cs * z.r * k, z.y - sn * z.r * k, 100, .35, '#dff4ff', true); for (const f of targets()) { const u = clamp((f.x - z.x) * cs - (f.y - z.y) * sn, -z.r, z.r), at = { x: z.x + cs * u, y: z.y - sn * u }; if (f.dead || dist(f, at) > 100 + f.r) continue; hurt(f, pow(45, 10), p); react(f, 'ice', at, 1.4); if (S.mode !== 'playing') return; } freeze(.08, 8); }
    } else if (z.type === 'dome') {
      for (const q of S.players) if (!q.down && dist(q, z) < z.r) { q.safe = Math.max(q.safe, .25); q.hp = Math.min(q.maxHp, q.hp + q.maxHp * .06 * dt); }
      if (beat) for (const f of S.foes) if (dist(f, z) < z.r) f.bub = .5;
      if (over) { ring(z.x, z.y, z.r * 1.15, .5, '#d9fbff', true); burst(z.x, z.y, '#d9fbff', 30, 320); beep('joint'); const n = area(z.x, z.y, z.r * 1.1, (f) => { hurt(f, pow(70, 15), p); react(f, 'wind', z, 1.6); }); if (S.mode !== 'playing') return; freeze(.1, 11); moment(n * 4, `거대 비눗방울 ${n}마리 적중`, z.x, z.y); }
    } else if (z.type === 'bones') {
      z.x = p.x; z.y = p.y; if (beat) { const near = targets().filter((f) => !f.dead && dist(f, p) < z.r), f = near.length ? pick(near) : ahead(p, rand(0, TAU), rand(60, 300)); const at = { x: f.x, y: f.y }; ring(at.x, at.y, 64, .28, '#ffb469', true); burst(at.x, at.y, '#ff9a4d', 6, 150); S.shake = Math.max(S.shake, 4); area(at.x, at.y, 64, (o) => { hurt(o, z.dmg, p); react(o, 'fire', at, 1); }); }
    } else if (z.type === 'snow') {
      z.x += sn * 560 * dt; z.y += cs * 560 * dt; S.shake = Math.max(S.shake, 4);
      for (const f of targets()) { if (f.dead || z.hits.has(f) || Math.abs((f.x - z.x) * cs - (f.y - z.y) * sn) > z.r || Math.abs((f.x - z.x) * sn + (f.y - z.y) * cs) > 40 + f.r) continue; z.hits.add(f); hurt(f, z.dmg, p); react(f, 'ice', ahead(f, z.a, -20), 2.2); if (S.mode !== 'playing') return; }
      if (over) moment(z.hits.size * 4, `${nameOf(p.i)} · 눈사태 ${z.hits.size}마리 적중`, z.x, z.y);
    }
  }

  /* ───────── 지역 퀘스트: 다 깨면 특별 카드와 포털 ───────── */
  /* ───────── 퀘스트 20가지: 협동 8 + 일반 12 ───────── */
  const COOP = ['heavy', 'bells', 'beat', 'pass', 'eyes', 'decoy', 'twins', 'race'], PLAIN = ['carry', 'collect', 'duck', 'deliver', 'rescue', 'elite', 'hunt', 'nests', 'thief', 'survive', 'run', 'guard'], QKINDS = [...PLAIN, ...COOP], MANY = 3;
  const SURGE = { hunt: 2, survive: 1.7, guard: 1.5, decoy: 1.5 }, TILE = 40;
  function missions() { // 여행 번호가 같으면 같은 목록. 한 여행에서 되도록 겹치지 않음
    const key = [S.seed, S.duo, S.online].join(); if (missions.key === key) return missions.list; let s = (S.seed ^ 0x5bd1e995) >>> 0; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }, mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    for (let i = 0; i < 5; i++) r(); const n = mix(PLAIN), c = S.duo ? mix(COOP.filter((k) => S.online || k !== 'eyes')) : [...n.slice(4), ...n.slice(0, 4)];
    missions.key = key; return (missions.list = TRIP.map((_, i) => { const two = [n[i], S.duo ? c[i] : c[(i + 3) % 12]]; return r() < .5 ? two : two.reverse(); }));
  }
  const left = (o) => (o.t > 0 ? ` · ${Math.ceil(o.t)}초` : ''), who = (i) => (S.online ? (i === ME() ? '내가' : `${nameOf(i)}`) : nameOf(i));
  const Q_NAME = { carry: () => `${here().item} 나르기`, collect: () => `${here().things} 모으기`, duck: () => '아기 오리 데려오기', deliver: () => '급한 배달', rescue: () => '길 잃은 강아지 구조', elite: () => '정예 몬스터 처치', hunt: () => '빠르게 처치하기', nests: () => '몬스터 둥지 파괴', thief: () => '보물 도둑 잡기', survive: () => '버티기', run: () => '깃발 달리기', guard: () => '등불 지키기',
    heavy: () => '큰 상자 함께 들기', bells: () => '빛줄로 종 울리기', beat: () => '발판 동시에 밟기', pass: () => '공 주고받기', eyes: () => '말로 길 안내하기', decoy: () => '자물쇠 열기', twins: () => '쌍둥이 정예 처치', race: () => '각자 자리에 서기' };
  const Q_HOW = { // 퀘스트가 시작될 때 잠깐 보이는 설명
    carry: () => `분홍 화살표를 따라가 ${here().item} 줍기. 그다음 광장까지 가져가기`, collect: () => `분홍 화살표를 따라가 ${here().things} ${MANY}개 줍기`, duck: () => '오리 옆으로 가면 따라옴. 멀어지지 않게 광장까지 걷기', deliver: () => '상자를 주우면 시간이 줄기 시작. 표시된 곳까지 가져가기', rescue: () => '강아지 옆에 2초 서 있기. 모두 3마리',
    elite: () => '분홍 화살표 쪽의 큰 몬스터 1마리 처치', hunt: () => `몬스터 ${S.duo ? 16 : 10}마리 처치. 첫 처치부터 32초 안에 완료`, nests: () => '분홍 화살표 쪽의 둥지 3개 부수기. 둥지에서 몬스터가 계속 나옴', thief: () => '도망가는 도둑 처치. 멈추게 하는 스킬을 쓰면 쉬움', survive: () => '30초 동안 쓰러지지 않고 버티기', run: () => '첫 깃발부터 차례로 지나가기. 시간이 끝나면 처음부터', guard: () => '등불 옆에 가면 불이 켜짐. 28초 동안 몬스터가 등불에 붙지 못하게 막기',
    heavy: () => '상자 양쪽에 한 명씩 서면 들림. 너무 붙거나 멀어지지 않게 표시된 곳까지 걷기', bells: () => '둘이 떨어져 서면 사이에 빛줄이 생김. 빛줄이 종에 닿으면 울림. 모두 6개', beat: () => '발판 2개에 한 명씩 동시에 올라가기. 내려왔다가 다시, 모두 4번', pass: () => '공이 떨어질 원으로 이동해 받기. 번갈아 5번', eyes: () => '한 명만 안전한 발판이 보임. 보이는 사람이 말로 알려 주고 다른 한 명이 건너기',
    decoy: () => '원 2개에 한 명씩 들어가 5초 동안 함께 서 있기. 자리를 바꿔 한 번 더 하면 열림', twins: () => '몬스터 2마리의 체력을 비슷하게 깎기. 한 마리를 잡으면 남은 한 마리를 바로 처치', race: () => '원 2개에 한 명씩 들어가 1초 동안 함께 서 있기' };
  const mine = (i) => !S.online || i === ME(), both2 = (text, A, B) => { // 둘이 각자 원에 서는 퀘스트: 지금 누가 비었는지까지
    const a = on(S.players[A[0]], A[1], A[2], 44), b = on(S.players[B[0]], B[1], B[2], 44); if (a && b) return `좋음. 그대로 서 있기 ${text}`; if (!S.online) return a || b ? `${nameOf((a ? B : A)[0])} 자리 비어 있음 ${text}` : `이름이 적힌 원에 각자 들어가기 ${text}`; const me = A[0] === ME() ? a : b; return me ? `${nameOf(1 - ME())} 기다리는 중 ${text}` : `'내 자리' 원에 들어가기 ${text}`; };
  const Q_TEXT = { // 지금 할 일
    carry: (o) => (o.by < 0 ? `${here().item} 찾아 줍기` : '광장으로 가져가기'), collect: (o) => `${here().things} 줍기 ${o.on}/${MANY}`, duck: (o) => (o.by < 0 ? '오리 옆으로 가기' : '오리와 함께 광장까지 걷기'),
    deliver: (o) => (o.by < 0 ? '배달 상자 찾아 줍기' : `표시된 곳까지 가져가기${left(o)}`), rescue: (o) => `강아지 옆에 2초 서 있기 ${o.on}/3`, elite: () => '화살표 쪽 큰 몬스터 처치', hunt: (o) => `몬스터 처치 ${o.on}/${o.by}${left(o)}`, nests: (o) => `둥지 부수기 ${o.on}/3`,
    thief: () => '도둑 쫓아가 처치', survive: (o) => `쓰러지지 않고 버티기${left(o)}`, run: (o) => `다음 깃발로 이동 ${o.on}/${o.pts.length}${left(o)}`, guard: (o) => (o.t > 0 ? `등불에 붙는 몬스터 처치 · 등불 ${Math.round(o.prog * 100)}%${left(o)}` : '등불 옆으로 가서 불 켜기'),
    heavy: (o) => (o.by < 0 ? '상자 양쪽에 한 명씩 서기' : `간격 그대로 표시된 곳까지 걷기 · 충격 ${o.on}/3`), bells: (o) => `둘 사이 빛줄을 종에 대기 ${o.pts.filter((q) => q.s).length}/6`, beat: (o) => `발판에 동시에 올라갔다 내려오기 ${o.on}/4`,
    pass: (o) => (o.by < 0 ? '둘 다 공 근처로 모이기' : `${S.online ? (mine(o.by) ? '내가 받을 차례. 원으로 이동' : `${nameOf(o.by)} 차례`) : `${nameOf(o.by)} 차례. 원으로 이동`} ${o.on}/5`),
    eyes: (o) => (ME() === o.by ? `파트너 말을 듣고 발판 건너기 ${o.on}/5` : `초록 발판 위치를 파트너에게 말해 주기 ${o.on}/5`), decoy: (o) => both2(`${Math.round(o.prog * 100)}% (${o.on + 1}/2번째)`, [o.by, o.x, o.y], [1 - o.by, o.gx, o.gy]), twins: (o) => (o.t > 0 ? `남은 한 마리 바로 처치${left(o)}` : '두 마리 체력 비슷하게 깎기'),
    race: (o) => both2('', [0, o.pts[0].x, o.pts[0].y], [1, o.pts[1].x, o.pts[1].y])
  };
  const Q_DONE = { carry: '운반 완료', collect: '수집 완료', duck: '아기 오리 호위 완료', deliver: '배달 성공', rescue: '강아지 3마리 구조 완료', elite: '정예 처치', hunt: '제한 시간 처치 성공', nests: '둥지 모두 파괴', thief: '보물 도둑 검거', survive: '버티기 성공', run: '깃발 통과 완료', guard: '등불 방어 성공', heavy: '큰 상자 운반 완료', bells: '종 6개 연주 성공', beat: '박자 일치', pass: '5회 연속 패스 성공', eyes: '눈과 발 성공', decoy: '자물쇠 해제', twins: '쌍둥이 정예 처치', race: '함께 도착 성공' };
  const questLine = () => (S.quest ? Q_TEXT[S.quest.type](S.quest) : S.gate ? `포털 개방 · ${S.duo ? '둘이 함께 ' : ''}광장 포털 입장` : S.boss ? `${S.boss.name} 처치` : S.done >= need() && GUARD.includes(S.leg) ? `광장에서 ${S.leg === LAST ? '최종 보스' : '문지기'} 처치` : '');
  const questText = (o) => `${Q_NAME[o.type]()} · ${Q_HOW[o.type]()} · ${Q_TEXT[o.type](o)}`;
  const brief = { type: '', till: 0 };
  function questBoxDraw() { // 첫 줄은 퀘스트 이름, 둘째 줄은 지금 할 일. 처음 12초는 하는 방법도 함께
    const box = $('questBox'), o = S.quest, t = questLine(), key = o ? `${S.leg}.${S.done}.${o.type}` : ''; if (key !== brief.type) { brief.type = key; brief.till = S.time + 12; }
    box.classList.toggle('hidden', !t); box.classList.toggle('open', !!S.gate); if (!t) return;
    const name = o ? `${COOP.includes(o.type) ? '협동 ' : ''}퀘스트 ${S.done + 1}/${need()} · ${Q_NAME[o.type]()}` : '', how = o && S.time < brief.till ? Q_HOW[o.type]() : '', full = `${name}|${how}|${t}`; if (box.dataset.t === full) return; box.dataset.t = full;
    const row = (text, css) => { const el = document.createElement('div'); el.textContent = text; el.style.cssText = css; return el; };
    box.replaceChildren(...[name && row(name, 'font-size:12px;opacity:.85'), how && row(how, 'color:#fff3dc;font-weight:600;word-break:keep-all;margin:2px 0'), row(t, 'word-break:keep-all' + (name ? ';color:#ffe08a;font-size:14.5px' : ''))].filter(Boolean));
  }
  const spots = () => S.land.nodes.filter((c) => c.id !== PZ && !c.plain && !shut(c)), nodeOf = (p) => spots().reduce((a, c) => (dist(c, p) < dist(a, p) ? c : a));
  function questSpot(from) { // 안 가 본 곳을 먼저, 너무 가깝지 않게
    const ok = spots(), far = ok.filter((c) => c !== S.land.start && dist(c, from) > 380 && S.players.every((p) => dist(p, c) > 260)), fresh = far.filter((c) => !S.seen.has(c.id)); return pick(fresh.length ? fresh : far.length ? far : ok);
  }
  function away(from, lo, hi) { const D = route(from), ok = spots().filter((c) => c !== from && D.has(c.id)), fit = ok.filter((c) => D.get(c.id) > lo && D.get(c.id) < hi); const c = pick(fit.length ? fit : ok); return { c, len: D.get(c.id) }; }
  function three(from) { const ok = spots().filter((c) => c !== S.land.start).sort(() => Math.random() - .5), out = []; for (const c of [...ok.filter((q) => dist(q, from) > 250), ...ok]) if (out.length < 3 && !out.includes(c)) out.push(c); return out.map((c) => ({ x: c.x, y: c.y, s: 0 })); }
  function qFoe(kind, at, mul, o = {}) { if (S.foes.length > 120) { let n = 12; S.foes = S.foes.filter((f) => f.q || n-- <= 0); } spawnFoe(kind); const f = S.foes[S.foes.length - 1]; if (!f.elite) { f.elite = true; f.r *= 1.4; } Object.assign(f, { x: at.x, y: at.y, q: 1, hold: 1, xp: 6 }, o); f.hp = f.maxHp = f.maxHp / (f.maxHp > 400 ? 3 : 1) * mul; return f; }
  const along = (pts, n) => { const L = pts.reduce((a, p, i) => (i ? a + dist(p, pts[i - 1]) : 0), 0), out = []; for (let k = 0; k < n; k++) { let d = (k + .5) / n * L; for (let i = 1; i < pts.length; i++) { const l = dist(pts[i], pts[i - 1]); if (d <= l || i === pts.length - 1) { const u = l ? clamp(d / l, 0, 1) : 0, nx = -(pts[i].y - pts[i - 1].y) / (l || 1), ny = (pts[i].x - pts[i - 1].x) / (l || 1), e = (k % 2 ? 1 : -1) * 26; out.push(stay({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * u + nx * e, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * u + ny * e })); break; } d -= l; } } return out; };
  function startQuest(type) {
    const c = questSpot(alive()[0] || S.cam), o = S.quest = { type, x: c.x, y: c.y, gx: 0, gy: 120, by: -1, prog: 0, on: 0, t: 0, pts: [], c };
    if (type === 'deliver') { const q = away(c, 450, 1500); o.gx = q.c.x; o.gy = q.c.y; o.full = q.len / 120 + 12; }
    else if (type === 'rescue' || type === 'nests') { o.pts = three(alive()[0] || c); o.x = o.pts[0].x; o.y = o.pts[0].y; if (type === 'nests') o.mobs = o.pts.map((q) => qFoe('nest', q, 5)); }
    else if (type === 'elite') o.mobs = [qFoe('bramble', c, 8)];
    else if (type === 'twins') { o.mobs = [-1, 1].map((s) => qFoe('bramble', { x: c.x + s * 55, y: c.y }, 5)); o.pts = [{ x: c.x - 55, y: c.y, s: 0 }, { x: c.x + 55, y: c.y, s: 0 }]; }
    else if (type === 'hunt') o.by = S.duo ? 16 : 10; else if (type === 'survive') o.t = 30;
    else if (type === 'thief') o.mobs = [qFoe('thief', c, 5, { q: 2, hold: 0 })];
    else if (type === 'run') { const seen = new Set(), list = []; let n = c; while (n && list.length < 5) { seen.add(n.id); if (!n.court || !list.length) list.push(n); n = pick(S.land.links.filter((l) => !shut(l) && (l.a === n.id || l.b === n.id)).map((l) => S.land.byId.get(l.a === n.id ? l.b : l.a)).filter((q) => q.id !== PZ && !q.plain && !shut(q) && !seen.has(q.id))); } o.pts = list.map((q) => ({ x: q.x, y: q.y, s: 0 })); o.full = list.reduce((a, q, i) => (i ? a + dist(q, list[i - 1]) * 1.15 : 0), 0) / 135 + 7; }
    else if (type === 'guard') o.prog = 1;
    else if (type === 'heavy') { const q = away(c, 300, 850); o.gx = q.c.x; o.gy = q.c.y; }
    else if (type === 'bells') { const q = away(c, 350, 900).c; o.pts = along(route(c, q).pts, 6).map((p) => ({ x: p.x, y: p.y, s: 0 })); o.x = o.pts[0].x; o.y = o.pts[0].y; }
    else if (type === 'beat' || type === 'decoy') { o.x = c.x - 70; o.gx = c.x + 70; o.gy = c.y; if (type === 'decoy') o.by = Math.random() < .5 ? 0 : 1; }
    else if (type === 'eyes') { const q = spots().sort((a, b) => b.r - a.r || Math.random() - .5)[0], big = spots().filter((n) => n.r >= 104), n = pick(big.filter((b) => dist(b, alive()[0]) > 260)) || q; o.x = n.x; o.y = n.y; o.by = Math.random() < .5 ? 0 : 1; let k = Math.floor(Math.random() * 3); for (let row = 0; row < 5; row++) { const was = k; if (row) k = clamp(k + pick([-1, 0, 1]), 0, 2); for (let i = 0; i < 3; i++) o.pts.push({ x: o.x + (i - 1) * TILE, y: o.y + 80 - row * TILE, s: i === k || i === was ? 1 : 0 }); } }
    else if (type === 'race') { const lx = S.online ? 900 : Math.max(150, (W - 170) / (baseZoom() * .62)) * .8, ly = S.online ? 900 : Math.max(150, (H - 250) / (baseZoom() * .62)) * .8, mine = S.land.links.filter((l) => !shut(l) && (l.a === c.id || l.b === c.id)).map((l) => { const p = l.pts[l.pts.length >> 1]; return S.online ? S.land.byId.get(l.a === c.id ? l.b : l.a) : { x: p.x, y: p.y }; }).filter((q) => q.id !== PZ && !(q.y < 420 && Math.abs(q.x) < 300)).sort(() => Math.random() - .5); let two = null; for (const a of mine) for (const b of mine) if (!two && a !== b && dist(a, b) > 180 && Math.abs(a.x - b.x) < lx && Math.abs(a.y - b.y) < ly) two = [a, b]; const e = Math.min(lx / 2, c.r - 30); two = two || [{ x: c.x - e, y: c.y }, { x: c.x + e, y: c.y }]; o.pts = two.map((p) => { const q = stay({ x: p.x, y: p.y }); return { x: q.x, y: q.y, s: 0 }; }); }
    toast(`${COOP.includes(type) ? '협동' : '새'} 퀘스트: ${Q_NAME[type]()}`); beep('level');
  }
  function endQuest() {
    const o = S.quest; S.quest = null; S.again = null; S.fails = 0; S.done++; S.questWait = 2; S.stats.quests++; const all = S.done >= need(); S.forest.lit = Math.min(S.forest.lamps, S.forest.lit + 5); S.forest.houses = Math.min(7, S.forest.houses + 1); S.forest.fresh = 1.2; emit(['w']); ring(o.gx, o.gy, 150, .6, '#ffe08a', true); burst(o.gx, o.gy, '#ffd24d', 24, 260); beep('joint');
    const gift = { 0: S.duo ? 'joint' : 'relic', 2: 'relic', 4: S.duo ? 'joint' : 'relic', 5: 'relic' }[S.leg]; if (all && gift) S.queue.push({ k: gift }); else for (const p of S.players) if (!p.down) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .3);
    toast(all ? '지역 퀘스트 모두 완료' : `${Q_DONE[o.type]} · 체력 회복`); moment(COOP.includes(o.type) ? 20 : 14, Q_DONE[o.type], o.gx, o.gy);
  }
  function again(text) { const o = S.quest; if (o.mobs) for (const f of o.mobs) f.dead = true; S.fails = (S.fails || 0) + 1; const swap = S.fails > 2; S.again = swap ? 'collect' : o.type; S.quest = null; S.questWait = 1.6; toast(swap ? '쉬운 퀘스트로 변경' : `${text} · 다시 시작`); beep('down'); }
  const on = (p, x, y, r = 40) => !!p && !p.down && !p.fly && Math.hypot(p.x - x, p.y - y) < r, home = (o, x, y) => { o.gx = x; o.gy = y; endQuest(); };
  function held(o, r) { if (o.by >= 0 && S.players[o.by].down) o.by = -1; if (o.by < 0) { const p = alive().find((q) => dist(q, o) < 38); if (p) { o.by = p.i; beep('pick'); note(p.x, p.y - 40, '획득', 1); if (o.full && !(o.t > 0)) o.t = o.full; } } else { const p = S.players[o.by]; o.x = p.x; o.y = p.y; } if (o.by >= 0 && Math.hypot(o.x - o.gx, o.y - o.gy) < r) { endQuest(); return true; } return false; }
  function steps(o, A, B, wait, win, miss) { // 둘이 각자 자리를 같은 순간에 밟기
    const T = o.at = o.at || [-9, -9], was = o.in || [0, 0], now = [0, 1].map((k) => (k ? B : A).some((p) => on(S.players[p[0]], p[1], p[2])) ? 1 : 0); o.in = now;
    for (const k of [0, 1]) if (now[k] && !was[k]) { T[k] = S.time; beep('pick'); ring(...((k ? B : A)[0].slice(1)), 46, .3, PLAYER_COLORS[k]); }
    if (T[0] > 0 && T[1] > 0) { const ok = Math.abs(T[0] - T[1]) < wait; o.at = [-9, -9]; if (ok) win(); else miss(); } else for (const k of [0, 1]) if (T[k] > 0 && S.time - T[k] > wait) { T[k] = -9; miss(); }
  }
  const Q_TICK = {
    carry: (o) => held(o, 56), deliver(o, dt) { if (held(o, 60)) return; if (o.t > 0 && (o.t -= dt) <= 0) again('시간 초과'); },
    collect(o) { const p = alive().find((q) => dist(q, o) < 38); if (!p) return; o.on++; o.gx = o.x; o.gy = o.y; burst(o.x, o.y, '#ffd24d', 10, 160); beep('pick'); if (o.on >= MANY) { endQuest(); return; } const s = questSpot(o); o.x = s.x; o.y = s.y; toast(`${here().things} ${o.on}/${MANY} 획득`); },
    duck(o, dt) { if (o.by >= 0 && S.players[o.by].down) o.by = -1; const p = nearestPlayer(o), d = p ? dist(p, o) : 999; if (o.by < 0 ? d < 60 : d < 170) { if (o.by < 0) { beep('up'); note(o.x, o.y - 20, '합류', 1); } o.by = p.i; } else o.by = -1; if (o.by >= 0 && d > 34) { const v = Math.min(d - 30, Math.max(200, p.speed * 1.08) * dt); o.x += (p.x - o.x) / d * v; o.y += (p.y - o.y) / d * v; } if (o.by >= 0 && Math.hypot(o.x - o.gx, o.y - o.gy) < 95) endQuest(); },
    rescue(o, dt) { const q = o.pts.find((c) => !c.s && S.players.some((p) => on(p, c.x, c.y, 62))); if (!q) { o.prog = Math.max(0, o.prog - dt); return; } o.x = q.x; o.y = q.y; o.prog += dt / 2; if (o.prog < 1) return; o.prog = 0; q.s = 1; o.on++; burst(q.x, q.y, '#ffd24d', 14, 180); note(q.x, q.y - 30, '구조 완료', 1.2); beep('up'); const n = o.pts.find((c) => !c.s); if (n) { o.x = n.x; o.y = n.y; } else home(o, q.x, q.y); },
    elite(o) { const f = o.mobs[0]; if (f.dead) { home(o, o.x, o.y); return; } o.x = f.x; o.y = f.y; },
    hunt(o, dt) { if (o.k0 === undefined) o.k0 = S.kills; o.on = Math.min(o.by, S.kills - o.k0); const p = alive()[0]; if (p) { o.x = p.x; o.y = p.y; } if (o.on && !(o.t > 0)) o.t = 32; if (o.on >= o.by) { home(o, o.x, o.y); return; } if (o.t > 0 && (o.t -= dt) <= 0) again('시간 초과'); },
    nests(o, dt) { o.on = 0; o.mobs.forEach((f, i) => { const q = o.pts[i]; if (f.dead) { q.s = 1; o.on++; return; } f.x = q.x; f.y = q.y; f.kx = f.ky = 0; if (S.players.some((p) => !p.down && dist(p, f) < 380) && (f.brood = (f.brood || 1) - dt) <= 0) { f.brood = 3.4; if (S.foes.length < 110) { spawnFoe('mote'); const m = S.foes[S.foes.length - 1]; m.x = f.x + rand(-30, 30); m.y = f.y + 30; } } }); const n = o.pts.find((q) => !q.s); if (n) { o.x = n.x; o.y = n.y; } else home(o, o.x, o.y); },
    thief(o, dt) {
      const f = o.mobs[0]; if (f.dead) { home(o, o.x, o.y); return; } o.x = f.x; o.y = f.y; if (f.stun > 0 || f.ice > 0 || f.bub > 0 || f.h > 0) return; const p = nearestPlayer(f), d = p ? dist(p, f) : 999; f.kx *= .6; f.ky *= .6; if (!(f.way && f.way.length) && d > 330) return;
      if (!f.way || !f.way.length) { const n = f.at || o.c, L = S.land, next = L.links.filter((l) => !shut(l) && (l.a === n.id || l.b === n.id)).map((l) => ({ c: L.byId.get(l.a === n.id ? l.b : l.a), pts: l.a === n.id ? l.pts : [...l.pts].reverse() })).filter((q) => q.c.id !== PZ && !q.c.plain && !shut(q.c)).sort((a, b) => dist(b.c, p) - dist(a.c, p)), q = next.length > 1 && Math.random() < .2 ? next[1] : next[0]; if (!q) return; f.at = q.c; f.way = [...q.pts.slice(1, -1), { x: q.c.x, y: q.c.y }].map((e) => ({ x: e.x, y: e.y })); }
      const e = f.way[0], g = dist(e, f) || 1, v = (d < 220 ? 172 : 128) * (f.slow > 0 ? .6 : 1) * dt; if (g < v + 6) f.way.shift(); else { f.x += (e.x - f.x) / g * v; f.y += (e.y - f.y) / g * v; }
    },
    survive(o, dt) { const p = alive()[0]; if (p) { o.x = p.x; o.y = p.y; } if ((o.t -= dt) <= 0) home(o, o.x, o.y); },
    run(o, dt) { const q = o.pts[o.on]; o.x = q.x; o.y = q.y; if (S.players.some((p) => on(p, q.x, q.y, 52))) { q.s = 1; if (!o.on) o.t = o.full; o.on++; beep('pick'); ring(q.x, q.y, 70, .35, '#ffe08a'); if (o.on >= o.pts.length) { home(o, q.x, q.y); return; } } if (o.on && (o.t -= dt) <= 0) { o.on = 0; o.t = 0; for (const c of o.pts) c.s = 0; toast('시간 초과 · 첫 깃발부터 다시'); beep('down'); } },
    guard(o, dt) { if (!(o.t > 0)) { if (S.players.some((p) => on(p, o.x, o.y, 150))) { o.t = 28; beep('boss'); toast('등불 점화 · 적이 등불로 집결'); } return; } o.t -= dt; const n = S.foes.filter((f) => !f.dead && dist(f, o) < f.r + 40).length; o.prog -= Math.min(6, n) * .035 * dt; if (o.prog <= 0) again('등불 꺼짐'); else if (o.t <= 0) home(o, o.x, o.y); },
    heavy(o, dt) {
      const [a, b] = S.players, ok = !a.down && !b.down, d = dist(a, b); if (o.by < 0) { const go = ok && dist(a, o) < 84 && dist(b, o) < 84 && d > 56 && (a.x - o.x) * (b.x - o.x) + (a.y - o.y) * (b.y - o.y) < 0; o.prog = clamp(o.prog + (go ? dt / .6 : -dt), 0, 1); if (o.prog >= 1) { o.by = 0; o.on = 0; o.prog = 0; o.hitAt = S.time; beep('up'); note(o.x, o.y - 50, '들기 성공 · 간격 유지', 1.2); } return; }
      const drop = (t) => { o.by = -1; o.on = 0; o.prog = 0; note(o.x, o.y - 40, t, 1.2); S.shake = Math.max(S.shake, 5); beep('down'); }; if (!ok || d > 172 || d < 36) { drop(d < 36 ? '너무 가까움' : '놓침'); return; } o.x = (a.x + b.x) / 2; o.y = (a.y + b.y) / 2; if ((a.flash > .1 || b.flash > .1) && S.time - o.hitAt > .7) { o.hitAt = S.time; if (++o.on >= 3) { drop('충격으로 놓침'); return; } } if (Math.hypot(o.x - o.gx, o.y - o.gy) < 64) endQuest();
    },
    bells(o) { const [a, b] = S.players, got = o.pts.filter((q) => q.s).length; if (!S.near) { if (got) { for (const q of o.pts) q.s = 0; toast('빛줄 끊김 · 종 처음부터'); beep('down'); } } else if (dist(a, b) > 120) for (const q of o.pts) if (!q.s && segDist({ a, b }, q.x, q.y) < 22) { q.s = 1; beep('gem'); beep('pick'); ring(q.x, q.y, 60, .4, '#ffe08a'); } const n = o.pts.find((q) => !q.s); if (n) { o.x = n.x; o.y = n.y; } else home(o, o.x, o.y); },
    beat(o) { const w = S.online ? .8 : .6; steps(o, [[0, o.x, o.y], [1, o.x, o.y]], [[0, o.gx, o.gy], [1, o.gx, o.gy]], w, () => { o.on++; o.prog = o.on / 4; note(o.c.x, o.c.y - 40, `박자 ${o.on}`, .8); beep('up'); if (o.on >= 4) home(o, o.c.x, o.c.y); }, () => { note(o.c.x, o.c.y - 40, '박자 엇갈림', .8); }); },
    pass(o, dt) {
      const P = S.players; if (o.by < 0) { o.wait = (o.wait ?? .5) - dt; if (o.wait > 0 || !P.every((p) => on(p, o.x, o.y, 170))) return; o.by = Math.random() < .5 ? 0 : 1; o.from = { x: o.x, y: o.y }; o.prog = 0; aimBall(o); return; }
      o.prog += dt / (S.online ? 1.65 : 1.5 - o.on * .07); const u = Math.min(1, o.prog); o.x = o.from.x + (o.gx - o.from.x) * u; o.y = o.from.y + (o.gy - o.from.y) * u; if (o.prog < 1) return;
      if (on(P[o.by], o.gx, o.gy, 52)) { o.on++; beep('pick'); burst(o.gx, o.gy, '#ffd24d', 8, 150); note(o.gx, o.gy - 40, `패스 ${o.on}`, .8); if (o.on >= 5) { endQuest(); return; } o.by = 1 - o.by; } else { note(o.gx, o.gy - 30, '놓침 · 처음부터', 1); beep('down'); o.on = 0; o.by = -1; o.wait = 1; o.prog = 0; o.x = o.c.x; o.y = o.c.y; return; }
      o.from = { x: o.gx, y: o.gy }; o.prog = 0; aimBall(o);
    },
    eyes(o) { const p = S.players[o.by]; if (p.down) return; const row = Math.floor((o.y + 100 - p.y) / TILE), col = Math.floor((p.x - o.x) / TILE + 1.5); if (row < 0 || row > 4 || col < 0 || col > 2) { if (row < 0 && o.on < 5) o.on = 0; return; } const safe = o.pts[row * 3 + col].s; if (safe && row < o.on) return; if (safe && row === o.on) { o.on++; beep('gem'); if (o.on >= 5) home(o, p.x, p.y); return; } o.on = 0; burst(p.x, p.y, '#ff7a5c', 14, 200); note(p.x, p.y - 40, '함정 · 처음부터', 1); beep('down'); p.x = o.x; p.y = o.y + 100 + 26; p.vx = p.vy = 0; stay(p); },
    decoy(o, dt) { const a = S.players[o.by], b = S.players[1 - o.by], ok = on(a, o.x, o.y, 44) && on(b, o.gx, o.gy, 44); o.prog = clamp(o.prog + (ok ? dt / 4.5 : -dt / 9), 0, 1); if (o.prog < 1) return; if (o.on) { home(o, o.x, o.y); return; } o.on = 1; o.prog = 0; o.by = 1 - o.by; beep('up'); ring(o.x, o.y, 90, .5, '#ffe08a'); toast('자물쇠 1개 해제 · 역할 교대'); },
    twins(o, dt) { o.mobs.forEach((f, i) => { if (!f.dead) { o.pts[i].x = f.x; o.pts[i].y = f.y; } o.pts[i].s = f.dead ? 1 : 0; }); const gone = o.pts.filter((q) => q.s).length, n = o.pts.find((q) => !q.s); if (gone === 2) { home(o, o.pts[0].x, o.pts[0].y); return; } o.x = n.x; o.y = n.y; if (!gone) { o.t = 0; return; } if (!(o.t > 0)) o.t = 9 + 4 * (o.miss || 0); else if ((o.t -= dt) <= 0) { o.t = 0; const i = o.pts.findIndex((q) => q.s), f = qFoe('bramble', o.pts[i], 5); o.miss = (o.miss || 0) + 1; f.hp *= .4; o.mobs[i] = f; toast('정예 부활 · 동시에 처치 필요'); beep('boss'); } },
    race(o, dt) { const [a, b] = o.pts; o.x = a.x; o.y = a.y; for (const k of [0, 1]) o.pts[k].s = on(S.players[k], o.pts[k].x, o.pts[k].y, 44) ? 1 : 0; if (a.s && b.s) { if (!o.prog) beep('pick'); o.prog += dt; if (o.prog >= 1) home(o, a.x, a.y); } else o.prog = 0; }
  };
  function aimBall(o) { const p = S.players[o.by]; let q = { x: p.x, y: p.y }; for (let i = 0; i < 8; i++) { const a = rand(0, TAU), d = rand(60, 105 + o.on * 6); q = stay({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }); if (dist(q, p) > 45) break; } o.gx = q.x; o.gy = q.y; }
  function updateQuest(dt) {
    updatePlace(dt); const o = S.quest; if (!o) { if (S.done < need() && (S.questWait -= dt) <= 0) startQuest(S.again || missions()[S.leg][S.done]); return; }
    if (o.by !== o.was || o.on > (o.top || 0)) { if (o.was === undefined || o.on > (o.top || 0) || !['pass', 'heavy'].includes(o.type)) o.idle = 0; o.was = o.by; o.top = Math.max(o.top || 0, o.on); }
    if ((o.idle = (o.idle || 0) + dt) > 120 && !['collect', 'carry', 'rescue', 'survive', 'duck'].includes(o.type)) { S.fails = 9; again('시간 초과'); return; } // 2분 동안 나아가지 못하면 쉬운 퀘스트로
    Q_TICK[o.type](o, dt);
  }
  /* 지역 전용 장치: 경복궁 북, 제주도 바람 발판 */
  function updatePlace(dt) {
    const L = S.land; if (!L) return;
    if (L.drums) { const d = L.drums[S.doors]; if (d) { d.hit = d.hit || [0, 0]; [-1, 1].forEach((s, k) => { const now = S.players.some((p) => on(p, d.x * s, d.y, 42)) ? 1 : 0; if (now && !d.hit[k]) beep('pick'); d.hit[k] = S.duo ? now : d.hit[k] || now; }); if (d.hit[0] && d.hit[1]) { S.doors++; for (const s of [-1, 1]) ring(d.x * s, d.y, 260, .7, '#ffd27d', true); beep('boss'); S.shake = Math.max(S.shake, 6); toast(`북소리에 ${['', '흥례문', '근정문'][S.doors]} 개방`); } else if (S.players.some((p) => p.y < d.y - 130) && (S.gateSay = (S.gateSay || 0) - dt) <= 0) { S.gateSay = 5; note(0, d.y - 200, S.duo ? '양쪽 북을 함께 밟아 문 개방' : '양쪽 북을 밟아 문 개방', 2.2); } } }
    if (L.pads) for (const q of L.pads) {
      const up = S.players.filter((p) => on(p, q.x, q.y, 46)), go = !S.duo || S.online ? up : up.length === alive().length ? up : []; if (!go.length) { q.t = 0; continue; } if ((q.t = (q.t || 0) + dt) < .6) continue; q.t = 0;
      for (const p of go) { p.fly = { t: 0, x0: p.x, y0: p.y, x1: q.tx + (S.duo ? (p.i ? 32 : -32) : 0), y1: q.ty }; p.roll = p.dash = 0; } beep('joint'); ring(q.x, q.y, 120, .5, '#e8fbff', true); note(q.x, q.y - 30, '오름 바람 탑승', 1.2);
    }
  }
  function soar(p, dt) { const f = p.fly; f.t += dt / 1.9; const u = Math.min(1, f.t), k = u * u * (3 - 2 * u); p.x = f.x0 + (f.x1 - f.x0) * k; p.y = f.y0 + (f.y1 - f.y0) * k; p.safe = Math.max(p.safe, .5); p.yawTo = Math.atan2(f.x1 - f.x0, f.y1 - f.y0); p.vx = p.vy = 0; turn(p, dt); if (u >= 1) { p.fly = null; stay(p); ring(p.x, p.y, 110, .4, '#e8fbff', true); area(p.x, p.y, 110, (e) => { hurt(e, pow(40, 8), p); react(e, 'wind', p, 1.2); }); } }
  function questMarks() { // 화살표와 작은 지도에 찍을 곳
    const o = S.quest; if (!o) return []; const at = (x, y, text = '퀘스트') => ({ x, y, text }); switch (o.type) {
      case 'hunt': case 'survive': return []; case 'rescue': case 'nests': case 'twins': return o.pts.filter((q) => !q.s).map((q) => at(q.x, q.y)); case 'beat': return [at((o.x + o.gx) / 2, o.y)];
      case 'race': return o.pts.map((q, i) => at(q.x, q.y, S.online ? '내 자리' : nameOf(i))).filter((_, i) => !S.online || i === ME()); case 'decoy': { const m = [at(o.x, o.y, S.online ? '내 자리' : nameOf(o.by)), at(o.gx, o.gy, S.online ? '내 자리' : nameOf(1 - o.by))]; return S.online ? [m[ME() === o.by ? 0 : 1]] : m; }
      case 'carry': case 'duck': case 'deliver': case 'heavy': return [o.by >= 0 ? at(o.gx, o.gy) : at(o.x, o.y)]; default: return [at(o.x, o.y)];
    }
  }
  const tail = (p, m) => (isMap('hangang') && S.windFor > 0 ? 1 + .45 * Math.max(0, m.x * Math.sin(S.windA) + m.y * Math.cos(S.windA)) : inWater(p) ? .68 : 1) * ({ bike: 1.35, ice: S.near && S.players.every((q) => kindAt(q) === 'ice') ? 1.6 : 1.3 }[kindAt(p)] || 1) * (S.quest && S.quest.type === 'heavy' && S.quest.by >= 0 ? .72 : 1); // 꽃바람을 등지면 빠르고 물속은 느림
  function walk(p, m, dt) { // 두 기기가 똑같이 쓰는 걸음
    const v = p.speed * tail(p, m), k = onIce(p) ? Math.min(1, dt * 2.4) : 1; p.vx = (p.vx || 0) + (m.x * v - (p.vx || 0)) * k; p.vy = (p.vy || 0) + (m.y * v - (p.vy || 0)) * k; p.x += p.vx * dt; p.y += p.vy * dt; stay(p);
  }
  function updateEnv(dt) { // 맵마다 다른 재미
    S.windFor = Math.max(0, S.windFor - dt);
    if (isMap('palace')) {
      S.windA = Math.max(0, S.windA - dt); if (S.windA > 0) return; const step = DRUMS.map((c) => S.players.some((p) => !p.down && dist(p, c) < 40)); if (S.duo ? !(step[0] && step[1]) : !(step[0] || step[1])) return;
      S.windA = 26; S.windFor = .6; let n = 0; for (const f of targets()) { n++; f.stun = f === S.boss ? 1 : 3.2; } for (const c of DRUMS) ring(c.x, c.y, 420, .8, '#ffd27d', true); beep('boss'); freeze(.08, 8); toast('북 발동 · 모든 적 기절'); moment(Math.min(40, n * 2), `북 발동 · ${n}마리 기절`, 0, 20); return;
    }
    if (isMap('snow')) { for (const p of S.players) if (!p.down && dist(p, FIRE) < FIRE.r) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .035 * dt); return; }
    if (isMap('busan') && S.windFor > 0 && (S.windA -= dt) <= 0) { S.windA = .75; const c = pick(alive()), near = S.foes.filter((f) => c && dist(f, c) < 330), f = near.length ? pick(near) : { x: (c ? c.x : 0) + rand(-160, 160), y: (c ? c.y : 0) + rand(-120, 120) }; if (c) zone('spark', f, c, { life: 1.25, r: 92, dmg: pow(52, 11), every: 9 }); }
    if ((S.windWait -= dt) > 0) return;
    if (isMap('hangang')) { S.windWait = rand(22, 30); S.windFor = 7; S.windA = pick([-1, 1]) * Math.PI / 2 + rand(-.35, .35); toast(`꽃바람 발생: ${Math.sin(S.windA) > 0 ? '오른쪽' : '왼쪽'} 이동 속도 증가`); }
    else if (isMap('jeju')) { S.windWait = rand(28, 36); S.windFor = TIDE; toast('밀물 발생 · 물속 이동 속도 감소'); }
    else if (isMap('busan')) { S.windWait = rand(24, 32); S.windFor = 6; S.windA = 0; toast('불꽃놀이 발생 · 표시 지점 폭발'); }
    else S.windWait = 99;
  }

  /* ───────── 둘 사이 빛줄 ───────── */
  const ROPE = 250, ropeMax = () => (S.gauge >= 100 ? 330 : ROPE);
  function updateRope(dt) {
    const [a, b] = S.players, d = dist(a, b), was = S.near;
    if (a.down || b.down) { S.near = false; S.ropeWait = .6; } else if (S.near && d > ropeMax()) { S.near = false; S.ropeWait = 1; const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; burst(x, y, '#fff3b8', 16, 170); note(x, y - 16, '빛줄 끊김', .9); beep('hit'); }
    else if (!S.near) { S.ropeWait = Math.max(0, (S.ropeWait || 0) - dt); if (!S.ropeWait && d < ROPE * .8) { S.near = true; if (!was) { ring(a.x, a.y, 40, .3, '#fff3b8'); ring(b.x, b.y, 40, .3, '#fff3b8'); } } }
    if (!S.near) return;
    S.stats.together += dt; S.gauge = Math.min(100, S.gauge + dt * .6 * S.bond);
    const vx = b.x - a.x, vy = b.y - a.y, q = vx * vx + vy * vy || 1; let n = 0;
    for (const f of targets()) {
      const u = clamp(((f.x - a.x) * vx + (f.y - a.y) * vy) / q, 0, 1), px = a.x + vx * u, py = a.y + vy * u; f.zap = Math.max(0, (f.zap || 0) - dt);
      if (Math.hypot(f.x - px, f.y - py) > f.r + 9) continue; n++; if (f.zap > 0) continue;
      f.zap = .28; S.stats.rope += 1; burst(f.x, f.y, '#fff3b8', 5, 90); hurt(f, (8 + S.level * 1.8) * (a.own.bond >= 2 || b.own.bond >= 2 ? 3 : 1), Math.random() < .5 ? a : b, { x: px, y: py }); if (S.mode !== 'playing') return;
    }
    if (n >= 4) moment(n * 4, `빛줄 ${n}마리 적중`, (a.x + b.x) / 2, (a.y + b.y) / 2);
  }

  /* ───────── 하이라이트: 가장 센 순간의 화면을 간직 ───────── */
  function moment(score, text, x, y) {
    if (S.shot && S.time - (S.shotAt || 0) < 5 && score < S.shot.score * 1.6) return; // 사진을 너무 자주 찍으면 끊김
    if (score < 8 || score <= Math.max(S.shot ? S.shot.score : 0, S.want ? S.want.score : 0)) return;
    S.shotAt = S.time; S.want = { score, text, x, y }; emit(['m', score, text, Math.round(x), Math.round(y)]);
  }
  function snapMoment() {
    const m = S.want; if (!m || !R.gl) return; S.want = null; const q = spot(m.x, 10, m.y), src = canvas, k = src.width / W, w = Math.min(W, H * 1.5, 640 * S.cam.z), h = w / 1.5;
    const c = document.createElement('canvas'); c.width = 960; c.height = 640; const x = clamp(q.x - w / 2, 0, W - w), y = clamp(q.y - h / 2, 0, H - h);
    try { c.getContext('2d').drawImage(src, x * k, y * k, w * k, h * k, 0, 0, 960, 640); S.shot = { ...m, image: c }; } catch (_) { /* 사진 없이 진행 */ }
  }

  /* ───────── 피해 · 쓰러짐 · 부활 ───────── */
  function strike(p, amount) {
    if (p.down) return; if (p.roll > 0) { if (!(p.sharp > 0)) perfect(p); return; } if (p.safe > 0) return;
    if (p.shield > 0) { const a = Math.min(p.shield, amount); if (p.shieldRe) { ring(p.x, p.y, 150, .3, '#a8f0fb', true); area(p.x, p.y, 150, (f) => { hurt(f, pow(34, 8), p); react(f, 'wind', p, 1.2); }); if (S.mode !== 'playing') return; } p.shield -= a; amount -= a; burst(p.x, p.y, '#d9fbff', 5, 90); if (p.shield <= 0) endShield(p); if (amount <= 0 || S.mode !== 'playing') { p.safe = Math.max(p.safe, .45); return; } }
    p.hp -= amount * (1 - p.armor); p.safe = .6; p.flash = .16; S.shake = Math.max(S.shake, 4); burst(p.x, p.y, '#ffd4a1', 5, 80); beep('hit');
    if (p.own.guard >= 2) { ring(p.x, p.y, 130, .3, '#ffe08a', true); area(p.x, p.y, 130, (f) => { hurt(f, pow(14, 4), p); react(f, 'wind', p, 1.4); }); if (S.mode !== 'playing') return; }
    if (p.hp > 0) return;
    if (p.rel.includes('phoenix')) { p.rel = p.rel.filter((x) => x !== 'phoenix'); p.hp = p.maxHp * .6; p.safe = 3; ring(p.x, p.y, 200, .6, '#ff9a4d', true); burst(p.x, p.y, '#ffb03d', 24, 260); note(p.x, p.y - 40, '불사조 부활', 1.6); beep('joint'); return; }
    p.hp = 0; p.down = true; p.revive = 0; p.downs++; beep('down');
    if (!alive().length) finish(false); else toast(S.revives > 0 ? `${nameOf(p.i)} 전투 불능 · 근처 대기 시 부활` : `${nameOf(p.i)} 전투 불능 · 남은 부활 없음`);
  }
  function updateRevive(dt) {
    for (const p of S.players) {
      if (!p.down) continue; if (S.revives <= 0) { p.revive = 0; continue; }
      const mate = S.players.find((q) => !q.down && (dist(p, q) < 74 || p.aid > 0));
      if (p.aid > 0 && S.players.some((q) => !q.down)) { p.aid = 0; p.revive = 1; } p.revive = clamp(p.revive + (mate ? dt * S.reviveBoost / 2.6 : -dt / 4), 0, 1);
      if (p.revive >= 1 && mate) {
        if (S.revives < 50) S.revives--;
        p.down = false; p.hp = p.maxHp * Math.min(.9, .3 + .15 * S.reviveBoost); p.safe = 2.2; mate.safe = Math.max(mate.safe, 1); mate.saves++; beep('up');
        ring(p.x, p.y, 190, .5, PLAYER_COLORS[mate.i], true);
        for (const f of S.foes) { const d = dist(f, p); if (d < 190) { f.kx += (f.x - p.x) / (d || 1) * 480; f.ky += (f.y - p.y) / (d || 1) * 480; f.stun = .5; } }
        note(p.x, p.y - 40, '부활', 1.4);
        moment(20 + S.foes.filter((f) => dist(f, p) < 220).length * 3, `${nameOf(mate.i)} → ${nameOf(p.i)} 부활 성공`, p.x, p.y);
      }
    }
  }

  /* ───────── 성장 합의 ───────── */
  function gainXp(n) { S.xp += n; while (S.xp >= S.nextXp) { S.xp -= S.nextXp; S.level++; S.nextXp = Math.ceil(S.nextXp * 1.24 + 3); levelGain(); } }
  function cardClock() {
    if (S.mode !== 'levelup' || !S.online) return; const left = Math.max(0, Math.ceil((S.cardEnd - performance.now()) / 1000)), b = $('levelBadge'), t = `${S.offer.badge} · ${left}초`; if (b.textContent !== t) b.textContent = t;
    if (left <= 0 && !isGuest()) for (let i = 0; i < S.players.length; i++) if (S.votes[i] === null) vote(i, S.cursors[i] % cardCount(i), true);
  }
  const cardCount = (i) => S.offer.sets[i].length;
  function openLevel() {
    const { k, lv } = S.queue.shift(), [x, y, same] = offers(k); if (!x.length) { if (S.queue.length) openLevel(); return; }
    S.round++; S.offer = { k, same, sets: [x, y], badge: k === 'relic' || k === 'joint' ? '지역 퀘스트 보상' : k === 'learn' ? '첫 합동기' : `레벨 ${lv || S.level}` }; S.mode = 'levelup'; S.lock = performance.now() + (TEST ? 0 : 450); beep('level');
    S.votes = [null, null]; S.cursors = [0, same && S.duo ? x.length - 1 : 0]; renderLevel();
  }
  function renderLevel() {
    const O = S.offer, who = S.players.map((_, i) => i), mine = S.online ? [ME()] : who, kind = O.k.startsWith('evo') ? 'evo' : O.k, solo = mine.length === 1;
    const list = O.same ? O.sets[0].map((u, k) => ({ ...u, k, who })) : mine.flatMap((i) => O.sets[i].map((u, k) => ({ ...u, k, who: [i], label: solo ? u.label : `${nameOf(i)} · ${u.label}` })));
    $('levelBadge').textContent = O.badge; $('levelTitle').textContent = TITLES[kind][0]; $('levelHelp').textContent = kind === 'stat' && S.duo ? '같은 카드를 고르면 둘 다 체력 회복' : TITLES[kind][1];
    const holder = $('upgradeChoices'); holder.replaceChildren(); holder.className = `cards k-${kind}${list.length > 3 ? ' two' : ''}`; holder.style.setProperty('--n', O.sets[0].length);
    for (const u of list) {
      const el = document.createElement('div'), add = (tag, cls, text, to = el) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; to.append(e); return e; }; el.className = 'card'; el.dataset.ic = u.ic; el.append(document.createElement('em'));
      add('span', `card-label${O.same ? '' : ` p${u.who[0]}`}`, u.label); add('strong', '', u.name); add('p', '', u.text);
      if (u.sub) { const mineSub = u.sub[mine[0]]; if (solo) add('b', 'card-change', mineSub[0]); if (mineSub[1]) add('small', 'card-two', mineSub[1]); }
      const row = add('div', 'card-votes', '');
      for (const i of u.who) {
        const far = S.online && i !== ME(), btn = add('button', `vote p${i}${far ? ' mate' : ''}`, kind === 'learn' && !far && solo ? '확인' : !S.duo || (S.online && !far) ? '선택' : nameOf(i), row); btn.type = 'button';
        btn.dataset.i = i; btn.dataset.k = u.k; btn.addEventListener('click', () => { S.cursors[i] = u.k; vote(i, u.k); });
      }
      holder.append(el);
    }
    $('levelKeys').textContent = S.duo && !S.online ? `${nameOf(0)}: A D 이동, W 결정  /  ${nameOf(1)}: ← → 이동, ↑ 결정` : 'A D 또는 ← → 이동, W 또는 ↑ 결정';
    S.cardEnd = performance.now() + 20000; paintVotes(); show('levelScreen'); $('levelScreen').scrollTop = 0;
  }
  function paintVotes() {
    for (const btn of $('upgradeChoices').querySelectorAll('.vote')) {
      const i = +btn.dataset.i, k = +btn.dataset.k, far = S.online && i !== ME();
      btn.classList.toggle('cursor', S.cursors[i] === k && S.votes[i] === null && !far);
      btn.classList.toggle('done', S.votes[i] === k); btn.disabled = S.votes[i] !== null || far;
    }
  }
  function moveCursor(i, d) { if (S.mode !== 'levelup' || S.votes[i] !== null) return; S.cursors[i] = (S.cursors[i] + d + cardCount(i)) % cardCount(i); paintVotes(); }
  function vote(i, k, far) {
    if (S.mode !== 'levelup' || (!far && performance.now() < S.lock) || i >= S.players.length || k >= cardCount(i) || S.votes[i] !== null) return;
    S.votes[i] = k; beep('pick'); paintVotes();
    if (isGuest()) { send({ k: 'v', c: k, r: S.round }); return; }
    if (S.votes.slice(0, S.players.length).some((v) => v === null)) return;
    S.mode = 'closing'; setTimeout(applyVotes, TEST ? 0 : 380);
  }
  function applyVotes() {
    if (S.mode !== 'closing') return;
    const O = S.offer, got = S.players.map((p, i) => { const u = O.sets[i][S.votes[i]]; gain(O.k, p, u.id); return u.name; }), match = S.duo && O.same && S.votes[0] === S.votes[1];
    if (O.k === 'stat' && S.duo) { S.stats.votes++; if (match) { S.stats.agree++; for (const p of S.players) if (!p.down) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .2); } }
    if (O.k !== 'learn') { toast(!S.duo ? `${got[0]} 획득` : match ? `모두 ${got[0]} 획득` : `${nameOf(0)} ${got[0]}, ${nameOf(1)} ${got[1]}`); for (const p of S.players) { ring(p.x, p.y, 90, .6, '#ffe08a', true); burst(p.x, p.y, '#ffd24d', 16, 200); } }
    if (S.queue.length) { openLevel(); return; }
    resume();
  }
  function resume() {
    if (S.online && !N.conn) { S.mode = 'paused'; N.cut = true; show('linkScreen'); return; }
    S.mode = 'playing'; show(null); for (const p of S.players) p.safe = Math.max(p.safe, .8); updateHud(); run();
  }
  function togglePause() {
    if (isGuest()) { if (S.mode === 'playing') send({ k: 'pz' }); else if (S.mode === 'paused') send({ k: 'go' }); return; }
    if (S.mode === 'playing') { S.mode = 'paused'; show('pauseScreen'); $('resumeButton').focus(); }
    else if (S.mode === 'paused') resume();
  }

  /* ───────── 매 프레임 ───────── */
  const baseZoom = () => clamp(Math.min(W, H) / 560, .72, 1.95);
  function updateCamera(dt) {
    const base = baseZoom(), c = S.cam; let x = 0, y = 0, z = base;
    if (S.online) { const p = S.players[ME()], k = 1 - Math.exp(-dt * 9); c.x += (p.x - c.x) * k; c.y += (p.y - c.y) * k; c.z = base; return; }
    for (const p of S.players) { x += p.x / S.players.length; y += p.y / S.players.length; }
    if (S.duo) { const [a, b] = S.players; z = clamp(Math.min((W - 170) / (Math.abs(a.x - b.x) + 1), (H - 250) / (Math.abs(a.y - b.y) + 1)), base * .62, base); }
    const k = 1 - Math.exp(-dt * 7); c.x += (x - c.x) * k; c.y += (y - c.y) * k; c.z += (z - c.z) * k;
  }
  function turn(p, dt) { const d = Math.atan2(Math.sin(p.yawTo - p.yaw), Math.cos(p.yawTo - p.yaw)); p.yaw += d * (1 - Math.exp(-dt * 14)); }
  function effects(dt) {
    const fo = S.forest; { const blow = isMap('hangang') && S.windFor > 0, a = isMap('hangang') ? S.windA : 1.2, v = blow ? 420 : 26; S.px += Math.sin(a) * v * dt; S.py += Math.cos(a) * v * dt; } if (fo) { fo.fresh = Math.max(0, (fo.fresh || 0) - dt); fo.dim = Math.max(0, (fo.dim || 0) - dt); }
    for (const f of S.foes) { f.land = Math.max(0, (f.land || 0) - dt); if (f.burn > 0 && Math.random() < dt * 7) puff(f, Math.random() < .4 ? '#ff9a4d' : '#4b4648'); }
    S.warp = Math.max(0, S.warp - dt); if (S.toast > 0 && (S.toast -= dt) <= 0) $('toast').classList.add('hidden');
    for (const b of S.bits) { b.x += b.vx * dt; b.y += b.vy * dt; const fr = Math.pow(.08, dt); b.vx *= fr; b.vy *= fr; b.life -= dt; }
    for (const r of S.rings) { r.life -= dt; r.r = r.max * (1 - Math.pow(clamp(r.life / r.full, 0, 1), 2)); }
    for (const n of S.notes) { n.life -= dt; n.y -= dt * 22; }
    for (const w of S.swings) w.life -= dt; S.swings = S.swings.filter((w) => w.life > 0); for (const p of S.players) { if (p.fl & 1 && p.moving > .3 && !p.down && Math.random() < dt * 22) puff(p, '#ffe27a'); if (p.fl & 2 && Math.random() < dt * 16) puff(p, '#ff9a3d'); }
    S.bits = S.bits.filter((b) => b.life > 0); S.rings = S.rings.filter((r) => r.life > 0); S.notes = S.notes.filter((n) => n.life > 0);
  }
  function update(dt) {
    S.time += dt; S.legT += dt; S.shake = Math.max(0, S.shake - dt * 24); lookAround();

    for (const p of S.players) {
      p.safe = Math.max(0, p.safe - dt); p.flash = Math.max(0, p.flash - dt); if (p.down) continue; if (p.fly) { soar(p, dt); if (S.mode !== 'playing') return; continue; }
      const m = moveOf(p.i); if (p.roll > 0) { p.roll -= dt; p.x += Math.sin(p.rollAng) * 560 * dt; p.y += Math.cos(p.rollAng) * 560 * dt; p.yaw = p.rollAng; } else if (!(p.dash > 0)) walk(p, m, dt); p.moving = Math.hypot(m.x, m.y); p.walk += p.moving * dt * 11;
      if (p.moving > .1) p.yawTo = Math.atan2(m.x, m.y); turn(p, dt);
      p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
      if (S.duo) { // 둘이 한 화면 밖으로 벌어지지 않게
        const o = S.players[1 - p.i], z = baseZoom() * .62, lx = S.online ? 1500 : Math.max(150, (W - 170) / z), ly = S.online ? 1500 : Math.max(150, (H - 250) / z);
        p.x = clamp(p.x, o.x - lx, o.x + lx); p.y = clamp(p.y, o.y - ly, o.y + ly);
      }
      stay(p);
    }
    if (S.duo) {
      updateRope(dt); if (S.mode !== 'playing') return;
      updateJoint(dt); if (S.mode !== 'playing') return;
    }
    updateSkills(dt); if (S.mode !== 'playing') return;
    updateRevive(dt); updateEnv(dt); if (S.mode !== 'playing') return; updateQuest(dt); const was = S.leg; updateGate(dt); if (S.leg !== was) return; updateCamera(dt);

    S.spawn -= dt;
    const every = Math.max(.24, .95 - threat() * PACE * .0046) / (S.duo ? 2 : .85) * (S.boss ? 1.7 : 1) * S.D.gap / (S.quest && (S.quest.type !== 'guard' || S.quest.t > 0) ? SURGE[S.quest.type] || 1 : 1), bait = S.quest && (S.quest.type === 'guard' && S.quest.t > 0 ? S.quest : S.quest.type === 'decoy' && S.quest.prog > 0 ? { x: S.quest.gx, y: S.quest.gy } : null);
    while (S.spawn <= 0) { spawnFoe(); S.spawn += rand(every * .65, every * 1.2); }

    for (const p of S.players) { if (!p.down) attack(p, dt); if (S.mode !== 'playing') return; }

    const far = Math.min(900, Math.hypot(W, H) / 2 / S.cam.z + 30) * 1.5, real = dt, lag = S.slowmo > 0 ? .3 : 1; S.slowmo = Math.max(0, S.slowmo - dt); dt *= lag; // 딱 피하면 적만 느려짐
    for (const f of targets()) {
      if (f.dead) continue;
      let p = nearestPlayer(f); if (!p) return; const lure = S.lures.find((l) => !l.on && !l.quiet && dist(l, f) < 430) || (bait && !f.q && f.id % 4 && dist(bait, f) < 620 ? bait : null);
      f.hit = Math.max(0, f.hit - dt); f.stun = Math.max(0, f.stun - dt); f.slow = Math.max(0, (f.slow || 0) - dt); f.bite -= dt;
      f.x += f.kx * dt; f.y += f.ky * dt; const fr = Math.exp(-dt * (f.ice > 0 ? 1.3 : f.h > 0 ? 1.6 : 6)); f.kx *= fr; f.ky *= fr;
      const d = dist(p, f) || 1, ux = (p.x - f.x) / d, uy = (p.y - f.y) / d;
      if ((S.online ? d : Math.hypot(f.x - S.cam.x, f.y - S.cam.y)) > (S.online ? 980 : far) && f !== S.boss && !f.q && !(f.kind === 'thief' && f.sp > 0)) Object.assign(f, edgePoint());
      if (f.q && f.hold) { if (d > 330) continue; f.hold = 0; } if (suffer(f, dt) || f.stun > 0) continue; if (f.dead) continue;
      if (f.mad > 0) { f.mad -= dt; let g = null, bd = 300; for (const o of S.foes) { if (o === f || o.dead) continue; const q = dist(o, f); if (q < bd) { bd = q; g = o; } } if (g) { const v = Math.min(bd, f.speed * 1.7 * dt); f.x += (g.x - f.x) / (bd || 1) * v; f.y += (g.y - f.y) / (bd || 1) * v; if (bd < f.r + g.r + 6 && f.bite <= 0) { f.bite = .35; burst(g.x, g.y, '#e08bff', 4, 120); hurt(g, pow(20, 6), f.by); } } if (S.mode !== 'playing') return; continue; }
      faceUp(f, dt); if (KINDS.indexOf(f.kind) > 3) { const done = special(f, p, d, ux, uy, dt); if (S.mode !== 'playing') return; if (done) { if (f.dead || f.kind === 'bomb') continue; if (d < f.r + p.r && f.bite <= 0) { f.bite = .7; strike(p, f.damage); if (S.mode !== 'playing') return; } continue; } }
      if (f.kind === 'boss') { if (bossTurn(f, p, d, ux, uy, dt)) return; }
      else {
        const hold = f.kind === 'spitter' && d < 230 ? 0 : 1, v = f.speed * (f.slow ? .55 : 1) * (inWater(f) ? .68 : 1) * hold;
        let gx = ux, gy = uy;
        if (lure) { const q = dist(lure, f) || 1; if (q > 26) { gx = (lure.x - f.x) / q; gy = (lure.y - f.y) / q; } else { gx = gy = 0; } }
        f.x += gx * v * dt; f.y += gy * v * dt; if (isMap('jeju')) pushWall(f, dt);
        if (f.kind === 'spitter' && (f.shoot -= dt) <= 0 && d < 420) { f.shoot = 2.8; S.shots.push({ uid: ++S.uid, foe: true, x: f.x, y: f.y, vx: ux * 165, vy: uy * 165, r: 7, damage: f.damage, life: 3.2 }); }
      }
      if (d < f.r + p.r && f.bite <= 0) { f.bite = .7; strike(p, f.damage); if (S.mode !== 'playing') return; }
    }
    dt = real;
    for (let i = 0; i < S.foes.length; i++) for (let j = i + 1; j < S.foes.length; j++) { // 겹침 풀기
      const a = S.foes[i], b = S.foes[j], dx = b.x - a.x, dy = b.y - a.y, min = (a.r + b.r) * .85, q = dx * dx + dy * dy;
      if (q < min * min && q > .01) { const d = Math.sqrt(q), push = (min - d) * .25; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
    }

    for (const s of S.shots) {
      const sd = s.foe ? dt * lag : dt; if (s.home) { let f = null, bd = 460; for (const o of targets()) { const q = dist(o, s); if (!o.dead && !s.hits.has(o) && q < bd) { bd = q; f = o; } } if (f) { const a = Math.atan2(f.y - s.y, f.x - s.x), k = 1 - Math.exp(-dt * 9); s.vx += (Math.cos(a) * 470 - s.vx) * k; s.vy += (Math.sin(a) * 470 - s.vy) * k; } } s.x += s.vx * sd; s.y += s.vy * sd; s.life -= sd;
      if (s.foe) { for (const p of S.players) if (!p.down && dist(p, s) < p.r + s.r) { s.life = 0; strike(p, s.damage); if (S.mode !== 'playing') return; break; } continue; }
      for (const f of targets()) {
        if (f.dead || s.hits.has(f) || dist(f, s) > f.r + s.r) continue;
        s.hits.add(f); burst(s.x, s.y, s.p.b.light, 3, 60); hurt(f, s.damage, s.p, s.p); react(f, { husky: 'ice', poodle: 'fire', malti: 'bubble' }[s.id] || ELEMENT[s.p.b.id], { x: s.x - s.vx * .05, y: s.y - s.vy * .05 });
        if (s.id === 'husky') { ring(s.x, s.y, 62, .25, '#e3f5ff'); for (const o of targets()) if (o !== f && dist(o, s) < 62 + o.r) { hurt(o, s.damage * .55, s.p, s); react(o, 'ice', s, .8); } }
        if (S.mode !== 'playing') return;
        if (s.pierce-- <= 0) { s.life = 0; break; }
      }
    }
    for (const g of S.gems) {
      const p = nearestPlayer(g); if (!p) break; const d = dist(p, g) || 1; g.phase += dt * 3;
      if (g.pull || d < p.magnet) { const v = g.pull ? 620 : (1 - d / p.magnet) * 340 + 90; g.x += (p.x - g.x) / d * Math.min(d, v * dt); g.y += (p.y - g.y) / d * Math.min(d, v * dt); }
      if (d < p.r + 9) { g.dead = true; if (g.heart) { for (const q of S.players) if (!q.down) q.hp = Math.min(q.maxHp, q.hp + 25); note(p.x, p.y - 34, '체력 +25', 1); beep('up'); } else { gainXp(g.xp); beep('gem'); } }
    }
    effects(dt);
    S.foes = S.foes.filter((f) => !f.dead); S.shots = S.shots.filter((s) => s.life > 0); S.gems = S.gems.filter((g) => !g.dead);
    if (S.gems.length > 260) S.gems.splice(0, S.gems.length - 260);
    if (S.queue.length) { openLevel(); if (S.mode !== 'playing') return; }
    updateHud();
  }
  function bossTurn(b, p, d, ux, uy, dt) {
    if (b.windup > 0) {
      if ((b.windup -= dt) <= 0) {
        S.shake = 8; burst(b.x, b.y, '#efb0a1', 22, 260); ring(b.x, b.y, b.reach, .3, '#f2a58f', true);
        for (const q of S.players) if (dist(q, b) < b.reach + 6) { strike(q, b.damage); if (S.mode !== 'playing') return true; }
        if (b.final) for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; S.shots.push({ uid: ++S.uid, foe: true, x: b.x, y: b.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 8, damage: 11 * S.D.dmg, life: 3 }); }
      }
      return false;
    }
    if (b.dashing > 0) { b.dashing -= dt; b.x += b.vx * dt; b.y += b.vy * dt; return false; }
    b.slam -= dt; b.dash -= dt; b.x += ux * b.speed * dt; b.y += uy * b.speed * dt;
    if (b.slam <= 0 && d < b.reach * 1.25) { b.windup = S.D.tell; b.slam = 3 + S.D.tell; }
    else if (b.final && b.dash <= 0) { b.dash = 6.5; b.dashing = .65; b.vx = ux * 330; b.vy = uy * 330; }
    return false;
  }

  const BTN = [0, 1].map((i) => { // 화면 버튼: 위 줄 기술 2 · 필살기, 아래 줄 기술 1 · 구르기
    const out = []; for (const s of [2, 3, 1, 0]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = `skill s${s}`; b.tabIndex = -1; b.append(document.createElement('b'), document.createElement('span'), document.createElement('i'), document.createElement('em')); b.children[2].textContent = KEY_NAMES[i][s];
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); useSkill(S.online ? ME() : i, s); }); b.addEventListener('contextmenu', (e) => e.preventDefault()); $(`pad${i}`).append(b); out[s] = b;
    } return out;
  });
  const hintMove = () => S.moves[Math.floor(performance.now() / 3200) % S.moves.length] || 'cross';
  function updateHud() {
    S.players.forEach((p, i) => {
      $(`p${i}Fill`).style.transform = `scaleX(${clamp(p.hp / p.maxHp, 0, 1)})`;
      $(`p${i}Hp`).textContent = p.down ? '전투 불능' : `${Math.ceil(p.hp)} / ${Math.round(p.maxHp)}`;
      $(`p${i}Panel`).classList.toggle('is-down', p.down);
    });
    $('timerText').textContent = here().name;
    $('killText').textContent = `${S.leg + 1}/${TRIP.length} · ${clock(S.time)}${S.duo && S.revives < 50 ? ` · 부활 ${S.revives}` : ''}`;
    for (const i of [0, 1]) {
      const p = S.players[S.online ? ME() : i], on = !!p && (i === 0 || (S.duo && !S.online)); $(`pad${i}`).classList.toggle('hidden', !on); if (!on) continue;
      BTN[i].forEach((b, s) => {
        const def = skillOf(p, s), open = S.level >= UNLOCK[s], ok = open && p.cd[s] <= 0 && !p.down, left = open ? Math.round(clamp(p.cd[s] / def.wait, 0, 1) * 50) * 2 : 100, text = !open ? `레벨 ${UNLOCK[s]}` : p.cd[s] > 0 ? `${Math.ceil(p.cd[s])}초` : '', key = p.b.id + def.short + ok + left + text;
        if (b.seen === key) return; b.seen = key; b.dataset.ic = def.ic; b.classList.toggle('ready', ok); b.classList.toggle('locked', !open); b.style.setProperty('--left', `${left}%`); b.children[0].textContent = def.short; b.children[1].textContent = text;
      });
    }
    $('levelText').textContent = `레벨 ${S.level}`;
    $('xpFill').style.transform = `scaleX(${clamp(S.xp / S.nextXp, 0, 1)})`;
    if (S.duo) {
      $('jointFill').style.transform = `scaleX(${S.gauge / 100})`; $('jointBox').classList.toggle('ready', S.gauge >= 100);
      const jt = S.gauge >= 100 ? JOINTS[hintMove()].how : S.near ? '빛줄 연결 · 합동기 충전 중' : '빛줄 끊김 · 가까이 가면 연결'; if ($('jointText').textContent !== jt) $('jointText').textContent = jt;
    }
    questBoxDraw();
    if (S.boss) $('bossName').textContent = S.boss.name;
    if (S.boss) $('bossFill').style.transform = `scaleX(${clamp(S.boss.hp / S.boss.maxHp, 0, 1)})`;
  }

  /* ───────── 3D 숲과 전투 ───────── */
  const R = {}, TMP = T3 ? new T3.Object3D() : null, VEC = T3 ? v3(0, 0, 0) : null, COL = T3 ? new T3.Color() : null;
  const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const foeParts = (k) => {
    const { r, color: C, dark: D } = FOE_LOOK[k];
    const look = (y, z) => both((s) => [dot('#fff7d7', [s * r * .36, y, z], [r * .24, r * .27, r * .14]), dot('#22302c', [s * r * .33, y - .4, z + r * .11], [r * .12, r * .15, r * .09]), [GEO.tube, D, [s * r * .38, y + r * .36, z], [r * .07, r * .5, r * .1], [0, 0, s * (Math.PI / 2 + .45)]]]);
    if (k === 'bramble') { const spikes = []; for (let i = 0; i < 22; i++) { const y = 1 - (i + .5) / 22 * 1.7, a = i * 2.4, w = Math.sqrt(1 - Math.min(1, y * y)), d = v3(Math.cos(a) * w, y, Math.sin(a) * w).normalize(); if (d.z > .62) continue; spikes.push([GEO.cone, D, [d.x * r * 1.05, r + d.y * r, d.z * r * 1.05], [r * .2, r * .62, r * .2], new T3.Quaternion().setFromUnitVectors(v3(0, 1, 0), d)]); } return [ball(C, [0, r, 0], [r, r * .98, r]), ...spikes, ...look(r * 1.15, r * .9)]; }
    if (k === 'thief') return [ball(C, [0, r, 0], [r * .95, r, r * .9]), ball('#d9d5e2', [0, r * .75, r * .35], [r * .62, r * .66, r * .6]), ball(D, [0, r * 1.2, r * .55], [r * .82, r * .26, r * .42]), ...both((s) => [ball(C, [s * r * .6, r * 1.9, 0], [r * .3, r * .34, r * .2])]), ball('#5f8f52', [0, r * 1.1, -r * .95], [r * .7, r * .8, r * .55]), ...look(r * 1.2, r * .9)];
    if (k === 'bomb') return [ball(C, [0, r, 0], [r, r * .94, r]), stick('#5f7f3c', [0, r * 1.85, 0], [r * .15, r * 2.3, 0], r * .1), ball('#6fa04a', [r * .45, r * 2.1, 0], [r * .46, r * .1, r * .26]), dot('#ffe27a', [r * .15, r * 2.42, 0], [r * .2, r * .2, r * .2]), ...look(r, r * .9)];
    if (k === 'shaman') return [[GEO.cone, C, [0, r * .95, 0], [r * 1.05, r * 1.9, r * 1.05]], ball('#e9c9a4', [0, r * 1.65, r * .1], [r * .62, r * .6, r * .6]), ...both((s) => [[GEO.cone, '#ffd27d', [s * r * .36, r * 2.35, 0], [r * .18, r * .6, r * .18], [0, 0, s * -.25]]]), stick('#6b4e3a', [r * 1.05, 0, r * .3], [r * 1.05, r * 2.3, r * .3], r * .09), ball('#9fe0a0', [r * 1.05, r * 2.5, r * .3], [r * .28, r * .28, r * .28]), ...look(r * 1.7, r * .62)];
    if (k === 'crab') return [ball(D, [0, r * 1.05, -r * .35], [r * 1.05, r, r * .95]), ball('#e8cfa2', [0, r * 1.75, -r * .5], [r * .62, r * .55, r * .6]), ball('#f3e2c0', [0, r * 2.2, -r * .55], [r * .3, r * .3, r * .3]), ball(C, [0, r * .55, r * .5], [r * .8, r * .5, r * .55]), ...both((s) => [ball(C, [s * r * .75, r * .75, r * 1.05], [r * .5, r * .58, r * .28]), stick(C, [s * r * .7, r * .3, 0], [s * r * 1.25, 0, r * .1], r * .1)]), ...look(r * .85, r * .98)];
    if (k === 'twin') return [ball(C, [0, r * .8, 0], [r, r * .82, r]), ball(C, [0, r * 1.95, 0], [r * .7, r * .66, r * .7]), [GEO.tube, '#e2574c', [0, r * 1.45, 0], [r * .74, r * .26, r * .74]], [GEO.cone, '#ff9a3d', [0, r * 1.95, r * .85], [r * .13, r * .55, r * .13], [Math.PI / 2, 0, 0]], [GEO.tube, D, [0, r * 2.62, 0], [r * .5, r * .5, r * .5]], [GEO.tube, D, [0, r * 2.4, 0], [r * .8, r * .08, r * .8]], ...look(r * 2.05, r * .6)];
    if (k === 'nest') return [...Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU; return stick(i % 2 ? C : D, [Math.cos(a) * r, 3 + i % 3 * 4, Math.sin(a) * r], [Math.cos(a + .7) * r * .95, 9 + i % 4 * 3, Math.sin(a + .7) * r * .95], 3.4); }), [GEO.tube, D, [0, 5, 0], [r * .9, 9, r * .9]], ...[[-7, 2], [7, 3], [0, -7]].map(([x, z]) => ball('#c9a6ff', [x, 15, z], [6, 8, 6])), ...both((s) => [dot('#fff7d7', [s * 4, 18, 9], [2, 2.4, 1.4])])];
    if (k === 'runner') return [ball(C, [0, r * .95, 0], [r * .95, r * .85, r * 1.15]), ...both((s) => [[GEO.cone, D, [s * r * .5, r * 2, -r * .2], [r * .3, r * 1.2, r * .22], [-.35, 0, s * -.25]]]), ball(D, [0, r, -r * 1.3], [r * .28, r * .28, r * .6]), ...look(r * 1.1, r * 1)];
    if (k === 'spitter') return [ball(C, [0, r * .8, 0], [r, r * .8, r]), ball(D, [0, r * 1.75, -r * .1], [r * .5, r * .75, r * .5]), ball(D, [0, r * .5, r * .86], [r * .3, r * .24, r * .24]), ...look(r * 1, r * .82)];
    return [ball(C, [0, r * .92, 0], [r, r * .92, r]), stick(D, [0, r * 1.7, 0], [r * .25, r * 2.35, 0], r * .12), dot(D, [r * .3, r * 2.4, 0], [r * .24, r * .24, r * .24]), ...look(r * 1.05, r * .88)];
  };
  function bossModel(final) {
    const { r, color: C, dark: D } = bossLook({}, final), g = new T3.Group();
    const parts = [ball(C, [0, r, 0], [r, r, r * .94]), [GEO.tube, C, [0, r * 1.62, 0], [r * .78, r * .56, r * .78]], [GEO.tube, '#e0b98c', [0, r * 1.91, 0], [r * .7, r * .04, r * .7]], [GEO.tube, C, [0, r * 1.93, 0], [r * .46, r * .04, r * .46]], [GEO.tube, '#e0b98c', [0, r * 1.95, 0], [r * .24, r * .04, r * .24]],
      stick(D, [-r * .3, r * .52, r * .84], [-r * .05, r * .6, r * .92], r * .05), stick(D, [-r * .05, r * .6, r * .92], [r * .28, r * .52, r * .84], r * .05), ball('#5d8a55', [-r * .7, r * 1.5, r * .3], [r * .3, r * .16, r * .3]), ball('#6f9a62', [r * .6, r * 1.62, -r * .4], [r * .34, r * .16, r * .3]),
      ...both((s) => [dot('#2a1a1c', [s * r * .34, r * 1.12, r * .84], [r * .19, r * .17, r * .12]), dot('#ffd27d', [s * r * .34, r * 1.12, r * .93], [r * .09, r * .1, r * .06]), stick(D, [s * r * .62, r * 1.5, r * .7], [s * r * .16, r * 1.3, r * .95], r * .07),
        stick(D, [s * r * .55, r * 1.7, 0], [s * r * 1.05, r * 2.35, 0], r * .11), stick(D, [s * r * 1.05, r * 2.35, 0], [s * r * 1.5, r * 2.5, 0], r * .08), stick(D, [s * r * 1.05, r * 2.35, 0], [s * r * .95, r * 2.85, 0], r * .08), ball('#5d8a55', [s * r * 1.55, r * 2.55, 0], [r * .28, r * .2, r * .26]), ball('#6f9a62', [s * r * .95, r * 2.92, 0], [r * .24, r * .2, r * .24]),
        stick(D, [s * r * .85, r * .9, r * .2], [s * r * 1.3, r * .35, r * .5], r * .16), ball(D, [s * r * 1.32, r * .3, r * .52], [r * .24, r * .22, r * .24]), ball(D, [s * r * .5, r * .12, r * .25], [r * .32, r * .16, r * .42])])];
    const mat = clay(), m = new T3.Mesh(fuse(parts), mat); m.castShadow = true; g.add(m); g.userData.mat = mat; return g;
  }
  function pool(geo, mat, n, shadow) { const m = new T3.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = !!shadow; m.count = 0; m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.setColorAt(0, COL.set('#ffffff')); m.visible = false; R.scene.add(m); R.all.push(m); return m; }
  function put(m, x, h, y, sx, sy, sz, yaw = 0, color, tilt = 0) {
    if (m.count >= m.instanceMatrix.count) return; const i = m.count++; m.dirty = true;
    TMP.position.set(x, h, y); TMP.rotation.set(tilt, yaw, 0); TMP.scale.set(sx, sy, sz); TMP.updateMatrix(); m.setMatrixAt(i, TMP.matrix); m.setColorAt(i, color || COL.setRGB(1, 1, 1));
  }
  function flat(geo, color, opacity, h) { const m = new T3.Mesh(geo, new T3.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: T3.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = h; m.visible = false; R.scene.add(m); return m; }
  function initWorld() {
    if (!T3) return false;
    try { R.gl = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (_) { return false; }
    const phone = matchMedia('(pointer:coarse)').matches; R.dpr = phone ? 1.6 : 2;
    R.all = []; R.gl.shadowMap.enabled = true; R.gl.shadowMap.type = T3.PCFSoftShadowMap;
    R.scene = new T3.Scene(); R.scene.background = new T3.Color('#3c6650'); R.scene.fog = new T3.Fog('#3c6650', 900, 2000); R.cam = new T3.PerspectiveCamera(36, 1, 20, 5000);
    R.sun = lights(R.scene); R.sun.castShadow = true; R.sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); R.sun.shadow.bias = -.0008; R.sun.shadow.normalBias = 1.2;
    // 땅: 이어 붙여도 티 안 나는 무늬
    R.groundOf = ([base, a, b]) => {
      const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 46; i++) { const x = hash(i, 1) * 1024, y = hash(i, 2) * 1024, r = 40 + hash(i, 3) * 120; g.fillStyle = i % 3 ? a : b; for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) { g.beginPath(); g.ellipse(x + ox, y + oy, r, r * .66, i, 0, TAU); g.fill(); } }
      for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(hash(i, 7) * 1020, hash(i, 8) * 1020, 3, 5); }
      const tex = new T3.CanvasTexture(c); tex.wrapS = tex.wrapT = T3.RepeatWrapping; tex.repeat.set(10, 10); tex.colorSpace = T3.SRGBColorSpace; tex.anisotropy = 4; return tex;
    }; const tex = R.groundOf(MAPS.forest.ground);
    R.ground = new T3.Mesh(new T3.PlaneGeometry(9000, 9000), new T3.MeshStandardMaterial({ map: tex, roughness: 1 })); R.ground.rotation.x = -Math.PI / 2; R.ground.receiveShadow = true; R.scene.add(R.ground);
    const m = clay(), glow = new T3.MeshBasicMaterial();
    R.foe = {}; for (const k of KINDS) R.foe[k] = pool(fuse(foeParts(k)), m, 140, true);
    R.bush = pool(fuse([[GEO.leaf, '#ffffff', [0, 9, 0], [19, 15, 15]], [GEO.leaf, '#dfe6dd', [-11, 6, 5], [11, 10, 11]], [GEO.leaf, '#f2f5ee', [12, 7, 3], [12, 11, 11]]]), m, 700, true); R.block = pool(fuse([[GEO.box, '#ffffff', [0, 10, 0], [31, 20, 15]], [GEO.box, '#d5d8da', [0, 21, 0], [34, 4, 18]]]), m, 700, true);
    R.tree = pool(fuse([[GEO.tube, '#7a5a3e', [0, .35, 0], [.13, .8, .13]], ball('#3f7a54', [0, 1.1, 0], [.78, .62, .78]), ball('#4e8d5e', [-.28, 1.42, .16], [.5, .44, .5]), ball('#63a368', [.16, 1.72, 0], [.46, .4, .46])]), m, 150, true);
    R.tuft = pool(fuse([-1, 0, 1].map((s) => [GEO.cone, s ? '#7db065' : '#93c274', [s * 3.4, 4.5, 0], [1.4, s ? 9 : 12, 1.4], [0, 0, s * -.3]])), m, 260);
    R.flower = pool(fuse([stick('#5f9356', [0, 0, 0], [0, 7, 0], .6), ...[0, 1, 2, 3, 4].map((i) => dot('#ffffff', [Math.cos(i / 5 * TAU) * 3.2, 7.4, Math.sin(i / 5 * TAU) * 3.2], [2.4, 1, 2.4])), dot('#f2c14e', [0, 8, 0], [2, 1.2, 2])]), m, 120);
    R.shroom = pool(fuse([[GEO.tube, '#f0e2c8', [0, 4, 0], [2.6, 8, 2.6]], ball('#cf6350', [0, 9, 0], [8, 5.4, 8]), ...[[3, 13, 3], [-4, 12.4, 2], [1, 13.6, -3]].map((p) => dot('#fff3e0', p, [1.6, 1, 1.6]))]), m, 60, true);
    R.stone = pool(fuse([ball('#93a097', [0, 3, 0], [12, 7, 9]), ball('#a9b4aa', [8, 2, 4], [6, 4.4, 5])]), m, 60, true);
    const box = new T3.BoxGeometry(1, 1, 1), roof = new T3.ConeGeometry(1, 1, 4), warm = new T3.MeshBasicMaterial({ vertexColors: true });
    R.house = pool(fuse([[box, '#f3e2c0', [0, 13, 0], [34, 26, 28]], [box, '#c9a878', [0, 2, 0], [37, 4, 31]], [roof, '#ffffff', [0, 37, 0], [31, 24, 28], [0, Math.PI / 4, 0]], [box, '#8a5a3c', [0, 9, 14.4], [9, 17, 1.6]], [box, '#8a6a50', [11, 41, -4], [6, 16, 6]], ...both((s) => [[box, '#8a5a3c', [s * 11, 15, 14.2], [8.6, 9, 1]]])]), m, 28, true);
    R.window = pool(fuse(both((s) => [[box, '#ffd97a', [s * 11, 15, 14.9], [6.6, 7, .8]]])), warm, 28);
    R.post = pool(fuse([[GEO.tube, '#6b4e3a', [0, 13, 0], [1.5, 26, 1.5]], stick('#6b4e3a', [0, 25, 0], [7, 27, 0], 1.1), [box, '#4d3a30', [7, 25.6, 0], [6.4, 1.6, 6.4]]]), m, 34, true);
    R.lamp = pool(fuse([ball('#ffffff', [7, 20.6, 0], [3.8, 4.6, 3.8])]), warm, 34);
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gg = gc.getContext('2d'), gr = gg.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,120,1)'); gr.addColorStop(.4, 'rgba(255,180,80,.42)'); gr.addColorStop(1, 'rgba(255,160,60,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128);
    R.warm = new T3.PointLight('#ffb765', 0, 420, 1.1); R.warm.position.set(0, 90, 40); R.scene.add(R.warm);
    R.glow = pool(new T3.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(gc), transparent: true, opacity: .55, depthWrite: false, blending: T3.AdditiveBlending }), 40);
    R.plaza = new T3.Mesh(new T3.CircleGeometry(1, 48), new T3.MeshStandardMaterial({ color: '#d3b98a', roughness: 1, transparent: true, opacity: .75, depthWrite: false })); R.plaza.rotation.x = -Math.PI / 2; R.plaza.position.y = .5; R.plaza.receiveShadow = true; R.scene.add(R.plaza);
    R.heart0 = new T3.Mesh(fuse([[GEO.tube, '#9aa39b', [0, 4, 0], [22, 8, 22]], [GEO.tube, '#b4bcb2', [0, 9, 0], [18, 4, 18]], stick('#7a5a3e', [0, 8, 0], [0, 52, 0], 3.4), stick('#7a5a3e', [-15, 46, 0], [15, 46, 0], 2), ball('#e2574c', [0, 58, 0], [7, 8, 7]), dot('#ffe08a', [0, 67, 0], [3, 3, 3])]), m); R.heart0.castShadow = true; R.scene.add(R.heart0);
    R.toy = pool(fuse([ball('#ff6f61', [0, 13, 0], [13, 13, 13]), [new T3.TorusGeometry(13, 1.8, 8, 26), '#fff3d6', [0, 13, 0], [1, 1, 1], [.5, .4, 0]], ball('#ffd24d', [0, 26, 0], [3.4, 2.4, 3.4])]), m, 4, true);
    R.swirl = pool(new T3.TorusGeometry(1, .06, 6, 30).rotateX(Math.PI / 2), new T3.MeshBasicMaterial({ transparent: true, opacity: .4, depthWrite: false }), 90);
    R.flame = pool(GEO.cone, new T3.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false }), 120);
    R.snow = pool(GEO.ball, new T3.MeshStandardMaterial({ roughness: .9 }), 90, true);
    R.ice = pool(new T3.ConeGeometry(1, 1, 5), new T3.MeshStandardMaterial({ color: '#bfeaff', emissive: '#2f7fa8', roughness: .15, flatShading: true, transparent: true, opacity: .85 }), 60, true);
    R.dome = pool(FINE, new T3.MeshStandardMaterial({ color: '#d8fbff', emissive: '#3f9fc0', transparent: true, opacity: .42, roughness: .1, depthWrite: false }), 6);
    R.bubble = pool(GEO.ball, new T3.MeshStandardMaterial({ color: '#d8fbff', emissive: '#3f9fc0', transparent: true, opacity: .58, roughness: .1, depthWrite: false }), 60);
    { const g = new T3.RingGeometry(.4, 1, 30, 1, -Math.PI / 2 - 1.2, 2.4), a = g.attributes.position, c = []; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), q = Math.atan2(y, x) + Math.PI / 2, inner = Math.hypot(x, y) < .7; if (inner) { const k = 1 - .58 * Math.cos(q / 1.2 * Math.PI / 2); a.setXY(i, Math.cos(q - Math.PI / 2) * k, Math.sin(q - Math.PI / 2) * k); } c.push(...(inner ? [.18, .12, .05] : [1, 1, 1])); } g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); g.rotateX(-Math.PI / 2);
      R.slash = pool(g, new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide }), 60); }
    R.blade = pool(fuse([[GEO.box, '#eaf6ff', [0, 0, 20], [4.4, 1.8, 36]], [GEO.cone, '#eaf6ff', [0, 0, 43], [2.6, 11, 1.1], [Math.PI / 2, 0, 0]], [GEO.box, '#ffffff', [0, 1.1, 22], [1.4, .6, 32]], [GEO.box, '#ffc15a', [0, 0, 1], [13, 3, 3.4]], [GEO.tube, '#6b3f2a', [0, 0, -5], [1.7, 10, 1.7], [Math.PI / 2, 0, 0]]]), m, 2, true);
    R.glove = pool(fuse([ball('#ffffff', [0, 0, 3], [7, 6.4, 7.6]), ball('#ffffff', [4.8, 1, 0], [3, 3, 4]), [GEO.tube, '#fff3dc', [0, 0, -5.4], [5.4, 4.4, 5.4], [Math.PI / 2, 0, 0]]]), m, 4, true);
    R.bolt = pool(new T3.CylinderGeometry(1, 1, 1, 6), new T3.MeshBasicMaterial({ transparent: true, opacity: .9, depthWrite: false }), 60);
    R.beam = [[3.2, '#fffbe0', .95], [9, '#ffe27a', .34]].map(([w, color, opacity]) => { const o = new T3.Mesh(GEO.tube, new T3.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); o.userData.w = w; o.visible = false; R.scene.add(o); return o; });
    R.hemi = R.scene.children.find((o) => o.isHemisphereLight);
    R.gem = pool(GEO.gem, new T3.MeshStandardMaterial({ roughness: .25, emissive: '#1f4a5a', flatShading: true }), 280);
    R.heart = pool(fuse([ball('#f0776f', [-3.6, 9, 0], [5, 5, 4]), ball('#f0776f', [3.6, 9, 0], [5, 5, 4]), [GEO.cone, '#f0776f', [0, 3.4, 0], [7.4, 10, 4], [Math.PI, 0, 0]]]), m, 40, true);
    R.shot = pool(GEO.ball, glow, 320); R.bone = pool(fuse([stick('#fff6e2', [-6, 0, 0], [6, 0, 0], 2), ...both((s) => [-2.2, 2.2].map((z) => ball('#fff6e2', [s * 7, 0, z], [2.9, 2.6, 2.9])))]), m, 160, true); R.bit = pool(GEO.tiny, glow, 440); R.link = pool(GEO.tiny, glow, 24);
    R.ring = Array.from({ length: 22 }, () => flat(new T3.RingGeometry(.9, 1, 48), '#ffffff', 1, 3));
    R.warn = flat(new T3.CircleGeometry(1, 48), '#f2705c', .2, 1.6); R.fill = flat(new T3.CircleGeometry(1, 48), '#f2705c', .32, 1.8); R.edge = flat(new T3.RingGeometry(.97, 1, 64), '#ffc0ae', .95, 2);
    R.mark = [0, 1].map((i) => flat(new T3.RingGeometry(22, 27, 36), PLAYER_COLORS[i], .95, 1.2)); R.help = [0, 1].map(() => flat(new T3.RingGeometry(71, 74, 48), '#ffffff', .4, 1.4));
    buildProps(); buildQuest(); buildQuestKit(); buildRides(); buildGate(); R.actor = [null, null]; R.boss = {}; for (const k of [0, 1]) { R.boss[k] = bossModel(!!k); R.boss[k].visible = false; R.scene.add(R.boss[k]); }
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (S.mode === 'playing' && !S.online) togglePause(); }); canvas.addEventListener('webglcontextrestored', () => { R.k = -1; render(); });
    useMap(); R.gl.compile(R.scene, R.cam); return true;
  }
  const noGrow = (L, x, y) => (L.river && L.river(x, y) < 26) || (L.id === 'palace' && y > 420 && y < 1990 && Math.abs(x) < 520) || (L.pond && Math.abs(x - L.pond.x) < 250 && Math.abs(y - L.pond.y) < 250) || (L.id === 'myeong' && y > 380) || (L.id === 'busan' && y > 360) || (L.tree && dist(L.tree, { x, y }) < 90);
  function scenery(x0, y0, reach) {
    const each = (T, fn) => { for (let gy = Math.floor((y0 - reach * 1.25) / T); gy <= Math.ceil((y0 + reach * .8) / T); gy++) for (let gx = Math.floor((x0 - reach) / T); gx <= Math.ceil((x0 + reach) / T); gx++) fn(gx, gy, T); };
    for (const k of ['tuft', 'flower', 'shroom', 'stone', 'tree']) R[k].count = 0; for (const k in R.trees) R.trees[k].count = 0; const land = here(), row = land.top > -999, low = land.bottom || 9999, L = S.land, lite = R.lite ? .5 : 1, tree = R.trees[S.map] || R.tree, may = (k) => land.wild.includes(k);
    village();
    each(150, (gx, gy, T) => {
      const h = hash(gx + 13, gy - 7), x = (gx + .5) * T + (hash(gx - 31, gy) - .5) * 120, y = (gy + .5) * T + (hash(gx, gy - 77) - .5) * 120; if (Math.hypot(x, y) < 215 || (L && (gapAt(L, x, y, L.id !== 'busan', true) < 10 || noGrow(L, x, y))) || (row && y < land.top + 45) || y > low) return;
      if (h < .4) { if (may('tuft')) put(R.tuft, x, 0, y, 1.2, 1.2, 1.2, h * 9); } else if (h < .54) { if (may('flower')) put(R.flower, x, 0, y, 1.3, 1.3, 1.3, h * 20, COL.set(h < .47 ? '#fff6df' : isMap('jeju') ? '#ffd83d' : '#ffc9b4')); } else if (h < .6) { if (may('shroom')) put(R.shroom, x, 0, y, 1.1, 1.1, 1.1, h * 9); } else if (h < .65 && may('stone')) put(R.stone, x, 0, y, 1.2, 1.2, 1.2, h * 50);
    });
    for (const k of ['bush', 'block']) R[k].count = 0;
    if (L) { const wall = S.map === 'palace' || S.map === 'myeong', set = wall ? R.block : R.bush, base = FENCE[S.map]; for (const q of L.fence) { if (Math.abs(q.x - x0) > reach || q.y > y0 + reach * .8 || q.y < y0 - reach * 1.25 || q.y > low) continue; const w = wall ? 1 : .85 + q.k * .4; put(set, q.x, 0, q.y, w, w, w, wall ? 0 : q.k * 6, COL.set(base).multiplyScalar(.88 + q.k * .24)); } }
    each(L ? 185 : 330, (gx, gy, T) => {
      const h = hash(gx + 401, gy + 77); if (h > (L ? .5 * lite : .34) || (!L && gx === 0 && gy === 0)) return;
      if (L) { const x = (gx + .5) * T + (hash(gx, gy + 31) - .5) * 90, y = (gy + .5) * T + (hash(gx, gy + 9) - .5) * 90, s = 44 + h * 46; if ((row && y < land.top + 115) || y > low - 20 || !may('tree') || gapAt(L, x, y, false, true) < 46 || noGrow(L, x, y) || gapAt(L, x, y - 100, false, true) < 8) return; put(isMap('hangang') && h > .3 ? R.tree : tree, x, rise(x, y), y, s, s, s, h * 40); return; }
      const x = (gx + .5) * T + (h - .17) * 600, y = (gy + .5) * T + (hash(gx, gy + 9) - .5) * 180, s = 46 + h * 70; if (Math.hypot(x, y) < 330 || (row && y < land.top + 115) || y > low - 20 || !may('tree')) return;
      const hide = [...S.players, ...(S.boss ? [S.boss] : [])].some((p) => Math.abs(p.x - x) < s && p.y < y + 6 && p.y > y - s * 1.7) ? .34 : 1; put(isMap('hangang') && h > .22 ? R.tree : tree, x, 0, y, s, s * hide, s, h * 40);
    });
  }
  /* 여러 맵이 같이 쓰는 모양 */
  function buildProps() {
    const m = R.clay = clay(), plane = (w, d) => new T3.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
    R.trees = {}; R.homes = {}; R.lands = {}; R.grounds = { forest: R.ground.material.map };
    R.duck = pool(fuse([ball('#ffffff', [0, 9, 0], [15, 11, 23]), ball('#ffffff', [0, 25, 15], [8.4, 9, 8.4]), [GEO.tube, '#ffffff', [0, 16, 13], [5, 14, 5]], [GEO.cone, '#ffa133', [0, 24, 25], [4, 9, 3], [Math.PI / 2, 0, 0]], ...both((s) => [dot('#22302c', [s * 4.6, 27, 21], [1.5, 1.8, 1.2]), stick('#e8795c', [s * 10, 14, -8], [s * 10, 32, -8], .9)]), [new T3.BoxGeometry(1, 1, 1), '#ff8fb2', [0, 33, -7], [25, 2, 22]], ball('#ffffff', [0, 14, -23], [6, 6, 6])]), m, 8, true);
    R.petal = pool(new T3.PlaneGeometry(5.6, 3.6), new T3.MeshBasicMaterial({ side: T3.DoubleSide }), 110); R.wave = pool(plane(1, 1), new T3.MeshBasicMaterial({ transparent: true, opacity: .4, depthWrite: false }), 60);
    R.cabin = pool(fuse([[new T3.BoxGeometry(1, 1, 1), '#e2574c', [0, 0, 0], [22, 18, 16]], [new T3.BoxGeometry(1, 1, 1), '#cfe9f5', [0, 2, 0], [22.6, 8, 16.6]], stick('#5d6468', [0, 9, 0], [0, 22, 0], 1)]), m, 8, true);
  }
  const plane = (w, d) => new T3.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  function namsan(x, y) { // 남산과 타워
    return fuse([ball('#4f8a57', [0, -14, 0], [150, 74, 62]), ball('#5f9c60', [-62, -14, 14], [84, 56, 50]), ball('#6aa868', [66, -16, 12], [82, 50, 48]), ...[-90, -58, -24, 28, 62, 96].map((q, i) => ball(i % 2 && S.map === 'hangang' ? '#f4b3c8' : '#79b271', [q, 24 - Math.abs(q) * .16, 36], [15, 12, 13])),
      [GEO.tube, '#d9dde0', [0, 66, 0], [20, 14, 20]], [GEO.tube, '#f4f5f2', [0, 112, 0], [7, 90, 7]], [GEO.tube, '#dfe4e6', [0, 154, 0], [15, 6, 15]], [GEO.tube, '#5f7f95', [0, 162, 0], [21, 11, 21]], [GEO.tube, '#f4f5f2', [0, 170, 0], [23, 5, 23]], [GEO.tube, '#5f7f95', [0, 177, 0], [16, 9, 16]], [GEO.tube, '#f4f5f2', [0, 184, 0], [17, 4, 17]],
      [GEO.tube, '#f4f5f2', [0, 194, 0], [5, 18, 5]], [GEO.tube, '#d8584c', [0, 208, 0], [3.2, 12, 3.2]], [GEO.tube, '#f4f5f2', [0, 219, 0], [2.6, 11, 2.6]], [GEO.tube, '#d8584c', [0, 231, 0], [2, 14, 2]]]).translate(x, 0, y);
  }
  function building(city, win, x, y, w, h, d, c) {
    const box = GEO.box; city.push([box, c, [x, h / 2, y], [w, h, d]], [box, '#8a929c', [x, h + 2, y], [w * .6, 5, d * .6]]); const nx = Math.max(2, Math.floor(w / 13)), nh = Math.floor(h / 17);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nh; k++) if (hash(i * 7 + x | 0, k + 3) > .3) win.push([box, '#ffe3a0', [x + ((i + .5) / nx - .5) * w * .86, 12 + k * 17, y + d / 2 + .6], [w / nx * .5, 7, 1]]);
  }
  if (T3) { GEO.box = new T3.BoxGeometry(1, 1, 1); GEO.roof = new T3.CylinderGeometry(.42, 1, 1, 4).rotateY(Math.PI / 4); GEO.tip = new T3.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4); }
  // 기와지붕: 가운데는 낮고 끝은 살짝 들림
  const tiled = (x, h, y, w, d, t, c = '#46525a') => [[GEO.roof, c, [x, h + t / 2, y], [w * .72, t, d * .72]], [GEO.box, '#5e8f7a', [x, h - 1.5, y], [w * .95, 4, d * .95]], [GEO.box, c, [x, h + t, y], [w * .46, 4, 5]], ...both((s) => [ball(c, [x + s * w * .5, h + 2.4, y + d * .48], [6, 3.4, 5]), ball('#e9e2d2', [x + s * w * .23, h + t + 2, y], [3, 4, 3.4])])];

  const LANDS = {
    hangang: {
      build(add, L) {
        const m = R.clay, box = GEO.box; L.water = add(plane(5000, 190), new T3.MeshStandardMaterial({ color: '#4b93b8', roughness: .25 }), 0, 1, -355);
        add(fuse([[box, '#c9c4b4', [0, 2, -258], [5000, 5, 12]], [box, '#c9c4b4', [0, 2, -452], [5000, 8, 12]], ...Array.from({ length: 60 }, (_, i) => [box, '#fff3d6', [(i - 30) * 46, 1.1, -226], [22, 1, 2.4]])]), m, 0, 0, 0);
        add(plane(5000, 34), new T3.MeshStandardMaterial({ color: '#b8694f', roughness: 1 }), 0, .7, -226); add(plane(5000, 700), new T3.MeshStandardMaterial({ color: '#8f9c8c', roughness: 1 }), 0, .6, -808);
        const city = [], win = [], C = ['#c7ccd4', '#a9b6c6', '#d8cdbd', '#9fb0b8', '#bfb3c4'];
        for (let i = 0; i < 40; i++) { const x = (i - 20) * 58 + hash(i, 21) * 20; if (Math.abs(x - 130) < 150 || Math.abs(x + 210) < 50) continue; building(city, win, x, -500 - hash(i, 5) * 50, 34 + hash(i, 6) * 18, 46 + hash(i, 9) * 92, 32, C[i % 5]); }
        building(city, win, -210, -505, 42, 178, 30, '#d9a94e'); add(fuse(city), m, 0, 0, 0, true); L.win = add(fuse(win), new T3.MeshBasicMaterial({ vertexColors: true }), 0, 0, 0);
        add(namsan(130, -512), m, 0, 0, 0, true); L.beacon = add(new T3.CylinderGeometry(24, 24, 3, 24), new T3.MeshBasicMaterial({ color: '#7fd0ff' }), 130, 166, -512);
        const br = [[box, '#d5d8d4', [0, 40, -355], [48, 7, 236]], [box, '#5d6468', [0, 44, -355], [38, 1.4, 236]]]; for (const y of [-290, -355, -420]) br.push([box, '#aeb4b2', [0, 18, y], [34, 40, 12]]);
        for (const s of [-23, 23]) for (let i = 0; i < 24; i++) { const u = i / 23, y = -245 - u * 220, h = 46 + Math.abs(Math.sin(u * Math.PI * 2)) * 40; br.push(ball('#e8795c', [s, h, y], [3, 5, 7]), ...(i % 2 && h > 48 ? [stick('#e8795c', [s, 44, y], [s, h, y], 1)] : [])); }
        br.push([box, '#aeb4b2', [0, 19, -238], [50, 38, 16]]); add(fuse(br), m, -430, 0, 0, true);
      },
      tree: () => [[GEO.tube, '#6b4a3c', [0, .4, 0], [.1, .9, .1]], stick('#6b4a3c', [0, .7, 0], [.38, 1.15, .1], .06), stick('#6b4a3c', [0, .7, 0], [-.36, 1.2, 0], .06), ball('#f6b8cd', [0, 1.4, 0], [.72, .52, .68]), ball('#fbd0dd', [-.44, 1.24, .2], [.46, .38, .44]), ball('#f9c3d5', [.46, 1.26, .14], [.46, .38, .44]), ball('#fde3ea', [.08, 1.74, .08], [.44, .34, .42]), ball('#f2a5c0', [.1, 1.12, -.3], [.5, .34, .4])],
      home: () => [[GEO.box, '#e9dcc0', [0, .8, 6], [52, 1.6, 48]], [GEO.tip, '#ffffff', [0, 18, 0], [27, 34, 23]], [GEO.tip, '#fff1cf', [0, 12, 5.4], [11, 22, 13]], ball('#ffffff', [0, 36, 0], [2.4, 2.4, 2.4])],
      draw(L, t, night, cam) {
        L.win.material.color.setScalar(.45 + night * .75); L.beacon.material.color.set('#7fd0ff').multiplyScalar(.6 + night * .6); L.water.material.color.set('#4b93b8').lerp(COL.set('#2a5688'), night);
        for (let i = 0; i < (S.land ? 3 : 7); i++) { const x = ((hash(i, 40) * 1500 + t * (6 + i % 3 * 3)) % 1500) - 750; put(R.duck, x, Math.sin(t * 1.6 + i) * 1.6 - 2, -305 - (i % 3) * 48, 1, 1, 1, Math.PI / 2 + Math.sin(t * .4 + i) * .25); }
        waves(cam, t, -272, 168, 60); flakes(cam, t, S.windFor > 0 ? 110 : 46, ['#ffc4d8', '#fff0f4']);
      }
    },
    jeju: {
      build(add, L) {
        const m = R.clay, box = GEO.box, cone = new T3.ConeGeometry(1, 1, 22), at = (f, c, k = 1) => [cone, c, [0, 215 - 115 * f, 0], [470 * f * k, 230 * f, 150 * f * k]];
        add(fuse([at(1, '#6f9c62'), at(.62, '#7f9a72', 1.02), at(.42, '#8d8f86', 1.03), at(.25, '#f5f9fb', 1.06), ball('#79a868', [-330, -10, 40], [170, 62, 70]), ball('#86b070', [330, -10, 40], [190, 54, 70]), ball('#8fb878', [-600, -10, 20], [200, 74, 80]), ball('#7fa96a', [620, -12, 10], [210, 80, 80])]), m, 40, 0, -590, true);
        add(fuse([-3, -2, -1, 0, 1, 2, 3].map((i) => [box, i % 2 ? '#ffd83d' : '#9cc35c', [i * 330, 1, -355], [320, 2, 74]])), m, 0, 0, 0); // 유채꽃밭
        const f = []; for (let i = 0; i < 150; i++) f.push(dot('#ffe25a', [(i - 75) * 16 + hash(i, 1) * 9, 6, -330 - hash(i, 2) * 52], [6, 5, 5])); add(fuse(f), m, 0, 0, 0);
        const wall = [], stones = (x, y, a, r, n) => { for (let i = 0; i < n; i++) for (const k of [0, 1]) { const u = ((i + (k ? .5 : 0)) / (n - 1) - .5) * 2 * r; if (Math.abs(u) > r) continue; wall.push([GEO.tiny, ['#4c4f55', '#5b5e63', '#3f4248'][(i + k) % 3], [x + Math.cos(a) * u, 7 + k * 11, y - Math.sin(a) * u], [9.5, 7.5, 8.5], [0, i, 0]]); } };
        for (const w of WALLS) stones(w.x, w.y, w.a, w.r, 9); stones(-700, -272, 0, 560, 72); stones(700, -272, 0, 560, 72); add(fuse(wall), m, 0, 0, 0, true);
        const H = (x, y, z) => [[GEO.tube, '#6d6f73', [x, 24, y], [15, 50, 13]], ball('#75777b', [x, 56, y], [14, 14, 13]), [GEO.tube, '#5b5d61', [x, 68, y], [16, 5, 15]], ball('#6d6f73', [x, 73, y], [12, 8, 11]), ...both((s) => [ball('#85878b', [x + s * 5.4, 58, y + 11], [4, 4.6, 3]), dot('#3d3f43', [x + s * 5.4, 58, y + 13.6], [1.8, 2.2, 1]), stick('#7d7f83', [x + s * 15, 38, y + 4], [x + s * 3, 26 + s * 4, y + 14], 4)]), ball('#85878b', [x, 52, y + 13], [3.4, 5, 3.4]), stick('#4c4e52', [x - 5, 46.5, y + 12.4], [x + 5, 46.5, y + 12.4], .9)].map((p) => p);
        add(fuse([...H(-62, -196), ...H(62, -196), ...H(-330, 40), ...H(340, 30)]), m, 0, 0, 0, true); // 돌하르방
        L.sea = add(plane(5000, 2400), new T3.MeshStandardMaterial({ color: '#3fa9b8', roughness: .2, transparent: true, opacity: .86 }), 0, 2, 1535); L.foam = add(plane(5000, 12), new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75 }), 0, 2.6, 335); L.sand = add(plane(5000, 170), new T3.MeshStandardMaterial({ color: '#dccb9c', roughness: 1 }), 0, .8, 350);
        L.mill = [-420, 430].map((x) => { add(fuse([[GEO.tube, '#f4f6f6', [0, 80, 0], [4, 160, 4]], ball('#e8ecec', [0, 160, 4], [6, 6, 8])]), m, x, 0, -430, true); const o = add(fuse([0, 1, 2].map((k) => stick('#ffffff', [0, 0, 0], [Math.cos(k * TAU / 3) * 52, Math.sin(k * TAU / 3) * 52, 0], 2.6))), m, x, 160, -420, true); return o; });
      },
      tree: () => [[GEO.tube, '#7a5a3e', [0, .3, 0], [.12, .6, .12]], ball('#3f8a48', [0, .95, 0], [.74, .62, .74]), ball('#56a052', [.1, 1.3, .1], [.5, .4, .5]), ...Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, h = .55 + (i % 5) * .2, w = Math.sqrt(Math.max(.1, 1 - ((h - .95) / .62) ** 2)) * .74; return dot('#ff9a2e', [Math.cos(a) * w, h, Math.sin(a) * w], [.13, .13, .13]); })],
      home: () => [[GEO.box, '#8a857c', [0, 11, 0], [44, 22, 34]], ball('#cfa558', [0, 21, 0], [30, 17, 25]), ball('#ffffff', [0, 35, 0], [13, 5, 9]), [GEO.box, '#6b4a34', [0, 9, 17.4], [10, 17, 1.6]], ...both((s) => [stick('#a07c3c', [s * 12, 36, 0], [s * 13, 21, 22], .8), [GEO.box, '#ffd97a', [s * 13, 12, 17.4], [7, 7, 1.4]]])],
      draw(L, t, night) { const y = shore() + Math.sin(t * 1.1) * 3; L.sea.position.z = y + 1200; L.foam.position.z = y + 2; L.sand.position.z = S.land ? 2060 : 350; L.sea.material.color.set('#3fa9b8').lerp(COL.set('#245a86'), night); L.mill.forEach((o, i) => { o.rotation.z = t * (.9 + i * .2); }); }
    },
    palace: {
      build(add) {
        const m = R.clay, box = GEO.box, p = [], stone = '#cbbfa8', red = '#b0493a', G = -330;
        p.push([box, stone, [0, 34, G], [330, 68, 56]], [box, '#b7aa92', [0, 69, G], [342, 6, 64]]); for (const x of [-92, 0, 92]) { const w = x ? 38 : 50; p.push([box, '#3a2b28', [x, 20, G + 28.4], [w, 40, 1.4]], [GEO.tube, '#3a2b28', [x, 40, G + 28.4], [w / 2, 1.4, w / 2], [Math.PI / 2, 0, 0]], [box, '#8d5a3c', [x - w * .26, 19, G + 29.4], [w * .44, 38, 1]], [box, '#8d5a3c', [x + w * .26, 19, G + 29.4], [w * .44, 38, 1]]); } // 문 세 개
        const hall = (h, w, d, H, n) => { p.push([box, '#4f8f78', [0, h + H / 2, G], [w * .94, H, d * .8]], [box, '#d8c7a4', [0, h + H * .42, G + d * .4], [w * .9, H * .5, 1]]); for (let i = 0; i <= n; i++) p.push([GEO.tube, red, [(i / n - .5) * w * .92, h + H / 2, G + d * .43], [3.2, H, 3.2]]); };
        hall(72, 280, 50, 34, 8); p.push(...tiled(0, 106, G, 350, 92, 24)); hall(128, 220, 40, 22, 7); p.push(...tiled(0, 150, G, 290, 78, 34), [box, '#2c3c66', [0, 139, G + 24], [46, 14, 3]], [box, '#e9d59a', [0, 139, G + 25.4], [38, 8, 1]]);
        for (const s of [-1, 1]) { p.push([box, '#d9ccb2', [s * 560, 26, G], [790, 52, 26]], [box, '#c0654c', [s * 560, 40, G + 13.4], [790, 12, 1]], [GEO.roof, '#46525a', [s * 560, 58, G], [590, 14, 34]]); }
        for (const s of [-1, 1]) p.push(...tiled(s * 330, 74, G - 110, 170, 70, 26), [box, red, [s * 330, 40, G - 110], [140, 68, 46]]);
        add(fuse(p), m, 0, 0, 0, true); add(fuse([ball('#7d9a70', [-40, -20, 0], [330, 190, 80]), ball('#8ba67c', [260, -20, 20], [280, 140, 80]), ball('#71906a', [-380, -20, 10], [300, 150, 80]), ball('#a5a898', [-30, 128, 34], [70, 34, 40])]), m, 0, 0, -620, true); // 북악산
        const H = (x) => [[box, '#b3a78f', [x, 9, -205], [40, 18, 46]], ball('#bdb39d', [x, 31, -207], [14, 15, 18]), ball('#c5bba5', [x, 48, -196], [13, 12, 12]), ball('#aca28c', [x, 43, -185], [8, 6, 5]), ...both((s) => [dot('#4a4238', [x + s * 5, 51, -185.4], [2, 2.4, 1.4]), ball('#aca28c', [x + s * 10, 57, -198], [4, 5, 3]), ball('#bdb39d', [x + s * 8, 23, -192], [5, 7, 6])])];
        add(fuse([...H(-200), ...H(200)]), m, 0, 0, 0, true); // 해태
        add(plane(96, 700), new T3.MeshStandardMaterial({ color: '#b5a684', roughness: 1 }), 0, .55, 60); add(plane(26, 700), new T3.MeshStandardMaterial({ color: '#cfc2a2', roughness: 1 }), 0, .7, 60); // 어도
        add(fuse(DRUMS.flatMap((c) => [[GEO.tube, '#c8473a', [c.x, 12, c.y], [30, 24, 30]], [GEO.tube, '#f4e6c8', [c.x, 25, c.y], [28, 2.4, 28]], [GEO.tube, '#e2574c', [c.x, 26.4, c.y], [11, .8, 11]], [GEO.tube, '#3f6fae', [c.x, 26.8, c.y], [6, .8, 6]], [GEO.tube, '#ffd27d', [c.x, 3, c.y], [32, 4, 32]]])), m, 0, -9, 0, true);
      },
      tree: () => [stick('#8a5a40', [0, 0, 0], [.12, .8, 0], .09), stick('#8a5a40', [.12, .8, 0], [-.08, 1.35, 0], .07), ball('#3f7050', [.34, 1, .05], [.5, .2, .42]), ball('#4b7f5a', [-.36, 1.26, 0], [.52, .2, .44]), ball('#568c62', [.02, 1.6, 0], [.56, .24, .48])],
      home: () => [[GEO.box, '#b7aa92', [0, 3, 0], [50, 6, 38]], [GEO.box, '#f3ead6', [0, 15, 0], [40, 20, 28]], ...tiled(0, 26, 0, 58, 46, 15, '#5a666e'), ...both((s) => [[GEO.box, '#8d5a3c', [s * 11, 14, 14.4], [12, 15, 1.4]], [GEO.tube, '#a5533f', [s * 19, 15, 14], [1.7, 20, 1.7]]])],
      draw(L, t, night, cam) { flakes(cam, t, 18, ['#f2c14e', '#e8a04a']); for (const c of DRUMS) if (S.players.length && !(S.windA > 0)) put(R.swirl, c.x, 20 + Math.sin(t * 4) * 2, c.y, 38, 26, 38, t, COL.set('#ffd27d')); }
    },
    busan: {
      build(add, L) {
        const m = R.clay, box = GEO.box, Y = -480; L.water = add(plane(5000, 2400), new T3.MeshStandardMaterial({ color: '#2f86ae', roughness: .2 }), 0, 1, -1462); L.foam = add(plane(5000, 11), new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8 }), 0, 1.8, -262); add(plane(5000, 40), new T3.MeshStandardMaterial({ color: '#c4a873', roughness: 1 }), 0, .7, -246);
        const b = [[box, '#dfe5e8', [0, 58, Y], [2600, 6, 30]], [box, '#c3ccd1', [0, 44, Y], [2600, 5, 28]]], glow = []; for (let i = -26; i <= 26; i++) b.push([box, '#cfd8dc', [i * 48, 51, Y + 13], [2.4, 14, 2.4]]);
        for (const x of [-250, 250]) for (const s of [-13, 13]) b.push([box, '#eef2f4', [x, 88, Y + s], [13, 190, 9]]); for (const x of [-250, 250]) for (const h of [78, 130, 178]) b.push([box, '#eef2f4', [x, h, Y], [11, 7, 26]]);
        const cable = (x) => { const u = Math.abs(x) < 250 ? (x / 250) ** 2 : Math.max(0, 1 - (Math.abs(x) - 250) / 250) ** 1.6; return 66 + u * 116; }; for (let i = -20; i < 20; i++) { const x = i * 25, a = cable(x), c = cable(x + 25); b.push(stick('#f2f5f6', [x, a, Y + 13], [x + 25, c, Y + 13], 1.7), stick('#dfe5e8', [x, 58, Y + 13], [x, a, Y + 13], .7)); glow.push(dot('#ffffff', [x, a, Y + 16], [3.6, 3.6, 3.6])); } for (let i = -54; i <= 54; i++) glow.push(dot('#ffffff', [i * 24, 62, Y + 17], [3, 3, 3]));
        add(fuse(b), m, 0, 0, 0, true); L.glow = add(fuse(glow), new T3.MeshBasicMaterial({ vertexColors: true }), 0, 0, 0);
        const city = [], win = []; [[-560, 250], [-516, 210], [-604, 180], [560, 150], [606, 200], [650, 130], [-650, 120]].forEach(([x, h], i) => building(city, win, x, -590, 36, h, 30, ['#9fc0d2', '#b4cbd8', '#8fb0c6'][i % 3])); city.push(ball('#5f8f66', [-590, -10, -590], [170, 40, 60]), ball('#5f8f66', [610, -10, -590], [180, 40, 60]), ball('#6c9a70', [-900, -10, -640], [220, 100, 80]), ball('#6c9a70', [930, -10, -640], [240, 120, 80])); add(fuse(city), m, 0, 0, 0, true); L.win = add(fuse(win), new T3.MeshBasicMaterial({ vertexColors: true }), 0, 0, 0);
        const ring = new T3.TorusGeometry(9, 3.4, 8, 20).rotateX(Math.PI / 2); add(fuse([[-330, 130, '#ff7a6b'], [320, 170, '#ffd24d'], [-280, -150, '#6fc3e8'], [360, -110, '#ff8fb2']].flatMap(([x, y, c]) => [[ring, c, [x, 4, y], [1.6, 1.6, 1.6]], [box, '#ffffff', [x + 40, 1, y + 10], [30, 1.6, 52]], [box, c, [x + 40, 1.4, y + 10], [10, 1.8, 52]]])), m, 0, 0, 0, true);
      },
      tree: () => [stick('#a07850', [0, 0, 0], [.08, .8, 0], .085), stick('#a07850', [.08, .8, 0], [.2, 1.55, 0], .07), ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU, c = Math.cos(a), s = Math.sin(a); return [[GEO.tiny, i % 2 ? '#4f9a58' : '#63b066', [.2 + c * .38, 1.6, s * .38], [.42, .07, .15], [0, -a, 0]], [GEO.tiny, i % 2 ? '#458a4e' : '#58a35c', [.2 + c * .72, 1.44, s * .72], [.24, .06, .11], [0, -a, -.7]]]; }).flat(), dot('#8a5a3c', [.2, 1.5, .1], [.09, .09, .09])],
      home: () => [[GEO.box, '#fff6df', [0, 1, 8], [30, 2, 46]], [GEO.tube, '#f4f1e6', [0, 24, 0], [1.6, 48, 1.6]], [new T3.ConeGeometry(1, 1, 10), '#ffffff', [0, 46, 0], [32, 15, 32]], ball('#ffffff', [0, 54, 0], [2.4, 2.4, 2.4]), [GEO.box, '#8d6b4a', [15, 7, 10], [10, 3, 26]]],
      draw(L, t, night, cam) {
        const lit = .35 + night * .85; L.glow.material.color.setHSL((t * .05) % 1, .55, .45 + night * .25); L.win.material.color.setScalar(lit); L.foam.position.z = -262 + Math.sin(t * 1.2) * 4; L.water.material.color.set('#2f86ae').lerp(COL.set('#1c3f6e'), night); waves(cam, t, -285, 230, 44);
        if (R.lite) return; for (let k = 0; k < 3; k++) { const n = Math.floor(t * .42 + k / 3), u = (t * .42 + k / 3) % 1, x = (hash(n, k) - .5) * 620, h = 235 + hash(n, k + 5) * 60, c = ['#ff8fb2', '#ffe08a', '#8fd8ff', '#c7a4ff'][n % 4]; if (u < .25) { put(R.bit, x, h * u * 4, -500, 4, 9, 4, 0, COL.set('#fff3c4')); continue; } const q = (u - .25) / .75, r = 74 * (1 - (1 - q) ** 3), z = 4.6 * (1 - q); for (let i = 0; i < 22; i++) { const y = 1 - (i + .5) / 11, w = Math.sqrt(1 - y * y), a = i * 2.4; put(R.bit, x + Math.cos(a) * w * r, h + y * r - q * q * 26, -500 + Math.sin(a) * w * r * .5, z, z, z, 0, COL.set(i % 4 ? c : '#ffffff')); } }
      }
    },
    myeong: {
      build(add, L) {
        const m = R.clay, box = GEO.box, city = [], win = [], neon = [], N = ['#ff5f8f', '#5fe0ff', '#ffe04d', '#8dff7a', '#c78bff', '#ff9a4d'], heart = (x, h, y, c, k) => neon.push(ball(c, [x - 3 * k, h, y], [4 * k, 4 * k, 1.6]), ball(c, [x + 3 * k, h, y], [4 * k, 4 * k, 1.6]), [GEO.cone, c, [x, h - 5 * k, y], [6.4 * k, 8 * k, 1.6], [Math.PI, 0, 0]]);
        for (let i = -13; i <= 13; i++) { const x = i * 72, h = 96 + hash(i, 31) * 84, y = -300, c = ['#b9aeb0', '#a3a9b8', '#c4b7a5', '#9aa5a5'][(i + 20) % 4]; if (i === 2) continue; building(city, win, x, y, 68, h, 60, c); city.push([box, '#2f3340', [x, 15, y + 31], [62, 28, 3]]); win.push([box, i % 2 ? '#fff0c8' : '#e2f3ff', [x, 14, y + 33], [54, 20, 1]]); const n = N[(i + 24) % 6], e = N[(i + 26) % 6];
          neon.push([box, n, [x, 34, y + 34], [60, 9, 3]], [box, '#fff8e8', [x - 8, 34, y + 36], [30, 3, 1]]); city.push([box, '#2f3340', [x + 27, 66, y + 40], [13, 44, 16]]); for (let k = 0; k < 4; k++) neon.push(k % 2 ? ball(e, [x + 27, 82 - k * 11, y + 49], [4.4, 4.4, 1.6]) : [box, e, [x + 27, 82 - k * 11, y + 49], [8.6, 7, 1.6]]); if (i % 3 === 0) heart(x - 8, h - 18, y + 32, n, 1.7); }
        add(fuse(city), m, 0, 0, 0, true); L.win = add(fuse(win), new T3.MeshBasicMaterial({ vertexColors: true }), 0, 0, 0); L.neon = add(fuse(neon), new T3.MeshBasicMaterial({ vertexColors: true }), 0, 0, 0);
        add(namsan(144, -520), m, 0, 0, 0, true); L.beacon = add(new T3.CylinderGeometry(24, 24, 3, 24), new T3.MeshBasicMaterial({ color: '#7fd0ff' }), 144, 166, -520);
        add(plane(5000, 46), new T3.MeshStandardMaterial({ color: '#a59d94', roughness: 1 }), 0, .7, -246); const w = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) w.push([box, '#e9e6dc', [s * 330, .6, -120 + i * 32], [70, 1, 15]]); for (let i = -9; i <= 9; i++) w.push([box, '#e9e6dc', [i * 90, .5, 260], [44, 1, 4]]); add(fuse(w), m, 0, 0, 0);
        const lamp = [], bulbs = []; for (let i = -6; i <= 6; i++) { const x = i * 130, a = [x, 74, -205], b = [x + 65, 58, -150]; lamp.push(stick('#3a3f4c', [x, 0, -205], a, 1.8)); for (let k = 0; k <= 8; k++) { const u = k / 8; bulbs.push(dot(N[(k + i + 12) % 6], [x + 130 * u, 74 - Math.sin(u * Math.PI) * 14, -205], [2.8, 2.8, 2.8])); } } add(fuse(lamp), m, 0, 0, 0, true); L.bulbs = add(fuse(bulbs), new T3.MeshBasicMaterial({ vertexColors: true }), 0, 0, 0);
      },
      tree: () => [[GEO.box, '#8a5f48', [0, .2, 0], [.62, .4, .62]], [GEO.tube, '#7a5a3e', [0, .6, 0], [.07, .5, .07]], ball('#4c8f5c', [0, 1.05, 0], [.46, .46, .46]), ...Array.from({ length: 9 }, (_, i) => dot('#ffe08a', [Math.cos(i * 2.4) * .44, .85 + (i % 4) * .13, Math.sin(i * 2.4) * .44], [.05, .05, .05]))],
      home: () => [[GEO.box, '#8d5a3c', [0, 11, 0], [42, 18, 24]], [GEO.box, '#e9dcc0', [0, 21, 0], [45, 2.6, 27]], ...both((s) => [[GEO.tube, '#d8d3c6', [s * 20, 30, -10], [1.2, 34, 1.2]], [GEO.tube, '#d8d3c6', [s * 20, 28, 12], [1.2, 30, 1.2]]]), [GEO.box, '#ffffff', [0, 46, 0], [50, 3, 34], [.16, 0, 0]], ...[-2, 0, 2].map((i) => [GEO.box, '#fff6df', [i * 10, 46.6, .2], [9, 3, 34.6], [.16, 0, 0]]), ...[-14, -5, 4, 13].map((x, i) => ball(['#e2574c', '#ffb347', '#d98c4a', '#f2d08a'][i], [x, 24, 3], [4, 3.4, 5])), ball('#ffd97a', [0, 38, 4], [3.4, 3.4, 3.4])],
      draw(L, t) { const f = .92 + Math.sin(t * 3) * .1 + (Math.sin(t * 23) > .96 ? -.35 : 0); L.neon.material.color.setScalar(f); L.bulbs.material.color.setScalar(.85 + Math.sin(t * 2) * .2); L.win.material.color.setScalar(.95); }
    },
    snow: {
      build(add) {
        const m = R.clay, box = GEO.box, cone = new T3.ConeGeometry(1, 1, 9), p = [], pine = (x, h, y, k) => p.push([GEO.tube, '#6b4e3a', [x, h + 5 * k, y], [2.4 * k, 12 * k, 2.4 * k]], [cone, '#3f7358', [x, h + 20 * k, y], [13 * k, 24 * k, 13 * k]], [cone, '#eaf3f8', [x, h + 31 * k, y], [10 * k, 19 * k, 10 * k]]);
        p.push([cone, '#dfeaf2', [-60, 90, -660], [420, 260, 180]], [cone, '#f6fafc', [-60, 168, -652], [170, 108, 78]], [cone, '#d3e1eb', [380, 70, -680], [380, 210, 170]], [cone, '#f6fafc', [380, 134, -672], [150, 86, 70]], [cone, '#d3e1eb', [-520, 60, -670], [360, 190, 160]], [cone, '#f6fafc', [-520, 116, -664], [140, 80, 66]]);
        p.push([box, '#ffffff', [-150, 38, -430], [130, 5, 330], [.42, 0, 0]], [box, '#e2574c', [-216, 41, -430], [3, 6, 330], [.42, 0, 0]], [box, '#3f7fc8', [-84, 41, -430], [3, 6, 330], [.42, 0, 0]]); // 슬로프
        p.push([GEO.tube, '#f2f4f5', [190, 95, -520], [13, 190, 13]], [box, '#ff8a4c', [190, 192, -520], [56, 22, 40]], [box, '#cfe9f5', [190, 194, -499], [48, 10, 2]], [box, '#f2f4f5', [190, 207, -520], [62, 7, 46]], [box, '#dfe8ee', [190, 108, -432], [26, 6, 210], [.86, 0, 0]], [box, '#ff8a4c', [177, 112, -432], [2.4, 7, 210], [.86, 0, 0]], [box, '#ff8a4c', [203, 112, -432], [2.4, 7, 210], [.86, 0, 0]], [box, '#dfe8ee', [190, 33, -338], [26, 6, 50], [.1, 0, 0]], [box, '#c3ccd1', [190, 45, -400], [8, 90, 8]]); // 스키 점프대
        for (let i = 0; i < 46; i++) { const x = (i - 23) * 46 + hash(i, 71) * 26; if ((x > -240 && x < -60) || (x > 140 && x < 240)) continue; pine(x, 0, -290 - hash(i, 72) * 130, .9 + hash(i, 73) * .7); } p.push(stick('#5d6468', [-900, 150, -400], [900, 190, -400], .8)); for (const x of [-330, 40, 420]) p.push([box, '#8d969c', [x, 80, -400], [6, 168, 6]], [box, '#8d969c', [x, 164, -400], [6, 5, 34]]);
        add(fuse(p), m, 0, 0, 0, true); const ice = new T3.CircleGeometry(1, 40).rotateX(-Math.PI / 2); for (const c of ICE) { const rim = add(ice, new T3.MeshStandardMaterial({ color: '#f8fcff', roughness: 1 }), c.x, .8, c.y); rim.scale.set(c.r * 1.09, 1, c.r * .92); const o = add(ice, new T3.MeshStandardMaterial({ color: '#8fcdea', roughness: .08 }), c.x, 1.3, c.y); o.scale.set(c.r, 1, c.r / 1.2); }
        const w = [stick('#6b4a34', [-16, 4, 0], [16, 5, 0], 4), stick('#7d5840', [0, 4, -14], [0, 6, 14], 4)]; for (let i = 0; i < 12; i++) w.push(ball(i % 2 ? '#8b9298' : '#a2a9ae', [Math.cos(i / 12 * TAU) * 24, 3, Math.sin(i / 12 * TAU) * 24], [6, 5, 6])); for (const s of [-1, 1]) w.push([GEO.tube, '#8a6448', [s * 50, 7, 6], [8, 32, 8], [Math.PI / 2, 0, 0]]); add(fuse(w), m, FIRE.x, 0, FIRE.y, true);
        const h = add(new T3.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ color: '#ffb765', transparent: true, opacity: .2, depthWrite: false }), FIRE.x, 1.5, FIRE.y); h.scale.setScalar(FIRE.r);
      },
      tree: () => { const c = new T3.ConeGeometry(1, 1, 9); return [[GEO.tube, '#6b4e3a', [0, .15, 0], [.1, .4, .1]], [c, '#3f7358', [0, .65, 0], [.6, .75, .6]], [c, '#eef5fa', [0, .82, 0], [.5, .5, .5]], [c, '#467d60', [0, 1.15, 0], [.46, .66, .46]], [c, '#f6fafd', [0, 1.34, 0], [.38, .46, .38]], [c, '#ffffff', [0, 1.68, 0], [.26, .5, .26]]]; },
      home: () => [[GEO.box, '#8a5f42', [0, 12, 0], [40, 24, 32]], ...[4, 10, 16, 22].map((h) => stick('#754d34', [-21, h, 16.4], [21, h, 16.4], 1.5)), [GEO.tip, '#ffffff', [0, 35, 0], [36, 25, 31]], [GEO.tip, '#f8fcff', [0, 38, 0], [33, 24, 28]], [GEO.box, '#8b9298', [11, 42, -5], [7, 18, 7]], [GEO.box, '#5d3d2a', [0, 9, 17.6], [9, 17, 1.6]], ...both((s) => [[GEO.box, '#ffd97a', [s * 12, 13, 17.6], [7, 8, 1.4]]])],
      draw(L, t, night, cam) { for (let i = 0; i < 6; i++) { const u = (i / 6 + t * .012) % 1; put(R.cabin, -900 + u * 1800, 128 + u * 40, -400, 1, 1, 1); } flakes(cam, t, R.lite ? 40 : 100, ['#ffffff', '#e8f3fb']); }
    },
    forest: { build() {}, draw() {} }
  };
  function waves(cam, t, y, d, n) { for (let i = 0; i < n; i++) { const x = cam.x + ((hash(i, 50) * 1700 - cam.x + t * 9) % 1700 + 1700) % 1700 - 850; put(R.wave, x, 1.6, y - hash(i, 51) * d, (26 + hash(i, 52) * 40) * (.7 + Math.sin(t * 1.3 + i) * .3), 1, 2.2, 0, COL.set(i % 3 === 0 ? '#ffe3a8' : '#cfeaf5')); } }
  function flakes(cam, t, n, colors) {
    const wrap = (v, w) => ((v % w) + w) % w - w / 2; if (R.lite) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) { const h = wrap(hash(i, 62) * 240 - t * (24 + i % 5 * 5), 240) + 124; put(R.petal, cam.x + wrap(hash(i, 60) * 1300 + S.px * (.8 + i % 4 * .12) - cam.x + Math.sin(t + i) * 14, 1300), h, cam.y + wrap(hash(i, 61) * 1100 + S.py - cam.y, 1100), 1.25, 1.25, 1.25, t * 1.4 + i, COL.set(colors[i % 3 ? 0 : 1]), t * 2 + i); }
  }
  function useMap() { // 처음 고를 때만 만들고 그다음부터는 켜고 끄기만
    const id = S.map, def = LANDS[id]; layRoads(); if (R.using === id) return; R.using = id; R.k = -1;
    if (!R.lands[id]) {
      const g = new T3.Group(), L = R.lands[id] = { g }; R.scene.add(g);
      lean = true; def.build((geo, mat, x, h, y, shadow) => { const o = new T3.Mesh(geo, mat); o.position.set(x, h, y); o.castShadow = !!shadow; o.receiveShadow = !shadow; g.add(o); return o; }, L); lean = false;
      if (def.tree) { lean = true; R.trees[id] = pool(fuse(def.tree()), R.clay, 150, true); lean = false; } if (def.home) R.homes[id] = pool(fuse(def.home()), R.clay, 28, true);
      if (!R.grounds[id]) R.grounds[id] = R.groundOf(here().ground);
    }
    for (const k in R.lands) R.lands[k].g.visible = k === id; R.ground.material.map = R.grounds[id]; R.ground.material.needsUpdate = true;
  }
  function drawMap(cam) {
    for (const k of ['duck', 'petal', 'wave', 'cabin', 'swirl']) R[k].count = 0; drawSite(performance.now() / 1000); LANDS[S.map].draw(R.lands[S.map], performance.now() / 1000, dusk(), cam);
  }
  function buildQuest() {
    const box = new T3.BoxGeometry(1, 1, 1), m = clay();
    R.box = pool(fuse([[box, '#e2574c', [0, 9, 0], [24, 18, 18]], [box, '#fff6df', [0, 11, 0], [24.6, 6, 18.6]], [box, '#fff6df', [0, 19, 0], [25, 3, 19]], stick('#c98a3c', [-6, 20, 0], [-2, 30, 0], 3), ball('#d99a45', [-1, 32, 0], [5, 6, 5]), stick('#c98a3c', [7, 20, 2], [6, 28, 2], 2.6), ball('#d99a45', [6, 30, 2], [4.4, 5, 4.4])]), m, 2, true);
    const mat = []; for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) mat.push([box, (i + k) % 2 ? '#fff3dc' : '#e8736b', [(i - 2) * 16, 1, (k - 1.5) * 16], [16, 2, 16]]); R.mat = pool(fuse(mat), m, 2);
    R.duckling = pool(fuse([ball('#ffd84d', [0, 9, 0], [9, 8, 11]), ball('#ffe06a', [0, 20, 5], [7.4, 7.2, 7]), [GEO.cone, '#ff9a3d', [0, 19, 13], [3, 6, 2.2], [Math.PI / 2, 0, 0]], ...both((s) => [dot('#22302c', [s * 3.2, 22, 11], [1.3, 1.6, 1]), ball('#ffcf33', [s * 8, 10, -1], [2.4, 5, 7])]), ball('#ffd84d', [0, 12, -10], [3.4, 4, 4])]), m, 2, true);
    R.item = pool(fuse([ball('#ffffff', [0, 12, 0], [10, 9.6, 10]), ball('#6fa04a', [4, 22, 0], [5, 1.4, 3]), stick('#6b4e3a', [0, 20, 0], [0, 24, 0], .9)]), m, 2, true);
    R.pad = pool(new T3.CylinderGeometry(32, 35, 5, 28), new T3.MeshStandardMaterial({ roughness: .6 }), 4); R.chest = pool(fuse([[box, '#a5683a', [0, 10, 0], [34, 20, 22]], [box, '#8a5230', [0, 23, 0], [36, 8, 24]], [box, '#ffd24d', [0, 17, 11.6], [7, 9, 2]], ...both((s) => [[box, '#ffd24d', [s * 13, 14, 0], [3, 27, 24.6]]])]), m, 2, true);
    R.goal = flat(new T3.RingGeometry(.88, 1, 48), '#ff9fd0', .85, 2.4);
  }

  /* 길과 포털 */
  function layRoads() {
    if (R.laid === S.land) return; R.laid = S.land; if (R.road) { R.scene.remove(R.road); R.road.geometry.dispose(); R.road = null; } if (!S.land) { if (R.site) R.site.visible = false; return; } buildSite();
    const parts = [], strip = plane(1, 1), disc = new T3.CircleGeometry(1, 34).rotateX(-Math.PI / 2), base = new T3.Color(PATHS[S.map]), rim = base.clone().multiplyScalar(.8);
    for (const [c, more, h] of [[rim, 9, .22], [base, 0, .46]]) {
      const tint = { bike: ['#8f4f3b', '#b8694f'], ice: ['#e3eff7', '#a9d0e8'], tide: ['#d9c08c', '#e2c995'] };
      for (const g of S.land.segs) { if (g.kind === 'bridge' && S.land.river) continue; const k = tint[g.kind] ? new T3.Color(tint[g.kind][more ? 0 : 1]) : c, dx = g.b.x - g.a.x, dy = g.b.y - g.a.y, w = g.w - 6 + more, y = h + (tint[g.kind] ? .06 : 0); parts.push([strip, k, [(g.a.x + g.b.x) / 2, y, (g.a.y + g.b.y) / 2], [w * 2, 1, Math.hypot(dx, dy)], [0, Math.atan2(dx, dy), 0]]); for (const e of [g.a, g.b]) parts.push([disc, k, [e.x, y, e.y], [w, 1, w]]); }
      for (const n of S.land.nodes) if (n.id !== PZ && !n.hw && !n.flat && !n.isle) parts.push([disc, c, [n.x, h, n.y], [n.r - 6 + more, 1, n.r - 6 + more]]);
    }
    R.road = new T3.Mesh(fuse(parts), new T3.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); R.road.receiveShadow = true; R.scene.add(R.road);
  }
  /* ───────── 지역마다 다른 지형지물: 길이 정해질 때마다 새로 지음 ───────── */
  const B = (c, p, s, r) => [GEO.box, c, p, s, r], lit = (o) => new T3.MeshBasicMaterial({ vertexColors: true, ...o });
  function ribbon(pts, w, h, color, o = {}) { // 길을 따라가는 띠
    const c = new T3.CatmullRomCurve3(pts.map((p) => v3(p.x, 0, p.y))), n = Math.max(8, Math.round(c.getLength() / 26)), pos = [], idx = []; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), t = c.getTangent(i / n); for (const s of [-1, 1]) pos.push(p.x - t.z * w / 2 * s, h, p.z + t.x * w / 2 * s); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new T3.Mesh(g, o.glow ? new T3.MeshBasicMaterial({ color, transparent: true, opacity: o.glow, depthWrite: false, blending: T3.AdditiveBlending }) : new T3.MeshStandardMaterial({ color, roughness: o.rough ?? .9 })); m.material.side = T3.DoubleSide; m.receiveShadow = !o.glow; R.site.add(m); return m;
  }
  const clearOf = (x, y, h) => { for (let k = 0; k <= h + 20; k += 24) if (gapAt(S.land, x, y - k, false, true) < 12) return false; return true; }; // 높은 것이 길을 가리지 않는 자리인지
  const SITES = {
    hangang(L, add) {
      const P = [], G = [], f = L.flip, pts = []; for (let y = 2500; y > 640; y -= 70) pts.push({ x: riverX(y) * f, y }); pts.push({ x: (riverX(560) + 6) * f, y: 560 }, { x: 215 * f, y: 492 }, { x: 360 * f, y: 470 }, { x: 900 * f, y: 470 }, { x: 2400 * f, y: 470 }); ribbon(pts, RW * 2 + 26, .55, '#a9a695'); ribbon(pts, RW * 2, .8, '#2d6796', { rough: .2 });
      for (let i = 0; i < 90; i++) { const y = 660 + hash(i, 2) * 1500, x = (riverX(y) + (hash(i, 1) - .5) * 150) * f; G.push(B(i % 3 ? '#7fa4d8' : '#ffc59a', [x, 1.1, y], [14 + hash(i, 4) * 26, .3, 1.8])); }
      for (const g of L.segs) { const dx = g.b.x - g.a.x, dy = g.b.y - g.a.y, d = Math.hypot(dx, dy), yaw = Math.atan2(dx, dy), ux = dx / d, uy = dy / d, mx = (g.a.x + g.b.x) / 2, my = (g.a.y + g.b.y) / 2;
        if (g.kind === 'bridge') { let p0 = 1, p1 = 0; for (let u = 0; u <= 1; u += .01) if (L.river(g.a.x + dx * u, g.a.y + dy * u) < 46) { p0 = Math.min(p0, u); p1 = Math.max(p1, u); } if (p0 > p1) continue; const bx = g.a.x + dx * (p0 + p1) / 2, by = g.a.y + dy * (p0 + p1) / 2, bd = d * (p1 - p0); P.push(B('#4b5068', [bx, 1.3, by], [g.w * 2 + 6, 1.6, bd + 20], [0, yaw, 0]), B('#6a7090', [bx, 2.2, by], [g.w * 2 - 14, .5, bd + 20], [0, yaw, 0])); const n = Math.round(bd / 17); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const u = (i / n - .5) * bd, x = bx + ux * u - uy * s * (g.w + 5), y = by + uy * u + ux * s * (g.w + 5), c = '#' + new T3.Color().setHSL((i / n + (g.id % 5) * .2) % 1, .85, .66).getHexString(); P.push(B('#c9cedb', [x, 6, y], [3, 10, 3])); if (L.river(x, y) > -6) continue; let q = [x, 9, y]; for (let k = 1; k <= 5; k++) { const v = k / 5, e = [x - uy * s * v * 46, 9 + Math.sin(v * 2.5) * 22 - v * 14, y + ux * s * v * 46]; G.push(stick(c, q, e, 1.7)); q = e; } } }
        if (g.kind === 'bike') for (let i = 0; i < d / 40; i++) P.push(B('#fff3d6', [g.a.x + ux * (i * 40 + 10), .8, g.a.y + uy * (i * 40 + 10)], [3, .4, 18], [0, yaw, 0])); }
      for (const c of L.nodes) if (c.id !== PZ && Math.abs(c.x - riverX(c.y) * f) > 400) { const k = c.id; P.push(B(k % 2 ? '#e2574c' : '#4f8fbf', [c.x + 30, .9, c.y - 20], [46, .8, 38]), B('#fff3dc', [c.x + 30, 1.1, c.y - 20], [34, .8, 27]), B('#c98a3c', [c.x + 22, 5, c.y - 22], [11, 8, 9]), ball('#ffd24d', [c.x + 38, 4, c.y - 14], [4, 4, 4])); }
      L.boats = Array.from({ length: 5 }, (_, i) => ({ k: i, y: 760 + i * 270 })).filter((b) => L.decks.every((g) => segDist(g, riverX(b.y) * f, b.y) > 110)); add(fuse(P), R.clay, true); L.shine = add(fuse(G), lit({ transparent: true, opacity: .8 }));
    },
    myeong(L, add) {
      const N = ['#ff5f8f', '#5fe0ff', '#ffe04d', '#8dff7a', '#c78bff', '#ff9a4d'], P = []; L.blocks = []; let n = 0;
      const house = (x, y, w, h, dep, near) => { const c = ['#8d86a0', '#7c83a0', '#a08f8a', '#7f9098'][n % 4], city = [], G = []; building(city, G, x, y, w, h, dep, c); P.push(...city, B('#2f3340', [x, 14, y + dep / 2 + 1], [w - 8, 26, 2])); const a = N[n * 3 % 6], e = N[(n * 3 + 2) % 6], z = y + dep / 2 + 2; G.push(B('#fff0c8', [x, 12, z], [w - 18, 18, 1]), B(a, [x, 31, z + 1], [w - 12, 10, 3]), B('#fff8e8', [x - 6, 31, z + 3], [w * .4, 3, 1])); P.push(B('#2f3340', [x + w / 2 - 9, 58, z + 5], [13, 42, 14])); for (let k = 0; k < 4; k++) G.push(B(e, [x + w / 2 - 9, 73 - k * 10, z + 12.6], [8.6, 6.6, 1.2])); n++; L.blocks.push({ x, y: y + dep / 2 + 50, near, m: add(fuse(G), lit()) }); };
      const X = [...L.X], Y = L.Y; for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { const x = i < 0 ? -800 : i > 2 ? 800 : (X[i] + X[i + 1]) / 2, bottom = Y[j] - 62; for (const s of [-1, 0, 1]) { const hx = x + s * 84, h = 64 + hash(n, 5) * 66; if (gapAt(L, hx, bottom - 50, false, true) < 44 || !clearOf(hx, bottom - 84, h)) continue; house(hx, bottom - 42, 78, h, 76); const h2 = 46 + hash(n, 8) * 40, by = bottom - 128; if (gapAt(L, hx, by, false, true) > 42 && clearOf(hx, by - 40, h2)) building(P, P, hx + 4, by, 74, h2, 70, ['#767a92', '#847a8e', '#6f7f8c'][n % 3]); } }
      for (let x = -900; x <= 900; x += 60) for (let y = 400; y < 2100; y += 60) if (hash(x, y) > .45 && gapAt(L, x, y, false, true) < 0) P.push(B(hash(y, x) > .5 ? '#8f93a8' : '#7d8197', [x, .7, y], [56, .6, 56]));
      for (const c of L.nodes) if (c.id !== PZ && c.id % 2 === 0) { const k = c.id % 3, col = ['#ff6b6b', '#ffb84d', '#6fc3e8'][k], x = c.x + (k ? 66 : -66), y = c.y - 62; P.push(B('#8d5a3c', [x, 10, y], [38, 18, 20]), B('#e9dcc0', [x, 20, y], [41, 2, 23]), B(col, [x, 42, y], [46, 3, 32], [.18, 0, 0]), B('#fff6df', [x, 43, y + .4], [15, 3, 32.4], [.18, 0, 0]), ...[-17, 17].map((q) => stick('#d8d3c6', [x + q, 0, y + 10], [x + q, 42, y + 10], 1.1)), ...[-12, -3, 6, 14].map((q, i) => ball(['#e2574c', '#ffb347', '#d98c4a', '#f2d08a'][i], [x + q, 23, y + 3], [4, 3, 4]))); }
      const G = []; for (const g of L.segs) { const x = (g.a.x + g.b.x) / 2, y = (g.a.y + g.b.y) / 2, v = Math.abs(g.b.y - g.a.y) > Math.abs(g.b.x - g.a.x); if (!v) continue; for (let k = 0; k <= 10; k++) G.push(dot(N[(k + g.id) % 6], [x - 54 + k * 10.8, 62 - Math.sin(k / 10 * Math.PI) * 13, y], [3, 3, 3])); P.push(stick('#3a3f4c', [x - 56, 0, y], [x - 56, 64, y], 1.5), stick('#3a3f4c', [x + 56, 0, y], [x + 56, 64, y], 1.5)); } // 전구 줄
      { const z = -330, br = '#a5564a', bl = '#8a4640'; P.push(B('#8f8a92', [-210, 7, z + 30], [170, 14, 120]), B(br, [-210, 58, z], [84, 90, 100]), [GEO.tip, '#56627c', [-210, 124, z], [68, 46, 80]], B(br, [-210, 84, z + 58], [38, 150, 30]), [new T3.ConeGeometry(1, 1, 8), '#4f7282', [-210, 204, z + 58], [24, 96, 24]], B('#e8e4da', [-210, 262, z + 58], [2.4, 22, 2.4]), B('#e8e4da', [-210, 264, z + 58], [12, 2.4, 2.4])); for (const s of [-1, 1]) P.push(B(bl, [-210 + s * 34, 58, z + 52], [22, 90, 26]), [new T3.ConeGeometry(1, 1, 8), '#4f7282', [-210 + s * 34, 124, z + 52], [14, 44, 14]]); G.push(B('#ffe08a', [-210, 30, z + 74], [16, 34, 1]), [GEO.tube, '#fff3b0', [-210, 92, z + 74], [10, 1.4, 10], [Math.PI / 2, 0, 0]], B('#ffe08a', [-210, 128, z + 74], [9, 24, 1])); } // 명동성당
      add(fuse(P), R.clay, true); add(fuse(G), lit());
    },
    palace(L, add) {
      const P = [], red = '#b0493a', wall = (x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0), v = Math.abs(y1 - y0) > 1, x = (x0 + x1) / 2, y = (y0 + y1) / 2, s = (a, b) => (v ? [b, a, d] : [d, a, b]); P.push(B('#e0d2b6', [x, 17, y], s(34, 15)), B('#c0654c', [x, 25, y], s(8, 16.4)), B('#46525a', [x, 37, y], s(6, 24)), B('#56646d', [x, 42, y], s(5, 13))); };
      P.push(B('#dccba4', [0, .35, 1220], [860, .5, 1380]), B('#bfb08c', [0, .7, 1220], [92, .5, 1760]), B('#d6caaa', [0, 1, 1220], [34, .5, 1760])); // 마당과 어도
      const top = L.walls[3].y, low = L.walls[0].y; for (const s of [-1, 1]) { const gap = s * L.flip > 0 ? [1160, 1280] : null, X = s * 470; if (!gap) { wall(X, top, X, 1170); wall(X, 1270, X, low); } else wall(X, top, X, low); }
      L.gates = L.walls.map((w, i) => { for (const s of [-1, 1]) wall(s * 66, w.y, s * 470, w.y); const g = [], y = w.y, big = i === 0, W = big ? 250 : 200, h = big ? 58 : 46; // 광화문 · 흥례문 · 근정문
        if (big) for (const s of [-1, 1]) g.push(B('#cbbfa8', [s * 90, 29, y], [66, 58, 46]), B('#33241f', [s * 90, 17, y + 23.4], [26, 34, 1])); else for (const x of [-92, -56, 56, 92]) g.push([GEO.tube, red, [x, h / 2, y + 18], [3.4, h, 3.4]], [GEO.tube, red, [x, h / 2, y - 18], [3.4, h, 3.4]]);
        g.push(B('#4f8f78', [0, h + 4, y], [W * .94, 9, 46]), ...tiled(0, h + 9, y, W + 56, 88, 30)); if (big) g.push(B('#e5d5b0', [0, h + 42, y], [150, 14, 30]), ...tiled(0, h + 49, y, 200, 70, 28)); g.push(B('#2c3c66', [0, h + 2, y + 25], [44, 13, 2]), B('#e9d59a', [0, h + 2, y + 26.4], [34, 7, 1]));
        const m = new T3.MeshStandardMaterial({ vertexColors: true, roughness: .72, transparent: true }), roof = add(fuse(g), m, true), d = w.door ? add(fuse([-1, 1].flatMap((s) => [B('#7d3a2c', [s * 27, 24, y], [52, 48, 7]), ...[10, 22, 34].map((k) => dot('#ffd27d', [s * 14, k, y + 4], [2.4, 2.4, 1.4])), ball('#ffd27d', [s * 6, 24, y + 5], [3.4, 3.4, 2])])), R.clay, true) : null; return { y, door: w.door, roof, leaf: d, W: W / 2 + 30 }; });
      if (L.pond) { const q = L.pond, s = Math.sign(q.x), cx = q.x + s * 10; P.push(B('#cfc5ad', [cx, .5, q.y], [420, .8, 440]), B('#3f7f9a', [cx, 1, q.y], [396, .6, 416]), B('#d9d0bd', [q.x, 1.8, q.y], [228, 1.4, 228]), B('#d9d0bd', [q.x - s * 170, 1.8, q.y - 30], [180, 1.4, 84])); const g = []; for (const x of [-96, 0, 96]) for (const y of [-96, 96]) g.push([GEO.tube, '#efe7d6', [q.x + x, 22, q.y + y], [4, 44, 4]]); g.push(B('#b0493a', [q.x, 46, q.y], [220, 6, 216]), ...tiled(q.x, 51, q.y, 290, 290, 52)); L.hall = add(fuse(g), new T3.MeshStandardMaterial({ vertexColors: true, roughness: .72, transparent: true }), true); for (let i = 0; i < 9; i++) P.push([GEO.tube, i % 3 ? '#5d9a62' : '#f4a8c0', [cx + (hash(i, 1) - .5) * 360, 1.7, q.y + (hash(i, 2) > .5 ? 1 : -1) * (130 + hash(i, 3) * 60)], [9, .5, 9]]); } // 경회루
      for (const d of L.drums) for (const s of [-1, 1]) P.push([GEO.tube, '#c8473a', [d.x * s, 3, d.y], [34, 6, 34]], [GEO.tube, '#f4e6c8', [d.x * s, 6.4, d.y], [31, 1.4, 31]], [GEO.tube, '#e2574c', [d.x * s, 7.2, d.y], [13, .8, 13]], [GEO.tube, '#3f6fae', [d.x * s, 7.6, d.y], [7, .8, 7]]);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) P.push(B('#efe7d6', [s * 70, 7, 600 + i * 42], [7, 14, 5])); // 품계석
      for (const s of [-1, 1]) { const x = s * 180, y = 2030; P.push(B('#b3a78f', [x, 9, y], [40, 18, 46]), ball('#bdb39d', [x, 31, y - 2], [14, 15, 18]), ball('#c5bba5', [x, 48, y + 9], [13, 12, 12]), ball('#aca28c', [x, 43, y + 20], [8, 6, 5]), ...both((k) => [dot('#4a4238', [x + k * 5, 51, y + 19.6], [2, 2.4, 1.4]), ball('#aca28c', [x + k * 10, 57, y + 7], [4, 5, 3])])); }
      add(fuse(P), R.clay, true);
    },
    snow(L, add) {
      hills(L, ['#f4f9fd', '#e6eff7']); const P = []; let i = 0;
      for (const g of L.segs) { if (g.kind !== 'ice') continue; const dx = g.b.x - g.a.x, dy = g.b.y - g.a.y, d = Math.hypot(dx, dy); for (let u = 50; u < d; u += 105) { const s = i % 2 ? 1 : -1, x = g.a.x + dx * u / d - dy / d * (g.w + 4) * s, y = g.a.y + dy * u / d + dx / d * (g.w + 4) * s; i++; if (gapAt(L, x, y, false, true) < 0) continue; const c = i % 4 < 2 ? '#e2574c' : '#3f7fc8'; P.push(stick('#dfe6ec', [x, 0, y], [x, 34, y], 1.3), B(c, [x + 9, 28, y], [17, 11, 1.4])); } }
      const ly = [2040, 1640, 1240, 840, 440], lx = -880 * L.flip; ly.forEach((y, k) => { const x = lx + k * 10, h = rise(x, y); P.push(B('#77838c', [x, h + 52, y], [7, 104, 7]), B('#77838c', [x, h + 103, y], [52, 5, 7])); if (k) for (const s of [-22, 22]) P.push(stick('#4d565e', [lx + (k - 1) * 10 + s, rise(lx, ly[k - 1]) + 103, ly[k - 1]], [x + s, h + 103, y], .8)); }); L.lift = { x: lx, y0: 2040, y1: 440 };
      const jx = 700 * L.flip, jy = 700, h0 = rise(jx, jy); P.push([GEO.tube, '#f2f4f5', [jx, h0 + 90, jy], [12, 180, 12]], B('#ff8a4c', [jx, h0 + 184, jy], [56, 22, 40]), B('#cfe9f5', [jx, h0 + 186, jy + 21], [48, 10, 2]), B('#f2f4f5', [jx, h0 + 199, jy], [64, 7, 48])); for (let k = 0; k < 18; k++) { const u = k / 17, y = jy + 24 + u * 190, h = h0 + 172 - 165 * Math.pow(u, .72); P.push(B('#e6eef3', [jx, h, y], [26, 4, 9]), ...both((s) => [B('#ff8a4c', [jx + s * 14, h + 4, y], [2.4, 7, 12])])); } P.push(stick('#9aa5ad', [jx - 12, h0, jy + 70], [jx - 12, h0 + 96, jy + 70], 2), stick('#9aa5ad', [jx + 12, h0, jy + 70], [jx + 12, h0 + 96, jy + 70], 2)); // 스키 점프대
      add(fuse(P), R.clay, true);
    },
    busan(L, add) {
      const P = [], G = [], f = L.flip; L.sea = add(plane(2200, 2700), new T3.MeshStandardMaterial({ color: '#2f86ae', roughness: .2, transparent: true, opacity: .8 })); L.sea.receiveShadow = false; L.foam2 = [0, 1, 2].map((k) => { const m = ribbon(Array.from({ length: 24 }, (_, i) => ({ x: Math.sin(i * .8 + k) * 15, y: -60 + i * 105 })), 14 - k * 4, 2.2 + k * .1, '#ffffff'); m.material = new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8 - k * .22, depthWrite: false, side: T3.DoubleSide }); return m; });
      for (const c of L.nodes) if (c.isle) P.push([new T3.CylinderGeometry(1, 1.14, 1, 30), '#f0dcae', [c.x, 1.2, c.y], [c.r + 4, 3.6, c.r + 4]], [GEO.tube, '#e2c88e', [c.x, .6, c.y], [c.r * 1.22, 2.4, c.r * 1.22]], ball('#ff8fb2', [c.x + 40, 5, c.y - 50], [7, 4, 6]));
      const u = new T3.ConeGeometry(1, 1, 10); for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) { const x = (-700 + k * 205 + (i % 2) * 70) * f, y = 560 + i * 215; if (L.nodes.some((c) => c.flat && dist(c, { x, y }) < 74)) continue; const c = ['#ff7a6b', '#ffd24d', '#6fc3e8', '#ff8fb2'][(i + k) % 4]; P.push([GEO.tube, '#f4f1e6', [x, 29, y], [1.5, 58, 1.5]], [u, c, [x, 60, y], [30, 14, 30]], [u, '#fff6e6', [x, 62.6, y], [16, 10.6, 16]], B('#ffffff', [x + 27, 1.4, y + 8], [26, 1.8, 48]), B(c, [x + 27, 1.8, y + 8], [9, 2, 48])); }
      const tx = -860 * f; P.push(B('#8d7a66', [tx, .8, 1150], [34, 1, 2000])); for (const s of [-9, 9]) P.push(B('#dfe5e8', [tx + s, 2, 1150], [2.4, 1.6, 2000])); for (let i = 0; i < 50; i++) P.push(B('#6b5a4a', [tx, 1.3, 170 + i * 40], [30, .8, 6]));
      const city = []; for (let i = 0; i < 15; i++) building(city, G, (-960 - hash(i, 2) * 60) * f, 300 + i * 130, 62, 90 + hash(i, 3) * 130, 50, ['#9a8f94', '#8d93a4', '#a39a92', '#7fa6c4'][i % 4]); P.push(...city);
      L.train = add(fuse([['#ff8a6b', 0], ['#ffd24d', 92], ['#6fc3e8', 184]].flatMap(([c, z]) => [B(c, [0, 20, z], [28, 28, 84]), B('#fff6e6', [0, 35, z], [30, 5, 86]), B('#3f5570', [0, 24, z], [29, 10, 70]), B('#fff0c0', [0, 22, z + 42.6], [20, 11, 1])])), R.clay, true); add(fuse(P), R.clay, true); add(fuse(G), lit());
    },
    jeju(L, add) {
      hills(L, ['#7fb25a', '#93bf60'], '#6ba255'); const P = [], { x: cx, y: cy } = L.C; P.push([GEO.tube, '#c9b889', [cx, .7, cy + 70], [70, .8, 52]], [GEO.tube, '#3f9fc0', [cx, 1.1, cy + 70], [62, .8, 45]]); // 백록담
      for (let x = -1000; x < 1000; x += 120) for (let y = 480; y < 2000; y += 100) { if (Math.hypot(x - cx, y - cy) < L.R + 150) continue; const c = ['#ffd83d', '#a3c95f', '#ffdf5e', '#8dbb58'][Math.floor(hash(x, y) * 4)]; P.push(B(c, [x, .25, y], [112, .4, 92])); if (c[1] === 'f' && gapAt(L, x, y, false, true) > 60) for (let i = 0; i < 6; i++) P.push(dot('#ffe25a', [x - 44 + (i % 3) * 42 + hash(x, i) * 12, 5, y - 24 + (i > 2 ? 44 : 0) + hash(i, y) * 10], [7, 5, 6])); }
      const HB = (x, y) => [[GEO.tube, '#6d6f73', [x, 24, y], [15, 50, 13]], ball('#75777b', [x, 56, y], [14, 14, 13]), [GEO.tube, '#5b5d61', [x, 68, y], [16, 5, 15]], ball('#6d6f73', [x, 73, y], [12, 8, 11]), ...both((s) => [ball('#85878b', [x + s * 5.4, 58, y + 11], [4, 4.6, 3]), dot('#3d3f43', [x + s * 5.4, 58, y + 13.6], [1.8, 2.2, 1]), stick('#7d7f83', [x + s * 15, 38, y + 4], [x + s * 3, 26 + s * 4, y + 14], 4)]), ball('#85878b', [x, 52, y + 13], [3.4, 5, 3.4])]; P.push(...HB(-96, cy + L.R - 96), ...HB(96, cy + L.R - 96), ...HB(-120, 560), ...HB(130, 560));
      for (const q of L.pads) P.push([GEO.tube, '#e8f6fb', [q.x, 1.8, q.y], [44, 2, 44]], [GEO.tube, '#7fd0ea', [q.x, 2.6, q.y], [34, 1.4, 34]], [GEO.tube, '#ffffff', [q.x, 3.2, q.y], [14, 1.2, 14]]);
      { const sx = 420, sy = -640, c = new T3.CylinderGeometry(.74, 1, 1, 22); P.push([c, '#7f8a6c', [sx, 50, sy], [170, 120, 90]], [c, '#8fae68', [sx, 64, sy], [150, 96, 80]]); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; P.push([new T3.ConeGeometry(1, 1, 6), ['#87906f', '#77806a', '#8fa56c'][i % 3], [sx + Math.cos(a) * 112, 112 + hash(i, 2) * 5, sy + Math.sin(a) * 54], [26, 30 + hash(i, 1) * 18, 20], [0, i, 0]]); } } // 성산일출봉
      add(fuse(P), R.clay, true); L.fans = [-1, 1].map((s) => { const x = s * 930, y = 900; add(fuse([[GEO.tube, '#f4f6f6', [x, 75, y], [4, 150, 4]], ball('#e8ecec', [x, 150, y + 4], [6, 6, 8])]), R.clay, true); const o = add(fuse([0, 1, 2].map((k) => stick('#ffffff', [0, 0, 0], [Math.cos(k * TAU / 3) * 56, Math.sin(k * TAU / 3) * 56, 0], 2.8))), R.clay, true); o.position.set(x, 150, y + 10); return o; });
    },
    forest(L, add) {
      const P = [], G = [], { x: tx, y: ty } = L.tree, wood = '#7a5f52'; L.trails = L.links.map((l, id) => { if (L.segs.find((g) => g.id === id)?.kind !== 'glow') return null; const a = ribbon(l.pts, 104, 1.1, '#c98a30', { glow: .5 }), b = ribbon(l.pts, 34, 1.5, '#ffe9a8', { glow: .55 }); return { id, a, b, k: 0 }; }).filter(Boolean);
      P.push([new T3.CylinderGeometry(.55, 1, 1, 12), wood, [tx, 90, ty], [34, 190, 30]]); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; P.push(stick('#6b5248', [tx + Math.cos(a) * 22, 22, ty + Math.sin(a) * 20], [tx + Math.cos(a) * 62, 0, ty + Math.sin(a) * 46], 7), stick(wood, [tx, 130 + i * 5, ty], [tx + Math.cos(a) * 90, 178 + (i % 3) * 16, ty + Math.sin(a) * 60], 6)); } G.push(B('#ffe6a0', [tx, 18, ty + 32], [18, 34, 2]));
      const leaf = ['#3fa08c', '#4fb89a', '#62cbb0', '#358a80'], C = []; for (let i = 0; i < 44; i++) { const a = i * 2.4, q = Math.sqrt(hash(i, 2)), d = q * 130; C.push(ball(leaf[i % 4], [tx + Math.cos(a) * d, 200 + (1 - q) * 78 + hash(i, 3) * 24, ty + Math.sin(a) * d * .7], [36, 26, 34])); } for (let i = 0; i < 60; i++) { const a = i * 2.4, d = Math.sqrt(hash(i, 5)) * 150; G.push(dot(i % 3 ? '#ffe9a0' : '#a8fff0', [tx + Math.cos(a) * d, 190 + hash(i, 6) * 90, ty + Math.sin(a) * d * .7 + 24], [3.4, 3.4, 3.4])); } L.crown = add(fuse(C), new T3.MeshStandardMaterial({ vertexColors: true, roughness: .8, transparent: true }), true);
      for (let i = 0; i < 260; i++) { const x = (hash(i, 31) - .5) * 2700, y = (hash(i, 32) - .5) * 2600, g = gapAt(L, x, y, false, true); if (g < 24 || g > 150) continue; const c = ['#7fe8ff', '#c79bff', '#8dffc0'][i % 3]; P.push([GEO.tube, '#d8d2e8', [x, 7, y], [3, 14, 3]]); G.push([GEO.tiny, c, [x, 15, y], [10, 6, 10]]); } add(fuse(P), R.clay, true); add(fuse(G), lit());
    }
  };
  function hills(L, [a, b], inner) { // 길 사이로 솟은 언덕
    const g = new T3.PlaneGeometry(2500, 1900, 100, 76).rotateX(-Math.PI / 2).translate(0, 0, 1330), p = g.attributes.position, c = [], C = new T3.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getZ(i), h = rise(x, y); p.setY(i, h > 1 ? h : -3); C.set(inner && h > 30 ? inner : hash(i, 3) > .5 ? a : b); c.push(C.r, C.g, C.b); }
    g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new T3.Mesh(g, new T3.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; R.site.add(m);
  }
  function buildSite() {
    if (R.site) { R.scene.remove(R.site); R.site.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== R.clay) o.material.dispose(); } }); } R.site = new T3.Group(); R.scene.add(R.site);
    lean = true; SITES[S.map](S.land, (geo, mat, shadow) => { const m = new T3.Mesh(geo, mat); m.castShadow = !!shadow; m.receiveShadow = true; R.site.add(m); return m; }); lean = false;
  }
  const seaEdge = () => 395 + 120 * Math.sin(S.legT / 7); // 해운대 물가: 밀려왔다 빠짐
  const ease = (m, to) => { m.opacity += (to - m.opacity) * .14; };
  function drawSite(t) {
    const L = S.land; if (!L || !R.site) return; const near = (x, y, w, back) => S.players.some((p) => Math.abs(p.x - x) < w && p.y < y + 26 && p.y > y - back);
    if (L.boats) for (const b of L.boats) put(R.duck, riverX(b.y) * L.flip + Math.sin(t * .3 + b.k) * 26, Math.sin(t * 1.6 + b.k) * 1.4, b.y + Math.sin(t * .2 + b.k * 2) * 40, .9, .9, .9, t * .2 + b.k);
    if (L.blocks) for (const b of L.blocks) { const on = L.nodes.some((c) => c.id !== PZ && S.seen.has(c.id) && Math.abs(c.y - b.y) < 190 && Math.abs(c.x - b.x) < 290); b.k = (b.k ?? .16) + ((on ? 1 : .16) - (b.k ?? .16)) * .06; b.m.material.color.setScalar(b.k * (.94 + Math.sin(t * 3 + b.x) * .06)); } // 간판 불
    if (L.gates) for (const g of L.gates) { ease(g.roof.material, near(0, g.y, g.W, 190) ? .2 : 1); if (g.leaf) { const open = S.doors >= g.door; g.sink = (g.sink || 0) + ((open ? 1 : 0) - (g.sink || 0)) * .08; g.leaf.position.y = -52 * g.sink; } } if (L.hall) ease(L.hall.material, near(L.pond.x, L.pond.y + 110, 170, 330) ? .22 : 1);
    if (L.drums && S.players.length) { const d = L.drums[S.doors]; if (d) for (const s of [-1, 1]) put(R.swirl, d.x * s, 10 + Math.sin(t * 4) * 2, d.y, 42, 26, 42, t, COL.set('#ffd27d')); }
    if (L.lift) for (let i = 0; i < 6; i++) { const u = (t * .03 + i / 6) % 1, s = i % 2 ? 22 : -22, y = i % 2 ? L.lift.y0 + (L.lift.y1 - L.lift.y0) * u : L.lift.y1 + (L.lift.y0 - L.lift.y1) * u; put(R.cabin, L.lift.x + s, 74 + rise(L.lift.x, y), y, 1, 1, 1, Math.PI / 2); }
    if (L.sea) { const x = seaEdge() * L.flip; L.sea.position.set(x + 1100 * L.flip, 1.9, 1090); L.foam2.forEach((m, k) => { m.position.x = x + (k * 34 + Math.sin(t * .9 + k) * 7) * L.flip; }); L.train.position.set(-860 * L.flip, 0, 2100 - (t * 130) % 2300); }
    if (L.fans) { L.fans.forEach((o, i) => { o.rotation.z = t * (.9 + i * .2); }); for (const q of L.pads) for (let i = 0; i < 5; i++) { const u = (t * .6 + i / 5) % 1; put(R.swirl, q.x, 4 + u * 90, q.y, 20 + u * 24, 26, 20 + u * 24, t * 3 + i, COL.set('#dff6ff').multiplyScalar(1 - u)); } }
    if (L.trails) for (const q of L.trails) { const on = S.seen.has('r' + q.id); q.k += ((on ? 1 : 0) - q.k) * .05; q.a.visible = q.b.visible = q.k > .02; q.a.material.opacity = .5 * q.k; q.b.material.opacity = .55 * q.k * (.85 + Math.sin(t * 2) * .15); } if (L.crown) ease(L.crown.material, near(L.tree.x, L.tree.y, 240, 420) ? .2 : 1);
  }
  function buildRides() {
    const m = R.clay, w = new T3.TorusGeometry(13, 2.1, 7, 20).rotateY(Math.PI / 2); R.bike = pool(fuse([[w, '#2b2f3c', [0, 14, 22], [1, 1, 1]], [w, '#2b2f3c', [0, 14, -22], [1, 1, 1]], stick('#ffffff', [0, 14, -22], [0, 20, 6], 2), stick('#ffffff', [0, 14, 22], [0, 32, 17], 2), stick('#ffffff', [0, 20, 6], [0, 27, 18], 2), stick('#3a3f4c', [-9, 34, 16], [9, 34, 16], 1.6), B('#c98a3c', [0, 27, 31], [14, 10, 11])]), m, 2, true);
    R.sled = pool(fuse([...both((s) => [stick('#6f3f2a', [s * 14, 3, -30], [s * 14, 3, 28], 2.4), stick('#6f3f2a', [s * 14, 3, 28], [s * 14, 13, 38], 2.4)]), ...[-9, 0, 9].map((x) => B('#e2574c', [x, 9, 0], [8, 2.4, 62]))]), m, 2, true);
    const dome = new T3.SphereGeometry(1, 20, 8, 0, TAU, 0, 1.15); R.chute = pool(fuse([[dome, '#ffffff', [0, 64, 0], [62, 30, 38]], ...both((s) => [stick('#fff6e2', [s * 46, 76, 10], [s * 6, 30, 0], .8), stick('#fff6e2', [s * 46, 76, -10], [s * 6, 30, 0], .8)])]), new T3.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T3.DoubleSide }), 2, true);
  }
  function rideOf(p, i, dt) { // 탈것을 그리고 강아지를 얼마나 띄울지 돌려줌
    const k = p.down ? '' : kindAt(p), fly = p.fly || p.dash === 3, want = fly ? 120 : k === 'bike' ? 13 : k === 'ice' ? 9 : 0; p.lift = (p.lift || 0) + (want - (p.lift || 0)) * (fly ? .1 : .25); const c = COL.set(i ? '#8fd0ff' : '#ffbd59');
    if (fly || p.lift > 24) put(R.chute, p.x, p.lift, p.y, 1, 1, 1, p.yaw || 0, c); else if (k === 'bike') put(R.bike, p.x, 0, p.y, 1.25, 1.15, 1.25, p.yaw || 0, c); else if (k === 'ice') put(R.sled, p.x, 0, p.y, 1.5, 1.1, 1.35, p.yaw || 0); return p.lift;
  }
  /* ───────── 퀘스트 그림 ───────── */
  function buildQuestKit() {
    const m = R.clay; R.qring = pool(new T3.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ transparent: true, opacity: .9, depthWrite: false, side: T3.DoubleSide }), 12); R.tile = pool(GEO.box, new T3.MeshStandardMaterial({ roughness: .6 }), 16);
    R.bell = pool(fuse([stick('#6b4e3a', [-13, 0, 0], [-13, 40, 0], 1.8), stick('#6b4e3a', [13, 0, 0], [13, 40, 0], 1.8), stick('#6b4e3a', [-15, 40, 0], [15, 40, 0], 1.8), [GEO.cone, '#ffffff', [0, 27, 0], [10, 19, 10]], ball('#ffffff', [0, 32, 0], [6.4, 7, 6.4]), ball('#fff3c4', [0, 17, 0], [3, 3, 3])]), m, 6, true);
    R.flag = pool(fuse([stick('#dfe6ec', [0, 0, 0], [0, 52, 0], 1.8), B('#ffffff', [14, 43, 0], [26, 16, 1.6]), ball('#ffe08a', [0, 54, 0], [3.4, 3.4, 3.4])]), m, 6, true);
    R.pup = pool(fuse([ball('#e9c08a', [0, 8, 0], [8, 7, 10]), ball('#f2d3a4', [0, 18, 7], [7.4, 7, 7]), ball('#fff3dc', [0, 16, 13], [3.6, 2.8, 3]), dot('#22302c', [0, 17.4, 15.6], [1.3, 1, 1]), ...both((s) => [ball('#c98f57', [s * 6.4, 20, 6], [2.6, 5, 3]), dot('#22302c', [s * 3, 20, 13], [1.2, 1.4, 1]), ball('#e9c08a', [s * 4, 3, 5], [2.4, 3.4, 2.6]), ball('#e9c08a', [s * 4, 3, -5], [2.4, 3.4, 2.6])]), ball('#e9c08a', [0, 13, -10], [2.4, 5, 2.4])]), m, 3, true);
    R.beacon2 = pool(fuse([[GEO.tube, '#8d8577', [0, 5, 0], [16, 10, 16]], stick('#6b4e3a', [0, 8, 0], [0, 34, 0], 3), B('#4d3a30', [0, 35, 0], [20, 3, 20]), B('#ffd97a', [0, 46, 0], [15, 19, 15]), [GEO.tip, '#b0493a', [0, 62, 0], [20, 13, 20]]]), m, 1, true);
    R.crate = pool(fuse([B('#b9793f', [0, 21, 0], [66, 42, 42]), ...both((s) => [B('#8a5230', [s * 30, 21, 0], [6, 44, 44]), B('#ffd24d', [s * 37, 22, 0], [8, 6, 20])]), B('#8a5230', [0, 21, 21.4], [60, 6, 1.4]), B('#e2574c', [0, 43, 0], [70, 4, 46]), B('#fff3dc', [0, 21, 22], [22, 18, 1.4])]), m, 1, true);
    R.qball = pool(fuse([ball('#ffd24d', [0, 0, 0], [14, 14, 14]), [new T3.TorusGeometry(14, 1.8, 8, 26), '#e2574c', [0, 0, 0], [1, 1, 1], [.5, .4, 0]]]), m, 1, true);
  }
  function drawQuest() {
    for (const k of ['item', 'box', 'mat', 'duckling', 'pad', 'chest', 'qring', 'tile', 'bell', 'flag', 'pup', 'beacon2', 'crate', 'qball']) R[k].count = 0; const o = S.quest, t = performance.now() / 1000; R.goal.visible = false; if (!o) return; const P = PLAYER_COLORS, beat = 1 + Math.sin(t * 5) * .08, got = o.by >= 0;
    const mark = (x, y, r = 48, c = '#ff9fd0') => put(R.qring, x, 2.6, y, r * beat, 1, r * beat, 0, COL.set(c)), pad = (x, y, c, down) => put(R.pad, x, down ? 1 : 3, y, 1, 1, 1, 0, COL.set(down ? '#fff3c4' : c)), step = (x, y, k) => S.players.some((p) => (k === undefined || p.i === k) && !p.down && Math.hypot(p.x - x, p.y - y) < 42);
    switch (o.type) {
      case 'collect': mark(o.x, o.y); put(R.item, o.x, 6 + Math.abs(Math.sin(t * 3)) * 8, o.y, 1.5, 1.5, 1.5, t * 1.5, COL.set({ jeju: '#ff9a2e', palace: '#e2574c', busan: '#ffd9c9', snow: '#bfe6ff', forest: '#d8f36a', myeong: '#ff7a4d' }[S.map] || '#ffb3cc')); break;
      case 'carry': case 'deliver': { mark(got ? o.gx : o.x, got ? o.gy : o.y); put(R.mat, o.gx, 0, o.gy, 1.1, 1.1, 1.1); const c = got ? S.players[o.by] : o; put(R.box, c.x, got ? 66 + (c.lift || 0) + Math.sin(t * 8) * 2 : Math.abs(Math.sin(t * 3)) * 8, c.y, 1.15, 1.15, 1.15, got ? c.yaw : t); break; }
      case 'duck': { mark(got ? o.gx : o.x, got ? o.gy : o.y); const p = got ? S.players[o.by] : null; put(R.duckling, o.x, Math.abs(Math.sin(t * (got ? 9 : 3))) * 6, o.y, 1.25, 1.25, 1.25, p ? Math.atan2(p.x - o.x, p.y - o.y) : Math.sin(t) * 1.2); break; }
      case 'rescue': for (const q of o.pts) { put(R.pup, q.x, Math.abs(Math.sin(t * (q.s ? 8 : 3))) * (q.s ? 12 : 3), q.y, 1.3, 1.3, 1.3, Math.sin(t) * .8); if (!q.s) { mark(q.x, q.y, 60); if (o.prog > 0 && Math.hypot(o.x - q.x, o.y - q.y) < 5) put(R.qring, q.x, 3, q.y, 60 * o.prog, 1, 60 * o.prog, 0, COL.set('#ffe08a')); } } break;
      case 'nests': case 'twins': for (const q of o.pts) if (!q.s) mark(q.x, q.y, 52, '#f2705c'); break;
      case 'elite': case 'thief': mark(o.x, o.y, o.type === 'elite' ? 52 : 36, '#f2705c'); break;
      case 'run': o.pts.forEach((q, i) => { put(R.flag, q.x, 0, q.y, 1.2, 1.2, 1.2, Math.sin(t * 2 + i) * .3, COL.set(i < o.on ? '#8fd8a0' : i === o.on ? '#ffd24d' : '#8d86a8')); if (i === o.on) mark(q.x, q.y, 52); }); break;
      case 'guard': put(R.beacon2, o.x, 0, o.y, 1, 1, 1, 0, COL.setScalar(.45 + o.prog * .75)); mark(o.x, o.y, o.t > 0 ? 60 : 110, o.prog < .4 ? '#f2705c' : '#ffe08a'); break;
      case 'heavy': { const [a, b] = S.players, yaw = got && a && b ? Math.atan2(b.x - a.x, b.y - a.y) + Math.PI / 2 : 0; put(R.crate, o.x, got ? 14 + Math.sin(t * 9) * 2 : 0, o.y, 1, 1, 1, yaw, COL.setRGB(1, 1 - o.on * .18, 1 - o.on * .22)); mark(got ? o.gx : o.x, got ? o.gy : o.y, 62); if (!got) for (const s of [-1, 1]) put(R.qring, o.x + s * 62, 2.8, o.y, 20, 1, 20, 0, COL.set(P[s > 0 ? 1 : 0])); break; }
      case 'bells': for (const q of o.pts) { put(R.bell, q.x, 0, q.y, 1, 1, 1, q.s ? Math.sin(t * 14) * .25 : 0, COL.set(q.s ? '#ffd24d' : '#8d93a8')); if (!q.s) put(R.qring, q.x, 2.6, q.y, 24, 1, 24, 0, COL.set('#ff9fd0')); } break;
      case 'beat': pad(o.x, o.y, P[0], step(o.x, o.y)); pad(o.gx, o.gy, P[1], step(o.gx, o.gy)); for (let i = 0; i < 4; i++) put(R.qball, (o.x + o.gx) / 2 - 24 + i * 16, 0, -9999, 1, 1, 1); for (const x of [o.x, o.gx]) { const u = 1 - (t % 1.4) / 1.4; put(R.qring, x, 6, o.y, 34 + u * 34, 1, 34 + u * 34, 0, COL.set('#fff3c4')); } put(R.chest, (o.x + o.gx) / 2, 0, o.y - 46, 1 + o.on * .08, 1 + o.on * .08, 1 + o.on * .08); break;
      case 'pass': { const h = got ? 20 + Math.sin(clamp(o.prog, 0, 1) * Math.PI) * 130 : 14; put(R.qball, o.x, h, o.y, 1.2, 1.2, 1.2, t * 5, null, t * 4); if (got) { mark(o.gx, o.gy, 52, P[o.by]); const r = 52 + (1 - clamp(o.prog, 0, 1)) * 70; put(R.qring, o.gx, 3, o.gy, r, 1, r, 0, COL.set('#ffffff')); } else mark(o.x, o.y, 60); break; }
      case 'eyes': { const see = ME() !== o.by; o.pts.forEach((q, i) => { const row = Math.floor(i / 3), done = row < o.on && q.s; put(R.tile, q.x, 1.6, q.y, TILE - 4, 3, TILE - 4, 0, COL.set(done ? '#ffe08a' : see ? (q.s ? '#7fe0a0' : '#c2483f') : '#b9b2d8')); }); const p = S.players[o.by]; if (p) put(R.qring, p.x, 3, p.y, 34, 1, 34, 0, COL.set(P[o.by])); put(R.chest, o.x, 0, o.y - 108, .9, .9, .9); break; }
      case 'decoy': put(R.chest, o.x, o.prog > 0 ? Math.abs(Math.sin(t * 20)) * 3 : 0, o.y - 40, 1.1, 1.1, 1.1); pad(o.x, o.y, P[o.by] || P[0], step(o.x, o.y, o.by)); pad(o.gx, o.gy, P[1 - o.by] || P[1], step(o.gx, o.gy, 1 - o.by)); for (let i = 0; i < 2; i++) put(R.qring, o.gx, 4 + i, o.gy, 44 + ((t * 40 + i * 40) % 80), 1, 44 + ((t * 40 + i * 40) % 80), 0, COL.set('#f2705c')); put(R.qring, o.x, 6, o.y, 40 * o.prog + .1, 1, 40 * o.prog + .1, 0, COL.set('#ffe08a')); break;
      case 'race': o.pts.forEach((q, i) => { pad(q.x, q.y, P[i], q.s); mark(q.x, q.y, 50, P[i]); put(R.flag, q.x, 0, q.y - 34, 1.1, 1.1, 1.1, 0, COL.set(P[i])); }); break;
    }
  }
  function buildGate() {
    const g = R.gate = new T3.Group(), m = clay(), c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.translate(128, 128);
    for (let k = 0; k < 6; k++) { q.rotate(TAU / 6); q.strokeStyle = k % 2 ? 'rgba(255,255,255,.95)' : 'rgba(170,215,255,.8)'; q.lineWidth = 15; q.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * 3.4, r = i / 40 * 122; q.lineTo(Math.cos(a) * r, Math.sin(a) * r); } q.stroke(); }
    const arch = new T3.Mesh(fuse([[new T3.TorusGeometry(50, 7.5, 10, 40), '#b9b2a2', [0, 58, 0], [1, 1, 1]], ...Array.from({ length: 8 }, (_, i) => [GEO.tiny, i % 2 ? '#ffe08a' : '#8fd8ff', [Math.cos(i / 8 * TAU) * 50, 58 + Math.sin(i / 8 * TAU) * 50, 7], [5, 5, 4]]), [GEO.box, '#9a9484', [0, 4, 0], [92, 9, 38]], [GEO.box, '#b9b2a2', [0, 1.6, 22], [70, 4, 24]]]), m); arch.castShadow = true;
    R.gateDisc = new T3.Mesh(new T3.CircleGeometry(46, 40), new T3.MeshBasicMaterial({ color: '#1f2b38', transparent: true, opacity: .82, side: T3.DoubleSide })); R.gateDisc.position.set(0, 58, 0);
    R.gateSwirl = new T3.Mesh(new T3.CircleGeometry(46, 40), new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(c), transparent: true, depthWrite: false, side: T3.DoubleSide })); R.gateSwirl.position.set(0, 58, 1.5);
    g.add(arch, R.gateDisc, R.gateSwirl); g.position.set(GATE.x, 0, GATE.y - 26); g.rotation.x = -.12; R.scene.add(g); R.gateRing = flat(new T3.RingGeometry(.9, 1, 48), '#8fd8ff', .9, 2.6);
  }
  function drawGate(t) {
    R.gate.visible = !!S.land && S.leg < LAST; const open = !!S.gate && R.gate.visible; R.gateSwirl.visible = R.gateRing.visible = open; if (!R.gate.visible) return;
    R.gateDisc.material.color.set(open ? MAPS[TRIP[S.leg + 1]].sky : '#1f2b38'); if (!open) return;
    R.gateSwirl.rotation.z = -t * 2.2; R.gateRing.position.set(GATE.x, 2.6, GATE.y); R.gateRing.scale.setScalar(78 * (1 + Math.sin(t * 4) * .04)); for (let i = 0; i < 14; i++) { const u = (t * .5 + i / 14) % 1, a = i * 2.4 + t; put(R.petal, GATE.x + Math.cos(a) * 60 * (1 - u * .4), 8 + u * 120, GATE.y + Math.sin(a) * 26, 1.6, 1.6, 1.6, a, COL.set(i % 2 ? '#ffe08a' : '#8fd8ff'), a); }
  }
  const ROOFS = ['#d9604c', '#4f8fbf', '#e0a13c', '#6fa55a', '#a86fb0', '#cf7a4a', '#3f9c93'];
  function village() { // 숲 상태가 곧 점수판
    const f = S.forest; for (const k of ['house', 'window', 'post', 'lamp', 'glow']) R[k].count = 0; for (const k in R.homes) R.homes[k].count = 0; const home = R.homes[S.map], row = here().top > -999; const on = !!f; R.plaza.visible = R.heart0.visible = on; if (!on) return;
    R.plaza.scale.setScalar(120 + f.houses * 8); const night = dusk(), pop = 1 + Math.sin(clamp(1.2 - f.fresh, 0, 1) * Math.PI) * (f.fresh > 0 ? .25 : 0), behind = (q, w) => S.players.some((p) => Math.abs(p.x - q.x) < w && p.y < q.y + 4 && p.y > q.y - 52);
    for (let i = 0; i < f.houses; i++) { const q = HOUSE_AT[i], k = i === f.houses - 1 ? pop : 1, low = behind(q, 26) ? .45 : 1; if (home) { put(home, q.x, 0, q.y, 1.2 * k, 1.2 * k * low, 1.2 * k, 0, COL.set(ROOFS[i]).lerp(new T3.Color('#ffffff'), .35)); continue; } put(R.house, q.x, 0, q.y, 1.15 * k, 1.15 * k * low, 1.15 * k, 0, COL.set(ROOFS[i]).lerp(new T3.Color('#ffffff'), .28)); const lit = f.lit > i; put(R.window, q.x, 0, q.y, 1.15 * k, 1.15 * k * low, 1.15 * k, 0, COL.set(lit ? '#ffffff' : '#3b3f4a')); }
    for (let i = 0; i < f.lamps; i++) { const q = LAMP_AT[i], lit = i < f.lit, wob = lit ? 1 + Math.sin(S.time * 5 + i * 2) * .06 : 1; put(R.post, q.x, 0, q.y, 1.1, 1.1, 1.1); put(R.lamp, q.x, 0, q.y, 1.1, 1.1, 1.1, 0, COL.set(!lit ? '#4b4f58' : isMap('palace') ? (i % 2 ? '#ff6f5e' : '#6fa8ff') : '#ffe08a')); if (lit) put(R.glow, q.x + 7, 1.6, q.y, 46 * wob, 1, 46 * wob, 0, COL.setScalar(.25 + night * .85)); }
    if (S.land) { for (const q of S.land.posts) { const lit = S.seen.has(q.id); put(R.post, q.x, 0, q.y, 1.1, 1.1, 1.1); put(R.lamp, q.x, 0, q.y, 1.1, 1.1, 1.1, 0, COL.set(lit ? '#ffe08a' : '#4b4f58')); if (lit) put(R.glow, q.x + 7, 1.6, q.y, 64, 1, 64, 0, COL.setScalar(.25 + night * .85)); }
      for (const q of S.land.huts) { put(home || R.house, q.x, rise(q.x, q.y), q.y, 1.15, 1.15, 1.15, 0, COL.set(ROOFS[q.k % 7]).lerp(new T3.Color('#ffffff'), .35)); if (!home) put(R.window, q.x, 0, q.y, 1.15, 1.15, 1.15); } }
    R.warm.intensity = night * 430 * (f.lit / 24) * (f.dim > 0 && Math.sin(S.time * 60) > 0 ? .4 : 1); walkLight(night);
    for (let i = 0; i < f.trees; i++) { const q = row ? { x: (i % 2 ? 1 : -1) * ((isMap('hangang') ? 96 : 92) + Math.floor(i / 2) * 66), y: here().top + 59 - (i * 5) % 9 } : TREE_AT[i], z = 40 + (i * 7) % 16; put(R.trees[S.map] || R.tree, q.x, 0, q.y, z, z * (behind(q, z * .8) ? .4 : 1), z, i); }
  }
  function walkLight(night) { // 광장을 벗어나면 등불 빛이 일행을 따라감
    const up = S.players.filter((p) => !p.down), list = up.length ? up : S.players; if (!list.length) { R.warm.position.set(0, 90, 40); return; }
    const x = list.reduce((a, p) => a + p.x, 0) / list.length, y = list.reduce((a, p) => a + p.y, 0) / list.length; if (Math.hypot(x, y) < PLAZA) { R.warm.position.set(0, 90, 40); return; }
    R.warm.position.set(x, 110, y + 30); R.warm.intensity = night * 430;
  }
  const NIGHT = .72, dusk = () => Math.max(here().dark || 0, NIGHT); // 모든 지역이 등불 켜진 밤
  function drawZones(t) {
    for (const k of ['flame', 'snow', 'ice', 'dome', 'slash', 'blade', 'glove', 'bolt']) R[k].count = 0; drawArms(t);
    if (isMap('snow') && S.players.length) for (let i = 0; i < 7; i++) { const h = 30 + Math.sin(t * 11 + i * 2) * 8, a = i * 2.4; put(R.flame, FIRE.x + Math.cos(a) * i, h / 2 + 4, FIRE.y + Math.sin(a) * i, 8, h, 8, i, COL.set(i % 2 ? '#ff7a2e' : '#ffcf5c')); }
    for (const p of S.players) if (p.shield > 0 && !p.down) { const w = 40 + Math.sin(t * 6) * 1.5; put(R.dome, p.x, 24, p.y, w, w, w); }
    for (const z of S.zones) {
      const k = clamp(z.life * 3, .05, 1), sn = Math.sin(z.a), cs = Math.cos(z.a);
      if (z.type === 'whirl') for (let i = 0; i < 9; i++) { const r = (12 + i * 9) * k * z.r / 185; put(R.swirl, z.x + Math.sin(t * 8 + i * .7) * 6, 6 + i * 13, z.y + Math.cos(t * 8 + i * .7) * 6, r, 42, r, t * 9 + i, COL.set(i % 2 ? '#ffffff' : '#cdeebd'), .1); if (i < 8) put(R.bit, z.x + Math.cos(t * 9 + i * 2) * r * 1.1, 10 + i * 12, z.y + Math.sin(t * 9 + i * 2) * r * 1.1, 4, 4, 4, 0, COL.set(i % 2 ? '#7db065' : '#d9c08a')); }
      else if (z.type === 'typhoon' || z.type === 'storm') for (let i = 0; i < 11; i++) { const r = (70 + i * 22) * k; put(R.swirl, z.x, 5 + i * 9, z.y, r, 34, r, t * 6 + i, COL.set(z.type === 'storm' ? (i % 2 ? '#8fa8ff' : '#5a5f9a') : i % 2 ? '#ffffff' : '#bfe3c0'), .04); const q = t * (7 - i * .3) + i * 2.1; put(R.bit, z.x + Math.cos(q) * r, 12 + i * 9, z.y + Math.sin(q) * r, 7, 7, 7, 0, COL.set(i % 3 ? '#7db065' : '#fff6df')); }
      else if (z.type === 'fire') { const n = Math.round(z.r / 17); for (let i = 0; i < n; i++) { const u = (i + .5) / n * z.r, w = Math.sin(t * 13 + i * 2.3), h = (26 + w * 9 + (i % 3) * 6) * k, o = (hash(i, 3) - .5) * 20; put(R.flame, z.x + sn * u + cs * o, h / 2, z.y + cs * u - sn * o, 10, h, 10, i, COL.set(i % 2 ? '#ff7a2e' : '#ffb03d')); put(R.flame, z.x + sn * u + cs * o, h * .3, z.y + cs * u - sn * o + 2, 5, h * .6, 5, i, COL.set('#ffe58a')); } }
      else if (z.type === 'wall') { const n = Math.round(z.r / 14); for (let i = 0; i <= n; i++) { const u = (i / n - .5) * 2 * z.r, h = (52 + hash(i, 5) * 30) * k; put(R.ice, z.x + cs * u, h / 2 - 2, z.y - sn * u, 14, h, 14, i * 1.7, COL.set(i % 2 ? '#ffffff' : '#c9efff')); } }
      else if (z.type === 'spark') { const u = 1 - clamp(z.life / 1.25, 0, 1); put(R.swirl, z.x, 3, z.y, z.r, 26, z.r, 0, COL.set('#ffe08a')); put(R.swirl, z.x, 3, z.y, z.r * u, 30, z.r * u, 0, COL.set('#ff8fb2')); for (let i = 0; i < 4; i++) put(R.bit, z.x, 420 * (1 - u) + 10 + i * 12, z.y, 7 - i * 1.4, 9 - i * 1.4, 7 - i * 1.4, 0, COL.set(i ? '#ffb347' : '#fff3c4')); }
      else if (z.type === 'hole') { put(R.shot, z.x, 30, z.y, 34 * k, 34 * k, 34 * k, 0, COL.set('#120a24')); for (let i = 0; i < 12; i++) { const u = (i / 12 + t * .55) % 1, r = (1 - u) * z.r * .75 * k + 30; put(R.swirl, z.x, 6 + u * 24, z.y, r, 30, r, -t * 7 + i, COL.set(i % 2 ? '#c79bff' : '#6a4ad0'), .03); put(R.bit, z.x + Math.cos(-t * 5 + i) * r, 12 + u * 20, z.y + Math.sin(-t * 5 + i) * r, 4, 4, 4, 0, COL.set('#e9d6ff')); } }
      else if (z.type === 'lawn') { put(R.swirl, z.x, 2, z.y, z.r, 20, z.r, 0, COL.set('#ffb3bd')); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / 22) * z.r * .92 * k; put(R.flower, z.x + Math.cos(a) * r, 0, z.y + Math.sin(a) * r, 1.7, 1.7 + Math.sin(t * 3 + i) * .15, 1.7, i, COL.set(i % 2 ? '#ff9fc0' : '#fff0b0')); } }
      else if (z.type === 'ember') for (let i = 0; i < 4; i++) { const h = (20 + Math.sin(t * 12 + i * 2 + z.x) * 7) * k; put(R.flame, z.x + Math.cos(i * 2.4) * 15, h / 2, z.y + Math.sin(i * 2.4) * 15, 9, h, 9, i, COL.set(i % 2 ? '#ff7a2e' : '#ffc14d')); }
      else if (z.type === 'rime') for (let i = 0; i < 4; i++) { const h = (16 + hash(i, z.x | 0) * 18) * k; put(R.ice, z.x + Math.cos(i * 2.4) * 22, h / 2 - 2, z.y + Math.sin(i * 2.4) * 22, 9, h, 9, i); }
      else if (z.type === 'orbit') for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + t * 4.5, h = (30 + Math.sin(t * 14 + i * 2) * 9) * k; put(R.flame, z.x + Math.cos(a) * z.r, h / 2, z.y + Math.sin(a) * z.r, 12, h, 12, i, COL.set(i % 3 ? '#ff7a2e' : '#ffd257')); }
      else if (z.type === 'volcano') { for (let i = 0; i < 3; i++) put(R.stone, z.x, i * 11 * k, z.y, (4.4 - i * 1.2) * k, 3 * k, (4.8 - i * 1.3) * k, i * 2, COL.set(i < 2 ? '#8a5a4a' : '#ff8a3d')); for (let i = 0; i < 9; i++) { const u = (t * 1.6 + i / 9) % 1, a = i * 2.4; put(R.shot, z.x + Math.cos(a) * u * 70, 40 + Math.sin(u * Math.PI) * 90, z.y + Math.sin(a) * u * 70, 8 * k, 8 * k, 8 * k, 0, COL.set(i % 2 ? '#ff7a2e' : '#ffc14d')); } }
      else if (z.type === 'bigbone') { const u = clamp(z.life, 0, 1); put(R.swirl, z.x, 3, z.y, z.r, 26, z.r, 0, COL.set('#ffb469')); put(R.swirl, z.x, 3, z.y, z.r * (1 - u) + 1, 30, z.r * (1 - u) + 1, 0, COL.set('#ff7a5c')); put(R.bone, z.x, 20 + u * u * 620, z.y, 7, 7, 7, t * 5, COL.setRGB(1.4, 1.05, .7), .4); }
      else if (z.type === 'cage') { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, h = (60 + hash(i, 5) * 26) * k; put(R.ice, z.x + Math.cos(a) * z.r, h / 2 - 2, z.y + Math.sin(a) * z.r, 13, h, 13, i, COL.set(i % 2 ? '#ffffff' : '#c9efff')); } }
      else if (z.type === 'roll') put(R.snow, z.x, z.r * .8, z.y, z.r, z.r, z.r, z.a, COL.set('#f4fbff'), t * 7);
      else if (z.type === 'tower') { for (let i = 0; i < 6; i++) put(R.ice, z.x + Math.cos(i) * 13, 20, z.y + Math.sin(i) * 13, 11, 46 * k, 11, i); put(R.ice, z.x, 44, z.y, 15, 92 * k, 15, t, COL.set('#ffffff')); put(R.gem, z.x, 102 + Math.sin(t * 4) * 4, z.y, 9, 12, 9, t * 3, COL.set('#8fe3ff')); }
      else if (z.type === 'ball') put(R.toy, z.x, 6 + Math.abs(Math.sin(t * 13)) * 24, z.y, 1.5, 1.5, 1.5, t * 9);
      else if (z.type === 'guardian') { for (let i = 0; i < 3; i++) put(R.swirl, z.x, 6 + i * 22, z.y, z.r * (1 - i * .08) * k, 26, z.r * (1 - i * .08) * k, t * (i % 2 ? -2 : 2), COL.set(i % 2 ? '#fff3b8' : '#ffc15a')); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 1.6; put(R.bit, z.x + Math.cos(a) * z.r, 18 + Math.sin(t * 5 + i) * 8, z.y + Math.sin(a) * z.r, 6, 6, 6, 0, COL.set('#fff3b8')); } }
      else if (z.type === 'dome') { const w = z.r * (1 + Math.sin(t * 5) * .015); put(R.dome, z.x, 0, z.y, w, w * .62, w); }
      else if (z.type === 'bones') for (let i = 0; i < 16; i++) { const u = (t * 2.4 + i / 16 * 3) % 1, c = Math.floor(t * 2.4 + i / 16 * 3), q = hash(i, c) * TAU, d = Math.sqrt(hash(c, i + 9)) * z.r * .8, x = z.x + Math.cos(q) * d, y = z.y + Math.sin(q) * d, h = 330 * (1 - u); put(R.bone, x, h + 8, y, 1.7, 1.7, 1.7, t * 9 + i, COL.setRGB(1.4, .85, .5), t * 7 + i); put(R.shot, x, h + 24, y, 6, 12, 6, 0, COL.set('#ff9a3d')); }
      else if (z.type === 'snow') for (let i = 0; i < 40; i++) { const back = i % 2, u = (Math.floor(i / 2) / 19 - .5) * 2 * z.r, r = (back ? 16 : 25) + hash(i, 4) * 15, d = back ? -34 - hash(i, 6) * 26 : (hash(i, 8) - .5) * 16; put(R.snow, z.x + cs * u + sn * d, r * .7 + Math.abs(Math.sin(t * 12 + i)) * 9, z.y - sn * u + cs * d, r * k, r * k, r * k, 0, COL.set(i % 3 ? '#ffffff' : '#dcefff')); }
    }
  }
  const GLOVES = { pome: '#ff8f5a', malti: '#7fd3f0', poodle: '#ff5f4a', husky: '#6fa8ff' };
  function drawArms(t) { // 칼, 장갑, 베기 자국
    for (const w of S.swings) {
      const p = S.players[w.i], u = clamp(w.life / w.full, 0, 1), own = w.kind === 's' || w.kind === 'f', x = own && p ? p.x : w.x, y = own && p ? p.y : w.y, glow = p ? p.b.glow : '#ffffff';
      if (w.kind === 'b') { for (let i = 0; i < 5; i++) { const h = 62, jx = (hash(i, w.x | 0) - .5) * 26, jy = (hash(i + 9, w.y | 0) - .5) * 14; put(R.bolt, x + jx, 24 + i * h, y + jy, 4.6 * u + .6, h * 1.08, 4.6 * u + .6, 0, COL.set(i % 2 ? '#ffffff' : '#a9c8ff'), (hash(i, 4) - .5) * .5); } continue; }
      if (w.kind === 'f') { const d = w.reach * (.45 + (1 - u) * .45); put(R.slash, x + Math.sin(w.a) * d * .45, 20, y + Math.cos(w.a) * d * .45, w.reach * (w.n === 2 ? .8 : .5), 1, w.reach * (w.n === 2 ? .8 : .5), w.a, COL.set(glow).multiplyScalar(u * (w.n === 2 ? 1.5 : .9))); if (w.n === 2) put(R.swirl, x + Math.sin(w.a) * d, 20, y + Math.cos(w.a) * d, 46 * (1.2 - u), 40, 46 * (1.2 - u), 0, COL.set('#fff3b8').multiplyScalar(u)); continue; }
      const dir = w.n % 2 ? -1 : 1, s = w.reach * (w.kind === 'x' ? 1 : .96), a = w.a + dir * (u - .5) * (w.n === 2 && w.kind === 's' ? 5 : 1.5), c = COL.set(w.kind === 'x' ? '#ffe79a' : glow).multiplyScalar(u * (w.kind === 'x' ? .32 : .8));
      put(R.slash, x, 17, y, s, 1, s, a, c); if (w.n === 2) put(R.slash, x, 19, y, s, 1, s, a + Math.PI, c); put(R.slash, x, 21, y, s * .86, 1, s * .86, a - dir * .3, COL.setRGB(u * .3, u * .3, u * .3));
    }
    S.players.forEach((p, i) => {
      if (!armed(p) || p.down || p.spin > 0 && p.spin < 1 || p.roll > 0) return; const w = [...S.swings].reverse().find((q) => q.i === i && (q.kind === 's' || q.kind === 'f')), u = w ? 1 - w.life / w.full : 1, yaw = w ? w.a : p.yaw || 0, bob = Math.sin(t * 5 + i) * 1.5;
      if (p.wp === 'sword') { const a = w ? w.a + (w.n % 2 ? 1 : -1) * (u - .5) * (w.n === 2 ? 5.6 : 2.6) : yaw + .95, d = w ? 20 : 17; put(R.blade, p.x + Math.sin(a) * d, 19 + bob, p.y + Math.cos(a) * d, 1.35, 1.35, 1.35, a, COL.set('#ffffff').lerp(new T3.Color(p.b.glow), .25)); return; }
      for (const s of [-1, 1]) { const hit = w && (w.n === 2 || (w.n % 2 ? 1 : -1) === s) ? Math.sin(u * Math.PI) * w.reach * .55 : 0, f = 23 + hit; put(R.glove, p.x + Math.sin(yaw) * f + Math.cos(yaw) * s * 15, 17 + bob * s + (w && w.n === 2 ? u * 16 : 0), p.y + Math.cos(yaw) * f - Math.sin(yaw) * s * 15, s * 1.25, 1.25, 1.25, yaw, COL.set(GLOVES[p.b.id])); }
    });
  }
  function daylight() {
    const k = dusk(); if (Math.abs(k - (R.k ?? -1)) < .004) return; R.k = k; const mix = (a, b) => new T3.Color(a).lerp(new T3.Color(b), k);
    R.sun.color = mix('#fff0d2', '#b9c4f2'); const dim = isMap('snow') ? .72 : 1; R.sun.intensity = (2.5 - k * 1.2) * dim; R.hemi.color = mix('#f4f7e4', '#a3aede'); R.hemi.groundColor = mix('#55705a', '#33405e'); R.hemi.intensity = (2.1 - k * .75) * dim; R.scene.background = mix(here().sky, '#1d2c44'); R.scene.fog.color = R.scene.background;
  }
  const SHOT_LOOK = { malti: ['#a8f0fb', 7, 7, 7], husky: ['#ffffff', 9, 9, 9], foe: ['#f2654f', 8, 8, 8] };

  function easeLoad(now) {
    const gap = now - (R.seen || now); R.seen = now; if (gap <= 0 || gap > 400) return;
    R.slow = (R.slow || 16) * .97 + gap * .03; if (R.slow < 30 || now - (R.eased || now) < 2500) { R.eased = R.eased || now; return; }
    R.eased = now; if (R.dpr > 1) { R.dpr = Math.max(1, R.dpr - .4); resize(); } else if (R.gl.shadowMap.autoUpdate) R.gl.shadowMap.autoUpdate = false; else R.lite = true; // 많이 느리면 그림자는 두 번에 한 번만
  }
  function tourCam() { // 도착하면 상징물을 먼저 비추고 일행에게 돌아옴
    const v = S.land && S.land.view, u = clamp(S.warp / 1.5, 0, 1); if (!v || !u) return S.cam; const k = u * u * (3 - 2 * u); return { x: S.cam.x + (v.x - S.cam.x) * k, y: S.cam.y + (v.y - S.cam.y) * k, z: S.cam.z * (1 - .22 * k) };
  }
  function render() {
    if (!W || !R.gl) return;
    if (S.mode === 'playing') easeLoad(performance.now());
    const menu = !S.players.length, cam = menu ? { x: isMap('forest') ? 330 : 60, y: isMap('forest') ? 160 : -190, z: Math.max(isMap('forest') ? 1 : .8, Math.min(W, H) / (isMap('forest') ? 640 : 800)) } : tourCam(), t = S.time, now = performance.now();
    const tall = H / cam.z, D = tall / 2 / Math.tan(18 * Math.PI / 180), jig = menu ? 0 : S.shake;
    R.cam.position.set(cam.x + rand(-jig, jig), D * .72, cam.y + D * .69 + rand(-jig, jig)); R.cam.lookAt(R.cam.position.x, 14, R.cam.position.z - D * .69); R.cam.updateMatrixWorld();
    R.scene.fog.near = D * 1.25; R.scene.fog.far = D * 2.3;
    R.ground.position.set(Math.round(cam.x / 900) * 900, 0, Math.round(cam.y / 900) * 900);
    const reach = Math.min(1150, Math.hypot(W, H) / 2 / cam.z * 1.15 + 80), sh = Math.min(760, reach);
    R.sun.target.position.set(cam.x, 0, cam.y - 40); R.sun.position.set(cam.x - 260, 620, cam.y + 260); const sc = R.sun.shadow.camera; if (sc.right !== sh) { sc.left = -sh; sc.right = sh; sc.top = sh; sc.bottom = -sh; sc.near = 50; sc.far = 1700; sc.updateProjectionMatrix(); }
    useMap(); R.tick = ((R.tick || 0) + 1) % 3; if (R.tick === 0 || S.mode !== 'playing' || R.drawn !== S.map) { R.drawn = S.map; scenery(cam.x, cam.y, reach + 40); } // 풍경은 세 번에 한 번만 다시 놓음
    drawMap(cam); for (const k of ['bike', 'sled', 'chute']) R[k].count = 0; const lifts = S.players.map((p, i) => (menu ? 0 : rideOf(p, i))); drawQuest(); drawGate(performance.now() / 1000);

    daylight(); for (const k of KINDS) R.foe[k].count = 0; R.toy.count = R.bubble.count = 0;
    for (const l of S.lures) { const b = Math.abs(Math.sin(l.life * 7)); put(R.toy, l.x, b * 15, l.y, 1.15, 1.15 * (.86 + b * .14), 1.15, l.life * 4); }
    for (const f of S.foes) {
      if (!f.born) f.born = now; const p = nearestPlayer(f), up = f.h || 0, held = f.ice > 0 || f.bub > 0 || up > 0 || f.stun > 0, z = clamp((now - f.born) / 320, .02, 1) * (f.elite ? 1.7 : 1.18);
      const hop = held ? 0 : Math.abs(Math.sin(t * (f.kind === 'runner' ? 11 : 6) + f.phase)) * (f.kind === 'bramble' ? 2 : 5), hit = f.hit > 0 ? f.hit / .12 : 0, flat = f.land > 0 ? .55 : 1 - hit * .28, lift = f.bub > 0 ? 16 + Math.sin(t * 7 + f.phase) * 3 : 0;
      const yaw = f.kind === 'crab' && !up ? f.face || 0 : up > 0 ? now / 60 + f.phase : f.ice > 0 ? now / 130 + f.phase : p ? Math.atan2(p.x - f.x, p.y - f.y) + (f.kind === 'thief' && f.sp > 0 ? Math.PI : 0) : 0;
      const tint = hit ? COL.setRGB(2.3, 2.1, 1.8) : f.ice > 0 ? COL.setRGB(.75, 1.5, 2.3) : f.burn > 0 ? COL.setRGB(.42 + Math.sin(now / 60) * .12, .27, .22) : f.stun > 0 ? COL.setRGB(.7, .85, 1.2) : f.kind === 'bomb' && f.sp > 0 && Math.sin(now / 45) > 0 ? COL.setRGB(2.4, .6, .4) : f.kind === 'twin' && f.sp > 0 ? COL.setRGB(.7, 1, 1.9) : f.mad > 0 ? COL.setRGB(1.5, .7, 2.1) : f.elite ? COL.setRGB(1.5, .95, .62) : COL.setRGB(1, 1, 1);
      put(R.foe[f.kind], f.x, hop + up + lift - (inWater(f) ? f.r * .7 : 0), f.y, z / Math.sqrt(flat), z * flat, z / Math.sqrt(flat), yaw, tint, up > 0 ? now / 110 : 0);
      if (f.kind === 'thief' && f.sp > 0) put(R.gem, f.x, f.r * 2 + 16, f.y, 6, 9, 6, now / 200, COL.set('#ffd166'));
      if (f.bub > 0) put(R.bubble, f.x, f.r * 1.15 + lift, f.y, f.r * 1.75, f.r * 1.75, f.r * 1.75);
    }
    for (const kind of [0, 1]) if (R.boss[kind]) R.boss[kind].visible = false;
    const b = S.boss; R.warn.visible = R.fill.visible = R.edge.visible = !!(b && b.windup > 0);
    if (b) {
      const g = R.boss[+b.final] || (R.boss[+b.final] = bossModel(b.final), R.scene.add(R.boss[+b.final]), R.boss[+b.final]), p = nearestPlayer(b), crouch = b.windup > 0 ? .86 + Math.sin(t * 40) * .02 : 1; g.visible = true;
      g.position.set(b.x, Math.abs(Math.sin(t * 4)) * 5, b.y); g.scale.set(1 / Math.sqrt(crouch), crouch, 1 / Math.sqrt(crouch)); if (p) g.rotation.y = Math.atan2(p.x - b.x, p.y - b.y); g.rotation.z = Math.sin(t * 4) * .05; g.userData.mat.emissive.set(b.hit > 0 ? '#7a6850' : '#000000');
      if (b.windup > 0) { for (const m of [R.warn, R.fill, R.edge]) m.position.set(b.x, m.position.y, b.y); R.warn.scale.setScalar(b.reach); R.edge.scale.setScalar(b.reach); R.fill.scale.setScalar(Math.max(1, b.reach * (1 - b.windup / S.D.tell))); }
    }
    R.bone.count = R.shot.count = R.bit.count = R.gem.count = R.heart.count = R.link.count = 0; drawZones(t);
    for (let i = 0; i < 2; i++) {
      const p = S.players[i], a = R.actor[i]; R.mark[i].visible = !!p && S.duo; R.help[i].visible = !!p && p.down;
      if (a && (!p || a.userData.id !== p.b.id)) { R.scene.remove(a); R.actor[i] = null; } if (!p) continue;
      const g = R.actor[i] || (R.actor[i] = makeBuddy(p.b), R.scene.add(R.actor[i]), R.actor[i]);
      poseBuddy(g, { t: t + i, walk: p.walk, moving: p.moving, down: p.down, flash: p.flash > 0, spin: p.roll > 0 ? 1 - p.roll / ROLL : p.spin || 0 }); g.position.set(p.x, lifts[i] || 0, p.y); g.scale.setScalar(1.3); g.rotation.y = p.yaw || 0; if (p.safe > 0 && !p.down && p.flash <= 0) g.userData.mat.emissive.setScalar(.045 + Math.sin(now / 70) * .045); if (p.counter > 0) g.userData.mat.emissive.set('#8a6414');
      R.mark[i].position.set(p.x, 1.2, p.y); R.help[i].position.set(p.x, 1.4, p.y);
    }
    const tied = S.duo && S.near && !menu; for (const o of R.beam) o.visible = tied;
    if (tied) {
      const [p, q] = S.players, full = S.gauge >= 100, d = dist(p, q) || 1, tight = clamp((d - 170) / (ropeMax() - 170), 0, 1), n = 9;
      for (const o of R.beam) { o.position.set((p.x + q.x) / 2, 15, (p.y + q.y) / 2); o.quaternion.setFromUnitVectors(v3(0, 1, 0), v3((q.x - p.x) / d, 0, (q.y - p.y) / d)); const w = o.userData.w * (1 + Math.sin(t * 16) * .12) * (full ? 1.7 : 1 - tight * .55); o.scale.set(w, d, w); o.material.color.set(tight > .55 ? '#ff9c6b' : o.userData.w > 5 ? '#ffe27a' : '#fffbe0'); }
      for (let i = 0; i < n; i++) { const u = ((i + t * 1.6) % n) / n; put(R.link, p.x + (q.x - p.x) * u, 15 + Math.sin(u * 9 + t * 8) * 5, p.y + (q.y - p.y) * u, 3, 3, 3, 0, COL.set('#ffffff')); }
    }
    const bigOf = (id) => { const p = S.players.find((q) => q.b.id === id); return p ? p.big || 1 : 1; };
    for (const s of S.shots) {
      if (s.id === 'blade') { const a = Math.atan2(s.vx, s.vy); put(R.slash, s.x, 16, s.y, 48, 1, 48, a, COL.set('#bfe8ff').multiplyScalar(1.6)); put(R.slash, s.x - Math.sin(a) * 9, 16, s.y - Math.cos(a) * 9, 42, 1, 42, a, COL.set('#ffffff')); continue; }
      const big = s.foe ? 1 : bigOf(s.id);
      if (!s.foe && s.id === 'poodle') { put(R.bone, s.x, 15, s.y, big, big, big, now / 55 + (s.uid % 7), COL.setRGB(1.5, .8, .45)); const v = Math.hypot(s.vx, s.vy); put(R.shot, s.x - s.vx / v * 8, 15, s.y - s.vy / v * 8, 5, 5, 5, 0, COL.set('#ff9a3d')); put(R.shot, s.x - s.vx / v * 15, 15, s.y - s.vy / v * 15, 3, 3, 3, 0, COL.set('#ffd257')); continue; }
      const [c, x, y, z] = SHOT_LOOK[s.foe ? 'foe' : s.id]; put(R.shot, s.x, 15, s.y, x * big, y * big, z * big, 0, COL.set(c));
      if (s.id === 'husky' && !s.foe) { const v = Math.hypot(s.vx, s.vy); put(R.shot, s.x - s.vx / v * 10, 14, s.y - s.vy / v * 10, 5.4, 5.4, 5.4, 0, COL.set('#cdeaff')); }
      if (s.id === 'malti' && !s.foe) put(R.shot, s.x - 2, 21, s.y + 2, 2, 2, 2, 0, COL.set('#ffffff'));
    }
    for (const o of S.gems) { const h = 9 + Math.sin(o.phase) * 2.5; if (o.heart) put(R.heart, o.x, h - 5, o.y, 1.2, 1.2, 1.2, Math.sin(o.phase * .6) * .6); else { const r = o.xp > 1 ? 1.35 : 1; put(R.gem, o.x, h, o.y, 5 * r, 8 * r, 5 * r, o.phase * .7, COL.set(o.xp > 1 ? '#ffd166' : '#5fe6ff')); } }
    for (const o of S.bits) { const k = clamp(o.life * 3, .1, 1) * o.r; put(R.bit, o.x, 12 + o.life * 16, o.y, k, k, k, 0, COL.set(o.color)); }
    R.ring.forEach((m, i) => { const r = S.rings[S.rings.length - 1 - i]; m.visible = !!r; if (!r) return; m.position.set(r.x, 3, r.y); m.scale.setScalar(Math.max(1, r.r)); m.material.color.set(r.color); m.material.opacity = clamp(r.life / r.full, 0, 1) * .85; });
    for (const m of R.all) { m.visible = m.count > 0; if (!m.dirty) continue; m.dirty = false; for (const [a, n] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { if (a.addUpdateRange) { a.clearUpdateRanges(); a.addUpdateRange(0, m.count * n); } a.needsUpdate = true; } } // 바뀐 만큼만 보냄
    if (!R.gl.shadowMap.autoUpdate) R.gl.shadowMap.needsUpdate = (R.odd = !R.odd);
    R.gl.render(R.scene, R.cam); if (S.want) snapMoment(); drawOverlay(menu);
  }

  /* ───────── 위에 겹치는 글자와 게이지 ───────── */
  function spot(x, h, y) { VEC.set(x, h, y).project(R.cam); return { x: (VEC.x + 1) / 2 * W, y: (1 - VEC.y) / 2 * H }; }
  function drawOverlay(menu) {
    ctx.clearRect(0, 0, W, H); if (menu) return;
    if (S.slowmo > 0 && S.mode === 'playing') { ctx.fillStyle = `rgba(120,170,255,${Math.min(.2, S.slowmo * .3)})`; ctx.fillRect(0, 0, W, H); }
    const z = S.cam.z, F = '"Pretendard Variable","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
    const meter = (q, w, h, k, color) => { ctx.fillStyle = 'rgba(20,17,41,.85)'; ctx.fillRect(q.x - w / 2 - 1, q.y - 1, w + 2, h + 2); ctx.fillStyle = color; ctx.fillRect(q.x - w / 2, q.y, w * clamp(k, 0, 1), h); };
    for (const f of S.foes) if (f.hp < f.maxHp) meter(spot(f.x, f.r * 2 + 12, f.y), f.r * 2 * z, 3, f.hp / f.maxHp, '#f2cb89');
    ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    const label = (text, q, size, color) => { ctx.font = `800 ${size}px ${F}`; ctx.strokeStyle = '#141129'; ctx.lineWidth = size / 4; ctx.strokeText(text, q.x, q.y); ctx.fillStyle = color; ctx.fillText(text, q.x, q.y); };
    S.players.forEach((p, i) => {
      if (p.down) { const q = spot(p.x, 44, p.y), r = 15 * z; ctx.lineCap = 'round'; ctx.lineWidth = 6 * z; ctx.strokeStyle = 'rgba(20,17,41,.8)'; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = PLAYER_COLORS[1 - i]; ctx.lineWidth = 4 * z; ctx.beginPath(); ctx.arc(q.x, q.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * p.revive + .01); ctx.stroke(); return; }
      const k = p.hp / p.maxHp, q = spot(p.x, 0, p.y + 36); meter(q, 38 * z, 4 * z, k, k < .3 ? '#ef7f68' : S.duo ? PLAYER_COLORS[i] : '#ffbd59');
      if (S.online && i !== ME()) label(nameOf(i), spot(p.x, 74, p.y), 13, '#fff3dc');
    });
    for (const q of questMarks()) if (q.text !== '퀘스트') label(q.text, spot(q.x, 0, q.y + 58), 14, '#ffe08a');
    if (S.duo && S.gauge >= 100 && S.mode === 'playing' && S.players.every((p) => !p.down)) {
      const [a, b] = S.players.map((p) => spot(p.x, 4, p.y)), m = hintMove(), u = performance.now() / 700 % 1, d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
      const chev = (x, y, ang, k) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalAlpha = k; ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 5; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-5, -9); ctx.lineTo(5, 0); ctx.lineTo(-5, 9); ctx.stroke(); ctx.restore(); };
      const row = (p, sx, sy) => { for (let i = 0; i < 3; i++) { const q = 30 + i * 15; chev(p.x + sx * q, p.y + sy * q, Math.atan2(sy, sx), .3 + .7 * Math.max(0, 1 - Math.abs(u * 3 - i))); } };
      if (m === 'cross' && d > 70) { row(a, ux, uy); row(b, -ux, -uy); } else if (m === 'sling') { const s = d < 205 * z ? -1 : 1; row(a, ux * s, uy * s); row(b, -ux * s, -uy * s); }
      else if (m === 'spin' || m === 'wrap') { const c = m === 'spin' ? a : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, r = m === 'spin' ? Math.max(60, d) : Math.max(70, d / 2); for (const o of m === 'spin' ? [b] : [a, b]) { const g = Math.atan2(o.y - c.y, o.x - c.x); for (let i = 1; i < 6; i++) { const q = g + i * .32 * (o === a && m === 'wrap' ? 1 : m === 'wrap' ? 1 : 1); chev(c.x + Math.cos(q) * r, c.y + Math.sin(q) * r, q + Math.PI / 2, .25 + .75 * Math.max(0, 1 - Math.abs(u * 5 - i))); } } }
      ctx.globalAlpha = 1;
    }
    for (const n of S.notes) { ctx.globalAlpha = clamp(n.life * 1.6, 0, 1); label(n.text, spot(n.x, 30, n.y), 17 + 5 * z, '#fff6d8'); } ctx.globalAlpha = 1;
    if (S.mode !== 'playing') return;
    if (S.gate) arrowTo(GATE, '#8fd8ff', '포털'); else if (S.done >= need() && !S.boss && !S.quest) arrowTo({ x: 0, y: 0 }, '#f09a82', '광장'); drawMini(); for (const q of questMarks()) arrowTo(q, '#ff9fd0', q.text); if (S.boss) arrowTo(S.boss, '#f09a82'); if (S.online) { const i = 1 - ME(); arrowTo(S.players[i], PLAYER_COLORS[i], nameOf(i)); }
    if (S.warp > 0) { const a = clamp(S.warp / .5, 0, 1); ctx.fillStyle = `rgba(20,17,41,${clamp((S.warp - 2.35) / .35, 0, 1)})`; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = $('guide').classList.contains('hidden') ? a : 0; label(here().name, { x: W / 2, y: H * .46 }, Math.min(64, W / 8), '#fff3dc'); label(`지역 ${S.leg + 1}/${TRIP.length} · ${here().text}`, { x: W / 2, y: H * .46 + 40 }, Math.min(17, W / 24), '#ffbd59'); ctx.globalAlpha = 1; }
    sticks.forEach((s, i) => { if (!s) return; const c = PLAYER_COLORS[S.online ? ME() : i]; ctx.globalAlpha = .6; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.ox, s.oy, 46, 0, TAU); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(s.ox + s.dx * 46, s.oy + s.dy * 46, 22, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; });
  }
  function drawMini() { // 지나온 길만 보이는 작은 지도
    const L = S.land; if (!L) return; const now = performance.now(); if (!R.miniAt || now - R.miniAt > 700) { R.miniAt = now; R.miniY = (W < 701 ? $('hud') : $('p0Panel')).getBoundingClientRect().bottom + 10; R.arrowY = $('hud').getBoundingClientRect().bottom + 24; }
    const h = clamp(H * (W < 701 ? .19 : .3), 104, 200), [bx0, by0, bx1, by1] = L.box, k = Math.min(h / (by1 - by0 + 160), 190 / (bx1 - bx0 + 160)), w = (bx1 - bx0 + 160) * k, x0 = W < 701 ? 10 : 20, y0 = R.miniY, X = (x) => x0 + (x - bx0 + 80) * k, Y = (y) => y0 + (y - by0 + 80) * k, has = (id) => S.seen.has(id);
    R.mini = { x: x0 + w, y: y0 + h }; ctx.save(); ctx.globalAlpha = .86; ctx.fillStyle = '#1a1733'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y0, w, h, 8); else ctx.rect(x0, y0, w, h); ctx.fill(); ctx.globalAlpha = 1; ctx.lineCap = 'round'; ctx.strokeStyle = ctx.fillStyle = PATHS[S.map];
    const line = (g, part) => { ctx.beginPath(); ctx.moveTo(X(g.a.x), Y(g.a.y)); ctx.lineTo(X(g.a.x + (g.b.x - g.a.x) * part), Y(g.a.y + (g.b.y - g.a.y) * part)); ctx.stroke(); };
    ctx.lineWidth = Math.max(3, 105 * k); for (const g of L.segs) if (has('r' + g.id)) line(g, 1);
    ctx.globalAlpha = .55; L.links.forEach((l, id) => { if (l.none || has('r' + id)) return; const p = l.pts, n = p.length; if (has(l.a)) line({ a: p[0], b: p[1] }, .75); if (has(l.b)) line({ a: p[n - 1], b: p[n - 2] }, .75); }); ctx.globalAlpha = 1; // 아직 안 가 본 갈림길
    for (const c of L.nodes) if (has(c.id) || c.plain || (c.id === PZ && S.done >= need())) { ctx.beginPath(); if (c.hw) ctx.rect(X(c.x - c.hw), Y(c.y - c.hh), c.hw * 2 * k, c.hh * 2 * k); else ctx.arc(X(c.x), Y(c.y), c.r * k * .95, 0, TAU); ctx.fill(); }
    const dotAt = (o, r, c) => { ctx.beginPath(); ctx.arc(X(o.x), Y(o.y), r, 0, TAU); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = '#141129'; ctx.lineWidth = 1.5; ctx.stroke(); }, beat = 4 + Math.sin(now / 180) * 1.2;
    for (const q of questMarks()) dotAt(q, beat, '#ff9fd0'); if (S.gate) dotAt(GATE, beat + 1, '#8fd8ff'); if (S.boss) dotAt(S.boss, beat, '#f2654f');
    S.players.forEach((p, i) => dotAt(p, 3.6, PLAYER_COLORS[i])); ctx.restore();
  }
  function arrowTo(o, color, text) {
    const q = spot(o.x, 10, o.y), top = Math.min(R.arrowY || 175, H * .4); if (q.x > 8 && q.x < W - 8 && q.y > 40 && q.y < H - 8) return;
    const a = Math.atan2(o.y - S.cam.y, o.x - S.cam.x), k = Math.min((W / 2 - 34) / Math.abs(Math.cos(a) || .001), (H / 2 - 40) / Math.abs(Math.sin(a) || .001)), x = W / 2 + Math.cos(a) * k, y = clamp(H / 2 + Math.sin(a) * k, top, H - 40), edge = R.mini && y < R.mini.y + 30 ? Math.max(x, R.mini.x + 30) : x;
    ctx.save(); ctx.translate(edge, y); ctx.save(); ctx.rotate(a); ctx.fillStyle = color; ctx.strokeStyle = '#141129'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-10, -13); ctx.lineTo(-10, 13); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
    if (text) { ctx.font = '700 13px "Pretendard Variable","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.strokeStyle = '#141129'; ctx.lineWidth = 3; const tx = x < 60 ? 14 : x > W - 60 ? -14 : 0; ctx.strokeText(text, tx, 30); ctx.fillStyle = '#fff3dc'; ctx.fillText(text, tx, 30); } ctx.restore();
  }

  /* ───────── 결과 카드 ───────── */
  function teamTitle(won) {
    const s = S.stats, [a, b] = S.players, saves = a.saves + b.saves;
    if (won && a.downs + b.downs === 0) return '무결점 클리어';
    if (saves >= 3) return '부활 전문가';
    if (s.votes >= 3 && s.agree / s.votes >= .6) return '환상의 호흡';
    if (s.joints >= 4) return '합동기 마스터';
    if (s.together / S.time >= .7) return '밀착 플레이';
    return '자유 전투';
  }
  function finish(won) {
    if (S.mode === 'ended') return;
    if (S.online && !isGuest() && S.mode === 'playing') send(snapshot()); if (S.want) render();
    if (!isGuest()) { save.go = !won && S.saved; if (won) save.trip = null; persist(); } save.far = Math.max(save.far || 0, S.leg);
    S.mode = 'ended'; $('bossHud').classList.add('hidden'); $('toast').classList.add('hidden'); beep(won ? 'win' : 'down');
    const fast = (ms) => `${Math.floor(ms / 60)}분 ${(ms % 60).toFixed(1)}초`, slot2 = `${S.duo ? 'duo' : 'solo'}-${S.diff}`, old = (save.fast || {})[slot2]; S.record = won ? { time: fast(S.time), best: !old || S.time < old, old: old ? fast(old) : '' } : null;
    if (won) { (S.stats.splits = S.stats.splits || [])[S.leg] = Math.round(S.time * 10) / 10; if (S.record.best) save.fast = { ...save.fast, [slot2]: Math.round(S.time * 10) / 10 }; persist(); }
    if (S.duo) {
      save.plays++; save.revives += S.players[0].saves + S.players[1].saves; save.joints += S.stats.joints;
      const got = (won ? 1 : 0) | (S.stats.quests >= 2 ? 2 : 0) | (won && S.diff === 'hard' ? 4 : 0); save.stamps = { ...save.stamps, [S.map]: (save.stamps[S.map] || 0) | got };
      if (won) { save.wins++; save.clears = { ...save.clears, [S.diff]: (save.clears[S.diff] || 0) + 1 }; if (!save.bests[S.diff] || S.time < save.bests[S.diff]) save.bests = { ...save.bests, [S.diff]: Math.floor(S.time) }; }
      save.log = [{ d: new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }), won, lv: S.D.name, mp: here().name, t: Math.floor(S.time), title: teamTitle(won) }, ...save.log].slice(0, 5); persist();
    }
    S.won = won; paintResult(won); $('endLog').replaceChildren();
    if (S.duo) for (const r of save.log.slice(1, 4)) { const li = document.createElement('li'); li.textContent = `${r.d} · ${r.mp ? `${r.mp} ` : ''}${r.lv ? `${r.lv} ` : ''}${r.won ? '승리' : '패배'} ${clock(r.t)} · ${r.title}`; $('endLog').append(li); }
    $('endLogBox').classList.toggle('hidden', !$('endLog').children.length);
    $('endHead').textContent = won ? '원정 완료' : '게임 오버';
    $('endSplits').replaceChildren(...(won ? TRIP.map((id, i) => { const li = document.createElement('li'), a = S.stats.splits[i], b = i ? S.stats.splits[i - 1] : 0; li.append(MAPS[id].name, Object.assign(document.createElement('b'), { textContent: a && (b || !i) ? fast(a - b) : '-' })); return li; }) : []));
    $('endCopy').textContent = won ? `클리어 시간 ${S.record.time}${S.record.best ? ' · 최고 기록' : ` · 최고 ${S.record.old}`}` : S.saved ? `저장 지점: ${here().name} · 재도전 가능` : S.stats.dodges ? 'TIP: 회복, 방어 카드로 생존력 확보' : 'TIP: 피격 직전 구르기 시 적 감속, 공격력 2배';
    $('againButton').textContent = isGuest() ? '다시 하기 요청' : !won && S.saved ? '이어서 다시 하기' : '다시 하기'; render(); if (won) story(); else endShow();
  }
  function endShow() { show('endScreen'); $('againButton').focus({ preventScroll: true }); }
  /* ───────── 엔딩 ───────── */
  const STORY = ['한강의 꺼진 등불에서 시작된 둘의 여행', '명동의 골목과 경복궁의 문을 지나 북쪽으로', '평창의 눈길을 한 썰매로 내려와 바다로', '해운대의 파도와 제주의 바람 너머, 마지막 숲', '큰 나무에 돌아온 빛, 다시 밝아진 일곱 지역'], STORY_SOLO = { 0: '한강의 꺼진 등불에서 시작된 여행', 2: '평창의 눈길을 썰매로 내려와 바다로' };
  function story() {
    let at = -1; const pics = STORY.map((_, i) => { const im = new Image(); im.src = `story${i + 1}.webp`; return im; }), end = STORY.length;
    const next = () => {
      clearTimeout(story.timer); if (S.mode !== 'ended') return; at++; if (at > end) { stop(); return; }
      const pic = $('storyPic'); pic.style.backgroundImage = `url(${pics[Math.min(at, end - 1)].src})`; pic.style.animation = 'none'; void pic.offsetWidth; pic.style.animation = '';
      const p = $('storyText'), last = at === end; p.textContent = last ? (S.duo ? `${nameOf(0)}, ${nameOf(1)} · 2인 공동 원정 완료` : '원정 완료') : (!S.duo && STORY_SOLO[at]) || STORY[at]; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
      $('storyTime').classList.toggle('hidden', !last); $('storySkip').textContent = last ? '결과 보기' : '건너뛰기'; if (last) { $('storyClock').textContent = S.record.time; $('storyBest').textContent = S.record.best ? '최고 기록 달성' : `최고 기록 ${S.record.old}`; beep('win'); } else story.timer = setTimeout(next, 3600);
    };
    const stop = () => { clearTimeout(story.timer); if (S.mode === 'ended') endShow(); };
    $('storySkip').onclick = (e) => { e.stopPropagation(); stop(); }; $('storyScreen').onclick = next; show('storyScreen'); next();
  }
  function forestPhoto(w, h) { // 지금 숲을 마을 앞에서 한 장
    if (!R.gl) return null; const keep = { cam: { ...S.cam }, W, H, foes: S.foes, shots: S.shots, bits: S.bits, rings: S.rings, notes: S.notes, warp: S.warp, gems: S.gems, lures: S.lures, zones: S.zones, quest: S.quest, slowmo: S.slowmo, boss: S.boss, near: S.near }, pose = S.players.map((p) => ({ ...p }));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    try {
      Object.assign(S, { foes: [], shots: [], bits: [], rings: [], notes: [], gems: [], lures: [], zones: [], quest: null, slowmo: 0, boss: null, near: S.duo, shake: 0 }); W = w; H = h; R.gl.setPixelRatio(1); R.gl.setSize(w, h, false); R.cam.aspect = w / h; R.cam.updateProjectionMatrix();
      S.players.forEach((p, i) => Object.assign(p, { x: S.duo ? (i ? 34 : -34) : 0, y: 62, yaw: i ? -.25 : .25, down: false, moving: 0, walk: 0, safe: 0, flash: 0, dash: 0, roll: 0, spin: 0, shield: 0, counter: 0 })); Object.assign(S.cam, isMap('forest') ? { x: 0, y: 6, z: h / 430 } : { x: 40, y: -165, z: h / 720 });
      render(); c.getContext('2d').drawImage(canvas, 0, 0, w, h);
    } catch (_) { return null; } finally { S.players.forEach((p, i) => Object.assign(p, pose[i])); const { cam, W: w0, H: h0, ...rest } = keep; Object.assign(S, rest); Object.assign(S.cam, cam); W = w0; H = h0; resize(); }
    return c;
  }
  function paintResult(won) {
    const c = $('resultCard'), g = c.getContext('2d'), F = '"Pretendard Variable","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif', w = c.width = 1080, h = c.height = 1920, s = S.stats, duo = S.duo;
    const text = (t, x, y, size, color, weight = 700, max) => { g.fillStyle = color; g.font = `${weight} ${size}px ${F}`; while (max && g.measureText(t).width > max && size > 20) g.font = `${weight} ${--size}px ${F}`; g.fillText(t, x, y); };
    const right = (...a) => { g.textAlign = 'right'; text(...a); g.textAlign = 'left'; };
    g.fillStyle = '#1a1733'; g.fillRect(0, 0, w, h);
    const view = forestPhoto(1080, 780); if (view) g.drawImage(view, 0, 0); const shade = g.createLinearGradient(0, 0, 0, 170); shade.addColorStop(0, 'rgba(20,17,41,.75)'); shade.addColorStop(1, 'rgba(20,17,41,0)'); g.fillStyle = shade; g.fillRect(0, 0, w, 170);
    text(`2공원 · ${here().name} · ${S.D.name}`, 64, 84, 36, '#fff3dc', 800); right(new Date().toLocaleDateString('ko-KR'), w - 64, 84, 30, '#fff3dc', 600);
    text(duo ? teamTitle(won) : won ? `솔로 클리어` : '게임 오버', 64, 886, 68, '#fff3dc', 800, w - 128);
    text(`${duo ? `${nameOf(0)} · ${nameOf(1)} / ` : ''}${won ? `클리어 시간 ${S.record.time}${S.record.best ? ' · 최고 기록' : ''}` : `진행 시간 ${clock(S.time)}`}`, 64, 944, 34, '#ffbd59', 700, w - 128);
    [['도착 지역', `${S.leg + 1}/${TRIP.length}`], ['퀘스트', `${s.quests}회`], ['처치', `${S.kills}`]].forEach(([k, v], i) => { const x = 64 + i * 330; text(v, x, 1040, 56, '#ffd685', 800); text(k, x, 1082, 28, '#bdb5dc', 600); });
    const top = 1130, m = S.shot; g.fillStyle = '#2b2653'; g.fillRect(64, top, w - 128, 480);
    if (m && m.image) { const iw = w - 128, ih = 480, k = iw / 960; g.drawImage(m.image, 0, (640 - ih / k) / 2, 960, ih / k, 64, top, iw, ih); const b = g.createLinearGradient(0, top + 270, 0, top + ih); b.addColorStop(0, 'rgba(20,17,41,0)'); b.addColorStop(1, 'rgba(20,17,41,.9)'); g.fillStyle = b; g.fillRect(64, top + 270, iw, ih - 270); }
    text('하이라이트', 92, top + 408, 28, '#ffd685', 800); text(m ? m.text : '기록 없음', 92, top + 452, 40, '#fff3dc', 800, w - 190);
    if (duo) S.players.forEach((p, i) => { const x = i ? 560 : 64, im = photo(p.b, i ? -.4 : .4); if (im) g.drawImage(im, x - 28, 1632, 190, 190); text(nameOf(i), x + 158, 1696, 38, '#fff3dc', 800, 290); text(`${p.b.name} · 처치 ${p.kills}`, x + 158, 1742, 28, '#d9d2ee', 600, 290); text(`부활 지원 ${p.saves}회`, x + 158, 1782, 28, '#d9d2ee', 600); });
    else text(`처치 ${S.kills} · 레벨 ${S.level}`, 64, 1700, 40, '#fff3dc', 800);
    if (duo) { g.fillStyle = '#4b447c'; g.fillRect(64, 1836, w - 128, 2); text(`합동기 ${s.joints}회   퀘스트 ${s.quests}회   빛줄 적중 ${s.rope}회   선택 일치 ${s.agree}/${s.votes}`, 64, 1882, 28, '#bdb5dc', 600, w - 128); }
  }
  function saveCard() {
    $('resultCard').toBlob(async (blob) => {
      if (!blob) return; const name = `2공원-${clock(S.time).replace(':', '분')}초.png`;
      try { const file = new File([blob], name, { type: 'image/png' }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  }

  /* ───────── 반복과 연결 ───────── */
  function run() { cancelAnimationFrame(S.raf); S.last = performance.now(); S.raf = requestAnimationFrame(loop); }
  function loop(now) {
    if (S.mode !== 'playing') return;
    const dt = clamp((now - S.last) / 1000, 0, 1 / 9); S.last = now;
    for (const f of [step, render]) try { f(dt); } catch (e) { R.oops = (R.oops || 0) + 1; if (R.oops < 4) console.error(e); S.zones = S.zones.filter((z) => z.by || isGuest()); }
    if (S.mode === 'playing') { cancelAnimationFrame(S.raf); S.raf = requestAnimationFrame(loop); }
  }
  function step(dt) {
    if (S.freeze > 0) { S.freeze -= dt; S.shake = Math.max(0, S.shake - dt * 14); } else if (isGuest()) guestFrame(dt); else for (let left = dt; left > 0 && S.mode === 'playing'; left -= .034) { if (S.freeze > 0) break; update(Math.min(left, .034)); } // 느린 기기에서도 같은 속도
  }
  let awake = null;
  async function stayAwake() { try { if (S.mode !== 'menu' && navigator.wakeLock && (!awake || awake.released)) awake = await navigator.wakeLock.request('screen'); } catch (_) { /* 화면 꺼짐 방지가 없는 기기 */ } }
  function goHome(keep) {
    clearTimeout(story.timer); $('guide').classList.add('hidden');
    if (S.online && N.role && keep !== true) leaveRoom();
    S.mode = 'menu'; Object.assign(S, { players: [], foes: [], shots: [], gems: [], bits: [], rings: [], notes: [], zones: [], lures: [], quest: null, boss: null, names: null, land: null, warp: 0 });
    $('bossHud').classList.add('hidden'); $('toast').classList.add('hidden'); drawMenu(); show('menuScreen'); render();
  }
  async function shareRoom() {
    const url = `${location.origin}${location.pathname}?room=${N.code}`, data = { title: '2공원 · 2인 공동 원정', text: `협동 플레이 초대 · 방 번호 ${N.code}`, url };
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share(data); return; } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); $('shareRoom').textContent = '링크 복사됨'; } catch (_) { $('roomNote').textContent = url; }
    setTimeout(() => { $('shareRoom').textContent = '초대 링크 보내기'; }, 2200);
  }
  if (!TEST) setInterval(pollPads, 33);
  setInterval(netTick, 62);
  $('startButton').addEventListener('click', () => {
    if (!S.online || (N.role === 'host' && N.mate)) startRun();
    else if (N.invite) joinRoom(N.invite); else if (!N.role) hostRoom();
  });
  $('joinButton').addEventListener('click', () => { const code = $('joinCode').value.replace(/\D/g, ''); if (code.length === 4) joinRoom(code); else { N.error = '방 번호 4자리 입력 필요'; drawRoom(); } });
  $('joinCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('joinButton').click(); });
  $('shareRoom').addEventListener('click', shareRoom); $('leaveRoom').addEventListener('click', () => { leaveRoom(); drawMenu(); });
  $('againButton').addEventListener('click', () => { if (isGuest()) $('againButton').textContent = '재시작 요청 완료'; startRun(); });
  $('homeButton').addEventListener('click', goHome); $('quitButton').addEventListener('click', goHome); $('linkQuit').addEventListener('click', goHome);
  for (const b of document.querySelectorAll('[data-trip]')) b.addEventListener('click', () => { save.go = b.dataset.trip === 'go'; persist(); beep('pick'); hello(); drawMenu(); });
  for (const b of document.querySelectorAll('[data-level]')) b.addEventListener('click', () => { save.level = b.dataset.level; persist(); beep('pick'); hello(); drawMenu(); });
  $('pauseButton').addEventListener('click', togglePause); $('resumeButton').addEventListener('click', togglePause); $('saveCard').addEventListener('click', saveCard);
  $('soundButton').addEventListener('click', () => { save.sound = !save.sound; persist(); drawMenu(); beep('pick'); });
  for (const b of document.querySelectorAll('[data-mode]')) b.addEventListener('click', () => { if (save.mode === b.dataset.mode) return; if (N.role) leaveRoom(); N.error = ''; save.mode = b.dataset.mode; persist(); drawMenu(); });
  for (let i = 0; i < 2; i++) {
    $(`name${i}`).value = save.names[i] || ''; $(`name${i}`).addEventListener('input', (e) => { save.names[i] = e.target.value.slice(0, 8); persist(); hello(); });
    $(`slot${i}`).addEventListener('click', () => { if (save.mode !== 'duo') return; activeSlot = i; drawMenu(); });
  }
  window.addEventListener('resize', resize);
  const invited = (new URLSearchParams(location.search).get('room') || '').replace(/\D/g, '');
  if (invited.length === 4) { save.mode = 'online'; N.invite = invited; }
  if (!initWorld()) { $('roomNote').textContent = ''; document.body.classList.add('no3d'); }
  save.picks = save.picks.map((id) => buddyOf(id).id); if (save.picks[1] === save.picks[0] && save.plays === 0) save.picks[1] = 'malti';
  drawMenu(); show('menuScreen'); resize();
  if (TEST) window.__game = { TUNES, score, S, N, R, save, update, render, startRun, vote, applyVotes, finish, castJoint, spawnBoss, strike, useSkill, react, enterLeg, travel, makeLand, gapAt, stay, need, TRIP, GATE, questLine, hurt, moment, buddies, drawMenu, openLevel, offers, gain, levelGain, WSK, stats, relics, JOINTS, skillOf, CASTW, keys, updateHud, snapshot, gem, applySnap, SK, DIFF, startQuest, updateQuest, missions, QKINDS, Q_TICK, route, kindAt, updatePlace, questMarks, questText, MAPS, spawnFoe, KINDS, cardClock };
})();
