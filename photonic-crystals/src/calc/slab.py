"""Slab / line-defect bands, full vector, with normal-vector treatment of the round side walls. Real symmetric, z parity blocks."""
from pwe import *
def nnfield(G, A, centres, n=96):
    """Fourier matrices of nx nx, nx ny, ny ny, with n pointing from the nearest hole or rod centre."""
    L=np.linalg.norm(A,axis=1); n1,n2=[int(n*max(1,round(l))) for l in L]
    u,v=np.meshgrid((np.arange(n1)+.5)/n1,(np.arange(n2)+.5)/n2,indexing='ij'); R=u[...,None]*A[0]+v[...,None]*A[1]
    best=np.full(u.shape,1e9); d=np.zeros(R.shape)
    for c in centres:
        for i in(-1,0,1):
            for j in(-1,0,1):
                q=R-c-i*A[0]-j*A[1]; r=np.hypot(q[...,0],q[...,1]); w=r<best; best[w]=r[w]; d[w]=q[w]
    nn=d/np.maximum(best,1e-9)[...,None]; out=[]
    B=recip(A); m=np.rint(G@A.T/(2*np.pi)).astype(int); I=m[:,None]-m[None]
    for a,b in((0,0),(0,1),(1,1)):
        F=np.fft.fft2(nn[...,a]*nn[...,b])/(n1*n2); ph=np.exp(-1j*np.pi*(I[...,0]/n1+I[...,1]/n2))
        out.append((F[I[...,0]%n1,I[...,1]%n2]*ph).real)
    return out
def ops(G,A,discs,eb,centres):
    E=eps2d(G,A,discs,eb); ei=np.linalg.inv(E)
    # direct Toeplitz of 1/eps
    D=G[:,None]-G[None]; area=abs(np.linalg.det(A)); inv=np.eye(len(G))/eb
    for x,y,r,e in discs: inv=inv+(1/e-1/eb)*circ(D,r)/area*np.cos(D[...,0]*x+D[...,1]*y)
    if not discs: return ei,np.kron(np.eye(2),ei)
    dl=inv-ei; xx,xy,yy=nnfield(G,A,centres); s=lambda M:(dl@M+M@dl)/2
    return ei,np.block([[ei+s(xx),s(xy)],[s(xy),ei+s(yy)]])
class Slab:
    def __init__(s,A,mid,bg,h,Lz,cut,cutz,centres=((0,0),)):
        s.G=gset(recip(A),cut); s.A=A; s.N=N=len(s.G); nz=int(cutz*Lz); s.gz=2*np.pi/Lz*np.arange(nz+1); s.m=m=nz+1
        im,hm=ops(s.G,A,mid[0],mid[1],centres); ib,hb=ops(s.G,A,bg[0],bg[1],centres)
        S=lambda g:h/Lz*np.sinc(g*h/2/np.pi); gm=s.gz[:,None]-s.gz[None]; gp=s.gz[:,None]+s.gz[None]; w=np.where(np.arange(m)==0,1/np.sqrt(2),1.); W=np.outer(w,w)
        c=W*(S(gm)+S(gp)); d=(S(gm)-S(gp))[1:,1:]; Em,Eb=np.linalg.inv(hm),np.linalg.inv(hb)
        s._h=lambda p:np.linalg.inv(np.kron(np.eye(m if p=='even' else m-1),Eb)+np.kron(c if p=='even' else d,Em-Eb))
        s._v=lambda p:np.kron(np.eye(m if p=='odd' else m-1),ib)+np.kron(c if p=='odd' else d,im-ib); s.cache={}
        s.c,s.d=c,d
    def solve(s,k,parity,nb=4,vec=False,ymirror=None):
        N,m=s.N,s.m
        if parity not in s.cache: s.cache[parity]=(s._h(parity),s._v(parity))
        horiz,vert=s.cache[parity]; q=np.asarray(k)+s.G; qn=np.maximum(np.linalg.norm(q,axis=1),1e-9); t=np.c_[-q[:,1],q[:,0]]/qn[:,None]; p=q/qn[:,None]
        ze=s.gz if parity=='even' else s.gz[1:]; zo=s.gz[1:] if parity=='even' else s.gz; mh,mv=len(ze),len(zo)
        n1,n2=mh*N,mv*N; H=np.zeros((2*N*mh,n1+n2)); V=np.zeros((n2,n1+n2)); r=np.arange(N)
        for i,g in enumerate(ze):
            K=np.hypot(qn,g); H[2*N*i+r,N*i+r]=K*t[:,0]; H[2*N*i+N+r,N*i+r]=K*t[:,1]
            j=int(np.argmin(abs(zo-g))) if len(zo) else -1
            if g>0: H[2*N*i+r,n1+N*j+r]=(1 if parity=='even' else -1)*g*p[:,0]; H[2*N*i+N+r,n1+N*j+r]=(1 if parity=='even' else -1)*g*p[:,1]
        V[np.arange(n2),n1+np.arange(n2)]=np.tile(qn,mv)
        if ymirror is not None:
            key={(round(g[0],4),round(g[1],4)):i for i,g in enumerate(s.G)}; im=[key[(round(g[0],4),round(-g[1],4)+0.0)] for g in s.G]; cols=[]
            for base,mm,sg in((0,mh,-ymirror),(n1,mv,ymirror)):
                for b in range(mm):
                    for i in range(N):
                        o=base+b*N
                        if im[i]>i: cols.append((o+i,o+im[i],sg))
                        elif im[i]==i and sg>0: cols.append((o+i,None,1))
            f=lambda X:np.stack([X[:,a] if b is None else (X[:,a]+sg*X[:,b])/np.sqrt(2) for a,b,sg in cols],1); H,V=f(H),f(V)
        M=H.T@(horiz@H)+V.T@(vert@V); w,v=eigh((M+M.T)/2,subset_by_index=[0,nb-1]); f=np.sqrt(np.abs(w))/(2*np.pi)
        if not vec: return f
        DH,DV=H@v,V@v; return f,DH,DV,horiz@DH,vert@DV
