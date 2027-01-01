"""Collects the results in out/ into ../data.mjs. Run: python make_data.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(HERE, 'out')
J = lambda f: [json.loads(l) for l in open(os.path.join(O, f)) if l.startswith('{')]
def lin(xs, ys, x):
    for i in range(len(xs) - 1):
        if xs[i] - 1e-9 <= x <= xs[i+1] + 1e-9: return ys[i] + (ys[i+1] - ys[i]) * (x - xs[i]) / (xs[i+1] - xs[i])
D = {}
m = json.load(open(os.path.join(O, 'holes2d.json'))); key = {tuple(map(float, k.split('|'))): v for k, v in m.items()}
ns, rs = sorted({k[0] for k in key}), sorted({k[1] for k in key})
D['holes'] = dict(n=ns, r=rs, edges=[[key[n, r] for r in rs] for n in ns])
# light line of glass (eps 2) with holes of 0.3a; the gap is the thesis's own (Fig. 5.3)
D['cone'] = dict(k=[.1,.15,.2,.25,.2887,.3,.35,.4,.45,.5], f=[.0773,.1159,.1545,.1929,.2227,.2314,.2696,.3077,.3455,.3828], gap=[.2708,.3471])
# slab gap: bottom = top of band 1. top = lowest guided point of band 2, at a zone corner or where the band meets the light line
D['slab'] = {}
for kind in ('rods', 'holes'):
    t = sorted((x for x in J('thickness.txt') if x['kind'] == kind), key=lambda x: x['h']); c = {x['h']: min(x['cross']) for x in J('crossing.txt') if x['kind'] == kind and x['cross']}
    hs = [x['h'] for x in t]; lo = [x['lo'] for x in t]; first = min(c)
    corner = [(x['h'], x['hi']) for x in t if x['at'] in (0, -1)]; ch, cf = zip(*corner)
    rows = [[x['h'], x['lo'], x['hi']] for x in t if x['h'] < first]
    for h in sorted(c):
        top = c[h] if h > ch[-1] else min(c[h], lin(ch, cf, h))
        rows.append([h, round(lin(hs, lo, h), 4), round(top, 4)])
    D['slab'][kind] = rows
# from the 2D calculation: top of band 1 and the epsilon it feels (eqs. 4.4 and 4.5), check_2d.py
D['rule'] = dict(rods=dict(f=.2807, eps=1.221), holes=dict(f=.2978, eps=5.013))
w = [x for x in J('guide-window.txt') if 'kx' in x]; K = [x['kx'] for x in w]; M = J('guide-modes.txt')
def pick(r, k, ym, near):
    c = [x for x in M if x['r'] == r and x['kx'] == k and x['ym'] == ym and abs(x['f'] - near) < 6e-4]
    return (c[0]['f'], c[0]['fd']) if c else (near, None)
# near: where each guided wave was found. Entries with no match in the output are extrapolated and always lie outside
# the window; they only serve to locate where the wave leaves it (test.mjs checks this).
S = {.08: [.385,.40,.42,.44,.459,.466], .10: [.365,.378,.393,.409,.4253,.4316], .12: [.35,.36,.3736,.3872,.3962,.3998], .14: [.333,.3439,.3558,.3646,.3709,.3734], .16: [.3254,.3323,.3399,.3463,.3509,.3527], .18: [.314,.322,.3282,.3331,.3364,.3377]}
PX = {.22: [.445,.44,.436,.4322,.4264,.4237], .23: [.435,.43,.425,.4194,.4142,.4120], .24: [.42,.415,.41,.4049,.4011,.3991], .25: [.41,.405,.40,.3924,.3880,.3861]}
PY = {.23: [.43,.43,.43,.4392,.4327,.4422], .24: [.43,.42,.41,.4345,.4226,.4298], .25: [.42,.41,.40,.3992,.4113,.4170]}
def modes(T, ym):
    f, fd, ok = [], [], []
    for r in T:
        p = [pick(r, k, ym, n) for k, n in zip(K, T[r])]; f.append([a for a, _ in p]); last = next((b for _, b in p[::-1] if b), .45)
        fd.append([b if b else last for _, b in p]); ok.append([b is not None for _, b in p])
    return dict(r=list(T), f=f, fd=fd, found=ok)
D['guide'] = dict(k=K, lo=[x['lo'] for x in w], hi=[x['hi'] for x in w], line=[x['light'] for x in w], mid=.3817, modes=dict(s=modes(S, 1), px=modes(PX, 1), py=modes(PY, -1)))
c = J('cavity-scan.txt'); D['cavity'] = dict(rd=[x['rd'] for x in c], f=[x['f'] for x in c], Q=[x['Q'] for x in c], first=[x['q']['1'] for x in c], pattern=[x['pat'] for x in c])
D['disorder'] = {}
for x in J('disorder.txt'):
    e = D['disorder'].setdefault('a' + str(round(x['rd'] * 100)), dict(Q=x['Q0'], f=next(y['f'] for y in c if y['rd'] == x['rd']), radius=[], position=[]))
    e['radius' if x['kind'] == 'rad' else 'position'].append((x['extra'], x['err'], x['df'] / x['s']))
for e in D['disorder'].values():
    for k, s in (('radius', 'shiftR'), ('position', 'shiftP')):
        v = e[k]; W = sum(1 / b**2 for _, b, _ in v); e[k] = round(sum(a / b**2 for a, b, _ in v) / W, 3); e[k + 'Err'] = round(W**-.5, 3); e[s] = round(sum(q for *_, q in v) / len(v), 3)
s = J('stack.txt'); E = sorted({x['eps'] for x in s}); R = sorted({x['r'] for x in s}); H = sorted({x['h'] for x in s}); q = {(x['eps'], x['r'], x['h']): [x['lo'], x['hi']] for x in s}
D['stack'] = dict(eps=E, r=R, h=H, edges=[[[q[e, r, h] for h in H] for r in R] for e in E], table=J('stack-table.txt'))
open(os.path.join(HERE, '..', 'data.mjs'), 'w', newline='\n').write('// Written by calc/make_data.py from the calculations in calc/. Do not edit by hand.\nexport const D = ' + json.dumps(D, separators=(',', ':')) + ';\n')
print({k: len(json.dumps(v)) for k, v in D.items()})
