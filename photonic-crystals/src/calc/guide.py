"""A row of rods with another radius in the rod slab of Fig. 5.1(a). Odd (TM-like) waves, five rows between guides.
Run: python guide.py bulk > out/guide-window.txt
     python guide.py .10 .12 .14 .16 .18 .22 .23 .24 .25 > out/guide-modes.txt
Field share by the Hellmann-Feynman theorem: how much f moves when epsilon of the rods moves by 1%."""
import sys, json; from slab import *
W=5;cut,cz,Lz=2.7,2.2,5; KX=[.3,.34,.38,.42,.46,.5]
job=sys.argv[1]
if job=='bulk':
    A=lattice('sq'); s=Slab(A,([(0,0,.2,12)],1),([(0,0,.2,2)],1),2,Lz,2.7,cz); G=gset(recip(A),7); eta=np.linalg.inv(eps2d(G,A,[(0,0,.2,2)],1))
    for kx in KX:
        b=np.array([s.solve((2*np.pi*kx,2*np.pi*ky),'odd',2) for ky in np.linspace(0,.5,11)])
        print(json.dumps(dict(kx=kx,lo=round(b[:,0].max(),4),hi=round(b[:,1].min(),4),light=round(float(bands2d(np.array([2*np.pi*kx,0]),G,eta,'TM',1)[0]),4))),flush=True)
    M=[s.solve(k,'odd',2) for k in path('sq',8)]; print(json.dumps(dict(gap=[max(m[0] for m in M)]))); sys.exit()
for rd in map(float,sys.argv[1:]):
    A=np.array([[1,0],[0,5.]]); cs=[(0,float(j)) for j in range(-2,3)]; F=[]
    for e in (11.88,12.12):
        hi=[(x,y,rd if y==0 else .2,e) for x,y in cs]; lo=[(x,y,r,2) for x,y,r,_ in hi]
        s=Slab(A,(hi,1),(lo,1),2,5,2.7,2.2,centres=cs); F.append({(k,y):s.solve((2*np.pi*k,0),'odd',7,ymirror=y) for k in KX for y in((1,-1) if rd>.2 else (1,))})
    for (k,y),f in F[0].items():
        g=F[1][k,y]; fd=-2*np.log(g/f)/np.log(12.12/11.88)
        for a,b,c in zip(f,g,fd):
            if .32<a<.46: print(json.dumps(dict(r=rd,kx=k,ym=y,f=round(float((a+b)/2),4),fd=round(float(c),3))),flush=True)
