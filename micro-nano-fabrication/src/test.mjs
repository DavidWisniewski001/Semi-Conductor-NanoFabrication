import * as m from "./model.mjs";
let bad=0; const near=(n,a,b,tol)=>{const ok=Math.abs(a-b)<=tol*Math.abs(b||1); if(!ok)bad++; console.log(ok?"ok  ":"FAIL",n,a,"vs",b)};
let v=m.vacuum({p:1e-4,d0:.4,T:295,L:.5}); near("mfp by hand",v.mfp,1.3804e-23*295/(Math.SQRT2*Math.PI*.16e-18*1e-4),1e-9); near("tc eq2.32 3.5092 s",v.tc,3.5092,.003); console.log(v);
near("book tc 1e5 =3.5ns",m.vacuum({p:1e5,d0:.4,T:295,L:.5}).tc,3.5e-9,.01); near("book tc 1e-6 =350s",m.vacuum({p:1e-6,d0:.4,T:295,L:.5}).tc,350,.01);
let g=m.gibbs({T:1500,src:"SiCl4",pS:1,pH:1,pC:1}); near("book SiCl4 dG 25.2",g.dG,25.2,.01); near("book K1 .13",g.K,.13,.05);
console.log("ex 3.6g",m.gibbs({T:1500,src:"SiCl2",pS:1,pH:1,pC:1}));
near("bond 109.47",m.BOND,109.47,1e-4); near("wall 54.74",m.WALL,54.74,1e-3); near("300um 5h",m.etch({W:900,H:300,rate:1,t:300}).tEnd,300,1e-9);
let o=m.oxide({X:1,C:1000,wet:true}); near("ox up",o.up,.54,1e-9); near("2.17",1/.46,2.17,.003); console.log(o,m.oxide({X:1,C:1000,wet:false}).t);
near("book contact .7",m.shadow({s:0,lam:400,z:1}).b,.7,.05); near("book prox 3",m.shadow({s:10,lam:400,z:0}).b,3,1e-9); console.log("ex 6.2d",m.shadow({s:0,lam:365,z:1000}));
let q=m.projection({nap:.6,nac:.06,lam:365,demag:5}); near("sigma",q.sigma,.1,1e-9); console.log(q);
const rng={vacuum:{p:[1e-6,100],d0:[.2,.6],T:[200,600],L:[.1,1]},gibbs:{T:[800,1600],src:["SiCl2","SiCl4"],pS:[.001,1],pH:[.01,1],pC:[.001,1]},etch:{W:[50,800],H:[200,700],rate:[.1,1.5],t:[0,900]},oxide:{X:[.05,2],C:[800,1200],wet:[true,false]},shadow:{s:[0,100],lam:[365,435],z:[.5,2000]},projection:{nap:[.1,.9],nac:[0,.9],lam:[193,435],demag:[1,10]}};
let c=0;for(const[f,r]of Object.entries(rng)){const k=Object.keys(r);const go=(i,a)=>{if(i==k.length){c++;for(const[n,x]of Object.entries(m[f](a)))if(typeof x=="number"&&!Number.isFinite(x)){bad++;console.log("NONFINITE",f,n,a)}return}for(const x of r[k[i]])go(i+1,{...a,[k[i]]:x})};go(0,{})}
console.log("corners",c,"failures",bad);process.exit(bad?1:0)
