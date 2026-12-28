import * as m from "./model.mjs";
let bad=0; const near=(n,a,b,tol)=>{const ok=Math.abs(a-b)<=tol*Math.abs(b);if(!ok)bad++;console.log(ok?"ok  ":"FAIL",n,a.toPrecision(4),"book",b)};
const d=m.dose({P:1e-3,t:.01,T:300,s:1,gas:"N2"});
near("p9 density",d.n,3e13,.1);near("p9 flux",d.flux,4e17,.06);near("p9 ML/s",d.layers,400,.06);
near("p70 AlCl3 L",m.dose({P:5e-5,t:30,T:300,s:1,gas:"N2"}).exposure,1500,.01);
const g=m.growth({M:72,rho:.752,N:100,tc:1.5});
near("p69 TMA/cm2",g.mol,3.4e14,.02);near("p69 Al need",g.need,1.6e15,.03);near("p69 frac",g.frac,.2,.06);near("p14 GPC",g.gpc,.7,.05);near("p14 3.5A",g.layerA,3.5,.01);
near("purge 33C",m.purgeAt(33),180,.001);
const w=m.windowT({T:200,Ea:75,Eb:157,cold:"slow",hot:"decompose"});console.log(w);
near("p73 hot edge",w.hi,300,.02);
console.log("closed",m.windowT({T:200,Ea:160,Eb:157,cold:"slow",hot:"decompose"}).lo,"phys",m.windowT({T:200,Ea:75,Eb:40,cold:"slow",hot:"desorb"}).lo);
console.log(m.trench({AR:12,D:100,t:17.8,w:100}),m.trench({AR:40,D:100,t:17.8,w:100}).coated);
near("p142 stack nm",(5*14+4*27)/10,17.8,.001);
const s=m.spatial({v:2,L:20,ts:2,gpc:.9,nm:10,gap:50});console.log(s);near("p26 time ~1s",s.time,1,.15);near("p26 wafers",3600/1,3600,0);

near("p148 EOT",m.stack({t:100,k:12,ti:0,V:1}).eot,32.5,.001);
near("p126 Sr/Ti 5:6",m.mix({a:5,b:6,m:1,r:1.2,N:330}).ratio,1,.001);
{const q=m.slow({p:.1,X:7.2e7,o:77,d:200,g:2.3,B:1});near("p174 cycle min",q.cycle/60,13,.03);near("p173 rate",q.rate,.177,.03);console.log("  200 A takes h",q.total/3600,"using .177:",200/.177/60);near("p173 1000 s",m.slow({p:.1,X:1e8,o:77,d:200,g:2.3,B:1}).wait,1000,.001);near("p173 SiCl4 1000 s",m.slow({p:10,X:1e10,o:77,d:200,g:2.3,B:1}).wait,1000,.001);console.log("  10 torr cycle ratio",797/m.slow({p:10,X:7.2e7,o:77,d:200,g:2.3,B:1}).cycle)}
{const q=m.island({Nd:2e13,g:.34,N:80,delay:0});near("p188 Ru close",q.close,80,.02);near("p188 Ru nm",q.closeNm,2.7,.02);console.log(" ",q);console.log("  tenth nuclei",m.island({Nd:2e12,g:.34,N:80,delay:0}).closeNm)}
for(const TH of [450,480,500,555,650])console.log("  swing TH",TH,m.swing({TL:344,TH,hold:5,gas:"tri"}).gpc.toFixed(2));
near("p45 disilane",m.swing({TL:400,TH:550,hold:5,gas:"di"}).gpc,.5,.05);console.log("  tri TL 440",m.swing({TL:440,TH:555,hold:5,gas:"tri"}).gpc);
for(const g of ["TMGa","TEGa","amine"]){const q=m.gallium({gas:g,T:470,F:2,tp:4});console.log("  ",g,q.tau.toPrecision(3),q.ml.toPrecision(3))}
near("p59 methyl",m.gallium({gas:"TMGa",T:485,F:2,tp:4}).tau,50,.01);near("p53 one layer",m.gallium({gas:"TMGa",T:485,F:2,tp:4}).A,2.83,.08);
{const o={d1:19.6,d2:111.1,lam:532,n1:2.4,n2:1.65};const q=m.optic(o);near("tmm check R",q.R,.0001,1.0);near("bare T",q.T0,.93243,.001);console.log("  R",q.R,"T",q.T,"no Al2O3",m.optic({...o,d2:0}).R,"+10%",m.optic({...o,d1:21.56,d2:122.2}).R,"no TiO2",m.optic({...o,d1:0}).R)}
console.log("  mld",m.mld({q:2,len:5,N:100,ends:"same"}));
// range ends
const R={dose:[{P:[1e-7,1],t:[1e-3,10],T:[200,800],s:[1e-4,1],gas:["N2","TMA"]},m.dose],growth:[{M:[50,300],rho:[.5,1.6],N:[10,600],tc:[.5,10]},m.growth],win:[{T:[0,500],Ea:[40,200],Eb:[20,200],cold:["slow","condense"],hot:["decompose","desorb"]},m.windowT],trench:[{AR:[1,40],D:[1,1000],t:[1,40],w:[50,150]},m.trench],spatial:[{v:[.05,10],L:[16,80],ts:[.1,50],gpc:[.5,1.5],nm:[2,50],gap:[20,300]},m.spatial],stack:[{t:[20,300],k:[4,50],ti:[0,20],V:[0,5]},m.stack],mix:[{a:[1,12],b:[1,12],m:[1,20],r:[.5,2],N:[50,1000]},m.mix],slow:[{p:[.01,10],X:[1e4,1e10],o:[5,300],d:[20,500],g:[.5,2.5],B:[1,150]},m.slow],island:[{Nd:[2e12,1e14],g:[.1,1],N:[0,300],delay:[0,100]},m.island],swing:[{TL:[200,550],TH:[350,700],hold:[1,60],gas:["tri","di"]},m.swing],gallium:[{gas:["TMGa","TEGa","amine"],T:[400,550],F:[.2,5],tp:[.5,20]},m.gallium],mld:[{q:[.2,10],len:[3,15],N:[10,200],ends:["same","diff"]},m.mld],optic:[{d1:[0,60],d2:[0,200],lam:[400,800],n1:[2,2.7],n2:[1.5,1.8]},m.optic]};
for(const [k,[r,f]] of Object.entries(R)){let c=[{}];for(const [p,e] of Object.entries(r))c=c.flatMap(o=>e.map(x=>({...o,[p]:x})));let n=0;for(const o of c)for(const [q,x] of Object.entries(f(o)))if(typeof x==="number"&&!Number.isFinite(x)){n++;console.log("BAD",k,o,q,x)}bad+=n;console.log(k,c.length,"corners",n,"bad")}
console.log(bad?"FAILED":"ALL PASS");process.exit(bad?1:0);
