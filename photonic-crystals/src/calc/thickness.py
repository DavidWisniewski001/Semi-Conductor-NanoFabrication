"""Gap in the guided modes against slab thickness.
Run: python thickness.py gap rods 3.2 3 >> out/thickness.txt     (kind, in-plane cut-off, vertical cut-off)
     python thickness.py cross rods >> out/crossing.txt         (where band 2 meets the light line)
Then the same two for holes, with 3.2 4."""
import sys, json; from slab import *
job, kind = sys.argv[1:3]
if job=="gap":
    cut,cz=float(sys.argv[3]),float(sys.argv[4])
    if kind=='rods': A=lattice('sq'); mid=([(0,0,.2,12)],1); par='odd'; hs=[.75,.9,1,1.1,1.25,1.4,1.5,1.6,1.75,1.9,2,2.1,2.25,2.4,2.5,2.6,2.75,3]; P=SQ;ends=('G','X','M'); pad=3
    else: A=lattice('tr'); mid=([(0,0,.45,1)],12); par='even'; hs=[.1,.2,.3,.4,.5,.6,.7,.8,.9,1,1.1,1.25,1.4,1.5]; P=TR;ends=('G','M','K'); pad=2.5
    ks=[np.array(P[ends[1]])*(1-t)+np.array(P[ends[2]])*t for t in(0,.25,.5,.75,1)]+[np.array(P[ends[1]])*t for t in np.arange(.5,.97,.0333)]+[np.array(P[ends[2]])*t for t in np.arange(.5,.97,.0333)]
    for h in hs:
        s=Slab(A,mid,([],1),h,h+pad,cut,cz); L=[np.linalg.norm(k)/2/np.pi for k in ks]; B=[s.solve(k,par,3) for k in ks]
        lo=max(b[0] for b,l in zip(B,L) if b[0]<l); c=[(b[1],i) for i,(b,l) in enumerate(zip(B,L)) if b[1]<l*.999]+[(max(L),-1)]; hi=min(c)
        print(json.dumps(dict(kind=kind,h=h,lo=round(lo,4),hi=round(hi[0],4),at=hi[1],gap=round(200*(hi[0]-lo)/(hi[0]+lo),2))),flush=True)
else:
    A,mid,par,pad,ends,cz,hs=(lattice('sq'),([(0,0,.2,12)],1),'odd',3,('X','M'),3,[1.9,2,2.1,2.2,2.3,2.4,2.5,2.6,2.75,3]) if kind=='rods' else (lattice('tr'),([(0,0,.45,1)],12),'even',2.5,('M','K'),4,[.4,.5,.6,.65,.7,.75,.8,.9,1,1.1,1.25,1.4,1.5])
    P=SQ if kind=='rods' else TR
    for h in hs:
        s=Slab(A,mid,([],1),h,h+pad,3.2,cz); out=[]
        for e in ends:
            K=np.array(P[e]); l=np.linalg.norm(K)/2/np.pi; g=lambda t:s.solve(K*t,par,2)[1]-l*t   # >0 : above the light line, not guided
            if g(1)>0: continue
            a,b=.4,1.
            for _ in range(9):
                m=(a+b)/2; a,b=(m,b) if g(m)>0 else (a,m)
            out.append(round(float(l*b),4))
        print(json.dumps(dict(kind=kind,h=h,cross=out)),flush=True)
