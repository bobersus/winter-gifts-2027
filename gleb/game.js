/* 20 часов до тройки. Масштаб трассы — 20 игровых часов пути за минуту. */
'use strict';
window.makeGame=function({root,face,THREE:T,sfx,finish}){
 const {PI,abs,sin,cos,min,max,sqrt,hypot,floor,ceil,exp}=Math, TAU=2*PI;
 const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n)),mix=(a,b,t)=>a+(b-a)*t;
 const ease=t=>(t=clamp(t),t*t*(3-2*t)),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const icon=(path,fill='none')=>'<svg aria-hidden="true" viewBox="0 0 32 32" stroke="currentColor" fill="'+fill+'" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
 const leftArrow=icon('<path stroke-width="5.2" d="M27 16H5l10-10M5 16l10 10"/>');
 const rightArrow=icon('<path stroke-width="5.2" d="M5 16h22L17 6m10 10L17 26"/>');
 const hornIcon=icon('<path d="M4 13h7l9-7v20l-9-7H4zm2 6 2 7h3l-1-7M24 13q3 3 0 6m3-10q6 7 0 14"/>');
 const cupIcon=icon('<path d="M6 9h20l-2 19H8Zm-1 0 1-4h20l1 4M9 15h15m-14 6h13"/>');
 const timerIcon=icon('<circle cx="16" cy="18" r="11"/><path d="M16 11v7l5 2M13 3h6m-3 0v3M5 10 3 8m24 2 2-2"/>');
 const flagIcon=icon('<path d="M6 28V4m1 2c8-6 10 5 20-1v14c-10 6-12-5-20 1"/><path d="M13 6v11m7-8v10M6 13c8-6 11 5 20-1" stroke-width="2"/>');
 root.innerHTML='<div class="gl-stage">'+
   '<canvas class="gl-sky"></canvas><canvas class="gl-road" aria-label="Зимняя дорога из Благовещенска во Владивосток"></canvas><canvas class="gl-fx"></canvas>'+
   '<div class="gl-panel"><div class="gl-row"><b>'+timerIcon+'<span class="gl-time">1:00</span></b><b>'+flagIcon+'<span class="gl-trip">0</span><small class="gl-total">/ 20 ч</small></b></div><div class="gl-rail"><i></i></div></div>'+
   '<div class="gl-driver"><div class="gl-mirror"><canvas width="360" height="230" aria-label="Глеб в зеркале"></canvas></div><div class="gl-quote"></div></div>'+
   '<div class="gl-chip"><b>0</b><small>км/ч</small><em></em><span>'+cupIcon+'<strong>0</strong></span></div>'+
   '<div class="gl-control"><button aria-label="Руль влево" data-turn="-1">'+leftArrow+'</button>'+
   '<button aria-label="Гудок и турбо" class="gl-blast"><i></i><span>'+hornIcon+'<b>ГУДОК</b></span></button>'+
   '<button aria-label="Руль вправо" data-turn="1">'+rightArrow+'</button></div>'+
   '<div class="gl-banner" hidden></div><div class="gl-note" hidden></div></div>';
 const el=key=>root.querySelector('.gl-'+key),stage=el('stage'),sky=el('sky').getContext('2d'),
       mirror=el('mirror canvas').getContext('2d'),fx=el('fx').getContext('2d');
 const ui={time:el('time'),trip:el('trip'),total:el('total'),rail:el('rail i'),row:el('row'),blast:el('blast'),
    cd:el('blast i'),label:el('blast b'),quote:el('quote'),chip:el('chip'),speed:el('chip b'),cups:el('chip strong'),banner:el('banner'),note:el('note')};
 const copy=(n,s)=>{s=String(s);if(n.textContent!==s)n.textContent=s};
 const renderer=new T.WebGLRenderer({canvas:el('road'),antialias:true,alpha:true,powerPreference:'high-performance'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.08,155),gameWorld=new T.Group();
 scene.add(gameWorld);
 scene.fog=new T.Fog(0xffb6a7,35,111);
 const worldLight=new T.HemisphereLight(0xfffaff,0x8298ef,1.9),sun=new T.DirectionalLight(0xffe6c6,1.91),rim=new T.DirectionalLight(0xa6caff,1.56);
 sun.position.set(-5,9,5);rim.position.set(1,4,-6);scene.add(worldLight,sun,rim);
 let seed=9317;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 let W=1,H=1,pr=1,tall=0,clock=0,driveTime=0,progress=0,dist=0,speed=0,night=0,elapsed=0,mode='waiting';
 let x=0,vx=0,steer=0,shake=0,hurt=0,boost=0,boostReady=0,heat=0,cups=0,passes=0,hits=0,blasts=0,celebrationCups=0;
 let speech=0,speechNo=0,reminder=0,finishX=0,nextFire=0,lastSecond=-1,glare=0,drift=0;
 const GOAL=1310,CD=8,PARADE=12,LANE=3.38,LIMIT=4.25;
 const moving=()=>mode==='drive'||mode==='parade';
 const add=(p,o,x=0,y=0,z=0)=>{p.add(o);o.position.set(x,y,z);return o};
 const mesh=(p,g,m,...pos)=>add(p,new T.Mesh(g,m),...pos);
 const group=(p,...pos)=>add(p,new T.Group(),...pos);
 const texture=(w,h,fn)=>{
   let surface=document.createElement('canvas');surface.width=w;surface.height=h;fn(surface.getContext('2d'),w,h);
   const tex=new T.CanvasTexture(surface);tex.colorSpace=T.SRGBColorSpace;return tex;
 };
 const radial=(color,rim)=>texture(96,96,c=>{
   const g=c.createRadialGradient(48,48,0,48,48,48);
   g.addColorStop(0,color);g.addColorStop(.4,rim);g.addColorStop(1,'#ffffff00');
   c.fillStyle=g;c.fillRect(0,0,96,96)
 });
 const lampTex=radial('#fffdbfe6','#ffc64f59'),snowTex=radial('#ffffffff','#fffffff0');
 const colorGeom=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
 const brightGeom=new T.MeshBasicMaterial({vertexColors:true});
 const primitives={cube:new T.BoxGeometry(),cone:new T.ConeGeometry(1,1,7),roof:new T.CylinderGeometry(.68,1,1,4,1,false,Math.PI/4),
  drum:new T.CylinderGeometry(1,1,1,12),cup:new T.CylinderGeometry(1,.75,1,16),ball:new T.SphereGeometry(1,8,6),chunk:new T.DodecahedronGeometry(1,0),gem:new T.OctahedronGeometry(1)};
 function parts(){
   const list=[[],[]],m=new T.Matrix4(),e=new T.Euler(),q=new T.Quaternion(),pt=V(),scale=V();
   function put(kind,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,luminous=false){
     const g=primitives[kind].index?primitives[kind].toNonIndexed():primitives[kind].clone();
     g.deleteAttribute('uv');
     g.applyMatrix4(m.compose(pt.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),scale.set(w,h,d)));
     const n=g.attributes.position.count,c=new T.Color(color),colors=new Float32Array(n*3);
     for(let i=0;i<n;i++)c.toArray(colors,3*i);
     g.setAttribute('color',new T.BufferAttribute(colors,3));list[+luminous].push(g)
   }
   const box=(...args)=>put('cube',...args);
   const lit=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>box(color,x,y,z,w,h,d,rx,ry,rz,true);
   function combine(){return list.map(src=>{if(!src.length)return null;const g=T.mergeGeometries(src);src.forEach(g=>g.dispose());return g})}
   function made(p){for(let [n,g] of combine().entries())if(g)mesh(p,g,n?brightGeom:colorGeom);return p}
   return {put,box,lit,combine,made};
 }
 // Повторяющиеся деревья, фонари и здания рисуются одним пакетом на тип.
 const batches=[],painter=new T.Object3D();
 function scenery(b,limit){
   const geometries=b.combine(),objects=[];
   for(let [n,g] of geometries.entries())if(g){
     const o=new T.InstancedMesh(g,n?brightGeom:colorGeom,limit);o.instanceMatrix.setUsage(T.DynamicDrawUsage);
     o.frustumCulled=false;gameWorld.add(o);objects.push(o)
   }
   const batch={count:0,put(x,y,z,ry=0,s=1,sy=s,sz=s,rx=0,rz=0){
     if(batch.count>=limit)return;
     painter.position.set(x,y,z);painter.rotation.set(rx,ry,rz);painter.scale.set(s,sy,sz);painter.updateMatrix();
     for(const o of objects)o.setMatrixAt(batch.count,painter.matrix);
     batch.count++;
   },upload(){for(const o of objects){o.count=batch.count;o.instanceMatrix.needsUpdate=true}}};
   batches.push(batch);return batch
 }
 function pine(decor){
   const b=parts();b.box(0x543553,0,.49,0,.34,1,.34);
   for(let j=0;j<3;j++){
     let r=1.38-.318*j,h=1.94-.23*j,y=1.46+.88*j;
     b.put('cone',[0x075259,0x0d7272,0x139692][j],0,y,0,r,h,r);
     b.put('cone',0xf3ffff,0,y+.224,0,r*.91,h*.93,r*.91);
     if(decor)for(let k=0;k<8;k++){
       const a=k*PI/4+j*.422;
       b.put('gem',[0xff2b64,0xffdb55,0x74ebff][(j+k)%3],sin(a)*r*.9,y-h*.39,cos(a)*r*.9,.09,.13,.09,0,0,0,true)
     }
   }
   if(decor)b.put('gem',0xffdc5d,0,4.29,0,.26,.38,.26,0,0,0,true);
   return scenery(b,decor?38:123);
 }
 const fir=pine(false),xmas=pine(true);
 const bLamp=parts();
 bLamp.box(0x344075,0,2.88,0,.117,5.76,.117);
 bLamp.box(0x243650,0,.38,0,.29,.76,.29);
 bLamp.box(0x213566,.59,5.83,0,1.82,.11,.13,0,0,.16);
 bLamp.box(0x354783,1.56,6,0,.96,.15,.4);
 bLamp.lit(0xffee9e,1.58,5.88,0,.85,.138,.326);
 bLamp.lit(0xff4472,0,1.2,0,.156,.52,.156);
 bLamp.box(0xffffef,0,1.77,0,.157,.56,.157);
 const poles=scenery(bLamp,27);
 const lamps=add(gameWorld,new T.InstancedMesh(new T.PlaneGeometry(3.21,3.21),new T.MeshBasicMaterial({map:lampTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),27));
 lamps.frustumCulled=false;
 const bBank=parts();bBank.put('chunk',0xd6e8ff,0,0,0,1,.78,1.36);
 const banks=scenery(bBank,52);
 function home(tower,paint){
   const b=parts(),h=tower?10:3.85;
   b.box(paint,0,h*.5,0,5,h,5.6);b.box(0x435089,0,h,0,5.56,.37,6.1);
   if(tower)b.box(0xf3f9ff,0,h+.25,0,5.61,.38,6.14);
   else{
     for(let j of [-1,1]){
       b.box(0xb22d58,j*1.335,h+.47,0,3.48,.23,6.31,0,0,-.565*j);
       b.box(0xffffff,j*1.335,h+.64,0,3.49,.28,6.33,0,0,-.565*j)
     }
     b.box(0xae484c,-1.7,h+1.25,-1,.52,1.86,.63);b.box(0xf3f9ff,-1.7,h+2.19,-1,.74,.211,.736);
     b.box(0x60244c,0,h+.52,0,3.6,.86,5.9)
   }
   for(let y=.95;y<h-.2;y+=1.67)for(let k=-1;k<=1;k++){
     const tint=rnd()<.18?0x38588e:rnd()<.65?0xffba70:0xffe698;
     b.lit(tint,k*1.55,y,2.808,.83,.94,.045);
     b.lit(tint,2.51,y,k*1.61,.055,.94,.772);
     b.lit(tint,-2.51,y,k*1.61,.055,.94,.772)
   }
   return scenery(b,24);
 }
 const chalet=home(false,0xa84c5c),hotel=home(true,0x596598),mall=home(true,0x444476);
 const sPillar=parts();
 for(let side of [-1,1]){
   const X=side*7.52;
   sPillar.box(0xcfddef,X,10,0,.85,20,1.36);
   sPillar.box(0x667ec9,X,1,0,1.37,2,2);
   sPillar.lit(0xff345a,X,20.14,0,.44,.28,.44);
   sPillar.lit(0x3fe9ff,X-side*.28,10,.695,.093,19.5,.04);
   for(let direction of [-1,1])for(let f=0;f<6;f++){
     const end=3.5+3.45*f,ht=12.4+1.1*f;
     sPillar.box([0xe97587,0x93acf0,0xebefff][floor(f/2)],X,(ht+.46)/2,direction*.5*end,.112,hypot(end,ht-.46),.112,-direction*Math.atan2(end,ht-.46));
   }
 }
 sPillar.box(0xc8dfff,0,12.21,0,15,.9,1.3);
 sPillar.lit(0x68f7ff,0,12.13,.661,15,.11,.06);
 const bridge=scenery(sPillar,6);
 const bParcel=parts();
 bParcel.box(0xc53943,0,.4,0,.8,.8,.8);
 bParcel.lit(0xffcc34,0,.41,0,.169,.84,.83);bParcel.lit(0xffcc34,0,.414,0,.83,.85,.16);
 const parcel=scenery(bParcel,28);
 const bCup=parts();
 bCup.put('cup',0xfff9d1,0,.03,0,.46,1.03,.46);
 bCup.put('cup',0xe83433,0,.038,0,.448,.55,.448);
 bCup.put('drum',0x1d3c4e,0,.589,0,.523,.135,.523);
 bCup.put('drum',0x35626d,0,.689,0,.431,.11,.431);
 bCup.lit(0xffde52,.029,.109,.437,.131,.224,.056,0,0,-.62);
 bCup.lit(0xffde52,-.03,-.084,.433,.138,.236,.056,0,0,-.68);
 bCup.lit(0xffde52,0,.01,.44,.228,.066,.055);
 const cupBatch=scenery(bCup,12);
 const ringGeo=new T.RingGeometry(.702,.793,32);
 ringGeo.rotateX(-PI/2);
 const rings=add(gameWorld,new T.InstancedMesh(ringGeo,new T.MeshBasicMaterial({color:0xffe455,side:T.DoubleSide}),12));
 const halos=add(gameWorld,new T.InstancedMesh(new T.PlaneGeometry(3.27,3.27),new T.MeshBasicMaterial({map:lampTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),12));
 rings.frustumCulled=halos.frustumCulled=false;
 const hornWaves=Array.from({length:3},()=>mesh(gameWorld,new T.RingGeometry(.91,1,48),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,color:0x5afaff,depthWrite:false})));
 for(let ring of hornWaves)ring.rotation.x=-PI/2;
 const fleet=window.glebCars(T);
 const old=add(gameWorld,fleet.create('old')),bmw=add(gameWorld,fleet.create('bmw'));
 const traffic=[0x29bdb2,0xffdd77,0x994bae,0x3886e7,0xf5ebda,0xe34961,0xa6ddc9,0x9eb7ef].map((tint,i)=>add(gameWorld,fleet.create(i===4||i===7?'van':'traffic',tint)));
 const headlights=texture(196,244,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffffcd00');g.addColorStop(1,'#ffecad99');
   c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(.635*w,h);c.lineTo(.365*w,h);c.fill();
 });
 const beams=[-1,1].map(side=>{const a=mesh(gameWorld,new T.PlaneGeometry(3.41,7.44),new T.MeshBasicMaterial({map:headlights,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));a.rotation.x=-PI/2;return a});
// Сплошная лента трассы. Положение каждого поперечного среза меняется вместе с поворотами.
 const segment=2,sections=68;
 const cross=[
   [-91,-6.7,0xf3faff,.12,.12],[-6.7,-5.9,0xc0d9fc,.12,.025],
   [-5.9,-5.54,0x7584aa,.025,0],[-5.54,-5.4,0xfffcce,0,0],[-5.4,5.4,0x414d71,0,0],
   [5.4,5.54,0xfffcce,0,0],[5.54,5.9,0x7584aa,0,.025],[5.9,6.7,0xc0d9fc,.025,.12],[6.7,91,0xf3faff,.12,.12]
 ];
 for(let side of [-1,1]){
   cross.push([side*6.19,side*6.19,0xe04453,.08,.54,true],[side*6.19,side*6.71,0xf4fcff,.54,.54],
     [side*6.71,side*6.71,0x6584be,.55,.09]);
 }
 for(let lane of [-1,0,1])for(let s of [-1,1])cross.push([lane*LANE+s*.8-.16,lane*LANE+s*.8+.16,0x3c4869,.005,.005]);
 for(let s of [-1,1])cross.push([LANE*.5*s-.073,LANE*.5*s+.073,0xe1ecfc,.012,.012,null,true]);
 const posData=new Float32Array(12*cross.length*sections),colData=new Float32Array(posData.length),inds=[];
 for(let j=0;j<sections;j++)for(let k=0;k<cross.length;k++){
   const off=(j*cross.length+k)*4,row=cross[k],color=new T.Color(row[5]&&j%2?0xf9fcff:row[2]);
   for(let v=0;v<4;v++)color.toArray(colData,(off+v)*3);
   if(row[6]&&j%3)continue;
   inds.push(off,off+1,off+2,off+1,off+3,off+2)
 }
 const trackGeo=new T.BufferGeometry(),trackPoints=new T.BufferAttribute(posData,3).setUsage(T.DynamicDrawUsage);
 trackGeo.setIndex(inds);trackGeo.setAttribute('position',trackPoints);trackGeo.setAttribute('color',new T.BufferAttribute(colData,3));
 const track=mesh(gameWorld,trackGeo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 track.frustumCulled=false;
 const bend=s=>9.31*sin(s*.024+1.6)+3.79*sin(s*.053-1.11);
 const tangent=s=>.22344*cos(s*.024+1.6)+.20087*cos(s*.053-1.11);
 let roadBase=0,roadSlope=0;
 function road(s){return bend(dist+s)-roadBase-roadSlope*s}
 function heading(s){return -Math.atan(tangent(dist+s)-roadSlope)}
 function drawRoad(){
   roadBase=bend(dist);roadSlope=tangent(dist)*.61;
   const period=dist%(segment*6);let u=-12-period,a=road(u),index=0;
   for(let j=0;j<sections;j++){
     const v=u+segment,b=road(v);
     for(const [x0,x1,,h0,h1] of cross){
       trackPoints.setXYZ(index++,a+x0,h0,-u);trackPoints.setXYZ(index++,a+x1,h1,-u);
       trackPoints.setXYZ(index++,b+x0,h0,-v);trackPoints.setXYZ(index++,b+x1,h1,-v)
     }
     u=v;a=b
   }
   trackPoints.needsUpdate=true;
 }
 // Дорожные указатели размечены по условным часам пути.
 const roadSigns=[
   [37,'БЛАГОВЕЩЕНСК','СТАРТ',0], [GOAL*.244,'БИРОБИДЖАН','5 ЧАСОВ',1],
   [GOAL*.467,'ХАБАРОВСК','10 ЧАСОВ',2],[GOAL*.757,'УССУРИЙСК','15 ЧАСОВ',3],
   [GOAL-6,'ВЛАДИВОСТОК','20 ЧАСОВ',4],[GOAL+345,'С НОВЫМ 2027!','ГЛЕБ',5]
 ].map(([s,name,post,n])=>{
   const g=group(gameWorld),b=parts();
   const sign=texture(896,192,c=>{
     c.fillStyle=n===4?'#055763':'#174788';c.fillRect(0,0,896,192);
     c.strokeStyle='#e6feff';c.lineWidth=7;c.strokeRect(7,7,882,178);
     c.fillStyle='#ffdc59';c.beginPath();c.roundRect(25,34,168,124,13);c.fill();
     c.fillStyle='#132556';c.font='1000 38px Nunito,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(post,109,98,145);
     c.fillStyle='#fffef1';c.font='700 75px Unbounded,Arial';c.fillText(name,493,100,566);
     c.beginPath();c.moveTo(828,145);c.lineTo(828,55);c.lineTo(801,85);c.moveTo(828,55);c.lineTo(855,85);c.lineWidth=13;c.stroke()
   });
   mesh(g,new T.PlaneGeometry(10.24,2.18),new T.MeshBasicMaterial({map:sign}),0,7.15,.22);
   b.box(0x2a4664,0,7.15,0,10.43,2.3,.263);b.box(0xe4f7ff,0,8.35,0,10.55,.18,.36);
   b.box(0x46709d,0,6.08,0,13,.281,.26);
   for(let side of [-1,1])b.box(0x536481,6.16*side,3.54,0,.236,7,.36);
   for(let i=0;i<17;i++)b.put('gem',[0xff5469,0xffdf60,0x73edff][(i+n)%3],(i-8)*.692,5.91-.33*sin(i/16*PI),.052,.124,.193,.124,0,0,0,true);
   b.made(g);
   return {g,s,name,n}
 });
 const fieldSites=Array.from({length:73},()=>({w:rnd(),f:rnd(),m:rnd(),n:rnd(),a:rnd()}));
 function drawScenery(){
   let lightN=0;
   const base=floor(dist/5);
   for(let i=base-3;i<=base+22;i++){
     let site=fieldSites[(i+73*32)%73],s=i*5-dist;
     for(let side of [-1,1]){
       const shift=side>0?2:0,dx=road(s+shift),z=-(s+shift);
       const overWater=i*5>GOAL-180;
       if(overWater&&i%10===0&&side===1)bridge.put(dx,0,z,heading(s),1.04);
       if(i%3===0){
         const px=dx+side*7.1;
         poles.put(px,0,z,side>0?PI:0);
         painter.position.set(px-side*1.52,5.74,z+.21);
         painter.scale.setScalar(1.0);painter.rotation.set(0,0,0);painter.updateMatrix();
         lamps.setMatrixAt(lightN++,painter.matrix);
       }
       if(!overWater){
         banks.put(dx+side*7.82,.15,z,0,1.31,1.15*site.f+.54,1.95);
         const wave=(i+43)%18,suburb=wave<6||(i*5>GOAL*.4&&i*5<GOAL*.54);
         if(suburb){
           const building=i*5>GOAL*.4?(wave%2===0?hotel:mall):chalet;
           if((i+side)%2===0)building.put(dx+side*(12.56+site.w*1.3),0,z,0,1.12,1+site.n*.6,1.42);
         }
         if(!suburb||i%2===0){
           const size=1.04+site.a*.72;
           (i%2===0?xmas:fir).put(dx+side*(8.4+site.w*.78),.14,z,.42*site.f,size)
         }
         fir.put(dx+side*(18+9*site.m),.15,z,0,1.58+1.65*site.f);
         if(!suburb)fir.put(dx+side*(12.3+3.45*site.w),.12,z+site.a*2.7,.176,1.61+.84*site.n);
         if(i%6===2)parcel.put(dx+side*7.32,.76,z-.83,.26+.36*site.w,1.19)
       }else{
         if(i%2===0){
           const bld=site.n<.42?mall:hotel;
           bld.put(dx+side*(23+11*site.a),-3,z,.08*site.w,1.47,.65+site.w*1.92,1.29)
         }
         if(i%3===1)xmas.put(dx+side*8.46,.12,z,.2,1.37)
       }
     }
   }
   lamps.count=lightN;lamps.instanceMatrix.needsUpdate=true;
   for(const {g,s} of roadSigns){
     const u=s-dist;g.visible=u>-6&&u<111;
     if(g.visible)g.position.set(road(u),0,-u);
   }
 }
 // Миниатюрная сцена выдачи машины.
 const podium=group(scene),stageBase=parts();
 stageBase.put('drum',0x16385d,0,-.254,0,3.92,.42,3.92);
 stageBase.put('drum',0x56e7ff,0,-.132,0,3.98,.067,3.98,0,0,0,true);
 stageBase.put('drum',0xdce9ff,0,-.052,0,3.96,.104,3.96);
 stageBase.put('drum',0x21395e,0,-.59,0,57,.19,57);
 for(let i=0;i<36;i++){
   const a=TAU*(i+.22)/36,r=25+3*(i%3),cx=sin(a)*r,cz=cos(a)*r;
   const tree=i%3===1,h=tree?5.4:2.4+8.36*rnd();
   if(tree){
     for(let q=0;q<3;q++){
       stageBase.put('cone',0x076975,cx,1.13+q*1.29,cz,2.17-q*.42,3.36,2.17-q*.42);
       stageBase.put('cone',0xe8ffff,cx,1.47+q*1.29,cz,1.89-q*.42,3.24,1.89-q*.42)
     }
     stageBase.put('gem',0xffd637,cx,5.67,cz,.49,.79,.49,0,0,0,true)
   }else{
     stageBase.box(0x233d6f,cx,h/2-.49,cz,4.23,h,5.46,0,a);
     for(let j=.49;j<h-1;j+=1.38)for(let k=-1;k<=1;k++){
       stageBase.lit(k===0?0xffab68:0xffe589,cx-sin(a)*2.76+cos(a)*1.12*k,j,cz-cos(a)*2.76-sin(a)*1.12*k,.502,.59,.071,0,a)
     }
   }
 }
 for(let i=0;i<75;i++){
   let a=i/75*TAU;
   stageBase.put('gem',[0xffce36,0xff557e,0x82e9ff][i%3],19*sin(a),5.22-.61*cos(a*8),19*cos(a),.21,.33,.21,0,0,0,true)
 }
 stageBase.made(podium);
 const gleb=group(podium),clothes=parts();
 const glebShadow=mesh(podium,new T.PlaneGeometry(1.63,.98),new T.MeshBasicMaterial({
   map:radial('#0a2245bb','#19326188'),transparent:true,opacity:.77,depthWrite:false
 }));
 glebShadow.rotation.x=-PI/2;
 clothes.put('drum',0xe3333e,0,.724,0,.42,.811,.42);
 clothes.put('drum',0x132347,0,.497,0,.432,.119,.432);
 clothes.box(0xffbb39,0,.5,.443,.17,.118,.074);
 for(let j=0;j<2;j++)clothes.put('ball',0xffe399,0,.721+j*.147,.43,.042,.041,.033);
 clothes.put('drum',0xffbe38,0,1.068,0,.46,.19,.455);
 for(let k of [-1,1]){
   clothes.box(0x1b2b51,.21*k,.26,0,.288,.46,.31);
   clothes.box(0x192138,.21*k,.089,.056,.335,.203,.49);
   clothes.put('drum',0xf0434e,.552*k,.912,0,.126,.648,.13,0,0,-k*1.021);
   clothes.put('ball',0xffd65d,.875*k,1.09,0,.195,.181,.172);
 }
 clothes.lit(0xffea95,.872,1.406,0,.119,.614,.12);
 clothes.lit(0xffea95,1.006,1.517,0,.19,.119,.16);
 clothes.put('drum',0xfdb928,.879,1.86,0,.229,.145,.22,PI/2);
 clothes.put('drum',0x2b4979,.879,1.86,.078,.094,.038,.093,PI/2);
 clothes.made(gleb);
 const portrait=new T.CanvasTexture(face);portrait.colorSpace=T.SRGBColorSpace;
 const head=mesh(gleb,new T.PlaneGeometry(1.91*face.width/face.height,1.91),new T.MeshBasicMaterial({map:portrait,alphaTest:.14}),0,2.067,.31);
 const snowGeo=new T.BufferGeometry(),snowDots=new Float32Array(365*3);
 for(let i=0;i<snowDots.length;i+=3){snowDots[i]=rnd()*34-17;snowDots[i+1]=rnd()*15;snowDots[i+2]=rnd()*59-50}
 snowGeo.setAttribute('position',new T.BufferAttribute(snowDots,3));
 const snow=add(scene,new T.Points(snowGeo,new T.PointsMaterial({map:snowTex,color:0xffffff,size:.099,transparent:true,opacity:.93,depthWrite:false})));
 snow.frustumCulled=false;
 function flurry(dt){
   for(let i=0;i<snowDots.length;i+=3){
     snowDots[i]+=.37*sin(clock+i)*dt;snowDots[i+1]-=(1.34+.515*sin(i))*dt;snowDots[i+2]+=dt*speed*.6;
     if(snowDots[i+1]<0)snowDots[i+1]+=15;
     if(snowDots[i+2]>11)snowDots[i+2]-=60
   }
   snowGeo.attributes.position.needsUpdate=true;
 }
const sparks=[],bursts=[],captions=[],tail=[],point=V();
 function screen(a,b,c){point.set(a,b,c).project(camera);return [(1+point.x)*W*.5,(1-point.y)*H*.5]}
 function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 function poly(c,color,...coords){c.fillStyle=color;c.beginPath();for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.closePath();c.fill()}
 function flash(x,y,color,n=18,force=1){
   for(let j=0;j<n;j++){
     let a=j/n*TAU+.11*rnd(),v=(59+88*rnd())*force;
     sparks.push({x,y,vx:cos(a)*v,vy:sin(a)*v-43,w:1.75+2.55*rnd(),c:j%3===0?'#fff':color,life:.31+.39*rnd(),t:0})
   }
 }
 function show(line,color='#fff4a8'){
   captions.length=0;captions.push({line,color,t:0})
 }
 function fireworks(){
   const tint=['#ff7172','#ffdb62','#95fbff','#f99cfb','#f4f4ff'][floor(5*rnd())];
   const u=(.09+.82*rnd())*W,v=(.09+.24*rnd())*H;
   for(let i=0;i<39;i++){
     let a=i/39*TAU,v0=H*(.047+.09*rnd());
     bursts.push({x:u,y:v,vx:sin(a)*v0,vy:cos(a)*v0,c:i%5===0?'#fff':tint,t:0,life:1.03+.389*rnd()})
   }
   if(mode==='present'||mode==='outro'||rnd()>.79)sfx('boom')
 }
 function bubble(line,seconds=2.12,loud=false){
   speech=seconds;ui.quote.hidden=false;ui.quote.className='gl-quote'+(loud?' horn':'');copy(ui.quote,line);
   void ui.quote.offsetWidth;ui.quote.classList.add('gl-pop');
 }
 function note(line,seconds=1.5){
   reminder=seconds;ui.note.hidden=false;copy(ui.note,line);
 }
 function banner(line,sub){
   ui.banner.hidden=false;copy(ui.banner,line);const slot=document.createElement('small');slot.textContent=sub;ui.banner.append(slot)
 }
 function rgb(a,b,v){
   return 'rgb('+[16,8,0].map(n=>Math.round(mix((a>>n)&255,(b>>n)&255,v))).join(',')+')'
 }
 const stars=Array.from({length:196},()=>[rnd(),rnd()*.32,.4+1.24*rnd()]);
 let paintedSky=-1;
 function horizon(){
   night=ease(progress*1.72-.33);
   const detail=floor(night*64);
   if(paintedSky===detail)return;
   paintedSky=detail;
   const blend=(a,b)=>rgb(a,b,night),c=sky,h=H*.345;
   scene.fog.color.setStyle(blend(0xffc4a4,0x6174bc));
   worldLight.intensity=1.89-.45*night;
   sun.intensity=1.84-.5*night;rim.intensity=1.27+.54*night;
   track.material.color.setStyle(blend(0xffffff,0xb8c3f5));
   const skyGrad=c.createLinearGradient(0,0,0,h*1.1);
   skyGrad.addColorStop(0,blend(0x28255c,0x050a32));skyGrad.addColorStop(.38,blend(0x874273,0x142778));
   skyGrad.addColorStop(.69,blend(0xfd827a,0x4a53a1));skyGrad.addColorStop(1,blend(0xffdd9d,0x818ad4));
   c.fillStyle=skyGrad;c.fillRect(0,0,W,H);
   c.globalAlpha=.4+.53*night;
   for(let [u,v,r] of stars)dot(c,u*W,v*H,r,'#ecffff');
   c.globalAlpha=1;
   let cx=W*(.68+.12*tall),cy=h*(.61+.62*night),r=H*.049;
   const glow=(x,y,r,tint)=>{
     const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,tint);g.addColorStop(1,'#ffffdd00');
     c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
   };
   c.globalAlpha=1-night;glow(cx,cy,r*3.1,'#ffb554c9');dot(c,cx,cy,r,'#fff5b0');
   c.globalAlpha=night;
   const moonX=W*.73,moonY=h*.515;glow(moonX,moonY,r*2.7,'#abe6ff77');
   dot(c,moonX,moonY,r*.71,'#fffdd1');dot(c,moonX-r*.18,moonY+r*.159,r*.218,'#ebebca');
   dot(c,moonX+r*.21,moonY-r*.2,r*.137,'#ebebca');
   c.globalAlpha=1;
   for(let layer=0;layer<3;layer++){
     const up=layer<1?blend(0xde8b91,0x354787):blend(0xba6a88,0x273971);
     const low=layer<1?blend(0xc77088,0x273579):blend(0x9f5477,0x192f66);
     const cap=blend(0xffdebc,0xc0cef3);
     const step=max(74,H*.129),base=h*(1.16+.126*layer);
     for(let i=-1;i<W/step+3;i++){
       let x0=step*(i-.61+.37*layer),top=base-(.26+.089*sin(i*1.72+3.26*layer)+.134*cos(4.29*i+layer))*h;
       const dh=base-top;
       poly(c,up,x0-step,base,x0,top,x0+step,base);
       poly(c,low,x0,top,x0+step,base,x0+step*.058,base);
       poly(c,cap,x0-step*.33,top+dh*.33,x0,top,x0+step*.36,top+dh*.36,x0+step*.076,top+dh*.227,x0,top+dh*.312,x0-step*.149,top+dh*.214)
     }
   }
   c.fillStyle=blend(0xaf6b87,0x273a73);c.fillRect(0,h*1.29,W,H);
   if(night>.2){
     c.globalAlpha=night;
     for(let i=0;i<67;i++){
       const w=W/66,left=i*w,top=h*(.904+.116*sin(i*34.7)+.043*cos(i*27));
       c.fillStyle=i%3===0?'#263775':'#344382';c.fillRect(left,top,w+1,h*.65);
       for(let j=0;j<5;j++){
         c.fillStyle=(j+i)%2===0?'#ffcd82':'#708bca';c.fillRect(left+w*.21,top+4+j*5,min(3,w*.28),2);
       }
     }
     c.globalAlpha=1
   }
 }
 function driver(){
   const c=mirror,w=360,h=230;
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#386298');g.addColorStop(.54,'#c7e9f9');g.addColorStop(1,'#274071');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   for(let k=0;k<8;k++){
     const width=13+(clock*2+k)%4*4,s=(k%2?1:-1);
     let xx=180+s*(80+(k*37+clock*35)%125),y=112+sin(xx)*24;
     poly(c,'#376075',xx,y-width*2,xx+width,y,xx-width,y);
     poly(c,'#d7f4ff',xx,y-width*2,xx+width*.73,y-width*.71,xx-width*.73,y-width*.71)
   }
   poly(c,'#112742',0,0,45,0,65,h,0,h);poly(c,'#112742',w,0,w-45,0,w-65,h,w,h);
   c.fillStyle='#19283f';c.beginPath();c.roundRect(104,35,150,197,36);c.fill();
   c.save();c.translate(180-steer*12+sin(clock*2)*4+shake*14*sin(clock*48),121+2*sin(8*clock)+4*sin(19*clock)+shake*16*cos(clock*42));
   c.rotate(steer*.093+.049*sin(clock*3.19)+(speech>0?.039*sin(clock*18):0));
   c.fillStyle='#e9363f';c.beginPath();c.roundRect(-123,65,246,154,64);c.fill();
   c.fillStyle='#ffcb39';c.beginPath();c.roundRect(-91,71,182,32,14);c.fill();
   const hh=237+(speech>0?9*sin(clock*16):0)+(boost>0?11:0),ww=hh*face.width/face.height;
   c.drawImage(face,-ww*.5,-hh*.57,ww,hh);c.restore();
   if(boost>0){
     c.strokeStyle='#ffec66';c.lineWidth=7;
     for(let i of [-1,1]){c.beginPath();c.moveTo(180+104*i,84);c.lineTo(180+136*i,60);c.moveTo(180+98*i,58);c.lineTo(180+112*i,27);c.stroke()}
   }
   c.strokeStyle='#071630';c.lineWidth=19;c.beginPath();c.ellipse(180+steer*21,272,151,73,0,PI,TAU);c.stroke();
   for(let i of [-1,1]){dot(c,180+steer*21+128*i,229+i*steer*31,24,'#0d284c');dot(c,180+steer*21+128*i,226+i*steer*31,20,'#ffce42')}
 }
 function hud(){
   const parade=mode==='parade',sec=ceil(parade?max(0,PARADE-elapsed):max(0,60-driveTime));
   copy(ui.time,sec===60?'1:00':'0:'+String(sec).padStart(2,'0'));
   ui.row.classList.toggle('gl-warn',sec<=8);
   copy(ui.trip,parade?celebrationCups:floor(progress*20));copy(ui.total,parade?' кофе':'/ 20 ч');
   ui.rail.style.width=((parade?elapsed/PARADE:progress)*100)+'%';
   copy(ui.speed,Math.round(speed*4.12));
   copy(ui.cups,cups+celebrationCups);
   ui.chip.classList.toggle('turbo',boost>0||heat>1.92);
   if(boostReady>0){
     ui.cd.style.height=(100*boostReady/CD)+'%';ui.blast.classList.add('cool');copy(ui.label,ceil(boostReady)+' с')
   }else{
     ui.cd.style.height='0%';ui.blast.classList.remove('cool');copy(ui.label,'ГУДОК')
   }
   ui.quote.hidden=speech<=0;ui.note.hidden=reminder<=0;
   driver()
 }
 function paintFX(dt){
   const c=fx;c.clearRect(0,0,W,H);
   if(nextFire<=clock&&(mode==='present'||mode==='parade'||mode==='outro'||progress>.75&&mode==='drive')){
     fireworks();nextFire=clock+(mode==='drive'?1.31:.271)+rnd()*.29
   }
   for(let i=bursts.length-1;i>=0;i--){
     const b=bursts[i];b.t+=dt;
     if(b.t>=b.life){bursts.splice(i,1);continue}
     b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=dt*H*.105;
     c.strokeStyle=b.c;c.lineWidth=max(1.7,H*.0023);c.globalAlpha=1-(b.t/b.life)**2;
     c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-b.vx*.12,b.y-b.vy*.12);c.stroke()
   }
   c.globalAlpha=1;
   if(boost>0&&moving()){
     let radius=hypot(W,H)*.53,g=c.createRadialGradient(W/2,H*.49,0,W/2,H*.49,radius);
     g.addColorStop(.44,'#43eeff00');g.addColorStop(1,'#35e3ff74');c.fillStyle=g;c.fillRect(0,0,W,H);
     c.strokeStyle='#cfffffcd';c.lineWidth=2;
     for(let k=0;k<43;k++){
       let a=k*.73,d=(clock*1.85+k*.31)%.56+.37;c.beginPath();c.moveTo(W*.5+d*cos(a)*W,H*.47+d*sin(a)*H);
       c.lineTo(W*.5+(d-.131)*cos(a)*W,H*.47+(d-.131)*sin(a)*H);c.stroke()
     }
   }
   if(hurt>.85){c.fillStyle='rgba(255,60,37,'+(.34*clamp((hurt-.85)*2))+')';c.fillRect(0,0,W,H)}
   if(moving()&&speed>5){
     const smoke=boost>0?'#7ceaff':'#e5f5ff';
     const rear=mode==='parade'?bmw:old;
     for(const side of [-1,1]){
       let [u,v]=screen(rear.position.x+.749*side+.37*steer,.19,2.185);
       if(rnd()<.42+abs(steer)*.61+(boost>0?.65:0))tail.push({x:u,y:v,side,t:0,c:smoke,vx:side*(8+35*rnd())+vx*-4})
     }
   }
   for(let i=tail.length-1;i>=0;i--){
     const b=tail[i];b.t+=dt;
     if(b.t>.44){tail.splice(i,1);continue}
     c.globalAlpha=.7*(1-b.t/.44);b.x+=b.vx*dt;b.y+=dt*H*.22;
     dot(c,b.x,b.y,(b.t+.08)*H*.046,b.c)
   }
   for(let i=sparks.length-1;i>=0;i--){
     const b=sparks[i];b.t+=dt;
     if(b.t>=b.life){sparks.splice(i,1);continue}
     c.globalAlpha=1-b.t/b.life;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=226*dt;
     c.fillStyle=b.c;c.fillRect(b.x,b.y,b.w,b.w*1.47)
   }
   c.globalAlpha=1;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
   for(let i=captions.length-1;i>=0;i--){
     const b=captions[i];b.t+=dt;if(b.t>1.04){captions.splice(i,1);continue}
     c.globalAlpha=clamp((1.04-b.t)*3);c.font='700 '+clamp(.05*W,15,28)+'px Unbounded,Arial';
     const y=H*(.54-.121*b.t);
     c.lineWidth=5;c.strokeStyle='#0a1b47';c.strokeText(b.line,W/2,y,W*.79);c.fillStyle=b.color;c.fillText(b.line,W/2,y,W*.79)
   }
   c.globalAlpha=1;
   if(glare>0){c.fillStyle='rgba(255,248,209,'+clamp(glare)+')';c.fillRect(0,0,W,H)}
 }
const keys=new Set(),holds=new Map();let drag=null;
 function interactive(){return moving()&&!root.hidden&&!root.inert}
 function release(){
   keys.clear();holds.clear();drag=null;
   for(let b of stage.querySelectorAll('button'))b.classList.remove('held');
 }
 window.addEventListener('blur',release);
 document.addEventListener('visibilitychange',release);
 window.addEventListener('keydown',e=>{
   if(!interactive()||!['KeyA','KeyD','ArrowLeft','ArrowRight','Space'].includes(e.code)||e.ctrlKey||e.altKey||e.metaKey||e.target?.tagName==='INPUT')return;
   e.preventDefault();
   if(e.code==='Space'){if(!e.repeat)horn();return}
   keys.add(e.code);drag=null;
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 for(const b of stage.querySelectorAll('[data-turn]')){
   b.addEventListener('pointerdown',e=>{
     if(!interactive())return;
     e.preventDefault();drag=null;holds.set(e.pointerId,Number(b.dataset.turn));b.classList.add('held');
     b.setPointerCapture(e.pointerId)
   });
   for(const kind of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(kind,e=>{
     holds.delete(e.pointerId);b.classList.remove('held')
   })
 }
 ui.blast.addEventListener('pointerdown',e=>{e.preventDefault();if(interactive())horn()});
 ui.blast.addEventListener('click',e=>{if(e.detail===0&&interactive())horn()});
 stage.addEventListener('pointerdown',e=>{
   if(!interactive()||drag||e.target.closest('button'))return;
   e.preventDefault();stage.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,x0:x,mx:e.clientX,goal:x}
 });
 stage.addEventListener('pointermove',e=>{
   if(drag?.id===e.pointerId)drag.goal=clamp(drag.x0+13.8*(e.clientX-drag.mx)/min(W,H),-LIMIT,LIMIT)
 });
 for(const kind of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(kind,e=>{
   if(drag?.id===e.pointerId)drag=null
 });
 let route=[],currentRow=0;
 function loadRoad(){
   route=[];currentRow=0;
   const safe=[0,-1,0,1,1,0,-1,0,-1,0,1,0,1,1,0,-1,0,1,0,-1,-1,0,1,0,-1,0];
   for(let i=0;i<safe.length;i++){
     const d=50+48*i;
     const lane=safe[i];
     const blocked=[-1,0,1].filter(l=>l!==lane);
     if(i%3!==0||i===0)blocked.splice(i%2,1);
     route.push({d,lane,coffee:true,cars:blocked.map((l,j)=>({x:l*LANE,id:i*2+j,van:(i*2+j)%8===4||(i*2+j)%8===7,cleared:false,bumped:false,passed:false,side:l||1,fly:0}))})
   }
   for(let i=0;i<12;i++)route.push({d:GOAL+36+28*i,lane:[0,-1,0,1,0,1,0,-1,-1,0,1,0][i],coffee:true,cars:[]})
 }
 function horn(){
   if(boostReady>0||!moving())return;
   boostReady=CD;boost=2.55;blasts++;shake=.17;hurt=0;glare=.18;
   bubble('Да пошли вы нахуй!',2.24,true);sfx('horn');sfx('rev');show('ТУРБО!','#95fbff')
 }
 const chatter=[
   'Тройка, жди! Я уже лечу!',
   'Двадцать часов? Да я пешком дойду!',
   'Вам направо. Мне — за BMW.',
   'Друзья подождут. Тройка — нет!',
   'Где там моя красавица?!',
   'Гуляйте без меня, я влюбился!',
   'Слышите? Это она меня зовёт!',
   'Владик, встречай! Глеб на месте!'
 ];
 let nextLine=0;
 function drink(){
   if(mode==='drive')cups++;else celebrationCups++;
   heat=min(5,heat+3.26);sfx('good');show(mode==='drive'?'Кофе + газ!':'+1 кофе');
   const [u,v]=screen(x,1.4,-1.7);flash(u,v,'#ffb526')
 }
 function obstacle(car,delta){
   const z=.74*delta,diff=abs(car.x-x),canPush=boost>0&&z<29&&z>-2;
   if(car.passed||car.cleared||car.bumped)return;
   if(canPush){
     car.side=car.x<x?-1:1;car.cleared=true;
     const [u,v]=screen(car.x+road(z),1.25,-z);
     flash(u,v,'#88faff');sfx('whoosh');
     return
   }
   if(z<(car.van?4.08:3.74)&&z>-2.73&&diff<1.78&&hurt<=.08){
     car.side=car.x<x?-1:1;car.bumped=true;hits++;hurt=1.29;shake=.89;heat=0;speed=6.9;
     const [u,v]=screen(x,1.2,-2.36);
     sfx('hit');sfx('drift');flash(u,v,'#ff8032',26,1.4);
     show('Ой, бампер!','#ff9d98');
     if(hits%3===1&&boostReady<=0)bubble('Ну-ка, дай им гудка!',1.94);
     return
   }
   if(z<-2.83){
     passes++;car.passed=true;
     const close=diff<2.56;
     heat=min(5,heat+(close?2.16:1.04));
     if(close){sfx('dash');show('Лихой обгон!','#9ef8ff')}
   }
 }
 function advance(dt){
   const left=keys.has('KeyA')||keys.has('ArrowLeft')||[...holds.values()].includes(-1);
   const right=keys.has('KeyD')||keys.has('ArrowRight')||[...holds.values()].includes(1);
   const input=drag?clamp((drag.goal-x)*1.12,-1,1):Number(right)-Number(left);
   steer=mix(steer,input,1-exp(-dt*13));
   vx=mix(vx,input*(mode==='parade'?11.8:10.45),1-exp(-dt*(drag?19:14)));
   // Поперечный уклон зимнего шоссе и инерция на повороте. Если бросить руль,
   // машину плавно потянет к обочине, на которой снег замедлит движение.
   const inertia=(tangent(dist)-tangent(dist+2))*speed*.81;
   const crown=(x<-.29?-1:1)*(.46+.13*abs(x));
   const slide=drag?0:(inertia+crown)*(1-.88*abs(input));
   x=clamp(x+(vx+slide)*dt,-LIMIT,LIMIT);
   if(abs(x)>LIMIT-.015&&abs(input)>.93){
     if(drift<=0){sfx('drift');drift=1.65}
     heat=max(0,heat-dt)
   }
   const behind=abs(x)>3.96&&boost<=0;
   const target=mode==='parade'?(boost>0?36:28)+heat*.46:boost>0?34.4:hurt>.33?8.8:behind?11:20.3+heat*1.29;
   speed=mix(speed,target,1-exp(-dt*(target>28?5.8:3.56)));
   dist+=dt*speed;
   while(route[currentRow]&&route[currentRow].d<dist-21)currentRow++;
   for(let i=currentRow;i<route.length;i++){
     const row=route[i],delta=row.d-dist;
     if(delta>74)break;
     if(row.coffee&&delta<3.12&&delta>-2&&abs(x-row.lane*LANE)<1.61){
       row.coffee=false;drink()
     }
     for(const car of row.cars){
       obstacle(car,delta);
       if(car.cleared||car.bumped)car.fly+=dt
     }
   }
   if(mode==='drive'){
     driveTime=min(60,driveTime+dt);if(driveTime>=60-1e-8)driveTime=60;progress=clamp(dist/GOAL);
     const sec=ceil(60-driveTime);
     if(lastSecond!==sec&&sec<=8&&sec>0)sfx('tick');lastSecond=sec;
     if(speech<=0&&clock>nextLine){
       bubble(chatter[min(chatter.length-1,1+floor(progress*7))],2.65);
       nextLine=clock+5.73
     }
     if(progress>=1)present();
     else if(driveTime>=60)fail();
   }else if(mode==='parade'){
     if(speech<=0&&elapsed>5.5&&speechNo===0){bubble('С Новым годом, малышка!',3.2);speechNo++}
     if(elapsed>=PARADE){
       mode='outro';elapsed=0;finishX=x;release();boost=0;captions.length=0;stage.classList.add('gl-movie');
       sfx('drift');bubble('А я ведь просто забрать её хотел…',3.3);
       banner('Это моя тройка!','Владивосток • 2027');
     }
   }
 }
 function present(){
   mode='present';elapsed=0;glare=1;dist=GOAL;speed=boost=hurt=shake=heat=0;x=steer=vx=0;
   stage.classList.add('gl-movie','gl-key');release();sparks.length=captions.length=tail.length=0;
   bmw.userData.ribbon.visible=true;bmw.userData.ribbon.scale.setScalar(1);
   gameWorld.visible=false;podium.visible=true;podium.add(bmw);bmw.position.set(.22,0,0);bmw.rotation.set(0,0,0);
   gleb.visible=true;gleb.scale.setScalar(1);gleb.position.set(1.86,0,-.52);
   bubble('Блин… Она ещё красивее, чем на фото!',3.42);
   banner('Дождался!','BMW 3 • Владивосток');
   sfx('win');sfx('engine',-1)
 }
 function parade(){
   mode='parade';elapsed=0;glare=1;speed=19;boostReady=0;heat=0;shake=0;
   podium.visible=false;gameWorld.add(bmw);gameWorld.visible=true;release();ui.banner.hidden=true;
   stage.classList.remove('gl-movie','gl-key');
   bubble('Первые 12 секунд за рулём моей BMW!',3.1);
   note('Собери кофе на мосту!',2.65);
   sfx('rev')
 }
 function fail(){
   mode='loss';elapsed=0;stage.classList.add('gl-movie');release();finishX=x;boost=0;
   ui.quote.hidden=false;bubble('Уже полночь?! А как же тройка?!',3.6);
   banner('Порт закрылся!', 'Попробуй ещё раз');
   sfx('drift');sfx('bad')
 }
 function end(won){
   mode='done';speed=0;sfx('engine',-1);release();
   finish({won,title:won?'Тройка у Глеба!':'Чуть не успел!',
     stats:[['Путь',(won?'20':(progress*20).toFixed(1).replace('.',','))+' из 20 ч'],
       ['Обгоны',passes],['Стаканы кофе',cups+celebrationCups],['Послал всех',blasts+' '+(blasts%10>1&&blasts%10<5?'раза':'раз')]]})
 }
 function step(dt){
   clock+=dt;elapsed+=dt;
   heat=max(0,heat-dt*1.07);boost=max(0,boost-dt);boostReady=max(0,boostReady-dt);
   shake=max(0,shake-dt*1.86);hurt=max(0,hurt-dt);glare=max(0,glare-dt*2.7);drift=max(0,drift-dt);
   speech=max(0,speech-dt);reminder=max(0,reminder-dt);
   if(moving())advance(dt);
   else if(mode==='present'){
     if(elapsed>3.74&&bmw.userData.ribbon.visible){
       bmw.userData.ribbon.visible=false;stage.classList.remove('gl-key');sfx('whoosh');sfx('chime');
       bubble('Ключи сюда, я за руль!',1.5)
     }
     if(elapsed>=5.14)parade()
   }else if(mode==='outro'||mode==='loss'){
     speed=max(0,speed-dt*22);dist+=speed*dt;
     x=mix(finishX,0,ease(elapsed/1.26));steer=sin(elapsed*3)*max(0,1-elapsed);
     if(elapsed>3.23)end(mode==='outro')
   }
 }
function drawRows(){
   for(let v of traffic)v.visible=false;
   let coffeeN=0;
   for(let i=currentRow;i<route.length;i++){
     const row=route[i],delta=row.d-dist;
     if(delta>145)break;
     if(row.coffee&&delta>-6&&delta<102&&mode!=='loss'){
       const cx=road(delta)+row.lane*LANE,cy=1.185+.151*sin(clock*4.22+i);
       cupBatch.put(cx,cy,-delta,.298*sin(clock*3+i),1.08,1.08,1.08,0,sin(clock*4.24+i)*.104);
       painter.position.set(cx,.034,-delta);painter.rotation.set(0,0,0);painter.scale.setScalar(1.19+.108*sin(clock*5.42+i));painter.updateMatrix();
       rings.setMatrixAt(coffeeN,painter.matrix);
       painter.position.set(cx,cy,-delta-.28);painter.scale.setScalar(1.05);painter.updateMatrix();halos.setMatrixAt(coffeeN,painter.matrix);
       coffeeN++;
     }
     if(mode!=='drive')continue;
     for(let car of row.cars){
       let u=delta*.74;
       const t=ease(car.fly/.47);if(u<-7||u>106||t===1)continue;
       const v=traffic[car.id%traffic.length];
       v.visible=true;
       v.position.set(road(u)+mix(car.x,8.7*car.side,t),.73*sin(PI*t),-u);
       v.rotation.set(.16*sin(PI*t),heading(u)-t*car.side*1.24,-car.side*.42*sin(PI*t));
       v.userData.drive(dist*.26,t*car.side,car.bumped,false)
     }
   }
   rings.count=halos.count=coffeeN;rings.instanceMatrix.needsUpdate=halos.instanceMatrix.needsUpdate=true;
 }
 function showCar(){
   const t=elapsed,turn=ease(t/4.42),zoom=ease((t-4.1)/1.15);
   const angle=mix(.96,.293,turn)+zoom*2.85;
   camera.fov=mix(43,54,tall);
   const r=min(17.5,max(8.69,3.54/(camera.aspect*Math.tan(camera.fov*PI/360))))+zoom*1.1-.31*sin(turn*PI);
   camera.position.set(sin(angle)*r,2.52+1.12*turn+zoom*1.47,-cos(angle)*r);
   camera.lookAt(.44,mix(.9,1.15,tall),.22);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   const go=ease((t-3.72)/.83);
   gleb.visible=go<.99;
   gleb.position.set(mix(2.11,.44,go),abs(sin(t*4.24))*.21+go*.69,mix(1.34,.04,go));
   glebShadow.position.set(gleb.position.x,.014,gleb.position.z);glebShadow.scale.setScalar(1-go);
   gleb.scale.setScalar(.955*(1-go));
   gleb.rotation.y=Math.atan2(camera.position.x-gleb.position.x,camera.position.z-gleb.position.z);
   gleb.rotation.z=sin(t*5.15)*.086;head.rotation.z=.074*sin(t*4.12);
   bmw.userData.drive(0,0,false,false)
 }
 function chaseCamera(){
   const ending=mode==='loss'||mode==='outro',close=ending?ease(elapsed/1.82):0;
   let tilt=mix(.216,.205,tall),z=mix(9.71,11.87,tall)*max(1,.423/camera.aspect);
   const y=z*mix(.452,.519,tall);
   camera.fov=mix(53,64,tall)+ease(boost/.55)*5.05;
   const py=y+.021*sin(clock*7.9);
   camera.position.set(x*.78+shake*.28*sin(clock*87),mix(py,py*.72,close)+shake*.12*cos(clock*62),z*(1-.225*close));
   camera.rotation.set(-tilt-.086*close,heading(4)*.38,-steer*.027+shake*sin(clock*64)*.057);
   camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 }
 function onRoad(){
   for(let batch of batches)batch.count=0;
   drawRoad();drawScenery();drawRows();
   for(let batch of batches)batch.upload();
   const isOld=mode==='drive'||mode==='loss',car=isOld?old:bmw,turn=heading(0);
   old.visible=isOld;bmw.visible=!isOld;
   const ending=mode==='loss'||mode==='outro',close=ending?ease(elapsed/1.52):0;
   const yaw=turn-.204*steer+.16*shake*sin(clock*35)+(mode==='outro'?2.63:-.91)*close;
   car.position.set(x,.013*sin(clock*27),0);
   car.rotation.set(0,yaw,-.052*steer+shake*.053*cos(clock*33));
   car.userData.drive(dist,steer,hurt>0||ending,boost>0);
   for(let i=0;i<2;i++){
     const beam=beams[i];
     beam.visible=!ending;
     beam.position.set(x-sin(yaw)*5.63+(i?1.09:-1.09),.046,-5.67);
     beam.rotation.set(-PI/2,0,yaw,'YXZ');
     beam.material.opacity=.24+.69*night
   }
   for(let i=0;i<hornWaves.length;i++){
     const age=(2.55-boost-i*.22)/.96;
     const o=hornWaves[i];o.visible=age>=0&&age<1;
     if(o.visible){o.position.set(x,.32,-1.4);o.scale.setScalar(1+age*18);o.material.opacity=.83*(1-age)}
   }
   chaseCamera()
 }
 function resize(){
   W=max(1,root.clientWidth);H=max(1,root.clientHeight);
   tall=clamp((1.22-W/H)/.65);
   pr=min(window.devicePixelRatio||1,2,sqrt(1900000/(W*H)));
   camera.aspect=W/H;
   for(let c of [sky,fx]){
     c.canvas.width=Math.round(W*pr);c.canvas.height=Math.round(H*pr);
     c.setTransform(pr,0,0,pr,0,0)
   }
   renderer.setPixelRatio(pr);renderer.setSize(W,H,false);
   camera.updateProjectionMatrix();paintedSky=-1
 }
 function start(){
   mode='drive';clock=driveTime=progress=dist=night=elapsed=0;speed=15.12;
   x=vx=steer=shake=hurt=boost=boostReady=heat=cups=passes=hits=blasts=celebrationCups=0;
   speech=speechNo=reminder=finishX=nextFire=glare=drift=0;lastSecond=60;nextLine=5.1;
   sparks.length=bursts.length=captions.length=tail.length=0;
   stage.classList.remove('gl-movie','gl-key');ui.banner.hidden=ui.note.hidden=true;release();
   gameWorld.visible=true;podium.visible=false;gameWorld.add(bmw);bmw.userData.ribbon.visible=false;
   loadRoad();resize();bubble('Из Благи во Владик! Тройка, жди меня!',3.31);sfx('rev');update(0)
 }
 function update(dt){
   if(mode==='waiting'||mode==='done')return;
   const loops=max(1,ceil(dt/.034));
   for(let i=0;i<loops;i++){step(dt/loops);if(mode==='done')return}
   horizon();
   if(mode==='present'){bmw.visible=true;showCar()}else onRoad();
   sfx('engine',speed>.3?clamp(speed/36):-1);
   flurry(dt);hud();renderer.render(scene,camera);paintFX(dt)
 }
 return {start,update,resize};
};
