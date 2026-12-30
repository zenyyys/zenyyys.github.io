import * as T from './vendor/three.js?v=4';
export {lights, radial, rigKing, prepareCar, prepareKite};

const $ = selector => document.querySelector(selector);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (x, y, amount) => x + (y - x) * amount;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function lights(scene, renderer) {
  // Long softboxes reflected in the armour and car paint.
  const room = new T.Scene();
  room.background = new T.Color(.045,.07,.115);
  function panel(x,y,z,w,h,color,power) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w,h), new T.MeshBasicMaterial({
      color:new T.Color(color).multiplyScalar(power), side:T.DoubleSide
    }));
    mesh.position.set(x,y,z);
    mesh.lookAt(0,0,0);
    room.add(mesh);
  }
  panel(-3,2,2,1.6,6,0xc0e0ff,3.8);
  panel(2,1.3,2,.54,5,0xf5f9ff,5.1);
  panel(2,1,-2,.9,6,0x66b2ff,6.6);
  panel(-1,1,-3,3,1.5,0x568bff,4.6);
  panel(0,4,.2,3.9,1,0xc6deff,3.6);
  panel(.2,-2,2,3,.23,0xa0ccff,1.3);
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(room,.015,.1,10,{size:128}).texture;
  pm.dispose();
  room.children.forEach(m => {m.geometry.dispose(); m.material.dispose()});
  function light(x,y,z,color,intensity) {
    const l = new T.DirectionalLight(color,intensity);
    l.position.set(x,y,z);
    scene.add(l);
  }
  light(3,5,4,0xe9f3ff,1.6);
  light(-3,1.5,2,0x8dbdff,1.3);
  light(2,1,-3,0x93d6ff,3.1);
  light(-3,2,-3,0x7caaff,3.8);
  light(0,-1,1,0x3887ff,.27);
}

function radial(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,color);
  g.addColorStop(.26,color+'80');
  g.addColorStop(1,color+'00');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,128,128);
  return new T.CanvasTexture(c);
}

function rigKing(model, glow, seated=false) {
  const bones = {}, eyes = [], pupils = [];
  model.updateMatrixWorld(true);
  model.traverse(o => {
    if(o.isBone) {
      const world = o.getWorldQuaternion(new T.Quaternion());
      bones[o.name] = {o,base:o.quaternion.clone(),world,inv:world.clone().invert()};
    }
    if (!o.isMesh) return;
    o.frustumCulled = false;
    if (o.material.name === 'Frostfire') {
      o.material.emissive.setRGB(.002,.25,.95);
      o.material.emissiveIntensity = 1.6;
      o.material.color.setRGB(.002,.08,.28);
    }
    if (o.morphTargetDictionary?.Close !== undefined) eyes.push(o);
  });
  const q = new T.Quaternion(), e = new T.Euler();
  function pose(bone,x,y,z) {
    const {o,base,world,inv} = bones[bone];
    q.setFromEuler(e.set(x,y,z,'YXZ'));
    o.quaternion.copy(base).multiply(inv).multiply(q).multiply(world);
  }
  for(const [x,y,z,size] of [[.061,1.725,.193,.18],[-.061,1.725,.193,.18],[0,1.858,.26,.106]]) {
    const spark = new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    spark.scale.set(size,size*.77,1);
    spark.position.copy(bones.head.o.worldToLocal(new T.Vector3(x,y,z)));
    bones.head.o.add(spark);
    pupils.push(spark);
  }
  const arms = [['left',1],['right',-1]];
  for(const [side,d] of arms) {
    if (seated) {
      const rotate = (axis,angle)=>new T.Quaternion().setFromAxisAngle(new T.Vector3(...axis),angle);
      const X=r=>rotate([1,0,0],r),Y=r=>rotate([0,1,0],r),Z=r=>rotate([0,0,1],r);
      const put=(name,rotation)=>{
        const {o,base,inv,world}=bones[side+name];
        o.quaternion.copy(base).multiply(inv).multiply(rotation).multiply(world);
      };
      const thigh=Y(d*.213).multiply(X(-1.42));
      put('UpperLeg',thigh);
      put('LowerLeg',thigh.clone().invert().multiply(Y(d*.12)));
      put('Foot',Y(.08*d));
      const arm=Z(-1.113*d).multiply(Y(-.235*d));
      put('UpperArm',arm);
      put('LowerArm',arm.clone().invert().multiply(Z(-.48*d)).multiply(Y(-1.55*d)));
      put('Hand',Z(-.16*d));
      continue;
    }
    pose(side+'UpperArm',0,0,-1.30*d);
    pose(side+'LowerArm',-.06,-.29*d,-.08*d);
  }
  return (time,look,pitch,spread,wire) => {
    const breath = Math.sin(time*1.95);
    const blink = Math.pow(Math.max(0,Math.cos(time*1.42+.36*Math.sin(time*.75)+2)),330);
    for(const eye of eyes) eye.morphTargetInfluences[eye.morphTargetDictionary.Close] = blink;
    pupils.forEach((s,i) => {s.visible = !wire;s.material.opacity = i===2 ? .5 : (1-blink)*(.68+.08*breath)});
    model.position.y = seated ? -.38+.003*breath : .005*breath;
    pose('chest',-.013*breath,look*.13,.012*Math.cos(time*1.09));
    pose('head',.019+.026*Math.sin(time*1.39)+pitch,look+.065*Math.sin(time*.84),.028*Math.cos(time*.98));
    for (const [side,d] of arms) {
      pose(side+'Wing',.015,d*(.045+.08*Math.sin(1.4*time)+.18*spread),d*(.072+.039*Math.sin(1.34*time)+.255*spread));
      pose(side+'Fan',0,d*(.12*Math.cos(1.4*time)+.38*spread),d*(-.136-.05*Math.cos(1.34*time)-.41*spread));
    }
  };
}

function prepareCar(model) {
  const paint = new T.MeshPhysicalMaterial({color:0xb6090e,metalness:.53,roughness:.24,clearcoat:1,clearcoatRoughness:.08});
  const glass = new T.MeshPhysicalMaterial({color:0x0a1422,roughness:.11,metalness:.55,transparent:true,opacity:.86,side:T.DoubleSide});
  model.traverse(o => {
    if (!o.isMesh) return;
    const name=o.material.name;
    if (name==='Body_Color') o.material=paint;
    else if(name==='Glass_Gray') o.material=glass;
    else if(name==='Tires') {o.material.color.set(0x10121a);o.material.metalness=.02}
    else if(name==='metal_gray') {o.material.color.set(0x586579);o.material.metalness=.94;o.material.roughness=.29}
    else if(['Carbon_Fiber','Carpet','Leather','Interior_light','Interior_dark','plastic_gray'].includes(name)) o.material.color.set(0x151820);
    else if(name==='Projector_Glass') o.material.emissive.set(0x8acbff);
    else if(name==='Taillight_Glass') o.material.emissive.set(0xa60200);
    else if(name==='metal_chrome') {o.material.metalness=.94;o.material.roughness=.21}
  });
  const box = new T.Box3().setFromObject(model);
  const center = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
  model.position.sub(center);
  const pivot = new T.Group();
  pivot.add(model);
  pivot.scale.setScalar(2.6/Math.max(size.x,size.z));
  const shadow = new T.Mesh(new T.PlaneGeometry(4.4,6.4),new T.MeshBasicMaterial({
    map:radial('#000000'),transparent:true,opacity:.93,depthWrite:false
  }));
  shadow.rotation.x=-Math.PI/2;
  shadow.position.y=-size.y/2;
  pivot.add(shadow);
  return {model:pivot, update:(_t,_x,_y,variant,wire) => {
    paint.color.set(variant ? 0x8ba9d5 : 0xb6090e);
    shadow.visible=!wire;
  }};
}

function prepareKite(model) {
  const rotors=[];
  model.traverse(o=>{
    if(o.name.startsWith('Rotor')) rotors.push(o);
    if(!o.isMesh) return;
    o.material.vertexColors=false;
    if(o.material.name==='Coast_optic') o.material.emissive.set(0x10b6ff);
  });
  const box=new T.Box3().setFromObject(model);
  const size=box.getSize(new T.Vector3());
  model.position.sub(box.getCenter(new T.Vector3()));
  const pivot=new T.Group();
  pivot.add(model);
  pivot.scale.setScalar(2.6/Math.max(size.x,size.z));
  let speed=0,phase=0;
  return {model:pivot, update:(_t,_x,_y,on,_wire,dt)=>{
    speed=mix(speed,on?19:0,1-Math.exp(-dt*5));
    phase+=dt*speed;
    rotors.forEach((rotor,i)=>rotor.rotation.y=phase*(i===0||i===3?1:-1));
    pivot.position.y=speed*.003*Math.sin(phase*.1);
  }};
}

export function createStudio(canvas, context) {
  const studio=$('#studio'), mount=$('#mount'), viewport=$('#viewport'), notice=$('.notice');
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.09;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26,1,.05,30);
  const glow = radial('#58bdff');
  lights(scene, renderer);
  const vertices=[];
  for(let i=0;i<165;i++) vertices.push((Math.random()-.5)*5,(Math.random()-.5)*3,(Math.random()-.5)*2.8);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  const dust = new T.Points(geometry,new T.PointsMaterial({map:glow,size:.028,transparent:true,opacity:.88,depthWrite:false,blending:T.AdditiveBlending}));
  scene.add(dust);
  const draco=new T.DRACOLoader().setDecoderPath({
    js:new URL('./vendor/draco/draco_wasm_wrapper.js',import.meta.url).href,
    wasm:new URL('./vendor/draco/draco_decoder.wasm',import.meta.url).href
  }).setWorkerLimit(2);
  const loader = new T.GLTFLoader().setDRACOLoader(draco);
  const cache = new Map();
  function load(id) {
    if (!cache.has(id)) cache.set(id, loader.loadAsync('./models/'+id+'.glb').then(({scene:model})=>{
      const asset = id==='king' ? {model,update:rigKing(model,glow)} : id==='kite' ? prepareKite(model) : prepareCar(model);
      const materials = new Set();
      asset.model.traverse(o=>{if(o.isMesh && o.material.isMeshStandardMaterial) materials.add(o.material)});
      asset.materials=materials;
      return asset;
    }));
    return cache.get(id);
  }

  let selected='king', current, generation=0, heroInView=true, last=0, time=0, raf=0;
  let target=0, angle=0, look=0, pitch=0, cursorX=0, cursorY=0, drag, elevation=0, tilt=0;
  let spin=false, frame=false, variant=false, wire=false, zoom=0, spread=0;
  const inStudio=()=>studio.open;
  const visible=()=>!document.hidden && !document.body.classList.contains('no-webgl') &&
    (inStudio() || (heroInView && $('.throne').classList.contains('current') && !$('dialog[open]')));
  function schedule() {
    if(!raf && current && visible()) raf=requestAnimationFrame(draw);
  }
  function resize() {
    const box=inStudio()?viewport:mount;
    const w=box.clientWidth,h=box.clientHeight;
    if (!w || !h) return;
    const scale=Math.min(devicePixelRatio,1.75,Math.sqrt((inStudio()?1750000:950000)/(w*h)));
    renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    schedule();
  }
  new ResizeObserver(resize).observe(mount);
  new ResizeObserver(resize).observe(viewport);
  new IntersectionObserver(([entry])=>{heroInView=entry.isIntersecting;schedule()}).observe(mount);
  document.addEventListener('visibilitychange',schedule);
  addEventListener('scenechange',schedule);
  reduced.addEventListener('change',schedule);
  $('dialog').addEventListener('close',schedule);
  addEventListener('pointermove',e=>{
    if(inStudio() || reduced.matches || e.pointerType!=='mouse' || !heroInView) return;
    cursorX=clamp((e.clientX/innerWidth-.72)*.75,-.4,.33);
    cursorY=clamp((e.clientY/$('#start').clientHeight-.39)*.58,-.16,.22);
  });

  function draw(ms) {
    raf=0;
    if(!current || !visible()) return;
    const full=inStudio(), king=selected==='king', still=reduced.matches;
    if(!still && ms-last < (full?15:31)) return schedule();
    const dt=Math.min(.07,(ms-last)/1000);
    last=ms;
    if(!still) time+=dt;
    const k=still?1:1-Math.exp(-dt*10);
    if(spin) target+=dt*.58;
    look=mix(look, full||still ? 0 : cursorX,k);
    pitch=mix(pitch, full||still ? 0 : cursorY,k);
    angle=mix(angle,target,k);
    tilt=mix(tilt,elevation,k);
    zoom=mix(zoom,Number(frame),k);
    spread=mix(spread,Number(variant),k);
    const model=current.model;
    model.rotation.y=angle+(full ? 0 : look*.32+.03*Math.sin(time*.8));
    current.update(time,look,pitch,king?spread:variant,wire,dt);
    const aspect=camera.aspect;
    let height, mid;
    if(king) {
      height=full ? Math.max(1.32+zoom*1.44,(1.93+zoom*.69)/aspect) : Math.max(1.26,1.78/aspect);
      mid=full ? 1.57-zoom*.59 : 1.54;
    } else {
      height=Math.max(1.85,3.2/aspect)*(1-.32*zoom);
      mid=0;
    }
    const distance=height/(2*Math.tan(13*Math.PI/180));
    camera.position.set(0,mid+Math.sin(tilt)*distance,Math.cos(tilt)*distance);
    camera.lookAt(0,mid,0);
    dust.position.y=mid+.13*Math.sin(time*.25);
    dust.rotation.set(0,.045*time+look*.45,.09*Math.sin(time*.23));
    dust.visible=!wire;
    renderer.render(scene,camera);
    if(!full) mount.classList.add('rendered');
    if(!still || spin || (selected==='kite' && variant)) schedule();
  }

  function controls() {
    for(const [key,value] of Object.entries({rotate:spin,frame,variant,wire})) $('#'+key).setAttribute('aria-pressed',value);
    current?.materials.forEach(mat=>{mat.wireframe=wire});
    schedule();
  }
  function reset(){
    drag=null;
    spin=frame=variant=wire=false;
    target=angle=selected==='458' ? Math.PI-.81 : selected==='kite'?Math.PI+.36:(inStudio()?0:-.19);
    tilt=elevation=selected==='458' ? .18 : selected==='kite'?.31:.03;
    zoom=spread=0;
    controls();
  }
  async function select(id){
    const token=++generation;
    selected=id;
    if(current) scene.remove(current.model);
    current=null;
    notice.hidden=false;
    notice.textContent='Ładowanie modelu…';
    $('#author').hidden=id!=='458';
    $('#frame').textContent=id==='king'?'Cała postać':'Zbliżenie';
    $('#variant').textContent=id==='king'?'Skrzydła':id==='kite'?'Wirniki':'Srebrny lakier';
    for(const b of studio.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed',b.dataset.pick===id);
    $('.tools').hidden=true;
    try {
      const asset=await load(id);
      if(token!==generation) return;
      current=asset;
      scene.add(asset.model);
      canvas.setAttribute('aria-label',(id==='king'?'Raven King':id==='kite'?'Kite':'After Rain')+' — obracaj strzałkami');
      notice.hidden=true;
      $('.tools').hidden=false;
      reset();
      resize();
    } catch (error) {
      cache.delete(id);
      if(token!==generation) return;
      console.warn('Model 3D',error);
      notice.textContent='Nie udało się wczytać modelu. Wybierz model ponownie.';
      mount.classList.remove('rendered');
    }
  }
  function show(id) {
    viewport.append(canvas);
    canvas.tabIndex=0;
    select(id);
  }
  function leave() {
    canvas.removeAttribute('tabindex');
    mount.append(canvas);
    select('king');
  }
  for(const b of studio.querySelectorAll('[data-pick]')) b.onclick=()=>select(b.dataset.pick);
  $('#rotate').onclick=()=>{spin=!spin;controls()};
  $('#frame').onclick=()=>{frame=!frame;controls()};
  $('#variant').onclick=()=>{variant=!variant;controls()};
  $('#wire').onclick=()=>{wire=!wire;controls()};
  $('#reset').onclick=reset;
  canvas.onpointerdown=e=>{
    if(!inStudio())return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY};
    spin=false;
    controls();
  };
  function turn(dx,dy){
    target+=dx;
    elevation=clamp(elevation+dy,selected==='king'?-.35:.01,.65);
    spin=false;
    controls();
  }
  canvas.onpointermove=e=>{
    if(!drag)return;
    turn((e.clientX-drag.x)*.011,(e.clientY-drag.y)*.005);
    drag={x:e.clientX,y:e.clientY};
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onkeydown=e=>{
    const arrows={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,.09],ArrowDown:[0,-.09]};
    if(arrows[e.key]){e.preventDefault();turn(...arrows[e.key])}
  };
  leave();
  return {show,leave};
}
