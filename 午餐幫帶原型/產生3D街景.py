import json, math, heapq, random, sys
random.seed(7)
SRC = sys.argv[1]; OUT = sys.argv[2]
E = json.load(open(SRC))['elements']
LAT0, LON0 = 24.98715, 121.5767
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110540
def xy(lat, lon): return (round((lon - LON0) * KX, 2), round(-(lat - LAT0) * KZ, 2))
R_KEEP = 330
def near(p, r=R_KEEP): return math.hypot(*p) < r
HEIKI = xy(24.98751, 121.57685)
BIZ = None
for e in E:
    if e['type'] == 'way' and e.get('tags', {}).get('name') == '商學院' and 'building' in e['tags']:
        BIZ = [xy(p['lat'], p['lon']) for p in e['geometry']]
assert BIZ

# ---------- 道路 ----------
WID = {'primary': 12, 'secondary': 10, 'tertiary': 10, 'residential': 6, 'unclassified': 6, 'service': 4.5,
       'footway': 2.4, 'path': 2, 'pedestrian': 5, 'steps': 2.4, 'cycleway': 2.4, 'track': 3, 'living_street': 5}
roads = []; graph = {}; nodepos = {}
for e in E:
    t = e.get('tags', {})
    if e['type'] != 'way' or 'highway' not in t or 'geometry' not in e: continue
    hw = t['highway']; w = WID.get(hw, 3)
    if hw == 'service' and t.get('name') == '指南路二段': w = 8
    if t.get('lanes') and hw in ('primary', 'secondary', 'tertiary'):
        try: w = int(t['lanes']) * 3.5 + 1.0   # 推估：每車道 3.5 公尺＋路肩（OSM 只標車道數）
        except ValueError: pass
    pts = [xy(p['lat'], p['lon']) for p in e['geometry']]
    if not any(near(p, R_KEEP + 60) for p in pts): continue
    kind = 'f' if hw in ('footway', 'path', 'steps', 'cycleway', 'pedestrian', 'track') else 'r'
    roads.append([kind, w, pts, t.get('name', ''), hw])
    ids = [(round(q['lat'],7), round(q['lon'],7)) for q in e['geometry']]
    for i, nid in enumerate(ids):
        nodepos[nid] = pts[i]
        if i:
            a, b = ids[i - 1], ids[i]; d = math.dist(pts[i - 1], pts[i])
            cost = d * (1.0 if kind == 'f' or hw in ('pedestrian', 'service', 'residential') else 1.15)
            graph.setdefault(a, []).append((b, cost)); graph.setdefault(b, []).append((a, cost))

def nearest_node(p, pred=lambda n: True):
    return min((n for n in graph if pred(n)), key=lambda n: math.dist(nodepos[n], p))
def dijkstra(s, g):
    dist = {s: 0}; prev = {}; pq = [(0, s)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == g: break
        if d > dist[u]: continue
        for v, c in graph[u]:
            nd = d + c
            if nd < dist.get(v, 1e18): dist[v] = nd; prev[v] = u; heapq.heappush(pq, (nd, v))
    path = [g]
    while path[-1] != s: path.append(prev[path[-1]])
    return [nodepos[n] for n in reversed(path)]

# 商學院入口：建築外框上最靠近喜記的點，再接到最近的路
def closest_on_poly(poly, p):
    best = None
    for i in range(1, len(poly)):
        (x0, z0), (x1, z1) = poly[i - 1], poly[i]
        dx, dz = x1 - x0, z1 - z0; L2 = dx * dx + dz * dz or 1
        t = max(0, min(1, ((p[0] - x0) * dx + (p[1] - z0) * dz) / L2)); q = (x0 + dx * t, z0 + dz * t)
        if best is None or math.dist(q, p) < math.dist(best, p): best = q
    return best
door = closest_on_poly(BIZ, HEIKI)
def _near_main(p):
    best = None
    for rd in roads:
        if rd[0] == 'r' and rd[1] >= 6:
            q = closest_on_poly(rd[2], p); d = math.dist(q, p)
            if best is None or d < best[0]: best = (d, q, rd)
    return best
_d, _q, _rd = _near_main(HEIKI)
_vx, _vz = HEIKI[0] - _q[0], HEIKI[1] - _q[1]; _L = math.hypot(_vx, _vz) or 1; _vx /= _L; _vz /= _L
HK_FRONT = (_q[0] + _vx * (_rd[1] / 2 + 0.9), _q[1] + _vz * (_rd[1] / 2 + 0.9))
n_biz = nearest_node(door); n_hk = nearest_node(HK_FRONT, lambda n: True)
r1 = dijkstra(n_biz, n_hk)
r1 = [door] + r1 + [HK_FRONT]
# 去掉重複點
def clean(r):
    o = [r[0]]
    for p in r[1:]:
        if math.dist(p, o[-1]) > .5: o.append(p)
    return [(round(x, 2), round(z, 2)) for x, z in o]
r1 = clean(r1)
def on_big(a, b):
    for rd in roads:
        if rd[1] >= 8 and rd[0] == 'r':
            if dist_to_poly0(a, rd[2]) < 1.2 and dist_to_poly0(b, rd[2]) < 1.2: return rd[1]
    return 0
def dist_to_poly0(p, poly):
    best = 1e9
    for i in range(1, len(poly)):
        (x0, z0), (x1, z1) = poly[i - 1], poly[i]; dx, dz = x1 - x0, z1 - z0; L2 = dx * dx + dz * dz or 1
        t = max(0, min(1, ((p[0] - x0) * dx + (p[1] - z0) * dz) / L2)); best = min(best, math.dist((x0 + dx * t, z0 + dz * t), p))
    return best
out = [r1[0]]
for i in range(1, len(r1)):
    a, b = r1[i - 1], r1[i]; w = on_big(a, b)
    if w and math.dist(a, b) > 6:
        dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz); nx, nz = -dz / L, dx / L
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        sgn = 1 if (HEIKI[0] - mid[0]) * nx + (HEIKI[1] - mid[1]) * nz > 0 else -1
        off = w / 2 + 2.2
        out += [(a[0] + nx * off * sgn, a[1] + nz * off * sgn), (b[0] + nx * off * sgn, b[1] + nz * off * sgn)]
        print('offset segment', a, b, 'w', w, file=sys.stderr)
    out.append(b)
r1 = clean(out)
def despike(r):
    changed = True
    while changed:
        changed = False
        for i in range(1, len(r) - 1):
            a, b, c = r[i - 1], r[i], r[i + 1]
            v1 = (b[0] - a[0], b[1] - a[1]); v2 = (c[0] - b[0], c[1] - b[1])
            n1 = math.hypot(*v1) or 1; n2 = math.hypot(*v2) or 1
            cos = (v1[0] * v2[0] + v1[1] * v2[1]) / n1 / n2
            if cos < -0.5 and min(n1, n2) < 12: del r[i]; changed = True; break
    return r
r1 = despike(r1)
# 路線點離商學院外牆太近（或在牆裡），往外推到 4.5 公尺，鏡頭才不會貼牆
def push_out(p, poly, want=4.5):
    q = closest_on_poly(poly + [poly[0]], p); d = math.dist(p, q)
    cx = sum(a for a, b in poly) / len(poly); cz = sum(b for a, b in poly) / len(poly)
    def ins(pt):
        x, z = pt; c = False
        for i in range(len(poly)):
            (x0, z0), (x1, z1) = poly[i - 1], poly[i]
            if (z0 > z) != (z1 > z) and x < (x1 - x0) * (z - z0) / (z1 - z0 + 1e-9) + x0: c = not c
        return c
    if d >= want and not ins(p): return p
    vx, vz = (p[0] - q[0], p[1] - q[1]) if d > .3 and not ins(p) else (q[0] - cx, q[1] - cz)
    L = math.hypot(vx, vz) or 1
    return (round(q[0] + vx / L * want, 2), round(q[1] + vz / L * want, 2))
BIZP = BIZ[:-1] if BIZ[0] == BIZ[-1] else BIZ
r1 = [push_out(p, BIZP) for p in r1]
# 在線段中間也補點檢查（長段貼牆）
dense = [r1[0]]
for i in range(1, len(r1)):
    a, b = r1[i - 1], r1[i]; L = math.dist(a, b); n = max(1, int(L // 6))
    for k in range(1, n + 1):
        dense.append(push_out((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n), BIZP))
r1 = clean(despike(dense)); door = r1[0]
for i, pt in enumerate(r1):
    if math.dist(pt, HK_FRONT) < 4.5:
        r1 = r1[:i] + [HK_FRONT]; break
r2 = list(reversed(r1))
def plen(r): return sum(math.dist(r[i - 1], r[i]) for i in range(1, len(r)))
print('route length m', round(plen(r1), 1), 'points', len(r1), file=sys.stderr)
roads_used = []
for rd in roads:
    if any(near(p) for p in rd[2]): roads_used.append(rd)

def dist_to_poly(p, poly):
    q = closest_on_poly(poly, p); return math.dist(p, q), q
def route_dist(p): return min(dist_to_poly(p, r1)[0], 1e9)

# ---------- 建築 ----------
def inside(p, poly):
    x, z = p; c = False
    for i in range(len(poly)):
        (x0, z0), (x1, z1) = poly[i - 1], poly[i]
        if (z0 > z) != (z1 > z) and x < (x1 - x0) * (z - z0) / (z1 - z0 + 1e-9) + x0: c = not c
    return c
blds = []
for e in E:
    t = e.get('tags', {})
    if e['type'] != 'way' or 'building' not in t or 'geometry' not in e: continue
    pts = [xy(p['lat'], p['lon']) for p in e['geometry']]
    if not any(near(p) for p in pts): continue
    lv = t.get('building:levels'); h = None
    try: h = float(t['height'])
    except: pass
    if h is None:
        try: h = float(lv) * 3.4
        except: h = {'商學院': 7 * 3.4, '研究大樓': 34, '學思樓': 6 * 3.4}.get(t.get('name', ''), random.choice([10.2, 13.6, 17]))
    if t.get('building') in ('roof', 'kiosk', 'hut', 'shed'): h = 3.5
    blds.append([round(h, 1), random.randrange(7), pts[:-1] if pts[0] == pts[-1] else pts, t.get('name', '')])

# ---------- 路線避牆：路線（鏡頭）離任何建築至少 2.6 公尺，不會穿牆或貼牆 ----------
CLEAR = 1.8
EXTRA = []   # 店面（含雨遮）也算障礙物，店家算好後才補進來
def push_all(p):
    for _ in range(4):
        moved = False
        for b in blds + EXTRA:
            poly = b[2]
            if math.dist(p, poly[0]) > 120: continue
            want = b[4] if len(b) > 4 else 4.5 if poly is BIZP or b[3] == '商學院' else CLEAR
            q = push_out(p, poly, want)
            if q != p: p = q; moved = True
        if not moved: break
    return p
def densify(r, step=1.0):
    o = [r[0]]
    for i in range(1, len(r)):
        a, b = r[i - 1], r[i]; n = max(1, int(math.dist(a, b) / step))
        o += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(1, n + 1)]
    return o
def smooth(r, k=3):
    o = [r[0]]
    for i in range(1, len(r) - 1):
        win = r[max(0, i - k):i + k + 1]; o.append((sum(p[0] for p in win) / len(win), sum(p[1] for p in win) / len(win)))
    return o + [r[-1]]
def refine_route(r1):
    _end = r1[-1]
    for _ in range(3):
        r1 = [push_all(p) for p in densify(r1)]
        r1 = smooth(r1)
    r1 = [push_all(p) for p in densify(r1)]
    r1[-1] = _end
    # 簡化：每 3 公尺留一點
    def _seg_ok(a, b):
        return all(not inside(p, bb[2]) and dist_to_poly0(p, bb[2] + [bb[2][0]]) >= (bb[4] if len(bb) > 4 else CLEAR) - .3 for p in densify([a, b], .5) for bb in blds + EXTRA if math.dist(p, bb[2][0]) < 120)
    _s = [r1[0]]; _prev = r1[0]
    for i, p in enumerate(r1[1:-1], 1):
        if math.dist(p, _s[-1]) >= 3 or not _seg_ok(_s[-1], r1[i + 1]): _s.append(p)
    r1 = clean(_s + [r1[-1]])
    return r1
r1 = refine_route(r1); door = r1[0]; r2 = list(reversed(r1))

# ---------- 店家 ----------
KIND = {'restaurant': '餐廳', 'fast_food': '速食', 'cafe': '咖啡', 'convenience': '便利商店', 'pastry': '甜點', 'bakery': '麵包',
        'chemist': '藥妝', 'books': '書局', 'supermarket': '超市', 'hairdresser': '美髮', 'dentist': '牙醫', 'clinic': '診所',
        'copyshop': '影印', 'mobile_phone': '手機', 'clothes': '服飾', 'bank': '銀行', 'post_office': '郵局'}
SKIP = {'bicycle_rental', 'parcel_locker', 'atm', 'parking_entrance', 'place_of_worship', 'police', 'library', 'vending_machine',
        'bench', 'waste_basket', 'toilets', 'parking', 'drinking_water', 'bicycle_parking', 'motorcycle_parking', 'post_box', 'recycling', 'fountain', 'shelter', 'telephone'}
main_roads = [rd for rd in roads_used if rd[0] == 'r' and rd[1] >= 6]
def nearest_road(p):
    best = None
    for rd in main_roads:
        d, q = dist_to_poly(p, rd[2])
        if best is None or d < best[0]: best = (d, q, rd)
    return best
cands = []
for e in E:
    t = e.get('tags', {})
    if e['type'] != 'node' or 'name' not in t: continue
    k = t.get('shop') or t.get('amenity')
    if not k or k in SKIP: continue
    p = xy(e['lat'], e['lon'])
    if not near(p, 240): continue
    cands.append((t['name'], KIND.get(k, ''), p, t['name'] == '喜記港式燒臘'))
# 依離路線遠近、喜記優先排序，再把太近的店面疏開（每間店面寬 5 公尺）
cands.sort(key=lambda c: (not c[3], route_dist(c[2])))
kept = []; shops = []
for name, kind, p, hot in cands:
    nr = nearest_road(p)
    if not nr or nr[0] > 30: continue
    d, q, rd = nr
    vx, vz = p[0] - q[0], p[1] - q[1]; L = math.hypot(vx, vz) or 1; vx /= L; vz /= L
    off = rd[1] / 2 + 4.6
    sp = (q[0] + vx * off, q[1] + vz * off)
    if any(math.dist(sp, k) < 5.4 for k in kept): continue
    if route_dist(sp) > 70 and len(shops) > 40: continue
    # 店面如果落在 OSM 建築裡，就貼到那棟建築朝馬路的外牆上
    for b in blds:
        if inside(sp, b[2]):
            # 從馬路往店的方向，找進入建築的第一個交點
            for k in range(0, 400):
                tp = (q[0] + vx * k * .1, q[1] + vz * k * .1)
                if inside(tp, b[2]): sp = (tp[0] - vx * .15, tp[1] - vz * .15); break
            break
    if any(math.dist(sp, k) < 5.4 for k in kept): continue
    kept.append(sp)
    ang = math.atan2(-vx, -vz)       # 面向馬路
    shops.append([round(sp[0], 2), round(sp[1], 2), round(ang, 3), name.replace('(廢墟)', ''), kind, hot])
    # 店面後面如果沒有 OSM 建築，就補一棟 4 層的街屋
    back = (sp[0] + vx * 6, sp[1] + vz * 6)
    if not any(inside(back, b[2]) for b in blds) and route_dist(back) > 7.5 and route_dist(sp) > 1.2:
        tx, tz = -vz, vx; w, dpt = 2.55, 11
        poly = [(sp[0] + tx * w + vx * .05, sp[1] + tz * w + vz * .05), (sp[0] - tx * w + vx * .05, sp[1] - tz * w + vz * .05),
                (sp[0] - tx * w + vx * dpt, sp[1] - tz * w + vz * dpt), (sp[0] + tx * w + vx * dpt, sp[1] + tz * w + vz * dpt)]
        blds.append([random.choice([10.2, 13.6, 13.6, 17]), random.randrange(7), [(round(a, 2), round(b, 2)) for a, b in poly], ''])
print('shops', len(shops), 'blds', len(blds), file=sys.stderr)
for x, z, a, name, kind, hot in shops:
    ux, uz = math.cos(a), -math.sin(a); fx, fz = math.sin(a), math.cos(a)   # 店面寬度方向、朝外方向
    rect = [(x + ux * sx + fx * sf, z + uz * sx + fz * sf) for sx, sf in ((-2.5, 0), (2.5, 0), (2.5, .3), (-2.5, .3))]   # 玻璃櫥窗；雨遮在頭頂上方，可以從下面走過
    EXTRA.append([0, 0, rect, name, 1.6 if hot else 1.8])
r1 = refine_route(r1); door = r1[0]; r2 = list(reversed(r1))
_bad = [(p, b[3]) for p in densify(r1, .5) for b in blds + EXTRA if inside(p, b[2]) or dist_to_poly0(p, b[2] + [b[2][0]]) < (b[4] if len(b) > 4 else CLEAR) - .3]
print('route+shops length m', round(plen(r1), 1), 'points', len(r1), 'hits', len(_bad), _bad[:3], file=sys.stderr)

# ---------- 紅綠燈：同一路口的號誌合併，柱子放在路邊 ----------
sig_nodes = [xy(e['lat'], e['lon']) for e in E if e['type'] == 'node' and e.get('tags', {}).get('highway') == 'traffic_signals']
clusters = []
for p in sig_nodes:
    if not near(p): continue
    for c in clusters:
        if math.dist(c[0], p) < 14: c.append(p); break
    else: clusters.append([p])
sig = []; sigc = []
for c in clusters:
    cx = sum(p[0] for p in c) / len(c); cz = sum(p[1] for p in c) / len(c)
    nr = nearest_road((cx, cz))
    if not nr: continue
    d, q, rd = nr
    # 道路方向
    best = None
    pts = rd[2]
    for i in range(1, len(pts)):
        dd, _ = dist_to_poly(q, [pts[i - 1], pts[i]])
        if best is None or dd < best[0]: best = (dd, pts[i - 1], pts[i])
    dx, dz = best[2][0] - best[1][0], best[2][1] - best[1][1]; L = math.hypot(dx, dz) or 1; dx /= L; dz /= L
    nx, nz = -dz, dx; off = rd[1] / 2 + 1.2
    ci = len(sigc); sigc.append([round(q[0], 2), round(q[1], 2), round(math.atan2(dx, dz), 3), rd[1]])
    for s in (1, -1):
        px, pz = q[0] + nx * off * s + dx * 4 * s, q[1] + nz * off * s + dz * 4 * s
        # 燈頭伸向馬路：柱子的 +z 方向朝路中間
        ang = math.atan2(-nx * s, -nz * s)
        sig.append([round(px, 2), round(pz, 2), round(ang, 3), ci])
# 路線穿越的路口：斑馬線移到路線實際過馬路的位置（不然看起來像在斑馬線旁邊闖過去）
for c in sigc:
    if route_dist((c[0], c[1])) > 9: continue
    best = None
    for rd in main_roads:
        if dist_to_poly((c[0], c[1]), rd[2])[0] > 1.5: continue
        for p in densify(r1, .3):
            d, q = dist_to_poly(p, rd[2])
            if best is None or d < best[0]: best = (d, q)
    if best and best[0] < 1.5: print('crossing moved', c[:2], '->', [round(v, 2) for v in best[1]], file=sys.stderr); c[0], c[1] = round(best[1][0], 2), round(best[1][1], 2)
print('signals', len(sig), file=sys.stderr)

# ---------- 綠地、水、樹 ----------
green = []; water = []
for e in E:
    t = e.get('tags', {})
    if e['type'] != 'way' or 'geometry' not in e: continue
    pts = [xy(p['lat'], p['lon']) for p in e['geometry']]
    if not any(near(p, R_KEEP + 100) for p in pts): continue
    if t.get('leisure') in ('park', 'garden', 'pitch') or t.get('landuse') in ('grass', 'forest', 'meadow', 'recreation_ground') or t.get('natural') in ('wood', 'scrub', 'grassland'):
        green.append(pts)
    if 'waterway' in t: water.append([14 if t['waterway'] == 'river' else 4, pts])
trees = [list(xy(e['lat'], e['lon'])) + [1] for e in E if e['type'] == 'node' and e.get('tags', {}).get('natural') == 'tree' and near(xy(e['lat'], e['lon']))]
# 校園裡的步道兩側補行道樹（推估：OSM 沒有逐棵標樹）
def ok_tree(p):
    if any(inside(p, b[2]) for b in blds): return False
    for rd in roads_used:
        if rd[1] >= 4 and dist_to_poly(p, rd[2])[0] < rd[1] / 2 + .8: return False
    if route_dist(p) < 1.6: return False
    return True
for rd in roads_used:
    if rd[0] != 'f' and not (rd[1] >= 8): continue
    pts = rd[2]
    step = 9 if rd[0] == 'f' else 11
    for i in range(1, len(pts)):
        (x0, z0), (x1, z1) = pts[i - 1], pts[i]; L = math.dist(pts[i - 1], pts[i])
        if L < 1: continue
        dx, dz = (x1 - x0) / L, (z1 - z0) / L; nx, nz = -dz, dx
        k = 0
        while k < L:
            for s in ((1,) if rd[0] != 'f' else (1, -1)):
                off = (rd[1] / 2 + (2.2 if rd[0] == 'f' else 2.2)) * s
                p = (x0 + dx * k + nx * off, z0 + dz * k + nz * off)
                if near(p, 260) and ok_tree(p) and random.random() < .8: trees.append([round(p[0], 2), round(p[1], 2), round(random.uniform(.8, 1.15), 2)])
            k += step
print('trees', len(trees), file=sys.stderr)

# ---------- 校園地標牌：路線附近有名字的建築 ----------
labels = []
for h, ci, pts, name in blds:
    if not name: continue
    d, q = dist_to_poly(q0 := closest_on_poly(pts + [pts[0]], (0, 0)), r1) if False else (None, None)
    best = None
    for rp in r1:
        qq = closest_on_poly(pts + [pts[0]], rp); dd = math.dist(qq, rp)
        if best is None or dd < best[0]: best = (dd, qq, rp)
    if best[0] > 45: continue
    dd, qq, rp = best
    vx, vz = rp[0] - qq[0], rp[1] - qq[1]; L = math.hypot(vx, vz) or 1
    p = (qq[0] + vx / L * 0.25, qq[1] + vz / L * 0.25)
    labels.append([round(p[0], 2), round(p[1], 2), round(math.atan2(vx, vz), 3), name, '商七' if name == '商學院' else ''])

_wq = closest_on_poly(BIZP + [BIZP[0]], r1[0]); _vx, _vz = r1[0][0] - _wq[0], r1[0][1] - _wq[1]
bizwall = [round(_wq[0], 2), round(_wq[1], 2), round(math.atan2(_vx, _vz), 3)]
labels = [l for l in labels if l[3] != '商學院']
# ---------- 小地圖對位（把公尺座標換成舊地圖 CITY 的座標） ----------
pairs = [((585.8, 239.9), xy(24.98751, 121.57685)), ((605.2, 244.2), xy(24.98748, 121.57702)),
         ((381.7, 198.4), xy(24.98784, 121.57509)), ((790.4, 325.9), xy(24.98684, 121.57861))]
def fit(idx):
    xs = [p[1][idx] for p in pairs]; ys = [p[0][idx] for p in pairs]
    n = len(xs); mx = sum(xs) / n; my = sum(ys) / n
    a = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs); return a, my - a * mx
ax, bx = fit(0); az, bz = fit(1)
tomap = lambda p: [round(ax * p[0] + bx, 1), round(az * p[1] + bz, 1)]
print('map scale px/m', round(ax, 3), round(az, 3), file=sys.stderr)

W = dict(roads=[[k, w, [list(p) for p in pts]] for k, w, pts, n, hw in roads_used], bld=[[h, c, [list(p) for p in pts]] for h, c, pts, n in blds],
         shops=shops, sig=sig, sigc=sigc, trees=trees, green=[[list(p) for p in g] for g in green], water=[[w, [list(p) for p in pts]] for w, pts in water],
         labels=labels, r1=[list(p) for p in r1], r2=[list(p) for p in r2], heiki=list(HEIKI), door=list(door),
         len=round(plen(r1), 1), bizwall=bizwall, m1=[tomap(p) for p in r1], m2=[tomap(p) for p in r2])
s = json.dumps(W, ensure_ascii=False, separators=(',', ':'))
open(OUT, 'w').write('/* 由 OpenStreetMap 資料轉換（資料 © OpenStreetMap 貢獻者，ODbL）。座標：公尺，x 往東、z 往南，原點在政大校門附近。 */\nwindow.WORLD3D=' + s + ';\n')
print('bytes', len(s), file=sys.stderr)
print(json.dumps({'r1': r1, 'shops_near_route': [s[3] for s in shops if route_dist((s[0], s[1])) < 25], 'labels': [l[3] for l in labels]}, ensure_ascii=False))
