"""3D crystal of Chapter 7: air cylinders along 111 on a face-centred cubic lattice. Gap between bands 2 and 3.
Run: python crystal.py 12 >> out/stack.txt   (once for each contrast 4 5 6 7.5 9 12)
     python crystal.py 12 .293 .93 0 7 >> out/stack-table.txt   (contrast, r, h, stretch z, cut-off)
     python crystal.py 6 .273 .908 0 6 >> out/stack-cubic.txt   (same, on the unstretched lattice the page uses)"""
from pwe import *; import json,sys
def setup(r,h,eps,cut,z=0.,n=None):
    # vertical axis = 111. In-plane neighbour x=(1-z)/sqrt2, layer spacing d=(1+z/2)/sqrt3, ABC shifts. eps = 1 in the holes
    x=(1-z)/np.sqrt(2); d=(1+z/2)/np.sqrt(3)
    a1=np.array([x,0,0]);a2=np.array([x/2,x*np.sqrt(3)/2,0]);a3=np.array([x/2,x/(2*np.sqrt(3)),d]); A=np.array([a1,a2,a3])
    B=2*np.pi*np.linalg.inv(A).T; R=range(-9,10); I=np.array([(i,j,k) for i in R for j in R for k in R]); G=I@B
    s=np.linalg.norm(G,axis=1)<cut*2*np.pi; I,G=I[s],G[s]
    # real-space grid average (overlapping holes), FFT
    m=n or 48; t=(np.arange(m))/m; U=np.stack(np.meshgrid(t,t,t,indexing='ij'),-1)@A; e=np.zeros((m,m,m))
    Vh=np.zeros((m,m,m),bool); T=np.array([(i,j,k) for i in range(-3,4) for j in range(-3,4) for k in range(-2,4)])@A
    sub=[(-.25,-.25,-.25),(.25,.25,.25),(.25,-.25,.25),(-.25,.25,-.25)]; fill=0
    for sb in sub:
        V=U+np.array(sb)/m@A; H=np.zeros((m,m,m),bool)
        for c in T: q=V-c; H|=(q[...,0]**2+q[...,1]**2<r*r)&(abs(q[...,2])<h/2)
        fill=fill+(~H).mean()/4; e=e+np.where(H,1.,eps)/4
    F=np.fft.fftn(e).real/m**3; D=I[:,None]-I[None]; E=F[D[...,0]%m,D[...,1]%m,D[...,2]%m]
    return A,B,G,np.linalg.inv(E),fill
def solve(k,G,eta,nb=4):
    q=k+G; qn=np.linalg.norm(q,axis=1); ref=np.where(abs(q[:,[2]])<.9*qn[:,None],np.array([[0,0,1.]]),np.array([[1.,0,0]])); u=np.cross(q,ref);u/=np.linalg.norm(u,axis=1)[:,None]; v=np.cross(q,u)/qn[:,None]
    # H=h1 u+h2 v ; curl: q x u = qn v ; q x v = -qn u
    C1=np.stack([qn[:,None]*v,-qn[:,None]*u],1); N=len(G); M=np.zeros((2*N,2*N))
    for a in(0,1):
        for b in(0,1): M[a*N:(a+1)*N,b*N:(b+1)*N]=(C1[:,a]@C1[:,b].T)*eta
    w=eigh(M,subset_by_index=[0,nb-1],eigvals_only=True); return np.sqrt(abs(w))/2/np.pi
eps=float(sys.argv[1]); rs=[.21,.23,.25,.27,.29,.31,.33]; hs=[.7,.8,.9,1.0,1.1]
if len(sys.argv)>2: rs,hs=[float(sys.argv[2])],[float(sys.argv[3])]
z=float(sys.argv[4]) if len(sys.argv)>4 else 0.; CUT=float(sys.argv[5]) if len(sys.argv)>5 else 6.
# the wave vectors that set the edges, found by a scan of 1/8 steps over the whole zone
U=[(.5,-.25,.25),(0,-.375,.375),(-.375,.375,0),(.375,-.25,.375),(-.375,-.375,.25),(0,0,.5),(-.5,-.5,.5),(-.5,0,0)]
for r in rs:
    for h in hs:
        A,B,G,eta,fill=setup(r,h,eps,CUT,z); f=[solve(np.array(p)@B,G,eta,3) for p in U]; lo=max(x[1] for x in f);hi=min(x[2] for x in f)
        print(json.dumps(dict(eps=eps,r=r,h=h,z=z,fill=round(float(fill),4),lo=round(float(lo),4),hi=round(float(hi),4),gap=round(float(200*(hi-lo)/(hi+lo)),2))),flush=True)
