import * as T from './assets/three.module.js';
import {photoMode} from './fallback.js?v=7';
import {initMenu} from './menu.js';
import {GLTFLoader} from './assets/loaders/GLTFLoader.js';
const $=id=>document.getElementById(id), stage=$('stage'), view=$('viewer');
const dishes={
entrada:{name:'Camarones sobre crema de palta',desc:'Lechuga fresca, cilantro y una rodaja de limón.',kind:'Entrada',photo:'entrada.jpg'},
fondo:{name:'Lomo liso al vino tinto',desc:'Carne rosada, reducción de vino, papas doradas y tomillo.',kind:'Fondo',photo:'fondo.jpg'},
postre:{name:'Leche asada chilena',desc:'Caramelo, frutillas, menta y coral crujiente de frutilla.',kind:'Postre',photo:'postre.jpg'},
zapallo:{name:'Carpaccio de zapallo italiano',desc:'Láminas finas, aceite de oliva, limón y hierbas.',kind:'Acompañamiento',photo:'zapallo.jpg'},
esparragos:{name:'Espárragos a la parrilla',desc:'Espárragos verdes dorados y sal de mar.',kind:'Acompañamiento',photo:'esparragos.jpg'},
tomates:{name:'Tomates cherry con queso fresco',desc:'Tomates rojos y amarillos, albahaca y balsámico.',kind:'Acompañamiento',photo:'tomates.jpg'},
hongos:{name:'Champiñones al ajillo',desc:'Champiñones dorados con ajo, mantequilla y perejil.',kind:'Acompañamiento',photo:'hongos.webp',illustrative:true}};
let seed=9273;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},range=(a,b)=>a+(b-a)*rand(), pick=a=>a[Math.floor(rand()*a.length)];
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){photoMode(dishes);}
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.transmissionResolutionScale=.65;renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=T.SRGBColorSpace;stage.appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x332523);scene.fog=new T.FogExp2(0x30201a,.009);
const camera=new T.PerspectiveCamera(49,1,.035,65);let target=new T.Vector3(0,1.38,.02),goalTarget=target.clone(),theta=.39,phi=.94,radius=11,goalTheta=theta,goalPhi=phi,goalRadius=radius;
function canvasTexture(draw,size=256){let c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex}
function grain(base,streak=false){return canvasTexture((c,s)=>{c.fillStyle=base;c.fillRect(0,0,s,s);for(let i=0;i<8500;i++){const light=rand()>.48;c.fillStyle=light?'rgba(255,228,185,'+range(.015,.12)+')':'rgba(20,8,6,'+range(.025,.28)+')';c.fillRect(rand()*s,rand()*s,streak?range(10,94):range(.5,4),streak?range(.3,1.6):range(.5,4))}if(streak)for(let i=0;i<60;i++){c.strokeStyle='rgba(38,16,8,.13)';c.beginPath();let y=rand()*s;c.moveTo(0,y);c.bezierCurveTo(s*.3,y+range(-8,8),s*.7,y+range(-8,8),s,y);c.stroke()}},256)}
const woodTex=grain('#70462f',true), clothTex=canvasTexture((c,s)=>{c.fillStyle='#dbacae';c.fillRect(0,0,s,s);for(let i=0;i<s;i+=2){c.fillStyle='rgba(255,255,255,.11)';c.fillRect(i,0,1,s);c.fillStyle='rgba(83,23,36,.12)';c.fillRect(0,i,s,1)}},128);
const noise=canvasTexture((c,s)=>{c.fillStyle='#929292';c.fillRect(0,0,s,s);for(let i=0;i<10000;i++){let b=Math.floor(range(65,200));c.fillStyle='rgb('+b+','+b+','+b+')';c.fillRect(rand()*s,rand()*s,range(1,4),range(1,4))}},128);noise.colorSpace=T.NoColorSpace;
const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.62,...opts});
const loadImage=src=>new Promise(ok=>{const i=new Image(),t=setTimeout(()=>ok(null),8000);i.onload=()=>{clearTimeout(t);ok(i)};i.onerror=()=>{clearTimeout(t);ok(null)};i.src=src});
const foodLoad=new GLTFLoader().loadAsync('assets/alimentos.glb').catch(e=>{console.warn('Modelos de detalle no disponibles:',e);return null});
const texLoads=[loadImage('assets/materiales.webp'),loadImage('assets/comedor.webp'),loadImage('assets/guarniciones.webp')];
const atlas=await texLoads[0];
function tile(i){if(!atlas)return null;return canvasTexture((ctx,sz)=>{let w=atlas.width/4,h=atlas.height/3,x=(i%4)*w,y=Math.floor(i/4)*h;ctx.drawImage(atlas,x+4,y+4,w-8,h-8,0,0,sz,sz)},384)}
const tiles=Array.from({length:12},(_,i)=>tile(i));
function textured(m,i,color=0xffffff,bump=.025){if(!tiles[i])return;m.map=tiles[i];m.color.setHex(color);m.bumpMap=noise;m.bumpScale=bump;m.needsUpdate=true}

const wood=mat(0xa78367,{map:woodTex,bumpMap:noise,bumpScale:.024,roughness:.37}), darkWood=mat(0x3c2118,{map:woodTex,roughness:.42}),gold=mat(0xd9a94f,{metalness:.86,roughness:.23}),bronze=mat(0xa9702b,{metalness:.8,roughness:.36}),cream=mat(0xfff8e9,{roughness:.23}),plateWhite=mat(0xf6ede1,{roughness:.24,bumpMap:noise,bumpScale:.006}), runner=mat(0xffffff,{map:clothTex,bumpMap:noise,bumpScale:.015,roughness:.94}),velvet=mat(0x651e36,{bumpMap:noise,bumpScale:.03,roughness:.95}),greenCloth=mat(0x173f31,{roughness:.93,bumpMap:noise,bumpScale:.025}),leafMats=[0x193b26,0x294f31,0x3b6131,0x4a7837,0x648b40].map(c=>mat(c,{roughness:.7})),berry=mat(0x9c1926,{roughness:.27}),bulb=new T.MeshBasicMaterial({color:0xffd58d}),burgundy=mat(0x7a142c,{metalness:.53,roughness:.21});
textured(wood,0,0xbca18b,.014);textured(darkWood,0,0x836c55,.015);textured(runner,1,0xffffff,.011);textured(velvet,2,0xdab7c8,.020);
if(tiles[0]){wood.map.repeat.set(.65,.7);darkWood.map=wood.map.clone();darkWood.map.repeat.set(1.4,1.4)}
const ceramicTex=canvasTexture((c,n)=>{c.fillStyle='#f6efde';c.fillRect(0,0,n,n);for(let i=0;i<850;i++){c.fillStyle=rand()>.91?'rgba(100,63,35,.24)':'rgba(147,118,88,.08)';c.beginPath();c.ellipse(rand()*n,rand()*n,range(.2,1.1),range(.15,.7),rand()*7,0,6.28);c.fill()}},256);
plateWhite.map=ceramicTex;plateWhite.color.setHex(0xffffff);
const napkinWeave=canvasTexture((c,n)=>{c.fillStyle='#234b37';c.fillRect(0,0,n,n);for(let j=0;j<n;j+=2){c.fillStyle='rgba(190,198,166,.13)';c.fillRect(j,0,1,n);c.fillStyle='rgba(8,25,19,.23)';c.fillRect(0,j,n,1)}},128);greenCloth.map=napkinWeave;greenCloth.color.setHex(0xd2ddca);greenCloth.roughness=.9;greenCloth.bumpScale=.015;
const glass=new T.MeshPhysicalMaterial({color:0xffffff,metalness:.02,roughness:.045,ior:1.46,transmission:.64,thickness:.022,clearcoat:1,clearcoatRoughness:.04,transparent:true,opacity:1,side:T.DoubleSide,depthWrite:false}),wine=mat(0x480916,{roughness:.095,metalness:.28}),water=mat(0xb6d6db,{roughness:.13,transparent:true,opacity:.27,depthWrite:false});
const G=new T.Group();scene.add(G);
const beadGeo=new T.SphereGeometry(1,7,5),smallCylGeo=new T.CylinderGeometry(1,1,1,10),boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,14,10),cylGeo=new T.CylinderGeometry(1,1,1,32),coneGeo=new T.ConeGeometry(1,1,9),torusGeo=new T.TorusGeometry(1,.045,8,48);
function mesh(parent,geo,m,x=0,y=0,z=0,sx=1,sy=1,sz=1){let v=new T.Mesh(geo,m);v.position.set(x,y,z);v.scale.set(sx,sy,sz);v.castShadow=true;v.receiveShadow=true;parent.add(v);return v}
function box(p,m,x,y,z,a,b,c){return mesh(p,boxGeo,m,x,y,z,a,b,c)}
function ball(p,m,x,y,z,a,b=a,c=a){return mesh(p,sphereGeo,m,x,y,z,a,b,c)}
function cyl(p,m,x,y,z,r,h,rz=r){return mesh(p,cylGeo,m,x,y,z,r,h,rz)}
function ring(p,m,x,y,z,r,scaleY=1){let q=mesh(p,torusGeo,m,x,y,z,r,r,r*scaleY);q.rotation.x=-Math.PI/2;return q}
function group(p,x=0,y=0,z=0,rot=0){let q=new T.Group();q.position.set(x,y,z);q.rotation.y=rot;p.add(q);return q}
function lathe(p,m,points,x,y,z,s=1){const geo=new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),48);return mesh(p,geo,m,x,y,z,s,s,s)}
function stick(p,m,a,b,r){const v=new T.Vector3(...a),w=new T.Vector3(...b),d=w.clone().sub(v);let q=mesh(p,smallCylGeo,m,...v.add(w).multiplyScalar(.5).toArray(),r,d.length(),r);q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return q}
function rounded(p,m,x,y,z,a,b,c,rad=.08){let sh=new T.Shape();let w=a/2,h=c/2,r=Math.min(rad,w,h);sh.moveTo(-w+r,-h);sh.lineTo(w-r,-h);sh.quadraticCurveTo(w,-h,w,-h+r);sh.lineTo(w,h-r);sh.quadraticCurveTo(w,h,w-r,h);sh.lineTo(-w+r,h);sh.quadraticCurveTo(-w,h,-w,h-r);sh.lineTo(-w,-h+r);sh.quadraticCurveTo(-w,-h,-w+r,-h);let geo=new T.ExtrudeGeometry(sh,{depth:Math.max(.001,b-2*r),bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:3,steps:1,curveSegments:6});geo.rotateX(-Math.PI/2);geo.computeBoundingBox();geo.translate(0,-(geo.boundingBox.max.y+geo.boundingBox.min.y)/2,0);return mesh(p,geo,m,x,y,z)}
function batch(p){p.updateMatrixWorld(true);const groups=new Map(), inv=p.matrixWorld.clone().invert();p.traverse(o=>{if(!o.isMesh||o.material.transparent)return;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(inv.clone().multiply(o.matrixWorld));let a=groups.get(o.material);if(!a)groups.set(o.material,a=[]);a.push(g);}); // leave transparent meshes; remove opaque originals
const originals=[];p.traverse(o=>{if(o.isMesh&&!o.material.transparent)originals.push(o)});originals.forEach(o=>o.removeFromParent());
for(const [m,gs] of groups){const attrs={position:[],normal:[],uv:[]};for(const g of gs){for(const k of Object.keys(attrs)){let at=g.getAttribute(k);if(at)attrs[k].push(at.array);else attrs[k].push(new Float32Array(g.getAttribute('position').count*(k==='uv'?2:3)))}g.dispose()}let geo=new T.BufferGeometry();for(const[k,arr]of Object.entries(attrs)){let buf=new Float32Array(arr.reduce((n,a)=>n+a.length,0)),offset=0;for(const a of arr){buf.set(a,offset);offset+=a.length}geo.setAttribute(k,new T.BufferAttribute(buf,k==='uv'?2:3))}mesh(p,geo,m);}
}
const light=new T.HemisphereLight(0xffe3cc,0x5a3935,1.30);scene.add(light);const key=new T.DirectionalLight(0xffe4ca,2.2);key.position.set(2.8,7,4);key.castShadow=true;key.shadow.mapSize.set(1536,1536);key.shadow.camera.left=-5;key.shadow.camera.right=5;key.shadow.camera.top=5;key.shadow.camera.bottom=-5;key.shadow.bias=-.0005;key.shadow.normalBias=.015;key.shadow.radius=3;scene.add(key);const fill=new T.DirectionalLight(0xc7d8ef,.65);fill.position.set(-5,5,-3);scene.add(fill);
const es=new T.Scene();es.background=new T.Color(0x866a58);function panel(x,y,z,w,h,color,int){let q=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(int),side:T.DoubleSide}));q.position.set(x,y,z);q.lookAt(0,0,0);es.add(q)}panel(2,4,3,3,3,0xffd8a0,4);panel(-4,3,-1,2,3,0xc6e1ff,2);panel(0,1,-4,3,2,0xffa65d,2);let pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,.08).texture;scene.environmentIntensity=.92;pm.dispose();
const glowTex=canvasTexture((c,s)=>{let g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,240,177,1)');g.addColorStop(.12,'rgba(255,183,78,.50)');g.addColorStop(.45,'rgba(255,132,32,.10)');g.addColorStop(1,'rgba(255,100,0,0)');c.fillStyle=g;c.fillRect(0,0,s,s)},64);
const glows=[];function glow(p,x,y,z,s=.22){let sp=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));sp.position.set(x,y,z);sp.scale.set(s,s,s);p.add(sp);glows.push(sp);return sp}
const interior=await texLoads[1];
const room=group(scene),floor=mat(0x71513d,{map:woodTex,roughness:.57}),wall=mat(0x55413b,{roughness:1}),wallPanel=mat(0x382b29,{roughness:.7}),rug=mat(0x733b40,{roughness:1,bumpMap:noise,bumpScale:.03});box(room,floor,0,-.11,0,18,.2,18);box(room,rug,0,.015,.25,6.5,.025,8.2);box(room,mat(0x9c6b52),0,.031,.25,7.05,.012,9.2);box(room,rug,0,.041,.25,6.89,.012,9.04);
if(tiles[0]){floor.map=tiles[0].clone();floor.map.repeat.set(7,7);floor.color.setHex(0xb3a28a);floor.roughness=.49;floor.needsUpdate=true}
const black=mat(0x130c0b),snowGeo=new T.BufferGeometry();snowGeo.setAttribute('position',new T.Float32BufferAttribute([],3));let fireLight=new T.PointLight(0xff7e28,0,8,2);const needles=[0x173c27,0x20452c,0x2d5130,0x365a32].map(c=>mat(c,{roughness:.9}));function sprig(p,x,y,z,len,rot,m){const q=group(p,x,y,z,rot);stick(q,darkWood,[0,0,0],[0,0,len],.009);for(let i=0;i<5;i++){let t=i/5, rr=.10*(1-t)+.025;for(let side of [-1,1]){let n=mesh(q,coneGeo,m,side*rr*.55,.014,t*len, .012,rr*1.65,.018);n.rotation.z=side*-1.05;n.rotation.x=.5;}}return q}

if(!interior){box(room,wall,0,2.8,-5.5,14,5.6,.22);box(room,wall,-6.6,2.8,0,.22,5.6,11);box(room,wallPanel,0,.72,-5.34,14,1.45,.12);box(room,wood,0,1.48,-5.23,14,.09,.16);for(let i=-6;i<7;i++)box(room,wood,i,.71,-5.23,.045,1.25,.04);box(room,wallPanel,-6.44,.72,0,.12,1.45,11);
const fire=group(room,-3.3,0,-5.05),stone=mat(0xa59581,{roughness:.9,bumpMap:noise,bumpScale:.055}),ember=new T.MeshBasicMaterial({color:0xff4e08});box(fire,stone,0,.98,.03,2.5,1.96,.48);box(fire,black,0,.72,.31,1.65,1.42,.05);box(fire,stone,0,2.05,.20,2.75,.15,.63);box(fire,stone,0,.12,.50,2.78,.17,.72);for(let i=0;i<7;i++){let q=cyl(fire,darkWood,range(-.62,.62),.21+range(0,.14),.39,.085,range(.4,.8));q.rotation.z=Math.PI/2+range(-.4,.4);q.rotation.x=range(-.3,.3)}for(let i=0;i<19;i++){let q=ball(fire,new T.MeshBasicMaterial({color:pick([0xff5509,0xffa62e,0xffdf83])}),range(-.62,.62),range(.34,.85),.45,range(.04,.14),range(.14,.4),.044);q.rotation.z=range(-.45,.45)}glow(fire,0,.72,.6,2);fireLight=new T.PointLight(0xff7e28,17,8,2);fireLight.position.set(-3.3,1,-4.2);scene.add(fireLight);
const win=group(room,3.4,2.8,-5.28),night=mat(0x294151,{emissive:0x122536,emissiveIntensity:.7});box(win,darkWood,0,0,0,3.2,3.05,.16);box(win,night,0,0,.1,2.95,2.8,.04);for(let i=-1;i<=1;i++)box(win,darkWood,i*1.47,0,.16,.075,2.9,.13);for(let j=-1;j<=1;j++)box(win,darkWood,0,j*1.39,.16,3,.075,.13);box(win,wood,0,-1.52,.25,3.43,.13,.32);const snowPos=[];for(let i=0;i<130;i++)snowPos.push(range(-1.43,1.43),range(-1.34,1.34),.15+rand()*.015);snowGeo.setAttribute('position',new T.Float32BufferAttribute(snowPos,3));const snow=new T.Points(snowGeo,new T.PointsMaterial({color:0xe7f5ff,size:.031,transparent:true,opacity:.8}));win.add(snow);const curtain=mat(0x782d3c,{roughness:.92,bumpMap:noise,bumpScale:.02});for(let side of [-1,1])for(let i=0;i<8;i++)ball(win,curtain,side*(1.62+i*.066),.03,.19,.102,1.68,.10);
const tree=group(room,0.2,0,-4.65);cyl(tree,darkWood,0,.43,0,.13,.85);for(let tier=0;tier<12;tier++){let h=.58+tier*.25,rad=1.20*(1-tier/13),n=14-tier/2;for(let j=0;j<n;j++){let a=j/n*Math.PI*2+range(-.15,.15),g=group(tree,0,h,0,a);let b=mesh(g,coneGeo,pick(needles),0,-.045,rad*.47,rad*.25,rad*1.3,rad*.24);b.rotation.x=Math.PI/2.12;for(let k=0;k<2;k++)sprig(g,range(-.17,.17)*rad,range(-.06,.09),rad*(.2+k*.18),rad*.36,range(-.6,.6),pick(needles));if(j%2===0){let r=rad*.95;ball(tree,pick([burgundy,gold,berry]),Math.sin(a)*r,h-.02,Math.cos(a)*r,range(.062,.10));ball(tree,bulb,Math.sin(a+.10)*r,h+.08,Math.cos(a+.1)*r,.027);glow(tree,Math.sin(a+.1)*r,h+.08,Math.cos(a+.1)*r,.20)}}}
const star=new T.Shape();for(let i=0;i<10;i++){let a=Math.PI/2+i*Math.PI/5,r=i%2?.115:.25;let x=Math.cos(a)*r,y=Math.sin(a)*r;i?star.lineTo(x,y):star.moveTo(x,y)}star.closePath();mesh(tree,new T.ExtrudeGeometry(star,{depth:.05,bevelEnabled:true,bevelSize:.018,bevelThickness:.018}),gold,0,3.66,0);glow(tree,0,3.66,0,.6);batch(room);

}
if(interior){
 const pano=new T.Texture(interior);pano.colorSpace=T.SRGBColorSpace;pano.mapping=T.EquirectangularReflectionMapping;pano.needsUpdate=true;
 scene.background=pano;scene.backgroundBlurriness=.075;scene.backgroundIntensity=.83;scene.backgroundRotation.y=Math.PI*.63;const roomReflect=new T.PMREMGenerator(renderer);scene.environment=roomReflect.fromEquirectangular(pano).texture;scene.environmentIntensity=1.20;scene.environmentRotation.y=scene.backgroundRotation.y;roomReflect.dispose();
 room.visible=false;fireLight.intensity=0;
 const floorGroup=group(scene);box(floorGroup,floor,0,-.11,0,15,.2,15);box(floorGroup,rug,0,.015,.25,7.4,.025,9.5);
 box(floorGroup,mat(0x9c6b52),0,.031,.25,7.05,.012,9.2);box(floorGroup,rug,0,.041,.25,6.89,.012,9.04);batch(floorGroup)
}

// walnut table and five chairs
const tableY=1.55,table=group(scene);rounded(table,wood,0,tableY-.10,0,4.10,.18,7.20,.065);box(table,darkWood,0,tableY-.27,0,3.84,.25,6.94);for(let x of [-1.74,1.74])for(let z of [-3.19,3.19]){rounded(table,darkWood,x,.72,z,.19,1.42,.21,.025);cyl(table,bronze,x,.083,z,.107,.07)}const linen=mesh(table,new T.PlaneGeometry(1.54,7.14,28,90),runner,0,tableY+.013,0);const lp=linen.geometry.attributes.position;for(let i=0;i<lp.count;i++)lp.setZ(i,.009*Math.sin(lp.getX(i)*36+lp.getY(i)*3)+.005*Math.sin(lp.getY(i)*19));linen.geometry.computeVertexNormals();linen.rotation.x=-Math.PI/2;for(let z of [-1,1]){const q=mesh(table,new T.PlaneGeometry(1.54,.55,28,16),runner,0,tableY-.27,z*3.615);q.rotation.y=z<0?Math.PI:0;q.material.side=T.DoubleSide}
const positions=[[-1.48,-1.42,Math.PI/2],[-1.48,1.42,Math.PI/2],[1.48,-1.42,-Math.PI/2],[1.48,1.42,-Math.PI/2],[0,-3.12,0]];
// Every guest faces local +Z. Their left is local +X; their right is local -X.
const settingLayout=[{id:'fondo',u:0,v:0,r:.44,scale:1.16},{id:'entrada',u:.84,v:0,r:.29,scale:.87},{id:'postre',u:-.84,v:0,r:.29,scale:.87}];
function localToWorld(x,z,r,u,v){return [x+Math.cos(r)*u+Math.sin(r)*v,z-Math.sin(r)*u+Math.cos(r)*v]}

function chair(x,z,rot){let c=group(scene,x,0,z,rot);rounded(c,velvet,0,.83,0,.77,.20,.78,.080);for(let xx of [-.29,.29])for(let zz of [-.28,.28]){let q=box(c,darkWood,xx,.40,zz,.092,.74,.092);q.rotation.z=xx*.14;q.rotation.x=-zz*.16}ball(c,darkWood,0,1.43,-.39,.415,.66,.108);ball(c,velvet,0,1.43,-.337,.363,.594,.083);ball(c,velvet,0,1.43,-.455,.367,.595,.06);for(let j=0;j<36;j++){const a=j*Math.PI/18;mesh(c,beadGeo,bronze,Math.cos(a)*.371,1.43+Math.sin(a)*.604,-.327,.012,.012,.009)}for(let xx of [-.29,.29])stick(c,darkWood,[xx,.83,-.32],[xx,1.1,-.4],.044);batch(c)}
positions.forEach(([x,z,r])=>{if(x)chair(Math.sign(x)*2.50,z,r);else chair(0,-4.10,r)});
const placeStatic=group(scene);
for(const x of [-.755,.755]){box(placeStatic,bronze,x,tableY+.028,0,.006,.004,7.12);box(placeStatic,cream,x*.975,tableY+.029,0,.004,.004,7.12)}
function plate(p,r=.46){lathe(p,gold,[[0,0],[r*.72,0],[r*.95,.009],[r,.025],[r,.048],[r*.96,.058],[r*.78,.037],[0,.035]],0,.003,0);ring(p,bronze,0,.055,0,r*.975);
ring(p,gold,0,.059,0,r*.92);const beads=r>.35?80:48;for(let j=0;j<beads;j++){const a=j*2*Math.PI/beads;mesh(p,beadGeo,bronze,r*.955*Math.cos(a),.058,r*.955*Math.sin(a),.009,.005,.009)}
lathe(p,plateWhite,[[0,.038],[r*.48,.038],[r*.70,.049],[r*.84,.10],[r*.88,.107],[r*.91,.095],[r*.89,.083],[r*.7,.055],[0,.05]],0,.012,0);ring(p,cream,0,.108,0,r*.87);ring(p,bronze,0,.103,0,r*.852);ring(p,gold,0,.064,0,r*.935)}
function glassware(p,x,z,isWine){const g=group(p,x,.02,z);if(isWine){lathe(g,glass,[[0,.015],[.12,.015],[.13,.022],[.12,.031],[.018,.038],[.013,.20],[.038,.23],[.087,.265],[.128,.33],[.142,.40],[.131,.49],[.109,.57],[.106,.57],[.128,.49],[.138,.4],[.125,.33],[.084,.265],[.035,.233],[.012,.205],[.009,.035],[0,.025]],0,0,0);lathe(g,wine,[[0,.242],[.059,.254],[.11,.30],[.126,.356],[.133,.386],[0,.386]],0,0,0);ring(g,glass,0,.57,0,.108)}else{lathe(g,glass,[[0,0],[.091,0],[.105,.015],[.122,.24],[.119,.26],[.114,.26],[.098,.025],[0,.025]],0,0,0);cyl(g,water,0,.074,0,.102,.12);ring(g,glass,0,.26,0,.12)}}
function cutlery(p,x,z,type){let q=group(p,x,.033,z);rounded(q,gold,0,0,-.06,.032,.016,.235,.006);if(type==='fork'){box(q,gold,0,0,.087,.088,.016,.05);for(let i=-1.5;i<=1.5;i++)box(q,gold,i*.023,0,.147,.011,.012,.095)}else if(type==='knife'){rounded(q,gold,.014,0,.101,.061,.018,.18,.009)}else ball(q,gold,0,0,.11,.055,.02,.086)}
function napkin(p){let q=group(p,-.49,.035,.35,-.35);rounded(q,greenCloth,0,.039,0,.20,.065,.31,.024);
for(let i=0;i<7;i++){let k=i-3;let a=ball(q,greenCloth,k*.026,.075,0,.019,.009,.145);a.rotation.y=k*.021}
let r=mesh(q,torusGeo,gold,0,.041,.01,.102,.102,.102);r.rotation.y=0; r.scale.set(.103,.064,.105)}
const placeGroups=[];positions.forEach(([x,z,r])=>{
 const p=group(placeStatic,x,tableY+.017,z,r);
 for(const d of settingLayout)plate(group(p,d.u,0,d.v),d.r);
 // Gold fork to the seated guest's left; knife on the right; a dessert spoon above the dessert.
 cutlery(p,.49,0,'fork');cutlery(p,-.49,0,'knife');const spoon=group(p,-.84,.01,.36,Math.PI/2);cutlery(spoon,0,0,'spoon');
 glassware(p,.40,.47,true);glassware(p,.12,.50,false);napkin(p);placeGroups.push(p)
});batch(table);batch(placeStatic);
// Baked ambient contact occlusion under dishes. Stays anchored while the camera orbits.
const contactTexture=canvasTexture((ctx,n)=>{const g=ctx.createRadialGradient(n/2,n/2,n*.13,n/2,n/2,n/2);g.addColorStop(0,'rgba(22,9,5,.76)');g.addColorStop(.56,'rgba(22,9,5,.36)');g.addColorStop(1,'rgba(22,9,5,0)');ctx.fillStyle=g;ctx.fillRect(0,0,n,n)},128);
const contactMaterial=new T.MeshBasicMaterial({map:contactTexture,transparent:true,opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
for(const [x,z,r] of positions)for(const d of settingLayout){let [xx,zz]=localToWorld(x,z,r,d.u,d.v);let size=d.r*2.3;const shadow=new T.Mesh(new T.PlaneGeometry(size,size),contactMaterial);shadow.rotation.x=-Math.PI/2;shadow.position.set(xx,tableY+.010,zz);scene.add(shadow)}
// center greenery and candles
const decor=group(scene);
const sharedZ=[-1.93,-.64,.64,1.93];
const alongside=z=>sharedZ.some(c=>Math.abs(c-z)<.48);
for(let i=0;i<206;i++){
 let z=range(-2.49,3.1),between=alongside(z),sign=rand()<.5?-1:1;
 let x=between?sign*range(.61,.68):range(-.30,.30),rotation=between?(rand()<.5?0:Math.PI)+range(-.15,.15):range(0,6.28);
 sprig(decor,x,tableY+.045+range(0,.03),z,range(.16,between?.23:.30),rotation,pick(needles));
}
for(let i=0;i<55;i++){
 let z=range(-2.49,3.0),between=alongside(z),x=between?(rand()<.5?-1:1)*range(.62,.68):range(-.37,.37),rr=between?range(.025,.045):range(.035,.08);
 const m=pick([berry,berry,gold,burgundy]);ball(decor,m,x,tableY+.057+rr,z,rr);
 if(m!==berry){cyl(decor,gold,x,tableY+.057+rr*2+.008,z,.017,.016);ring(decor,bronze,x,tableY+.057+rr*2+.020,z,.011)}
 if(i%4===0&&!between){for(let k=0;k<3;k++)ball(decor,berry,x+range(-.038,.038),tableY+.085,z+range(-.035,.035),.023)}
}
for(let i=0;i<135;i++){
 let z=range(-2.48,3.06),between=alongside(z),x=between?(rand()<.5?-1:1)*range(.62,.70):range(-.36,.36),y=tableY+range(.075,.15);
 ball(decor,bulb,x,y,z,.012);glow(decor,x,y,z,range(.14,.24));
}
const candles=[];function candle(x,z,h){
 const p=group(decor,x,tableY+.015,z),height=.30+h*.40,r=.124;
 // Cylindrical polished brass candle vessels with warm wax and a small raised flame.
 lathe(p,bronze,[[0,0],[.147,0],[.152,.018],[.147,.035],[.127,.047],[.125,height-.025],[.132,height-.012],[.132,height],[.118,height],[.113,.052],[0,.052]],0,0,0);
 ring(p,gold,0,.025,0,.144);ring(p,gold,0,height-.01,0,.127);
 cyl(p,cream,0,height-.026,0,.112,.028);
 for(let i=0;i<20;i++){let a=i*Math.PI/10;stick(p,gold,[Math.cos(a)*.125,.053,Math.sin(a)*.125],[Math.cos(a)*.125,height-.030,Math.sin(a)*.125],.0017)}
 cyl(p,black,0,height+.009,0,.008,.029);
 const f=ball(p,bulb,0,height+.058,0,.024,.048,.024);glow(p,0,height+.058,0,.58);glow(p,0,height+.058,0,.23);candles.push(f)
}
candle(0,-2.51,.62);candle(0,-1.285,.60);candle(0,0,.78);candle(0,1.285,.60);candle(0,2.62,.56);
function votive(x,z){let p=group(decor,x,tableY+.018,z);cyl(p,bronze,0,.024,0,.093,.047);cyl(p,cream,0,.083,0,.075,.10);lathe(p,glass,[[.086,0],[.088,.155],[.087,.158],[.083,.158],[.082,.009],[0,.009]],0,0,0);ring(p,gold,0,.159,0,.086);for(let i=0;i<24;i++){let a=i*Math.PI/12;stick(p,bronze,[Math.cos(a)*.086,.02,Math.sin(a)*.086],[Math.cos(a)*.086,.15,Math.sin(a)*.086],.0037)}ball(p,bulb,0,.168,0,.016,.035,.017);glow(p,0,.17,0,.48)}
votive(-.32,-2.56);votive(.32,-.08);votive(-.34,.06);votive(.29,2.87);batch(decor);for(const z of [-2.51,0,2.62]){let l=new T.PointLight(0xffb66b,2.0,2.25,2);l.position.set(.03,tableY+.60,z);scene.add(l)}

// Sculpted food models; textured, irregular surfaces and physically based materials.
const foodMat=(c,rough=.48,bump=.024)=>mat(c,{roughness:rough,bumpMap:noise,bumpScale:bump});
const avo=foodMat(0x9eb75e,.59,.027),lettuce=leafMats[3],shrimpFlesh=foodMat(0xffd1b0,.32,.013),shrimpPink=foodMat(0xe69971,.34,.009),shrimpTail=foodMat(0xc65d37,.38),lemonSkin=foodMat(0xe8c64f,.6),lemonInner=foodMat(0xffe5a2,.48),steakCrust=foodMat(0x5e2b1c,.48,.043),steakInside=foodMat(0xbb625d,.58,.024),steakFat=foodMat(0xba8966,.45),sauce=mat(0x601d13,{roughness:.17,metalness:.12}),potato=foodMat(0xb8893f,.41,.054),potatoCut=foodMat(0xead08d,.58,.028),custard=foodMat(0xf2cf8a,.41,.022),caramel=mat(0x9c4e13,{roughness:.2}),strawberry=foodMat(0xd83b36,.38,.024),strawInner=foodMat(0xffa294,.43,.018),tuile=foodMat(0xc8433c,.38),salt=mat(0xfaf0da),pepper=mat(0x382219),cheese=foodMat(0xfff5d9,.83,.055),tomRed=foodMat(0xcb2820,.27),tomYellow=foodMat(0xe9ab31,.25),zucchini=foodMat(0x3e743b,.45),zucInner=foodMat(0xd7d9a3,.52),aspar=foodMat(0x63813c,.35),asparTip=foodMat(0x3d592c,.43),mushCap=foodMat(0x8a5634,.43,.035),mushStem=foodMat(0xc89a70,.55,.035),oil=mat(0xe7bb62,{roughness:.21,metalness:.15});
textured(steakCrust,3,0xffffff,.028);textured(steakInside,4,0xffc7c2,.022);textured(shrimpFlesh,5,0xffffff,.016);textured(shrimpPink,5,0xffa999,.015);textured(potato,6,0xffffff,.025);textured(custard,8,0xffffff,.010);textured(strawInner,9,0xffffff,.013);textured(avo,11,0xf4ffe4,.020);for(const l of leafMats)textured(l,10,0xbed0a6,.015);
const globalSideMats={red:strawInner,yellow:lemonInner};
const sidesAtlas=await texLoads[2];
if(sidesAtlas){
 const sm=Array.from({length:8},(_,i)=>canvasTexture((c,n)=>{let w=sidesAtlas.width/4,h=sidesAtlas.height/2;c.drawImage(sidesAtlas,(i%4)*w+3,Math.floor(i/4)*h+3,w-6,h-6,0,0,n,n)},320));
 const mapSide=(m,i,b=.015)=>{m.map=sm[i];m.color.setHex(0xffffff);m.bumpMap=noise;m.bumpScale=b;m.needsUpdate=true};
 mapSide(zucInner,0,.014);mapSide(aspar,1,.022);mapSide(mushCap,2,.022);mapSide(cheese,3,.024);mapSide(lemonInner,6,.011);mapSide(tuile,7,.007);
 const tomatoCutR=mat(0xffffff,{map:sm[4],roughness:.33,bumpMap:noise,bumpScale:.008}),tomatoCutY=mat(0xffffff,{map:sm[5],roughness:.33,bumpMap:noise,bumpScale:.008}); 
 // Only use the tomato textures for the freshly cut faces.
 globalSideMats.red=tomatoCutR;globalSideMats.yellow=tomatoCutY;
}
const custardTop=mat(0xffffff,{map:tiles[7]||null,roughness:.24,bumpMap:noise,bumpScale:.017});if(!tiles[7])custardTop.color.setHex(0xb36b28);
function normalizeUV(g){g.computeBoundingBox();const a=g.attributes.uv;if(!a)return;let minU=Infinity,maxU=-Infinity,minV=Infinity,maxV=-Infinity;for(let i=0;i<a.count;i++){minU=Math.min(minU,a.getX(i));maxU=Math.max(maxU,a.getX(i));minV=Math.min(minV,a.getY(i));maxV=Math.max(maxV,a.getY(i))}for(let i=0;i<a.count;i++)a.setXY(i,(a.getX(i)-minU)/(maxU-minU||1),(a.getY(i)-minV)/(maxV-minV||1));}
function irregularGeo(seedScale=1){const g=new T.IcosahedronGeometry(1,2),a=g.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i),n=1+.10*Math.sin(x*9+z*5)*Math.cos(y*7-z*3)+.05*Math.sin(z*16+y*12)*seedScale;a.setXYZ(i,x*n,y*n,z*n)}g.computeVertexNormals();return g}
const organic=irregularGeo();
function lump(p,m,x,y,z,a,b,c){return mesh(p,organic,m,x,y,z,a,b,c)}
function foliageLeaf(p,m,x,y,z,l,w,ang=0){const pos=[],uv=[],ix=[];const n=12;for(let i=0;i<=n;i++){let t=i/n,ww=Math.sin(Math.PI*t)*w*(1+.12*Math.sin(t*35));for(let j=0;j<3;j++){let s=j-1;pos.push(s*ww,t*(1-t)*l*.32+Math.abs(s)*ww*.28+Math.sin(t*20)*.006,t*l-l/2);uv.push(j/2,t)}}for(let i=0;i<n;i++)for(let j=0;j<2;j++){let a=i*3+j;ix.push(a,a+3,a+1,a+1,a+3,a+4)}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();m.side=T.DoubleSide;let q=mesh(p,g,m,x,y,z);q.rotation.y=ang;return q}
function herb(p,x,y,z,s=.10){for(let i=0;i<5;i++)foliageLeaf(p,pick(leafMats),x+range(-.012,.012),y+range(0,.012),z+range(-.012,.012),s,.026,i*1.26)}
function flecks(p,n,r,y,m){for(let i=0;i<n;i++){let a=range(0,6.28),rad=r*Math.sqrt(rand());ball(p,m,Math.cos(a)*rad,y+range(-.004,.004),Math.sin(a)*rad,range(.002,.005),.003,.003)}}
function shrimp(p,x,z,ang,s=1){const q=group(p,x,.08,z,ang);q.scale.setScalar(s);for(let i=0;i<15;i++){let a=-.80+i*.225,rr=.067,xx=Math.cos(a)*rr,zz=Math.sin(a)*rr,th=.038*(1-i/22);let seg=lump(q,i%3===0?shrimpPink:shrimpFlesh,xx,.034,zz,th,th*.83,th*.88);seg.rotation.y=-a}for(let i=0;i<3;i++){let qtail=foliageLeaf(q,shrimpTail,-.052+i*.018,.027,.092,.054,.012,-.6+i*.35);qtail.rotation.x=.3}return q}
function starter(p){for(let i=0;i<10;i++){let a=i*Math.PI*2/10;let l=foliageLeaf(p,pick([lettuce,leafMats[4],leafMats[2]]),Math.cos(a)*.16,.018,Math.sin(a)*.16,.25,.070,-a+1.57);l.rotation.x=range(-.15,.4)}lump(p,avo,0,.035,0,.235,.042,.225);for(let i=0;i<7;i++){let a=i*6.28/6;shrimp(p,i===6?0:Math.cos(a)*.139,i===6?0:Math.sin(a)*.139,a+.7,.83)}let l=group(p,.19,.07,.14,.3);l.rotation.x=.57;cyl(l,lemonSkin,0,0,0,.101,.016);cyl(l,lemonInner,0,.011,0,.093,.008);for(let i=0;i<9;i++){let a=i*6.28/9;stick(l,cream,[0,.016,0],[Math.cos(a)*.088,.016,Math.sin(a)*.088],.0018)}for(let i=0;i<4;i++){let a=i*1.57;herb(p,Math.cos(a)*.19,.064,Math.sin(a)*.19,.075)}flecks(p,26,.25,.056,pepper)}
function cutSteak(p,x,z,w,d,h,angle){let q=group(p,x,h/2,z,angle);let pts=[];for(let i=0;i<26;i++){let a=i/26*6.28;let n=1+.07*Math.sin(a*5)+.036*Math.cos(a*9);pts.push(new T.Vector2(Math.cos(a)*w*n,Math.sin(a)*d*n))}let shape=new T.Shape(pts);let g=new T.ExtrudeGeometry(shape,{depth:h*.75,bevelEnabled:true,bevelThickness:h*.12,bevelSize:.012,bevelSegments:3,curveSegments:8});g.rotateX(-Math.PI/2);g.translate(0,-h*.38,0);mesh(q,g,steakCrust);let inside=new T.Shape(pts.map(v=>v.clone().multiplyScalar(.88)));let cap=new T.ShapeGeometry(inside);cap.rotateX(-Math.PI/2);normalizeUV(cap);mesh(q,cap,steakInside,0,h*.504+.002,0);for(let i=0;i<5;i++){let v=ball(q,steakFat,range(-w*.45,w*.45),h*.512,range(-d*.5,d*.5),.006,.0018,range(.014,.03));v.rotation.y=angle+range(-.5,.5)}return q}
function main(p){lump(p,sauce,-.08,.006,-.04,.244,.015,.181);let big=lump(p,steakCrust,-.15,.07,-.03,.117,.071,.152);big.rotation.y=-.42;lump(p,sauce,-.16,.132,-.03,.082,.01,.107);for(let i=0;i<4;i++){let q=cutSteak(p,-.045+i*.046,-.07+i*.036,.073,.111,.045,-.9);q.rotation.z=.16;q.rotation.x=-.12;let drop=lump(q,sauce,-.025,.026,.014,.03,.003,.050);drop.rotation.y=.3}for(let i=0;i<7;i++){let x=.09+(i%3)*.075,z=-.17+Math.floor(i/3)*.082;let q=group(p,x,.039,z,range(0,6.28));lump(q,potato,0,0,0,.051,.037,.049);for(let j=0;j<3;j++){let a=j*2.09;lump(q,potatoCut,Math.cos(a)*.017,.027,Math.sin(a)*.017,.027,.012,.022)}for(let j=0;j<4;j++)ball(q,salt,range(-.03,.03),.042,range(-.032,.032),.003,.002,.003)}for(let i=0;i<3;i++){let x=-.04+i*.04,z=-.10-i*.03;stick(p,leafMats[1],[x-.045,.105,z+.02],[x+.055,.113,z-.025],.0025);for(let k=0;k<6;k++){let t=k/6;for(let sign of [-1,1])foliageLeaf(p,pick(leafMats),x-.04+.09*t,.115,z+.02-.045*t+sign*.009,.029,.006,sign*.7+1.5)}}}
function strawberryQuarter(p,x,z,a){const q=group(p,x,.037,z,a);let fruit=lump(q,strawberry,0,0,0,.043,.038,.058);fruit.rotation.x=-.4;lump(q,strawInner,0,.026,.005,.033,.012,.043);for(let i=0;i<12;i++)ball(q,lemonInner,range(-.027,.027),range(.01,.025),range(-.035,.035),.0018,.002,.002)}
function dessert(p){lump(p,caramel,0,.009,0,.218,.013,.16);const sh=new T.Shape();sh.moveTo(-.19,-.10);sh.lineTo(.19,-.10);sh.lineTo(.10,.145);sh.quadraticCurveTo(.074,.17,.045,.135);sh.closePath();let geo=new T.ExtrudeGeometry(sh,{depth:.10,bevelEnabled:true,bevelThickness:.009,bevelSize:.009,bevelSegments:2});geo.rotateX(-Math.PI/2);mesh(p,geo,custard,0,.018,0);let top=new T.ShapeGeometry(sh);top.rotateX(-Math.PI/2);normalizeUV(top);mesh(p,top,custardTop,0,.13,0);for(let i=0;i<18;i++){let x=range(-.12,.14),z=range(-.075,.065);if(z>.025&&x<.02)continue;lump(p,pick([caramel,steakCrust]),x,.132,z,range(.003,.012),.0015,range(.003,.010))}
for(let i=0;i<5;i++){let a=i*6.28/5;strawberryQuarter(p,Math.cos(a)*.22,Math.sin(a)*.225,a);lump(p,strawberry,Math.cos(a+.4)*.26,.007,Math.sin(a+.4)*.24,.019,.006,.018)}herb(p,.17,.048,.17,.089);herb(p,-.16,.04,-.16,.068);
// perforated coral: custom perforated upright sugar wafer
const wafer=new T.Shape();for(let i=0;i<56;i++){let a=i/56*6.28,r=.103*(1+.12*Math.sin(a*5)+.07*Math.sin(a*9));let x=Math.cos(a)*r,y=Math.sin(a)*r*1.25;i?wafer.lineTo(x,y):wafer.moveTo(x,y)}wafer.closePath();for(let row=-4;row<=4;row++)for(let col=-4;col<=4;col++){let x=col*.022+(row%2)*.008,y=row*.024;if(x*x/.0075+y*y/.012<.86){let hole=new T.Path();hole.absarc(x,y,range(.004,.009),0,6.28,true);wafer.holes.push(hole)}}let q=mesh(p,new T.ExtrudeGeometry(wafer,{depth:.004,bevelEnabled:false,curveSegments:6}),tuile,.035,.255,-.028);q.rotation.y=.33;q.rotation.x=-.08}
function sidePlate(p){lathe(p,plateWhite,[[0,0],[.20,0],[.30,.018],[.35,.055],[.36,.07],[.37,.059],[.36,.043],[.28,.01],[0,.01]],0,.0,0,1);p.scale.set(1.44,1,.98)}
function zucchiniDish(p){for(let ringN=0;ringN<3;ringN++){let r=ringN*.087,n=ringN?ringN*8:1;for(let i=0;i<n;i++){let a=i*6.28/n,x=Math.cos(a)*r,z=Math.sin(a)*r*1.13;let y=.022+(2-ringN)*.011;cyl(p,zucchini,x,y,z,.074,.011);cyl(p,zucInner,x,y+.008,z,.069,.006);for(let j=0;j<4;j++)ball(p,lemonInner,x+range(-.018,.018),y+.012,z+range(-.018,.018),.003,.0015,.005);if(i%5===0)herb(p,x,y+.018,z,.055)}}flecks(p,34,.23,.041,pepper)}
function asparagusDish(p){for(let i=0;i<8;i++){let x=(i-3.5)*.047,z=range(-.03,.03),y=.037;stick(p,aspar,[x,y,z-.24],[x,y,z+.20],.018);let q=mesh(p,coneGeo,asparTip,x,y,z+.245,.024,.102,.024);q.rotation.x=Math.PI/2;for(let j=0;j<6;j++){let tip=ball(p,asparTip,x+Math.sin(j*2)*.014,y+.011,z+.21+j*.012,.009,.009,.018);tip.rotation.x=.45}for(let j=0;j<5;j++)ball(p,steakCrust,x+range(-.007,.007),y+.017,z+range(-.21,.16),.012,.002,.007)}flecks(p,22,.23,.058,salt)}
function tomatoDish(p){for(let i=0;i<24;i++){let a=range(0,6.28),r=Math.sqrt(rand())*.24,x=Math.cos(a)*r,z=Math.sin(a)*r*1.22,m=i%3?tomRed:tomYellow;let q=group(p,x,.038,z,range(0,6.28));lump(q,m,0,0,0,.048,.034,.045);cyl(q,i%3?globalSideMats.red:globalSideMats.yellow,0,.028,0,.038,.009);for(let j=0;j<5;j++){let a=j*1.26;ball(q,lemonInner,Math.cos(a)*.02,.034,Math.sin(a)*.02,.004,.003,.008)}if(i%2===0){lump(p,cheese,x+.03,.049,z-.025,.035,.035,.037);lump(p,sauce,x+.03,.077,z-.025,.019,.004,.010)}if(i%4===0)foliageLeaf(p,pick(leafMats),x,.074,z,.10,.033,a)}}
function mushroomDish(p){for(let i=0;i<15;i++){let a=range(0,6.28),r=Math.sqrt(rand())*.24,x=Math.cos(a)*r,z=Math.sin(a)*r*1.2;let q=group(p,x,.04,z,range(0,6.28));q.rotation.x=range(-.25,.25);cyl(q,mushStem,0,0,0,.021,.055);lump(q,mushCap,0,.043,0,.057,.029,.052);if(i%3===0){for(let k=0;k<12;k++){let a=k*6.28/12;stick(q,mushStem,[Math.cos(a)*.015,.019,Math.sin(a)*.015],[Math.cos(a)*.045,.026,Math.sin(a)*.045],.0018)}}lump(q,oil,-.014,.065,-.013,.017,.004,.013);if(i%3===0)herb(p,x,.075,z,.049);for(let j=0;j<2;j++)lump(p,cream,x+range(-.03,.03),.078,z+range(-.03,.03),.008,.004,.006)}}
const modelBuilders={entrada:starter,fondo:main,postre:dessert,zapallo:zucchiniDish,esparragos:asparagusDish,tomates:tomatoDish,hongos:mushroomDish},templates={},templatesLow={};
const sculpted=await foodLoad;
function authoredTemplate(authored,id){
 const q=new T.Group(),model=authored.clone(true);
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.material.roughness=id==='zapallo'?.55:id==='postre'?.40:.43;o.material.envMapIntensity=.78;o.material.needsUpdate=true}});
 q.add(model);
 if(id==='postre'){const extras=new T.Group();dessert(extras);extras.traverse(o=>{if(o.isMesh&&o.material===tuile){const wafer=o.clone();wafer.position.y=.229;wafer.position.x=.013;wafer.position.z=-.065;q.add(wafer)}})}
 return q
}
for(const [id,fn] of Object.entries(modelBuilders)){
 const authored=sculpted?.scene?.getObjectByName(id),low=sculpted?.scene?.getObjectByName(id+'_lod');
 if(authored){templates[id]=authoredTemplate(authored,id);templatesLow[id]=low?authoredTemplate(low,id):templates[id]}
 else{let q=new T.Group();fn(q);batch(q);templates[id]=templatesLow[id]=q}
}
const serving=group(scene),foodSlots=[],allDishes=[],pickTargets=[],detailRecords=[];let detailed=null;
const sidePositions=[['hongos',0,-1.93],['tomates',0,-.64],['esparragos',0,.64],['zapallo',0,1.93]];
positions.forEach(([x,z,r],seat)=>{
 for(const d of settingLayout){
  const [xx,zz]=localToWorld(x,z,r,d.u,d.v),slot=group(serving,xx,tableY+.079,zz,r);
  const model=templatesLow[d.id].clone(true);model.scale.setScalar(d.scale);slot.add(model);slot.userData.dish={id:d.id,x:xx,z:zz,seat};foodSlots.push(slot);allDishes.push(slot.userData.dish);pickTargets.push(slot);detailRecords.push({holder:slot,d:slot.userData.dish,scale:d.scale})
 }
});
sidePositions.forEach(([id,x,z])=>{let p=group(scene,x,tableY+.025,z);sidePlate(p);const holder=group(p,0,.006,0,Math.PI/2);holder.add(templatesLow[id].clone(true));p.userData.dish={id,x,z,seat:null};allDishes.push(p.userData.dish);pickTargets.push(p);detailRecords.push({holder,d:p.userData.dish,scale:1})});
let focused=null,touring=false,tourTimer=0,tourIndex=0;
const spots=[];
function hotspot(id,x,z){let node=document.createElement('button');node.className='hot';node.setAttribute('aria-label',dishes[id]?.name||'Ver plato');node.addEventListener('click',e=>{e.stopPropagation();if(touring)stopTour();focus(id,x,z)});$('hotspots').appendChild(node);spots.push({node,id,x,z,pos:new T.Vector3(x,tableY+.26,z)});}
const representatives=['entrada','fondo','postre'].map(id=>allDishes.find(d=>d.id===id&&d.seat===1));
for(const d of representatives)hotspot(d.id,d.x,d.z);
sidePositions.forEach(([id,x,z])=>hotspot(id,x,z));
function findDish(id){return representatives.find(d=>d.id===id)||allDishes.find(d=>d.id===id)}
function replaceDetail(record,high){if(!record)return;record.holder.clear();let q=(high?templates:templatesLow)[record.d.id].clone(true);q.scale.setScalar(record.scale);record.holder.add(q);renderer.shadowMap.needsUpdate=true}
function setDetailed(id,x,z){const next=detailRecords.find(r=>r.d.id===id&&Math.hypot(r.d.x-x,r.d.z-z)<.01);if(detailed===next)return;replaceDetail(detailed,false);detailed=next||null;replaceDetail(detailed,true)}
function clearDetail(){if(detailed){replaceDetail(detailed,false);detailed=null}}

function fitRadius(){return view.clientWidth/view.clientHeight<.75?11.4:view.clientWidth/view.clientHeight<1?10.8:9.7}
function viewsActive(id){['table','top','tour'].forEach(k=>$(k).classList.toggle('active',k===id))}
function preset(which){focused=null;goalTarget.set(0,1.35,.12);goalRadius=fitRadius();if(which==='top'){goalTheta=0;goalPhi=.027;goalTarget.y=1.40;goalRadius=Math.max(10.6,6.1/(view.clientWidth/view.clientHeight));$('viewText').textContent='Vista desde arriba'}else{goalTheta=.035;goalPhi=.79;$('viewText').textContent='Vista de la mesa'}viewsActive(which)}
function closeDish(){clearDetail();focused=null;$('dish').classList.remove('show');$('hint').style.display='';}
function focus(id,x,z){const d=dishes[id];setDetailed(id,x,z);focused={id,x,z};goalTarget.set(x,tableY-.055,z);goalRadius=view.clientWidth/view.clientHeight<.8?2.12:1.72;goalPhi=.75;goalTheta=Math.atan2(x||.05,z||.15);$('dishName').textContent=d.name;$('dishDesc').textContent=d.desc;$('dishKind').textContent=d.kind;let photo=$('dishPhoto');photo.src='assets/'+d.photo;photo.alt=d.name;photo.style.display='';photo.onerror=()=>{photo.style.display='none'};$('photoCredit').style.display=d.illustrative?'block':'none';$('photoCredit').textContent=d.illustrative?'Imagen ilustrativa':'';$('dish').classList.add('show');$('hint').style.display='none';$('viewText').textContent='Vista del plato';if(!touring)viewsActive('')}
function stopTour(){touring=false;clearTimeout(tourTimer);$('tour').innerHTML='<span>▷</span>Recorrido';$('tour').classList.remove('active')}
const tourStops=['entrada','fondo','postre','zapallo','esparragos','tomates','hongos'].map(findDish);
function nextTour(){if(!touring)return;if(tourIndex>=tourStops.length){stopTour();closeDish();preset('table');return}let s=tourStops[tourIndex++];focus(s.id,s.x,s.z);viewsActive('tour');tourTimer=setTimeout(nextTour,4700)}
$('tour').onclick=()=>{if(touring){stopTour();closeDish();preset('table');return}touring=true;tourIndex=0;$('tour').innerHTML='<span>Ⅱ</span>Detener';viewsActive('tour');nextTour()};
$('table').onclick=()=>{stopTour();closeDish();preset('table')};$('top').onclick=()=>{stopTour();closeDish();preset('top')};$('reset').onclick=()=>{stopTour();closeDish();preset('table')};$('close').onclick=()=>{stopTour();closeDish();preset('table')};const menu=initMenu(dishes,{onOpen:()=>{if(touring)stopTour()},onView:id=>{const d=findDish(id);if(d){stopTour();focus(d.id,d.x,d.z)}}});$('dishRecipe').onclick=()=>{if(focused)menu.openRecipe(focused.id)};function zoom(delta){goalRadius=T.MathUtils.clamp(goalRadius*delta,1.25,19)}$('zoomIn').onclick=()=>zoom(.8);$('zoomOut').onclick=()=>zoom(1.25);
const pointers=new Map();let pinch=0,down=false,tap=null;const can=renderer.domElement;const raycaster=new T.Raycaster(),tapCoord=new T.Vector2();can.addEventListener('pointerdown',e=>{can.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});tap=pointers.size===1?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;if(pointers.size===2){let a=[...pointers.values()];pinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}down=true;if(touring)stopTour()});can.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;let old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){let a=[...pointers.values()],dist=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinch)zoom(pinch/dist);pinch=dist}else{goalTheta-=(e.clientX-old.x)*.006;goalPhi=T.MathUtils.clamp(goalPhi-(e.clientY-old.y)*.005,.045,1.38);viewsActive('');$('viewText').textContent='Vista libre'}});function up(e){if(e.type==='pointerup'&&tap&&tap.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<8){const r=can.getBoundingClientRect();tapCoord.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(tapCoord,camera);const hits=raycaster.intersectObjects(pickTargets,true);if(hits.length){let o=hits[0].object;while(o&&!o.userData.dish)o=o.parent;const d=o?.userData.dish;if(d){stopTour();focus(d.id,d.x,d.z)}}}tap=null;pointers.delete(e.pointerId);pinch=0;down=pointers.size>0}can.addEventListener('pointerup',up);can.addEventListener('pointercancel',up);can.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))},{passive:false});let lost=false;can.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;stopTour();stage.replaceChildren();$('hotspots').replaceChildren();photoMode(dishes)});
function resize(){let w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(stage);resize();renderer.shadowMap.needsUpdate=true;preset('table');radius=goalRadius;phi=goalPhi;theta=goalTheta;target.copy(goalTarget);
const tmp=new T.Vector3();let start=performance.now(),last=0,frames=0;function animate(t){if(lost)return;requestAnimationFrame(animate);if(document.hidden)return;let delta=Math.min(.06,(t-last)/1000||.016);last=t;let a=1-Math.exp(-delta*6);while(goalTheta-theta>Math.PI)goalTheta-=Math.PI*2;while(goalTheta-theta<-Math.PI)goalTheta+=Math.PI*2;theta=T.MathUtils.lerp(theta,goalTheta,a);phi=T.MathUtils.lerp(phi,goalPhi,a);radius=T.MathUtils.lerp(radius,goalRadius,a);target.lerp(goalTarget,a);camera.position.set(target.x+radius*Math.sin(phi)*Math.sin(theta),target.y+radius*Math.cos(phi),target.z+radius*Math.sin(phi)*Math.cos(theta));camera.lookAt(target);camera.updateMatrixWorld();let age=(t-start)/1000;fireLight.intensity=interior?0:17+Math.sin(age*8)*2+Math.sin(age*13)*1.5;glows.forEach((s,i)=>{s.material.opacity=.85+.13*Math.sin(age*2.8+i*1.1)});let sp=snowGeo.attributes.position;for(let i=0;i<sp.count;i++){let y=sp.getY(i)-delta*.13;if(y<-1.34)y=1.34;sp.setY(i,y)}sp.needsUpdate=true;
renderer.render(scene,camera);let w=stage.clientWidth,h=stage.clientHeight;spots.forEach(s=>{tmp.copy(s.pos).project(camera);let x=(tmp.x+1)*w/2,y=(1-tmp.y)*h/2;let valid=tmp.z<1&&tmp.z>-1&&x>20&&x<w-20&&y>105&&y<h-76&&(!focused);s.node.style.display=valid?'grid':'none';if(valid){s.node.style.left=x+'px';s.node.style.top=y+'px'}});if(frames++===2){$('loading').classList.add('hide');setTimeout(()=>$('loading').style.display='none',650)}}
requestAnimationFrame(animate);

}
