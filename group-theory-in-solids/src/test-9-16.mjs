import {readFileSync} from "node:fs";
const s=["model-1-8.js","model-9-16.js"].map(f=>readFileSync(new URL("./"+f,import.meta.url),"utf8")).join("\n");
const M=new Function(s+";return {fieldModel,spinModel,TD2,bandModel,GSTOP,fourierModel,photonBands,rodModel,PSTEP,shellModel,vibModel,XEM,landauModel,eigvals,XEP}")();
let bad=0,n=0;const eq=(l,a,b)=>{n++;const A=JSON.stringify(a),B=JSON.stringify(b);if(A!==B){bad++;console.log("FAIL",l,A,B)}};const near=(l,a,b,t=1e-6)=>{n++;if(!(Math.abs(a-b)<=t)){bad++;console.log("FAIL",l,a,b)}};
const F=(c,R=1,s=1)=>M.fieldModel({cage:c,R,c:s});
const lv=(c,ir)=>F(c).levels.find(l=>l.ir===ir).e;
near("oct Eg",lv("oct","Eg"),6);near("oct T2g",lv("oct","T2g"),-4);near("cube T2g",lv("cube","T2g"),32/9);near("cube Eg",lv("cube","Eg"),-48/9);near("tet T2",lv("tet","T2"),16/9);near("tet E",lv("tet","E"),-24/9);
eq("D4h",F("oct",1,1.1).levels.map(l=>l.ir).sort(),["A1g","B1g","B2g","Eg"]);eq("D2d",F("tet",1,1.1).group,"D2d");
for(const c of["oct","cube","tet"])for(const R of[.9,1,1.2])for(const z of[.85,1,1.2]){const f=F(c,R,z);near("xz=yz",f.E[3].e,f.E[4].e);if(z===1)near("eg",f.E[0].e,f.E[1].e)}
const sp=l=>M.spinModel({level:l,lam:.5,th:360});eq("T2",sp("T2").parts.map(p=>[p.id,p.n]),[["G4",1],["G8",1]]);eq("T1",sp("T1").parts.map(p=>p.id),["G3","G8"]);eq("E",sp("E").parts.map(p=>p.id),["G8"]);eq("dims",["A1","A2","E","T1","T2"].every(l=>sp(l).parts.reduce((t,p)=>t+p.n*p.dim,0)===sp(l).before),true);near("bary",sp("T2").parts.reduce((t,p)=>t+p.dim*p.e,0),0);near("sign",sp("T2").sgn,-1);
const B=(s,d=0)=>M.bandModel({s,t:2,d});near("K",B(100).E,0);near("K'",B(0).E,0);near("G",B(M.GSTOP[1]*100).E,6);near("M",B(M.GSTOP[2]*100).E,2);near("gap",B(100,.5).gapHere,1);
const f=M.fourierModel({g:.8,eps:12,N:100,sig:0});near("k0",f.c[0],.8/12+.2);near("gibbs",f.over,.0895,.004);const f2=M.fourierModel({g:.8,eps:12,N:50,sig:.01});
let t=performance.now();const e1=M.photonBands(1,.2);
eq("fig11.2 G",e1[0].slice(0,6).map(x=>+x.toFixed(4)),[0,1,1,1,1,1.4142]);eq("X",e1[M.PSTEP].map(x=>+x.toFixed(4)),[.5,.5,1.118,1.118,1.118,1.118]);eq("M",e1[2*M.PSTEP].slice(0,5).map(x=>+x.toFixed(4)),[.7071,.7071,.7071,.7071,1.5811]);
const r=M.rodModel({eps:8.9,R:.2,w:.38});near("gap lo",r.top,.323,.003);near("gap hi",r.bot,.442,.003);
const S=(k,s,w="light")=>{const o=M.shellModel({k,shell:s,wave:w});return [o.q.length,Object.fromEntries(o.parts.map(p=>[p.id,p.n]))]};
const st=(l,a,b)=>eq(l,[a[0],Object.entries(a[1]).sort()],[b[0],Object.entries(b[1]).sort()]);
st("G1",S("G",1),[1,{T1u:1}]);st("G2",S("G",2),[6,{T1g:1,T2g:1,T1u:1,T2u:1}]);st("G3",S("G",3),[12,{A2u:1,A2g:1,Eu:1,Eg:1,T1g:2,T2g:1,T1u:2,T2u:1}]);
st("X1",S("X",1),[2,{Eu:1,Eg:1}]);const one={A1g:1,A2g:1,B1g:1,B2g:1,A1u:1,A2u:1,B1u:1,B2u:1};st("X2",S("X",2),[8,{...one,Eg:2,Eu:2}]);st("X3",S("X",3),[10,{...one,Eg:3,Eu:3}]);
const D={A:1,B:1,E:2,T:3};for(const k of"GXMR")for(let s=1;s<5;s++)for(const w of["light","scalar"]){const o=M.shellModel({k,shell:s,wave:w});eq("dim"+k+s+w,o.parts.reduce((t,p)=>t+p.n*D[p.id[0]],0),o.modes)}
const v=M.vibModel({mode:"A1g",op:"E"});eq("XeF4",Object.fromEntries(v.vib.map(p=>[p.id,p.n]).sort()),Object.fromEntries([["A1g",1],["B2g",1],["A2u",1],["B2u",1],["B1g",1],["Eu",2]].sort()));
for(const m in M.XEM){const o=M.vibModel({mode:m,op:"E"});eq("IR "+m,o.dip.some(x=>Math.abs(x)>1e-9),o.infra)}
const L=(d,t,c=.6)=>M.landauModel({dir:d,tau:t,b:1,c});near("p0",L("z",-.5).p0,Math.sqrt(.5));eq("ord",["z","x","d"].map(d=>L(d,-.5).order),[8,4,4]);eq("dom",["z","x","d","tri"].map(d=>L(d,-.5).domains),[2,4,4,3]);eq("hot",L("z",.2).p0,0);
const q=L("tri",0);near("first G=0",M.landauModel({dir:"tri",tau:q.ts,b:1,c:.6}).G(q.jump),0,1e-9);
for(const t of[-1,-.3,0,.05,.5]){const o=L("tri",t);let m=1e9,a=0;for(let p=-2;p<2;p+=.0005)if(o.G(p)<m){m=o.G(p);a=p}near("glob"+t,o.p0,Math.abs(a)<.001?0:a,.001)}
console.log(n-bad+"/"+n+" pass");process.exit(bad?1:0);
