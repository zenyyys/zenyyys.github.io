import * as T from './vendor/three.js?v=4';
import {lights,radial,rigKing} from './studio.js?v=4';
import {plinth,relic,banners} from './relics.js';

const V=T.Vector3;
const base='./assets/hall/';
const maps=new Map();
const recipes={
  Slate:['rock_face_03',.9,.45,2.4], Gabbro:['rock_face_03',1.31,.27,2.1],
  Moonstone:['slate_floor_03',.55,.18,2],
  'Wine velvet':['velour_velvet',1.4,.26,1.8],
  'Crimson trim':['velour_velvet',1.8,.18,2.7],
  Gilt:['rusty_metal_02',2.45,.09,1], Electrum:['rusty_metal_02',2.7,.06,1]
};
function texture(name,ready){
  if(!maps.has(name)){
    const tex=new T.TextureLoader().load(base+name+'.webp',ready);
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    if(name==='moon')tex.colorSpace=T.SRGBColorSpace;
    maps.set(name,tex);
  }
  return maps.get(name);
}
function surface(o,ready) {
  const m=o.material;
  const recipe=recipes[m.name];
  if(!m.userData.finished){
    m.userData.finished=true;
    m.envMapIntensity=.105;
    if(m.name==='Wax'){m.emissiveIntensity=.1;m.color.setRGB(.63,.369,.154)}
    if(['Gilt','Electrum'].includes(m.name))m.metalness=.73;
    if(m.name==='Runes')m.emissiveIntensity=1.6;
    if(recipe){
      const [prefix,,strength,boost]=recipe;
      m.normalMap=texture(prefix+'_nor_gl',ready);
      m.normalScale.set(strength,strength);
      if(boost>1){
        m.map=texture(prefix+'_Diffuse',ready);
        m.color.multiplyScalar(boost);
        if(prefix==='velour_velvet')m.color.setRGB(.133,.016,.018);
      }
    }
  }
  if(!recipe||o.geometry.attributes.uv)return;
  const pos=o.geometry.attributes.position,uv=new Float32Array(pos.count*2);
  for(let i=0;i<pos.count;i++){
    uv[2*i]=(pos.getX(i)+.34*pos.getZ(i))*recipe[1];
    uv[2*i+1]=(pos.getY(i)-.57*pos.getZ(i))*recipe[1];
  }
  o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
}

function candles(scene,wicks,glow) {
  const flames=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:new T.Color(4,1.65,.4)}),wicks.length);
  const transform=new T.Object3D();
  const halos=wicks.map(([x,z,y])=>{
    const halo=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,opacity:.61,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
    halo.position.set(x*.01,y*.01+.021,-z*.01);
    halo.scale.set(.225,.285,1);
    scene.add(halo);
    return halo;
  });
  scene.add(flames);
  return t=>{
    halos.forEach((s,i)=>{
      const f=1+.13*Math.cos(t*11.7+i*13)+.14*Math.sin(t*15+i)*Math.sin(t*6.2+i);
      transform.position.copy(s.position);
      transform.scale.set(.007,.023*f,.007);
      transform.rotation.z=.12*Math.sin(t*7+i);
      transform.updateMatrix();
      flames.setMatrixAt(i,transform.matrix);
      s.material.opacity=.66*f;
    });
    flames.instanceMatrix.needsUpdate=true;
  };
}

export async function makePalace(canvas,items,ready) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.85;
  renderer.setClearColor(0x040a18);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.045,30);
  camera.position.set(0,1.19,3);
  const loader=new T.GLTFLoader();
  const draco=new T.DRACOLoader().setDecoderPath({
    js:new URL('./vendor/draco/draco_wasm_wrapper.js',import.meta.url).href,
    wasm:new URL('./vendor/draco/draco_decoder.wasm',import.meta.url).href
  }).setWorkerLimit(2);
  loader.setDRACOLoader(draco);
  const load=id=>loader.loadAsync('./models/'+id+'.glb').then(file=>file.scene);
  const [hall,king,wicks]=await Promise.all([load('hall'),load('king'),fetch(base+'wicks.json').then(r=>r.json())]);
  lights(scene,renderer);
  scene.children.filter(o=>o.isDirectionalLight).forEach((l,i)=>l.intensity=[.34,.4,.7,.76,.08][i]);
  scene.fog=new T.FogExp2(0x0b1c36,.056);
  const glow=radial('#ff932f'),ice=radial('#7acfff');
  const sky=new T.Mesh(new T.PlaneGeometry(14,8),new T.MeshBasicMaterial({map:texture('moon',ready),toneMapped:false,color:0xbad8ff}));
  sky.position.set(1,1.48,-7.88);
  hall.add(sky);
  hall.traverse(o=>{if(o.isMesh && o!==sky)surface(o,ready)});
  scene.add(hall);
  // Complete the open end of the OBS set with a second bank of lancet windows.
  const rear=new T.Group();
  for(const part of hall.children){
    if(['Nave','Standards','Drapes','Votive','Beyond','Dais','Chandeliers'].includes(part.name)||part===sky){
      const copy=part.clone();
      if(part.name==='Dais')copy.position.y-=.014;
      rear.add(copy);
    }
  }
  rear.rotation.y=Math.PI;
  rear.position.z=6;
  scene.add(rear);
  banners(scene);
  const flicker=candles(scene,[...wicks,...wicks.map(([x,z,y,r])=>[-x,-600-z,y,r])],glow);
  const spot=new T.SpotLight(0xcfe3ff,10,8,.93,.68,2);
  spot.position.set(-1.16,2.95,2.19);
  spot.target.position.set(0,.64,0);
  scene.add(spot,spot.target);
  const warm=[];
  for(const side of [-1,1]){
    for(const z of [.58,5.42]){
      const light=new T.PointLight(0xff7629,1.08,2.45);
      light.position.set(side*.84,.64,z);scene.add(light);warm.push(light);
    }
  }
  const lamp=new T.PointLight(0xffdbad,2.8,5.8);
  lamp.position.set(0,2.7,3);scene.add(lamp);
  const shadowMat=new T.MeshBasicMaterial({map:glow,color:0x010207,transparent:true,opacity:1,depthWrite:false});
  const shadow=new T.Mesh(new T.PlaneGeometry(2.4,1.4),shadowMat);
  shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.024,.39);scene.add(shadow);
  const pose=rigKing(king,ice,true);
  king.traverse(o=>{if(o.isMesh)o.material.envMapIntensity=.37});
  scene.add(king);

  const particles=new T.BufferGeometry(),dust=[];
  for(let i=0;i<520;i++)dust.push((Math.random()-.5)*5,Math.random()*3.8,(Math.random()-.5)*8+3);
  particles.setAttribute('position',new T.Float32BufferAttribute(dust,3));
  const motes=new T.Points(particles,new T.PointsMaterial({color:0xe7be96,size:.017,map:glow,transparent:true,opacity:.68,depthWrite:false,blending:T.AdditiveBlending}));
  scene.add(motes);
  const actions=[];
  const zones=[];
  function zone(item,x,y,z,w,h,d){
    const box=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}));
    box.position.set(x,y,z);
    box.rotation.y=-item.yaw;
    box.userData.item=item;
    box.updateMatrixWorld();
    zones.push(box);
    const level={drift:1.26,tank:1.49,timeline:1.565,voxora:1.69,breakwater:1.58};
    item.anchor=new V(x,level[item.id]??y+h/2+.065,z);
  }
  for(const item of items){
    if(item.id==='king'){
      zone(item,0,1.01,.12,1.23,1.94,.76);
      continue;
    }
    const group=new T.Group();
    const radius=[0,2.23,2.07,2.22,2.18,2.18,2.22,2.07,2.23][item.index];
    const x=Math.sin(item.yaw)*radius,z=3-Math.cos(item.yaw)*radius;
    group.position.set(x,0,z);group.rotation.y=-item.yaw;
    scene.add(group);
    const large=['drift','breakwater'].includes(item.id);
    plinth(group,large);
    const contact=new T.Mesh(new T.PlaneGeometry(.84,.72),shadowMat);
    contact.rotation.x=-Math.PI/2;contact.position.y=.824;group.add(contact);
    const aura=new T.Sprite(new T.SpriteMaterial({map:ice,transparent:true,opacity:.4,depthWrite:false,blending:T.AdditiveBlending}));
    aura.position.set(0,1.22,-.29);aura.scale.set(1.7,1.7,1);group.add(aura);
    item.aura=aura;
    zone(item,x,.85,z,large?1.06:.84,1.51,.76);
    function install(model){
      const object=relic(item.id,model);
      group.add(object.mesh);
      actions.push(object.animate);
      ready();
    }
    if(large){
      // Defer the two heavier exhibits. Their plaques are usable during download.
      const placeholder=new T.Mesh(new T.OctahedronGeometry(.16),new T.MeshStandardMaterial({color:0xffbc66,emissive:0x764522}));
      placeholder.position.y=1.2;group.add(placeholder);
      load(item.id==='drift'?'458':'kite').then(model=>{
        install(model);
        group.remove(placeholder);
      }).catch(()=>{ /* The crystal stays clickable if a model cannot be fetched. */ });
    } else install();
  }
  const ray=new T.Raycaster();
  return {
    camera,
    resize(w,h){
      const scale=Math.min(devicePixelRatio,1.6,Math.sqrt(1500000/(w*h)));
      renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
    },
    pick(x,y){
      ray.setFromCamera({x,y},camera);
      return ray.intersectObjects(zones,false)[0]?.object.userData.item;
    },
    draw(t,dt,hover){
      pose(t,.036*Math.sin(t*.65),.02,0,false);
      flicker(t);
      motes.position.y=.12*Math.sin(t*.5);
      motes.position.x=.12*Math.cos(t*.32);
      for(const act of actions)act(t,dt);
      warm.forEach((light,i)=>light.intensity=1.08+.088*Math.sin(t*7.7+i)+.046*Math.sin(t*19+i));
      for(const item of items)if(item.aura)item.aura.material.opacity=item===hover?.74:.29;
      renderer.render(scene,camera);
    }
  };
}
