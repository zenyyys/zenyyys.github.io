import {makePalace} from './palace.js';

const TAU=2*Math.PI;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

export async function createHall(hall,projects,openProject){
  const $=selector=>hall.querySelector(selector);
  const items=[
    ['king','Tron'],['throne','Korona'],['drift','Ferrari 458'],['tank','Zbiornik'],
    ['timeline','Projektor'],['voxora','Mikrofon'],['cursed','Klepsydra'],
    ['breakwater','Dron Kite'],['break','Astrolabium']
  ].map(([id,label],index)=>({
    id,label,index,yaw:TAU*index/9,project:projects.find(p=>p.media[0][0]===id)
  }));
  const view=$('#hall-view'),loading=$('.hall-loading'),foot=$('#hall-foot');
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-label','Widok sali. Strzałki zmieniają kierunek, Enter otwiera projekt.');
  canvas.setAttribute('aria-describedby','hallHelp');
  canvas.tabIndex=0;
  view.append(canvas);
  let world,raf=0,last=0,time=0,yaw=0,pitch=-.065,target=0,tilt=pitch,zoom=1;
  let current,hover,drag,width=0,height=0,flat=false;
  const active=()=>hall.open&&!document.hidden&&!document.querySelector('dialog[open]:not(#sala)');
  function schedule(){
    if(!raf&&world&&active())raf=requestAnimationFrame(draw);
  }
  function resize(){
    width=view.clientWidth;height=view.clientHeight;
    if(!width||!height||!world)return;
    world.resize(width,height);
    schedule();
  }
  function nearest(){
    return items.reduce((best,item)=>Math.abs(wrap(yaw-item.yaw))<Math.abs(wrap(yaw-best.yaw))?item:best);
  }
  function describe(item){
    if(item===current)return;
    current=item;
    $('#hall-caption').textContent=String(item.index+1).padStart(2,'0')+' / 09  ·  '+item.label;
    $('#hall-name').textContent=item.project.name;
    for(const entry of items)entry.dot.setAttribute('aria-pressed',entry===item);
    if(flat)view.style.backgroundImage='url("assets/'+item.id+'.webp")';
  }
  function go(index){
    const item=items[(index+items.length)%items.length];
    target=yaw+wrap(item.yaw-yaw);
    tilt=-.065;
    zoom=1;
    highlight(null);
    if(flat){yaw=target;describe(item)}
    else schedule();
  }
  function step(direction){
    go((Math.round(target*items.length/TAU)+direction)%items.length);
  }
  function show(item){
    if(!active()||!item)return;
    drag=null;
    target=yaw;tilt=pitch;
    highlight(null);
    openProject(item.project);
  }
  function highlight(item){
    if(item===hover)return;
    hover?.pin.classList.remove('lit');
    hover=item;
    item?.pin.classList.add('lit');
    canvas.style.cursor=item?'pointer':'grab';
    schedule();
  }
  function draw(ms){
    raf=0;
    if(!active()||!world||!width||!height)return;
    const dt=Math.max(.001,Math.min(.075,(ms-last)/1000));
    const moving=Math.abs(yaw-target)+Math.abs(tilt-pitch)>.0005;
    if(!moving&&!reduced.matches&&ms-last<32)return schedule();
    last=ms;
    const k=drag||reduced.matches||!moving?1:1-Math.exp(-dt*10);
    yaw+=(target-yaw)*k;
    pitch+=(tilt-pitch)*k;
    if(!reduced.matches)time+=dt;
    const {camera}=world;
    const fov=Math.min(width<height?68:59,360/Math.PI*Math.atan(1.48/camera.aspect))/zoom;
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    camera.rotation.set(pitch,-yaw,0,'YXZ');
    world.draw(time,reduced.matches?0:dt,hover);
    describe(nearest());
    for(const item of items){
      const p=item.anchor.clone().project(camera);
      const x=(p.x+1)*width/2,y=(1-p.y)*height/2;
      const hidden=p.z<0||p.z>1||x<20||x>width-20||y<46||y>height-82;
      item.pin.hidden=hidden;
      if(!hidden){
        item.pin.style.left=x+'px';
        item.pin.style.top=y+'px';
        item.pin.classList.toggle('edge',x<128||x>width-128);
      }
    }
    view.classList.add('ready');
    loading.hidden=true;
    foot.hidden=false;
    if(!reduced.matches||Math.abs(yaw-target)+Math.abs(pitch-tilt)>.0005)schedule();
  }
  for(const item of items){
    const dot=document.createElement('button');
    dot.title=item.project.name;
    dot.setAttribute('aria-label','Spójrz na '+item.project.name);
    dot.onclick=()=>go(item.index);
    $('.hall-map').append(dot);
    const pin=document.createElement('button');
    pin.hidden=true;
    pin.setAttribute('aria-label','Otwórz '+item.project.name);
    pin.setAttribute('aria-haspopup','dialog');
    pin.className='pin';
    const name=document.createElement('span');
    name.textContent=item.project.name;
    pin.append(name);
    pin.onclick=()=>show(item);
    pin.onpointerenter=()=>highlight(item);
    pin.onpointerleave=()=>highlight(null);
    view.append(pin);
    Object.assign(item,{dot,pin});
  }
  $('#hall-prev').onclick=()=>step(-1);
  $('#hall-next').onclick=()=>step(1);
  $('#hall-reset').onclick=()=>go(0);
  $('#hall-open').onclick=()=>show(current);
  hall.onkeydown=e=>{
    if(!active())return;
    if(e.key==='ArrowLeft')step(-1);
    else if(e.key==='ArrowRight')step(1);
    else if(e.key==='Home')go(0);
    else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      tilt=clamp(tilt+(e.key==='ArrowUp'?.12:-.12),-.68,.8);schedule();
    }else if(e.key==='Enter'&&e.target===canvas)show(current);
    else return;
    e.preventDefault();
  };
  const pick=e=>world?.pick(e.clientX/width*2-1,1-e.clientY/height*2);
  canvas.onpointerdown=e=>{
    if(e.button!==0||drag||!world)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false};
    target=yaw;tilt=pitch;
    highlight(null);
    canvas.style.cursor='grabbing';
  };
  canvas.onpointermove=e=>{
    if(!drag){if(e.pointerType==='mouse')highlight(pick(e));return}
    if(e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && Math.hypot(dx,dy)<6)return;
    drag.moved=true;
    const factor=Math.max(.0018,2*Math.tan(world.camera.fov*Math.PI/360)/height);
    target=drag.yaw-dx*factor*(width<height?2.45:1.28);
    tilt=clamp(drag.pitch+dy*factor,-.68,.8);
    schedule();
  };
  canvas.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const click=!drag.moved;
    drag=null;
    canvas.style.cursor='grab';
    if(click)show(pick(e));
    schedule();
  };
  canvas.onlostpointercapture=()=>{drag=null;canvas.style.cursor='grab'};
  canvas.onpointerleave=()=>highlight(null);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    zoom=clamp(zoom*Math.exp(-e.deltaY*.0011),1,2.1);
    schedule();
  },{passive:false});
  canvas.ondblclick=()=>{zoom=1;schedule()};
  function fallback(){
    flat=true;world=null;
    canvas.hidden=true;
    for(const item of items)item.pin.hidden=true;
    $('#hallHelp').textContent='Widok 3D jest niedostępny. Przełączaj projekty strzałkami.';
    view.classList.add('flat');
    current=null;
    describe(items[0]);
    foot.hidden=false;loading.hidden=true;
  }
  canvas.addEventListener('webglcontextlost',fallback);
  if(!canvas.getContext('webgl2',{antialias:true}))fallback();
  else {
    try{world=await makePalace(canvas,items,schedule)}
    catch(error){console.warn('Sala 3D',error);fallback()}
  }
  new ResizeObserver(resize).observe(view);
  document.addEventListener('visibilitychange',schedule);
  for(const panel of document.querySelectorAll('dialog:not(#sala)'))panel.addEventListener('close',schedule);
  reduced.addEventListener('change',schedule);
  hall.addEventListener('close',()=>{drag=null;highlight(null)});
  return {resume:resize};
}
