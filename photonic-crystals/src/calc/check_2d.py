"""Two-dimensional bands. Run: python check_2d.py prints the endlessly tall crystals (gap, effective epsilon, rule thickness) and
the light line of holed glass. python check_2d.py map rewrites out/holes2d.json."""
import sys, json; from pwe import *
if len(sys.argv)>1:
    A=lattice('tr'); G=gset(recip(A),8); P=path('tr',6); rs=np.round(np.arange(.16,.4801,.02),3); ns=[1.5,2,2.5,3,3.5]; out={}
    for n in ns:
        for r in rs:
            eta=np.linalg.inv(eps2d(G,A,[(0,0,float(r),1)],n*n)); te=np.array([bands2d(k,G,eta,'TE',2) for k in P]); tm=np.array([bands2d(k,G,eta,'TM',3) for k in P])
            out[f'{n}|{r}']=[round(float(x),4) for x in (te[:,0].max(),te[:,1].min(),tm[:,1].max(),tm[:,2].min())]
    json.dump(out,open('out/holes2d.json','w'))
    sys.exit()
for cut in (5,7,9):
    A=lattice('sq');G=gset(recip(A),cut);E=eps2d(G,A,[(0,0,.2,12)],1);eta=np.linalg.inv(E)
    b=np.array([bands2d(k,G,eta,'TM',3) for k in path('sq',6)])
    k=np.array(SQ['M']);f,v=bands2d(k,G,eta,'TM',1,True)
    # H-weighted mean of 1/eps for band-1 top at M. TM: E coeffs e = eta|q|v ; H ~ q x e
    q=k+G;qn=np.linalg.norm(q,axis=1); 
    e=eta@(qn*v[:,0]); h=np.c_[q[:,1]*e,-q[:,0]*e]; eps1=eps2d(G,A,[(0,0,.2,1/12)],1)
    m=sum(h[:,i]@eps1@h[:,i] for i in(0,1))/(h**2).sum()
    print('rods',len(G),'gap',b[:,0].max(),b[:,1].min(),'epsTM',1/m,'h',1/(2*b[:,0].max()*np.sqrt(1/m)),'uniform',1/(1-.04*np.pi*(1-1/12)))
    A=lattice('tr');G=gset(recip(A),cut);E=eps2d(G,A,[(0,0,.45,1)],12);eta=np.linalg.inv(E)
    P=path('tr',6);b=np.array([bands2d(k,G,eta,'TE',3) for k in P]);bm=np.array([bands2d(k,G,eta,'TM',4) for k in P])
    k=P[int(b[:,0].argmax())];f,v=bands2d(k,G,eta,'TE',1,True); q=k+G; Hz=v[:,0]
    e=np.c_[eta@(q[:,1]*Hz),-eta@(q[:,0]*Hz)]; m=sum(e[:,i]@E@e[:,i] for i in(0,1))/(e**2).sum()
    print('holes',len(G),'TE',b[:,0].max(),b[:,1].min(),'TM',bm[:,1].max(),bm[:,2].min(),'epsTE',m,'h',1/(2*b[:,0].max()*np.sqrt(m)),'mean',E[0,0],b[:,0].argmax())
    # extruded background light lines
    for kind,disc,eb,kk in(('sq',[(0,0,.2,2)],1,np.array([np.pi/2]*2)),('tr',[(0,0,.3,1)],2,np.array([0,np.pi/np.sqrt(3)]))):
        A=lattice(kind);G=gset(recip(A),cut);eta=np.linalg.inv(eps2d(G,A,disc,eb)); print(kind,bands2d(kk,G,eta,'TM',1),bands2d(kk,G,eta,'TE',1))
A=lattice('tr');G=gset(recip(A),8);eta=np.linalg.inv(eps2d(G,A,[(0,0,.3,1)],2))
for nm,u in(('NN',(1,0)),('NNN',(0,1))): print(nm,[(k,round(min(bands2d(np.array(u)*2*np.pi*k,G,eta,p,1)[0] for p in('TE','TM')),4)) for k in(.1,.15,.2,.25,.2887,.3,.35,.4,.45,.5,.5774)])
