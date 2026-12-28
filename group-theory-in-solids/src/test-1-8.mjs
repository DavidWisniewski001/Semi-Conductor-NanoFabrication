import {readFileSync} from "node:fs";
const src=readFileSync(new URL("./model-1-8.js",import.meta.url),"utf8");
const M=new Function(src+";return {C4V,mul4,tileModel,TILE_PRESETS,productModel,tableModel,classModel,classesOf,cosetModel,SUBGROUPS,tubeModel,pegModel,starModel,IRREPS}")();
let bad=0,n=0;const eq=(l,a,b)=>{n++;const A=JSON.stringify(a),B=JSON.stringify(b);if(A!==B){bad++;console.log("FAIL",l,A,B)}};
const near=(l,a,b)=>eq(l,Math.round(a*1e6),Math.round(b*1e6));
// P1 (p6-7)
const T=(n,p)=>M.tileModel({n,paint:M.TILE_PRESETS[n][p],op:"turn",phi:90,line:0});
eq("square",T(4,"plain").order,8);eq("hex",T(6,"plain").order,12);
const c=T(4,"blocks");eq("1.4c",[c.order,c.turns,c.mirrors],[4,2,2]);eq("1.4c mirrors diag",c.all.filter(x=>x.m&&x.ok).map(x=>x.k),[1,3]);
eq("1.4b",T(4,"half").order,2);eq("1.4d",[T(4,"pinwheel").turns,T(4,"pinwheel").mirrors],[4,0]);
// P2 eq 2.52
const p=M.productModel({axis:"y",phi:180,inv:true,shift:0,first:"turn"});eq("2.52",p.R.map(r=>r.map(x=>Math.round(x)||0)),[[1,0,0],[0,-1,0],[0,0,1]]);eq("kind",p.kind,"mirror");
// P3 Fig 3.2
const book="E C2 C4i C4 mx ma mb my|C2 E C4 C4i my mb ma mx|C4i C4 C2 E mb mx my ma|C4 C4i E C2 ma my mx mb|mx my ma mb E C4i C4 C2|ma mb my mx C4 E C2 C4i|mb ma mx my C4i C2 E C4|my mx mb ma C2 C4 C4i E".split("|").map(r=>r.split(" "));
eq("fig3.2",M.C4V.map(a=>M.C4V.map(b=>M.mul4(a.id,b.id))),book);eq("noncomm",M.tableModel({a:"ma",b:"my"}).commute,false);
// P4
eq("classes",M.classesOf(4).map(x=>x.length).sort(),[1,1,2,2,2]);eq("centre",M.classModel({n:4,b:0,c:0}).centre,2);
eq("n3-6",[3,4,5,6].map(n=>M.classesOf(n).length),[3,5,4,6]);
// P5
const co=s=>M.cosetModel({sub:s,x:"C4"});eq("Cs",[co("Csa").index,co("Csa").normal],[4,false]);eq("C2v",[co("C2v").index,co("C2v").normal],[2,true]);eq("C4",[co("C4").index,co("C4").quotient],[2,"C2"]);
eq("invariant",M.SUBGROUPS.filter(s=>co(s.id).normal&&s.els.length>1&&s.els.length<8).map(s=>s.id),["C2","C4","C2v","C2vd"]);
// P6 fig 4.17
const t=M.tubeModel({n:9,m:0});eq("T",[t.t1,t.t2,t.N],[1,-2,18]);near("len",t.len,9);near("d",t.d,9/Math.PI);near("Tl",t.T,Math.sqrt(3));near("th",t.theta,0);near("arm",M.tubeModel({n:3,m:3}).theta,30);
near("73",M.tubeModel({n:7,m:0}).d,M.tubeModel({n:5,m:3}).d);
// P7 fig 5.8
const g=M.pegModel({centre:0,axis:0,diag:0,gen:1,op:"C4"});eq("reg",[g.chi,g.counts.map(x=>x.n)],[[8,0,0,0,0],[1,1,1,1,2]]);
for(let c=0;c<2;c++)for(let a=0;a<3;a++)for(let d=0;d<3;d++)for(let e=0;e<3;e++){const r=M.pegModel({centre:c,axis:a,diag:d,gen:e,op:"mx"});eq("int",r.counts.every(x=>Number.isInteger(x.n)&&x.n>=0),true);eq("dim",r.counts.reduce((s,x)=>s+x.n*x.dim,0),r.total)}
eq("corner",M.pegModel({centre:0,axis:0,diag:1,gen:0,op:"E"}).counts.map(x=>x.n),[1,0,0,1,1]);
// P8 fig 6.3
const k=(x,y,z)=>{const s=M.starModel({kx:x,ky:y,kz:z});return [s.name,s.group,s.size]};
eq("G",k(0,0,0),["Γ",48,1]);eq("M",k(10,10,0),["M",16,3]);eq("S",k(5,5,0),["Σ",4,12]);eq("R",k(10,10,10),["R",48,1]);eq("X",k(10,0,0),["X",16,3]);eq("L",k(5,5,5),["Λ",6,8]);eq("T",k(10,10,5),["T",8,6]);
for(let x=0;x<11;x++)for(let y=0;y<11;y++)for(let z=0;z<11;z++){const r=k(x,y,z);eq("48",r[1]*r[2],48)}
console.log(n-bad+"/"+n+" pass");process.exit(bad?1:0);
