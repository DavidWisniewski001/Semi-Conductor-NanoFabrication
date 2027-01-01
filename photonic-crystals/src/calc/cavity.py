"""Exact multiple scattering for TM light and round rods in air (2D). a=1, frequency in c/a. Finds the complex resonance.
Run: python cavity.py scan > out/cavity-scan.txt
     python cavity.py disorder 100 .35 .38 .40 > out/disorder.txt"""
import sys, json
import numpy as np
from scipy.special import jv,hankel1,jvp,h1vp
L=3; ms=np.arange(-L,L+1); nm=len(ms)
def tm(k,r,n):      # scattering amplitude b_m = T_m a_m
    x=k*r;y=n*x; J,Jp=jv(ms,x),jvp(ms,x); H,Hp=hankel1(ms,x),h1vp(ms,x); Ji,Jip=jv(ms,y),n*jvp(ms,y)
    return -(J*Jip-Jp*Ji)/(H*Jip-Hp*Ji)
def matrix(k,pos,r,n):  # (1/T - coupling) b = 0
    N=len(pos); d=pos[:,None]-pos[None]; R=np.hypot(d[...,0],d[...,1]); ph=np.arctan2(d[...,1],d[...,0]); np.fill_diagonal(R,1)
    q=np.arange(-2*L,2*L+1); H=hankel1(q[:,None,None],k*R); 
    M=np.zeros((N,nm,N,nm),complex)
    for a,m in enumerate(ms):
        for b,p in enumerate(ms):   # H_p about j expanded as J_m about i : H_{p-m}(kR_ij) e^{i(p-m)phi_ij}, phi of (r_i-r_j)
            g=H[p-m+2*L]*np.exp(1j*(p-m)*ph); np.fill_diagonal(g,0); M[:,a,:,b]=-g
    rr=np.broadcast_to(r,(N,)); T={x:tm(k,x,n) for x in set(rr.tolist())}
    for i in range(N): M[i,range(nm),i,range(nm)]+=1/T[rr[i]]
    return M.reshape(N*nm,N*nm)
def moments(b,pos,k,M=11):
    """Far field: sum_j sum_p b_jp e^{-i k rhat.r_j} (-i)^p e^{ip phi}; expand in e^{im phi} about the centre."""
    phi=np.arange(720)*2*np.pi/720; F=0
    for j,(x,y) in enumerate(pos): F=F+np.exp(-1j*k*(x*np.cos(phi)+y*np.sin(phi)))*sum(b[j,a]*(-1j)**p*np.exp(1j*p*phi) for a,p in enumerate(ms))
    c=np.fft.fft(F)/720; return F,{m:abs(c[m])**2+abs(c[-m])**2 for m in range(1,M+1,1)}
N=29; POS=np.c_[np.arange(N)-N//2,np.zeros(N)].astype(float); n=np.sqrt(11.56)
def fast(k,pos,r,v=None,it=8,frozen=False):
    dM=None
    for _ in range(it):
        M=matrix(k,pos,r,n); h=1e-6
        if dM is None or not frozen: dM=(matrix(k+h,pos,r,n)-matrix(k-h,pos,r,n))/(2*h)
        X=np.linalg.solve(M,dM)
        if v is None: w,V=np.linalg.eig(X); v=V[:,np.argmax(abs(w))]
        for _ in range(2): v=X@v; v/=np.linalg.norm(v)
        lam=np.vdot(v,X@v); dk=-1/lam; k=k+dk
        if abs(dk)<1e-9: break
    return k,v
mode=sys.argv[1]
if mode=='scan':
    k=2*np.pi*.4115+0j; v=None
    for rd in np.round(np.arange(.24,.4601,.005),4):
        r=np.full(N,.2); r[N//2]=rd; 
        k,v=fast(k,POS,r,v if v is None else v); b=v.reshape(N,nm); F,P=moments(b,POS,k.real); s=sum(P.values()); Q=k.real/(-2*k.imag); 
        step=max(1,720//72)
        print(json.dumps(dict(rd=float(rd),f=round(k.real/2/np.pi,5),Q=round(float(Q),1),q={m:round(float(P[m]/s),5) for m in(1,3,5,7)},pat=[round(float(x),4) for x in (abs(F)**2/max(abs(F)**2))[::step][:19]])),flush=True)
else:
    rng=np.random.default_rng(1); S=int(sys.argv[2])
    for rd in map(float,sys.argv[3:]):
        r=np.full(N,.2); r[N//2]=rd; f0={.25:.4115,.30:.3624,.35:.3246,.38:.3074,.375:.310,.4:.298}; k0,v0=fast(2*np.pi*f0[rd]+0j,POS,r); Q0=k0.real/(-2*k0.imag)
        for kind in('rad','pos'):
            for sg in (.005,.01,.02):
                q=[];sh=[]
                for _ in range(S):
                    rr=r+(rng.normal(0,sg,N) if kind=='rad' else 0); pp=POS+(rng.normal(0,sg,(N,2)) if kind=='pos' else 0)
                    k,_v=fast(k0,pp,rr,v0,7,True); q.append(-2*k.imag/k.real); sh.append(k.real/2/np.pi)
                q=np.array(q); print(json.dumps(dict(rd=rd,Q0=round(float(Q0)),kind=kind,s=sg,extra=float((q.mean()-1/Q0)/sg**2),err=float(q.std()/np.sqrt(S)/sg**2),medQ=round(float(1/np.median(q))),df=round(float(np.std(sh)),5))),flush=True)
