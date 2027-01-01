"""Plane-wave band solver. Units: lengths in a, frequency in c/a. Inversion-symmetric structures only (real matrices)."""
import numpy as np
from scipy.special import j1
from scipy.linalg import eigh
def circ(G, r):                       # Fourier transform of a unit disc area, radius r
    x = np.hypot(G[...,0], G[...,1]) * r
    return np.pi*r*r*np.where(x<1e-9, 1.0, 2*j1(x)/np.where(x<1e-9,1,x))
def lattice(kind):
    return np.array([[1,0],[0,1.]]) if kind=='sq' else np.array([[1,0],[.5,np.sqrt(3)/2]])
def recip(A): return 2*np.pi*np.linalg.inv(A).T
def gset(B, cut):                     # reciprocal vectors with |G|<cut*2pi
    n=int(cut*np.linalg.norm(np.linalg.inv(B),axis=0).max()*2*np.pi)+3
    i,j=np.meshgrid(range(-n,n+1),range(-n,n+1),indexing='ij'); G=i.reshape(-1,1)*B[0]+j.reshape(-1,1)*B[1]
    G=G[np.linalg.norm(G,axis=1)<cut*2*np.pi]; return G[np.argsort(np.round(np.linalg.norm(G,axis=1),6),kind='stable')]
def eps2d(G, A, discs, eb):           # discs: (x,y,r,eps)
    D=G[:,None]-G[None]; area=abs(np.linalg.det(A)); E=eb*np.eye(len(G))
    for x,y,r,e in discs: E=E+(e-eb)*circ(D,r)/area*np.cos(D[...,0]*x+D[...,1]*y)
    return E
def bands2d(k, G, eta, pol, nb=6, vec=False):
    q=k+G
    M = np.linalg.norm(q,axis=1)[:,None]*eta*np.linalg.norm(q,axis=1)[None] if pol=='TM' else (q@q.T)*eta
    w,v=eigh(M,subset_by_index=[0,nb-1]); f=np.sqrt(np.abs(w))/(2*np.pi)
    return (f,v) if vec else f
SQ=dict(G=(0,0),X=(np.pi,0),M=(np.pi,np.pi)); TR=dict(G=(0,0),M=(0,2*np.pi/np.sqrt(3)),K=(2*np.pi/3,2*np.pi/np.sqrt(3)))
def path(kind,n=8):
    P=SQ if kind=='sq' else TR; names=['G','X','M','G'] if kind=='sq' else ['G','M','K','G']; ks=[]
    for a,b in zip(names,names[1:]): ks+= [np.array(P[a])*(1-t)+np.array(P[b])*t for t in np.arange(n)/n]
    return ks+[np.array(P['G'])]
