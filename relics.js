import * as T from './vendor/three.js?v=4';
import {prepareCar,prepareKite} from './studio.js?v=4';

const metal=(color,metalness=.7,roughness=.29)=>new T.MeshStandardMaterial({color,metalness,roughness});
const brass=metal(0xe4ab58), silver=metal(0xa6c9eb), iron=metal(0x263346), ebony=metal(0x111623,.29,.45);
const velvet=metal(0x591529,.1,.76),ivory=metal(0xdac99b,.18,.49);
velvet.envMapIntensity=.08;
ivory.envMapIntensity=.18;
const gem = hex =>new T.MeshStandardMaterial({color:hex,emissive:hex,emissiveIntensity:1.55,roughness:.22,metalness:.4});
const gold=gem(0xe3863e), blue=gem(0x32bfee),mint=gem(0x38f8b5), violet=gem(0x8561ff);
const shapes=new Map();
function shape(parent,mat,key,create,x,y,z) {
  if(!shapes.has(key))shapes.set(key,create());
  const m=new T.Mesh(shapes.get(key),mat);
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}
function block(p,m,x,y,z,w,h,d){
  const b=shape(p,m,'box',()=>new T.BoxGeometry(),x,y,z);
  b.scale.set(w,h,d);
  return b;
}
function disk(p,m,y,r,h,top=r,sides=36,x=0,z=0){
  return shape(p,m,['c',r,h,top,sides].join(),()=>new T.CylinderGeometry(top,r,h,sides),x,y,z);
}
function hoop(p,m,r,w,y=0,z=0){
  return shape(p,m,['o',r,w].join(),()=>new T.TorusGeometry(r,w,8,64),0,y,z);
}
function ball(p,m,r,x=0,y=0,z=0){
  return shape(p,m,'s'+r,()=>new T.SphereGeometry(r,36,22),x,y,z);
}
function jewel(p,m,r,x,y,z){
  return shape(p,m,'j'+r,()=>new T.OctahedronGeometry(r),x,y,z);
}

export function plinth(parent,large){
  const base=new T.Group();
  parent.add(base);
  if(large)base.scale.set(1.16,1,1.16);
  for(const [y,r,h,top,mat] of [
    [-.14,.42,.18,.42,iron],[-.045,.43,.018,.43,brass],[.02,.41,.13,.28,ebony],
    [.09,.27,.024,.27,brass],[.34,.235,.49,.195,iron],[.60,.23,.05,.22,brass],
    [.67,.25,.1,.37,ebony],[.729,.39,.02,.39,brass],[.76,.39,.05,.39,iron],
    [.792,.39,.012,.39,brass],[.808,.37,.025,.37,velvet]
  ]) disk(base,mat,y,r,h,top,16);
  for(let i=0;i<8;i++){
    const a=2*Math.PI*i/8;
    const bar=block(base,brass,.216*Math.sin(a),.34,.216*Math.cos(a),.015,.49,.014);
    bar.rotation.order='YXZ';
    bar.rotation.set(-.08,a,0);
  }
  const inlay=jewel(base,gold,.04,0,.4,.233);
  inlay.scale.y=1.8;
  hoop(base,gold,.33,.003,.823).rotation.x=Math.PI/2;
  return base;
}

// Embroidered standards cover the two joins between the original and reflected bays.
export function banners(scene){
  const fabric=metal(0x620d1c,.02,.88);
  fabric.envMapIntensity=.06;
  fabric.side=T.DoubleSide;
  const folds=new T.PlaneGeometry(1.09,2.77,42,16);
  const v=folds.attributes.position;
  for(let i=0;i<v.count;i++){
    const x=v.getX(i), y=v.getY(i);
    v.setXYZ(i,x,y-.34*(1-Math.abs(x)*1.83)*Math.pow(.5-y/2.77,6),
      .039*Math.cos(x*28+y*.37)+.012*Math.sin(13*x+y));
  }
  folds.computeVertexNormals();
  for(const s of [-1,1]) for(const z of [1.04,3,4.96]){
    const wall=new T.Group();
    wall.position.set(2.62*s,1.96,z);
    wall.rotation.y=-s*Math.PI/2;
    scene.add(wall);
    wall.add(new T.Mesh(folds,fabric));
    const rod=disk(wall,brass,1.41,.025,1.42);
    rod.rotation.z=Math.PI/2;
    for(const dir of [-1,1]){
      ball(wall,brass,.052,dir*.735,1.41);
      block(wall,brass,.52*dir,0,.048,.012,2.78,.013);
      block(wall,brass,.267*dir,-1.55,.059,.013,.64,.016).rotation.z=-dir*1.017;
      for(const size of [.38,.31]){
        const line=block(wall,brass,dir*size*.36,.36,.069,.012,size,.014);
        line.rotation.z=dir*Math.PI/4;
        const lower=block(wall,brass,dir*size*.36,.36-size*.707,.069,.012,size,.014);
        lower.rotation.z=-dir*Math.PI/4;
      }
    }
    jewel(wall,brass,.117,0,.235,.087).scale.y=1.5;
    jewel(wall,gold,.045,0,.235,.184);
    block(wall,brass,0,.83,.068,.011,.59,.012);
    jewel(wall,brass,.066,0,1.1,.07);
  }
}

function hourglass(p) {
  for(const s of [-1,1]) {
    disk(p,brass,s*.31,.22,.038);
    disk(p,iron,s*.348,.193,.038,.193,12);
    disk(p,mint,s*.285,.19,.009);
    disk(p,new T.MeshPhysicalMaterial({color:0x5dabba,metalness:.2,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false}),s*.145,s>0?.019:.159,.268,s>0?.159:.019);
    disk(p,mint,s*.19,s>0?.005:.124,.153,s>0?.126:.005,6);
    for(const z of [-1,1])disk(p,brass,0,.014,.59,.014,10,.135*s,.135*z);
  }
  disk(p,mint,0,.003,.35);
  jewel(p,mint,.052,0,.39,0);
}
function microphone(p) {
  disk(p,brass,-.333,.21,.036,.16);
  disk(p,iron,-.225,.03,.20);
  disk(p,ebony,.094,.145,.32);
  ball(p,iron,.145,0,.252);
  ball(p,iron,.145,0,-.068);
  for(let i=0;i<13;i++)disk(p,i===2||i===10?violet:silver,-.078+i*.029,.15,.014);
  for(const s of [-1,1]) {
    block(p,brass,s*.178,-.02,0,.027,.41,.046);
    disk(p,brass,.1,.05,.076,.05,20,s*.172).rotation.z=Math.PI/2;
  }
  block(p,brass,0,-.222,0,.38,.034,.05);
  block(p,iron,0,.097,.15,.055,.38,.016);
  jewel(p,violet,.024,0,.09,.169);
}
function eclipse(p) {
  ball(p,ebony,.21);
  hoop(p,blue,.225,.011);
  hoop(p,silver,.298,.012).rotation.y=.5;
  hoop(p,brass,.34,.007).rotation.x=-.8;
  hoop(p,brass,.36,.006).rotation.y=-.46;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    jewel(p,i%3?brass:blue,i%3?.012:.028,Math.sin(a)*.3,Math.cos(a)*.3,.04);
  }
}
function crown(p) {
  disk(p,velvet,-.05,.20,.24,.25);
  ball(p,velvet,.25,0,.07).scale.y=.66;
  disk(p,brass,-.13,.263,.084,.257,12);
  for(const y of [-.18,-.074,.042])hoop(p,brass,.261,.015,y).rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6, x=Math.sin(a)*.257,z=Math.cos(a)*.257;
    disk(p,brass,.094,.058,i%2?.25:.41,.002,5,x,z);
    jewel(p,i%2?gold:blue,.038,x*1.05,-.015,z*1.05).scale.y=1.42;
  }
  jewel(p,blue,.055,0,.252,0);
}
function tank(p){
  disk(p,ivory,-.009,.284,.47);
  for(const y of [-.24,-.127,.106,.227])disk(p,iron,y,.288,.012);
  disk(p,velvet,.14,.286,.07);
  disk(p,iron,.24,.294,.022);
  hoop(p,brass,.291,.006,.31).rotation.x=Math.PI/2;
  for(let i=0;i<22;i++){
    const a=i*Math.PI/11,b=i*.156-2;
    disk(p,brass,.28,.004,.067,.004,6,Math.sin(a)*.291,Math.cos(a)*.291);
    block(p,silver,.329*Math.sin(b),-.231+.022*i,.329*Math.cos(b),.06,.012,.083).rotation.y=b;
    if(i%3===0)disk(p,brass,-.19+.022*i,.003,.085,.003,6,.366*Math.sin(b),.366*Math.cos(b));
    if(i<21) {
      const rail=block(p,brass,.366*Math.sin(b+.078),-.138+.022*i,.366*Math.cos(b+.078),.063,.006,.006);
      rail.rotation.order='YXZ';
      rail.rotation.set(0,b+.078,.364);
    }
  }
  disk(p,brass,-.04,.016,.54,.016,8,.164,.25);
}
function reels(p){
  block(p,iron,0,-.10,0,.55,.31,.26);
  block(p,brass,0,-.24,0,.6,.04,.3);
  for(const side of [-1,1]) {
    const reel=new T.Group();
    reel.position.set(.174*side,.19,.04);
    p.add(reel);
    disk(reel,iron,0,.168,.126).rotation.x=Math.PI/2;
    hoop(reel,brass,.157,.012,0,.075);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      disk(reel,brass,.091*Math.cos(a),.037,.018,.037,14,.091*Math.sin(a),.068).rotation.x=Math.PI/2;
    }
    jewel(reel,blue,.029,0,0,.075);
  }
  disk(p,brass,-.09,.106,.175,.071,24,.115,.2).rotation.x=Math.PI/2;
  ball(p,blue,.076,.115,-.09,.277);
  for(let i=0;i<5;i++)block(p,silver,-.139,-.16+.033*i,.135,.18,.012,.016);
}

export function relic(id, model){
  const p=new T.Group();
  const build={cursed:hourglass,voxora:microphone,break:eclipse,throne:crown,tank,timeline:reels};
  if(build[id])build[id](p);
  let onFrame;
  if(id==='drift'||id==='breakwater'){
    const car=id==='drift';
    const asset=car?prepareCar(model):prepareKite(model);
    asset.model.rotation.y=Math.PI+(car?-.86:.31);
    asset.model.scale.multiplyScalar(car?.36:.335);
    p.add(asset.model);
    onFrame=asset.update;
  }
  const y={drift:.945,tank:1.068,voxora:1.176,timeline:1.082,cursed:1.19}[id]??1.275;
  p.position.y=y;
  return {mesh:p, animate(time,dt) {
    if(id==='break'||id==='throne'||id==='breakwater')p.position.y=y+.024*Math.sin(time*1.62);
    if(id==='break')p.rotation.y=.27*Math.sin(time*.74);
    onFrame?.(time,0,0,id==='breakwater',false,dt);
  }};
}
