/* Последний волос • уличная аркада, вся сцена собрана локально из примитивов. */
'use strict';
window.makeGame = function ({ root, face, THREE: T, sfx, finish }) {
  const PI = Math.PI, TAU = 2*PI, { sin, cos, abs, sqrt, hypot, min, max } = Math;
  const clamp = (x,a,b) => max(a,min(b,x));
  const ease = x => (x=clamp(x,0,1), x*x*(3-2*x));
  const mix = (a,b,t) => a+(b-a)*t;
  const col = v => new T.Color(v);
  const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
  const hairSVG = `<svg class="sl-hair" viewBox="0 0 32 37" aria-hidden="true">
     <path d="M17 31Q19 22 13 14Q8 7 12 2Q2 7 9 18Q14 25 12 31Z" fill="#ffd968" stroke="#fff4b6" stroke-width="1.7" stroke-linejoin="round"/>
     <ellipse cx="14.4" cy="30.3" rx="3.8" ry="4.2" fill="#ffa143" stroke="#ffec95" stroke-width="1.7"/>
     <path d="M23 10V16M20 13H26" fill="none" stroke="#fff8d8" stroke-linecap="round" stroke-width="2"/>
  </svg>`;
  root.innerHTML=`<div class="sl-frost">
    <canvas class="sl-3d" aria-label="Заснеженная площадь"></canvas>
    <canvas class="sl-fx" aria-hidden="true"></canvas>
    <div class="sl-hud">
      <div class="sl-meter">
        <div class="sl-hairs">${hairSVG.repeat(3)}</div>
        <div class="sl-clock">01:00</div>
        <div class="sl-meter-track"><i></i></div>
      </div>
      <div class="sl-status"></div><div class="sl-say" role="status"></div>
      <div class="sl-joy">
        <svg viewBox="0 0 100 100" fill="#fff" opacity=".8" aria-hidden="true">
          <path d="M44 11L50 5L56 11Z M44 89L50 95L56 89Z M11 44L5 50L11 56Z M89 44L95 50L89 56Z"/>
        </svg><i class="sl-thumb"></i>
        <span class="sl-foot">Бежать</span>
      </div>
      <button class="sl-sun" type="button" aria-label="Солнечный зайчик">
        <span class="sl-sun-in">
          <svg viewBox="0 0 80 80" aria-hidden="true">
            <g stroke="#fef9d4" stroke-width="5" stroke-linecap="round">
              <path d="M40 5V13 M40 67V75 M5 40H13 M67 40H75 M15 15L21 21 M59 59L65 65 M65 15L59 21 M21 59L15 65"/>
            </g>
            <circle cx="40" cy="40" r="20.5" stroke="#fff" stroke-width="3" fill="#ffda38"/>
            <g fill="#191f43"><path d="M20 33Q40 30 60 33L59 38L57 38Q55 48 47 45Q43 44 42 37H38Q36 46 30 45Q24 45 23 38L20 38Z"/></g>
            <path d="M26 35L29 39 M45 35L48 39" stroke="#7eeaff" stroke-width="2"/>
            <path d="M35 51Q41 55 46 49" stroke="#1b2647" fill="none" stroke-width="3" stroke-linecap="round"/>
          </svg>
          <b></b>
        </span>
        <span class="sl-foot">Солнечный зайчик</span>
      </button>
    </div>
  </div>`;
  const el = s => root.querySelector('.sl-'+s);
  const view=el('3d'), fx=el('fx'), ctx=fx.getContext('2d'), hud=el('hud'), joy=el('joy'),
    thumb=el('thumb'), sun=el('sun'), clock=el('clock'), speech=el('say'), status=el('status'),
    hairHUD=el('hairs'), meter=el('meter-track').firstElementChild, cooldown=sun.querySelector('b');
  if (matchMedia('(pointer:fine)').matches) {
    joy.lastElementChild.textContent='WASD / Стрелки';
    sun.lastElementChild.textContent='Зайчик · Пробел';
  }

  // Свет и статическая сцена. Цвет каждого предмета записывается в вершины
  // при сборке, поэтому для всей улицы нужны всего две команды отрисовки.
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(42,1,.1,95);
  const renderer=new T.WebGLRenderer({canvas:view,alpha:false,antialias:true,powerPreference:'high-performance'});
  scene.background=col(0x9fe0fa);
  scene.fog=new T.FogExp2(0x7d9de0,.017);
  scene.add(new T.HemisphereLight(0xfffaff,0x98b8ff,1.96));
  const key=new T.DirectionalLight(0xffede0,2.24); key.position.set(6,12,8); scene.add(key);
  const rim=new T.DirectionalLight(0x67c6ff,1.35); rim.position.set(-5,5,-10); scene.add(rim);
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  const fadedEnemy=mat.clone();
  fadedEnemy.transparent=true;fadedEnemy.opacity=.43;fadedEnemy.depthWrite=false;
  const lit=new T.MeshBasicMaterial({vertexColors:true});
  const box=new T.BoxGeometry(), ball=new T.SphereGeometry(.5,12,9), gem=new T.IcosahedronGeometry(.5,0);
  const soft=new T.IcosahedronGeometry(.5,1), pine=new T.ConeGeometry(.5,1,9);
  const tube=new T.CylinderGeometry(.5,.5,1,12), cap=new T.CylinderGeometry(.34,.5,1,12);
  const hoop=new T.TorusGeometry(.4,.1,6,16), jewel=new T.OctahedronGeometry(.5);
  const transform=new T.Object3D(), vec=V(), normal=new T.Matrix3(), colour=col(0);
  class Batch {
    p=[]; n=[]; c=[]; i=[];
    add(shape,tint,x,y,z,w,h=w,d=w,roll=0,yaw=0,pitch=0){
      transform.position.set(x,y,z);transform.scale.set(w,h,d);
      transform.rotation.set(pitch,yaw,roll,'YXZ');transform.updateMatrix();
      normal.getNormalMatrix(transform.matrix);
      const base=this.p.length/3, a=shape.attributes, idx=shape.index;
      colour.set(tint);
      for(let j=0;j<a.position.count;j++){
        vec.fromBufferAttribute(a.position,j).applyMatrix4(transform.matrix);
        this.p.push(vec.x,vec.y,vec.z);
        vec.fromBufferAttribute(a.normal,j).applyMatrix3(normal).normalize();
        this.n.push(vec.x,vec.y,vec.z);this.c.push(colour.r,colour.g,colour.b);
        if(!idx)this.i.push(base+j);
      }
      if(idx)for(let k=0;k<idx.count;k++)this.i.push(base+idx.array[k]);
      return this;
    }
    mesh(material=mat){
      const geo=new T.BufferGeometry();
      for(const [name,arr] of [['position',this.p],['normal',this.n],['color',this.c]])
        geo.setAttribute(name,new T.Float32BufferAttribute(arr,3));
      geo.setIndex(this.i);
      this.p=this.n=this.c=this.i=null;
      return new T.Mesh(geo,material);
    }
  }
  function group(parent=scene,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  let seed=127379;
  function rand(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296 }
  const between=(a,b)=>a+(b-a)*rand();
  const pick=a=>a[Math.floor(rand()*a.length)];
  const SNOW=0xf5fbff, NAVY=0x171d3d, RED=0xe42742, GOLD=0xffbd29, SEA=0x007e89;
  const bulbs=[0xff5476,0xffdb51,0x2dffeb,0xe387ff,0xffffbc];
  const EDGE=14.85;
  function texture(pixels,paint){
    const c=document.createElement('canvas');c.width=c.height=pixels;
    paint(c.getContext('2d'),pixels);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
    return t;
  }
  const snowFloor=texture(1536,(g,n)=>{
    g.scale(n/48,n/48);g.translate(24,24);
    const grd=g.createRadialGradient(0,-3,3,0,-1,24);
    grd.addColorStop(0,'#e1faff');grd.addColorStop(.52,'#add8f8');grd.addColorStop(1,'#5771bd');
    g.fillStyle=grd;g.fillRect(-24,-24,48,48);
    g.strokeStyle='#87afd575';g.lineWidth=.035;
    for(let i=-16;i<16;i+=1.6)for(let j=-16;j<16;j+=1.6){
      g.strokeRect(i,j,1.6,1.6);
      g.fillStyle=pick(['#91d4f417','#d9ffff29','#62aed319','#e7ffff21']);
      g.fillRect(i+.04,j+.04,1.52,1.52);
    }
    for(let i=0;i<1000;i++){
      g.fillStyle=pick(['#f8fffe39','#ebfaff2f','#c4e7fc38']);
      g.beginPath();g.ellipse(between(-18,18),between(-18,18),between(.1,2.3),between(.12,.7),.2,0,TAU);g.fill();
    }
    for(let i=0;i<1100;i++){
      g.fillStyle=pick(['#fbffff','#ffffffa8','#569fd656']);
      g.beginPath();g.arc(between(-16,16),between(-16,16),between(.012,.065),0,TAU);g.fill();
    }
    g.strokeStyle='#fff9';g.lineWidth=.1;
    g.strokeRect(-15.45,-15.45,30.9,30.9);
    g.strokeStyle='#4887cc73';g.lineWidth=.19;
    g.strokeRect(-15.8,-15.8,31.6,31.6);
    for(const radius of [3.1,3.37,8.7,8.82,13.7]){
      g.beginPath();g.strokeStyle=radius>4?'#faffff77':'#81bedc8c';
      g.lineWidth=radius===3.37?.16:.068;g.arc(0,0,radius,0,TAU);g.stroke();
    }
    g.lineWidth=.18;g.strokeStyle='#88c5eb98';g.lineCap='round';
    for(let i=0;i<6;i++){
      g.rotate(TAU/6);g.beginPath();g.moveTo(0,0);g.lineTo(0,2.6);
      for(let j=1.1;j<2;j+=.7){g.moveTo(-.56,j+.43);g.lineTo(0,j);g.lineTo(.56,j+.43)}
      g.stroke();
    }
    for(let k=0;k<4;k++){
      g.rotate(PI/2);
      for(let x=-15;x<16;x+=5){
        const spot=g.createRadialGradient(x,15.8,.12,x,15.8,3.5);
        spot.addColorStop(0,'#fff3bade');spot.addColorStop(1,'#fff09c00');
        g.fillStyle=spot;g.fillRect(x-3.5,12.3,7,7);
      }
    }
  });
  snowFloor.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());
  const floor=new T.Mesh(new T.PlaneGeometry(48,48),new T.MeshBasicMaterial({map:snowFloor}));
  floor.rotation.x=-PI/2;scene.add(floor);
  const glowTex=texture(64,(g,n)=>{
    const gradient=g.createRadialGradient(32,32,1,32,32,32);
    gradient.addColorStop(0,'white');gradient.addColorStop(.28,'#ffffff8e');gradient.addColorStop(1,'#ffffff00');
    g.fillStyle=gradient;g.fillRect(0,0,n,n);
  });
  let town=new Batch(), lights=new Batch();
  const halos=[], streets=[];
  function townPart(side,shape,tint,x,y,z,w,h,d,r=0,batch=town){
    const angle=side*PI/2;
    batch.add(shape,tint,x*cos(angle)+z*sin(angle),y,z*cos(angle)-x*sin(angle),w,h,d,r,angle);
  }
  for(let side=0;side<4;side++){
    function part(...a){townPart(side,...a)}
    const walls=[0x304780,0xb34b60,0x117581,0x763e70,0x4275a7];
    // У южной кромки катка стоит низкое ограждение, не закрывающее героя.
    for(let i=0;side!==2&&i<7;i++){
      const x=(i-3)*5.8, y=between(4.5,7.6), wall=walls[(i+2*side)%5];
      part(box,wall,x,y/2,-21,5.63,y,4.4);
      part(box,0x2c3754,x,.35,-18.68,5.65,.7,.3);
      part(box,0xf5ddba,x,y-.22,-18.69,5.76,.18,.3);
      part(box,wall,x,y-.21,-20.4,4,4,3.5,PI/4);
      part(box,0x374978,x+1.55,y+1.8,-21.5,.75,2.6,.7);
      part(box,SNOW,x+1.55,y+3.1,-21.5,.95,.18,.93);
      for(const s of [-1,1]){
        part(box,0x182b53,x+s*1.52,y+1.1,-20.7,4.57,.35,5.3,-s*.75);
        part(box,SNOW,x+s*1.52,y+1.35,-20.7,4.65,.32,5.35,-s*.75);
      }
      for(let j=0;j<3;j++){
        const wx=x+(j-1)*1.71;
        for(let l=0;l<(y>6.2?3:2);l++){
          const wy=1.58+l*1.95;
          part(box,0x273b63,wx,wy,-18.55,1.28,1.59,.23);
          part(box,pick([0xffdb88,0xfffaaf,0xffac5b,0x5495cf]),wx,wy,-18.41,1.03,1.31,.1,0,lights);
          part(box,0x594265,wx,wy,-18.3,.07,1.45,.07);
          part(box,0x594265,wx,wy+.13,-18.3,1.1,.09,.07);
          part(box,SNOW,wx,wy-.8,-18.33,1.46,.17,.41);
        }
      }
      for(let j=-5;j<=5;j++)part(box,j%2?RED:SNOW,x+j*.48,2.65,-18.03,.49,.21,1.2);
      part(box,SNOW,x,2.79,-18.03,5.4,.15,1.3);
    }
    part(box,0x4e68a5,0,.24,-16.24,32.5,.5,.5);
    part(box,SNOW,0,.53,-16.24,32.5,.24,.68);
    for(let i=-15;side!==2&&i<=15;i+=5){
      part(tube,0x162651,i,1.72,-16.3,.18,3.55,.18);
      part(tube,0x12526c,i,.55,-16.3,.58,1.1,.58);
      part(cap,GOLD,i,3.2,-16.3,.48,.21,.48,PI);
      part(cap,0xffef99,i,3.64,-16.3,.56,.76,.56,PI,lights);
      part(pine,NAVY,i,4.2,-16.3,1,.58,1);
      part(pine,SNOW,i,4.32,-16.3,.94,.46,.94);
      halos.push(V(i,3.6,-16.15).applyAxisAngle(V(0,1,0),side*PI/2));
      if(i===15)continue;
      for(let j=0;j<10;j++){
        const u=(j+.5)/10;
        part(box,NAVY,i+u*5,3.12-.78*sin(PI*u),-16.24,.58,.046,.046,-.46*cos(PI*u));
        part(gem,bulbs[(i+j+15)%5],i+u*5,2.98-.78*sin(PI*u),-16.24,.21,.27,.21,0,lights);
      }
    }
    for(let i=-15;i<=15;i+=2.5){
      const dy=side===2?-.49:0;
      part(box,RED,i,.77+dy,-15.9,.26,1.3,.26);
      part(box,SNOW,i,.91+dy,-15.9,.27,.29,.27);
      part(ball,SNOW,i,1.42+dy,-15.9,.43,.27,.43);
      part(soft,0xeffbff,i+.6,.08,-16.1,between(1.8,4),between(.55,1.12),1.82);
      if(side===2){
        part(soft,0xaed8fc,i-.6,.02,-19.2,3.8,.73,3.92);
        part(soft,0x679fd7,i+.5,-.05,-21.5,3.95,.49,2.52);
      }
    }
    const sideGroup=group();sideGroup.add(town.mesh());
    if(lights.p.length)sideGroup.add(lights.mesh(lit));
    streets.push({obj:sideGroup,box:new T.Box3().setFromObject(sideGroup)});
    town=new Batch();lights=new Batch();
  }
  const frustum=new T.Frustum(), matrix=new T.Matrix4();
  const glowGeo=new T.BufferGeometry().setFromPoints(halos);
  scene.add(new T.Points(glowGeo,new T.PointsMaterial({map:glowTex,color:0xffba57,transparent:true,size:2.9,blending:T.AdditiveBlending,depthWrite:false})));

  // Укрытия в пределах игровой площади. Каждое целиком исчезает под боссом.
  function spruce(b,x,z,k=1,festive=false){
    b.add(tube,0x754533,x,.48*k,z,.52*k,.96*k,.52*k);
    for(let i=0;i<3;i++){
      const width=(2.76-.55*i)*k, h=2.14*k, y=(1.61+.82*i)*k;
      b.add(pine,[0x056971,0x008772,0x08a88f][i],x,y,z,width,h,width);
      b.add(pine,SNOW,x,y+.31*k,z,width*.81,h*.84,width*.81);
      if(festive)for(let j=0;j<9;j++){
        const angle=(j+i*.5)*TAU/9;
        b.add(ball,bulbs[(i+j)%5],x+sin(angle)*width*.426,y-.72*k+sin(2*angle)*.09*k,z+cos(angle)*width*.426,.205*k);
      }
    }
    if(festive){
      b.add(jewel,GOLD,x,4.44*k,z,.77*k,1.08*k,.77*k);
      b.add(jewel,0xffed56,x,4.44*k,z,1.16*k,.5*k,.44*k);
    }
  }
  function parcel(b,x,z,k,tint,trim){
    b.add(box,tint,x,.49*k,z,k,k,k);
    b.add(box,tint,x,.96*k,z,k*1.1,k*.22,k*1.1);
    b.add(box,trim,x,.54*k,z,k*1.12,k*1.1,k*.17);
    b.add(box,trim,x,.54*k,z,k*.17,k*1.1,k*1.12);
    for(const s of [-1,1])b.add(hoop,trim,x+s*.16*k,1.2*k,z,k*.48,k*.31,k*.5,s*.66);
  }
  const blocks=[];
  function obstacle(kind,x,z,k){
    const b=new Batch();let radius=k;
    if(kind==='fir'){
      spruce(b,0,0,k,true);radius=k*1.05;
    }else if(kind==='seat'){
      for(const s of [-1,1]){
        b.add(box,NAVY,.79*s,.38,0,.2,.76,.76);
        b.add(box,0xb85a43,0,.71,s*.213,2.3,.16,.37);
        b.add(box,NAVY,.79*s,1.09,-.37,.15,.87,.14);
      }
      b.add(box,0x9a483e,0,1.28,-.38,2.18,.44,.15);
      b.add(soft,SNOW,.2,.86,.04,2.06,.33,.79);
      b.add(box,SNOW,0,1.56,-.39,2.21,.17,.22);radius=1.05;
    }else{
      parcel(b,-.32,-.28,1.25,RED,GOLD);parcel(b,.65,.31,.93,0x088e81,0xfbfbdd);
      parcel(b,-.54,.6,.75,0x683995,0xea75ff);radius=1.09;
    }
    const model=b.mesh(mat.clone());model.position.set(x,0,z);scene.add(model);
    blocks.push({x,z,r:radius,model,kind});
  }
  for(const s of [-1,1]){
    obstacle('fir',11.9*s,-11.8,.93);
    obstacle('fir',11.8*s,11.7,.87);
    obstacle('seat',5.8*s,-1.3,1);
    obstacle('boxes',10.7*s,3.4,1);
    obstacle('seat',3.3*s,10.5,1);
    obstacle('boxes',5.4*s,-9.6,1);
    obstacle('fir',11.2*s,-4.8,.58);
  }
  obstacle('fir',0,6.8,.87);
  obstacle('fir',0,-12.4,1.16);

  // Тени на снегу и цветные кольца под предметами рисуются двумя пакетами.
  const blurTex=texture(96,(g,n)=>{
    const grad=g.createRadialGradient(n/2,n/2,1,n/2,n/2,n/2);
    grad.addColorStop(0,'#ffffffdd');grad.addColorStop(.52,'#ffffff99');grad.addColorStop(1,'#ffffff00');
    g.fillStyle=grad;g.fillRect(0,0,n,n);
  });
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:blurTex,color:0x295499,transparent:true,opacity:.61,depthWrite:false}),64);
  const circles=new T.InstancedMesh(new T.RingGeometry(.414,.5,40),new T.MeshBasicMaterial({
    color:0xffffff,transparent:true,opacity:.84,depthWrite:false}),64);
  shadows.frustumCulled=circles.frustumCulled=false;
  scene.add(shadows,circles);
  function disk(batch,x,z,size,d=size,tint){
    transform.position.set(x,batch===circles?.039:.022,z);
    transform.scale.set(size,d,1);transform.rotation.set(-PI/2,0,0);transform.updateMatrix();
    if(tint)batch.setColorAt(batch.count,colour.set(tint));
    batch.setMatrixAt(batch.count++,transform.matrix);
  }
  // Одна настоящая карта отражений площади. В ней есть огни, фасады и
  // украшенная ёлка. Отражённое направление меняется для каждого пикселя.
  const mirror=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const probe=new T.CubeCamera(.08,65,mirror);
  probe.position.set(0,2.45,0);
  const skyGeo=new T.SphereGeometry(47,32,20);
  const skyColors=[];
  for(let i=0;i<skyGeo.attributes.position.count;i++){
    const height=skyGeo.attributes.position.getY(i)/47;
    const c=col(0x87d9ff).lerp(col(0x29365e),clamp(height*1.25,0,1));
    skyColors.push(c.r,c.g,c.b);
  }
  skyGeo.setAttribute('color',new T.Float32BufferAttribute(skyColors,3));
  const skyDome=new T.Mesh(skyGeo,new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true,fog:false}));
  scene.add(skyDome);
  const mirrorTree=new Batch();
  spruce(mirrorTree,0,4.9,1.82,true);
  for(let i=0;i<48;i++){
    const a=TAU*(i%12)/12+.28, h=Math.floor(i/12), r=2.25-.41*h;
    mirrorTree.add(ball,bulbs[i%5],r*cos(a),1.53+h*1.43+.2*cos(a*3),4.9+r*sin(a),.3);
  }
  const mirroredFir=mirrorTree.mesh(lit);
  scene.add(mirroredFir);
  shadows.count=circles.count=0;
  probe.update(renderer,scene);scene.remove(mirroredFir);mirroredFir.geometry.dispose();

  const player=group(), body=group(player), head=group(body,0,2.4,-.17);
  const coat=new Batch();
  coat.add(soft,RED,0,1.02,0,1.21,1.26,.9);
  coat.add(cap,0xae1746,0,.75,0,1.18,.64,.85);
  coat.add(box,GOLD,0,1,.452,.065,.93,.064);
  coat.add(ball,NAVY,0,.52,0,.96,.53,.73);
  coat.add(ball,0x30e8d2,0,1.4,.035,1.26,.5,1);
  coat.add(box,0x0fb7ad,.32,1,.46,.23,.7,.12,.17);
  for(let i=0;i<3;i++)coat.add(ball,0xffed7c,-.11,.7+i*.23,.47,.088);
  body.add(coat.mesh());
  const arms=[],boots=[];
  for(const s of [-1,1]){
    const a=group(body,.46*s,1.27,0), f=group(body,.26*s,.59,0);
    a.add(new Batch()
      .add(ball,RED,.17*s,-.2,0,.44,.85,.46,s*.43)
      .add(ball,SNOW,.32*s,-.47,.05,.41,.26,.45,s*.43)
      .add(ball,0x273881,.42*s,-.65,.14,.42,.49,.5)
      .add(ball,0x334c93,.31*s,-.58,.33,.17,.22,.21).mesh());
    f.add(new Batch().add(tube,0x242752,0,-.17,0,.41,.45,.43)
      .add(soft,0x943750,0,-.4,.09,.48,.41,.67).add(soft,NAVY,0,-.52,.11,.5,.21,.76).mesh());
    arms.push(a);boots.push(f);
  }
  const headTex=new T.CanvasTexture(face);headTex.colorSpace=T.SRGBColorSpace;
  const portraitGeo=new T.PlaneGeometry(1.79,2.43,44,55);
  const coords=portraitGeo.attributes.position;
  for(let i=0;i<coords.count;i++){
    const x=coords.getX(i)/.88, y=coords.getY(i)/1.28;
    coords.setZ(i,.86*sqrt(max(0,1-x*x-y*y)));
  }
  const portraitMat=new T.ShaderMaterial({
    transparent:true,
    uniforms:{photo:{value:headTex},sky:{value:mirror.texture},shine:{value:0},zoom:{value:0}},
    vertexShader:`
      varying vec2 uv0;
      varying vec3 worldPos, worldNormal;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        worldPos=world.xyz;
        worldNormal=mat3(modelMatrix)*vec3(position.x/.88,position.y/1.28,position.z/.86);
        uv0=uv;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      uniform sampler2D photo;
      uniform samplerCube sky;
      uniform float shine,zoom;
      varying vec2 uv0;
      varying vec3 worldPos,worldNormal;
      void main(){
        vec4 pixel=texture2D(photo,uv0);
        if(pixel.a<.025)discard;
        vec3 viewDir=normalize(cameraPosition-worldPos);
        vec3 N=normalize(worldNormal);
        vec3 R=reflect(-viewDir,N);
        vec3 env=textureCube(sky,R).rgb;
        float skin=smoothstep(.57,.74,uv0.y);
        float spec=pow(max(0.,dot(R,normalize(vec3(.39,.92,.35)))),34.);
        float fres=pow(1.-clamp(dot(N,viewDir),0.,1.),2.);
        vec3 faceColor=pixel.rgb*1.1+vec3(.025,.013,.008);
        vec3 c=mix(faceColor,env,skin*(.17+.24*fres+.53*zoom));
        c+=skin*(.18*max(env-vec3(.29),vec3(0.))+spec*vec3(1.,.92,.76)*(1.12-zoom));
        c+=vec3(.13,.21,.28)*fres;
        c+=vec3(1.,.86,.28)*skin*shine;
        gl_FragColor=vec4(c,smoothstep(.03,.93,pixel.a));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const portrait=new T.Mesh(portraitGeo,portraitMat);
  portrait.renderOrder=2;
  head.add(portrait);
  head.add(new Batch().add(ball,0xb27b61,0,-.075,-.063,1.39,1.96,1.22).mesh());
  // Каждая прядь — изгибающаяся трубка с независимым корнем и кончиком.
  const strands=[];
  for(let j=-1;j<=1;j++){
    const geo=new T.CylinderGeometry(.012,.036,1,6,9, true);
    const p=geo.attributes.position, original=p.array.slice();
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x291832}));
    m.position.set(j*.247,1.063-abs(j)*.04,.24);m.frustumCulled=false;head.add(m);
    strands.push({j,m,p,original});
  }
  function combHair(t,moveX,moveZ){
    for(const h of strands){
      h.m.visible=hairs>=(h.j===0?1:h.j<0?2:3) && !hasHeadgear();
      if(!h.m.visible)continue;
      const {p,original:base,j}=h;
      const angle=.23*sin(t*4.8+j*1.63)-moveX*.5;
      for(let i=0;i<p.count;i++){
        const u=base[i*3+1]+.5, q=u*u;
        p.setXYZ(i,
          base[i*3]+j*u*.31+q*angle+.145*sin(u*4.8+j*.9)*u,
          u*(1.34-.18*abs(j))-.26*q*q+q*.07*cos(t*5+j),
          base[i*3+2]-.16*u+.21*u*sin(PI*u)-moveZ*.42*q);
      }
      p.needsUpdate=true;
    }
  }
  function makeWig(luxe){
    const b=new Batch(), palette=luxe?[0xffb637,0xffce52,0xee8d14]:[0xbe54ed,0xe892fa,0x8e35e0];
    b.add(ball,palette[2],0,.72,-.32,2.27,1.59,1.91);
    for(let i=0;i<13;i++){
      const a=i/13*TAU;
      b.add(soft,palette[i%3],.89*cos(a),.98+.11*cos(a*2),.59*sin(a),.78,.85,.9);
    }
    for(const s of [-1,1]){
      for(let i=0;i<(luxe?6:2);i++){
        const y=.53-.51*i;
        b.add(soft,palette[i%3],s*(1+.1*sin(i*2)),y,-.12+.05*i,.83,.97,.94,s*.35);
        if(luxe)b.add(soft,0xffe483,s*.95,y,.19,.24,.93,.35,s*.28);
      }
    }
    for(let i=-1;i<=1;i++)b.add(soft,palette[i+1],.44*i,1.39-i*.15,.27,1,1.03,1,-.38);
    return b.mesh();
  }
  function beanie(){
    return new Batch().add(ball,0x0b72f6,0,.96,0,2.03,1.67,1.94)
      .add(tube,0x2545b7,0,.79,0,2.09,.45,2)
      .add(tube,SNOW,0,.81,.005,2.16,.19,2.05)
      .add(soft,SNOW,0,1.83,-.06,.66).add(gem,GOLD,0,.87,1.03,.39,.39,.15).mesh();
  }
  const wig=makeWig(false), locks=makeWig(true), hat=beanie();
  head.add(wig,locks,hat);
  const flashRing=new T.Mesh(new T.RingGeometry(.942,1,72),new T.MeshBasicMaterial({color:0xfff281,transparent:true,depthWrite:false,side:T.DoubleSide}));
  flashRing.rotation.x=-PI/2;scene.add(flashRing);

  // Противники. Здесь +Z — направление бега, клинки и ножи движутся
  // отдельно от корпуса, у каждой машины своя частота хода.
  function clipper(b,x,y,z,k){
    b.add(box,0xd82044,x,y,z,1.18*k,.69*k,1.98*k)
      .add(box,0x29304d,x,y-.12*k,z,1.23*k,.28*k,2.1*k)
      .add(soft,RED,x,y,z-.84*k,1.24*k,.73*k,.79*k)
      .add(box,NAVY,x,y+.35*k,z-.14*k,.79*k,.1*k,.96*k)
      .add(box,GOLD,x,y+.48*k,z-.27*k,.29*k,.24*k,.38*k)
      .add(box,0xbce9ff,x,y+.05*k,z+1*k,1.42*k,.39*k,.39*k);
    for(let i=-3;i<=3;i++)b.add(box,0xdaeaff,x+i*.20*k,y,z+1.31*k,.124*k,.26*k,.49*k);
  }
  function enemyModel(type){
    const g=group(), hull=group(g), b=new Batch(), moving=[];
    if(type==='barber'){
      b.add(cap,0x602159,0,.72,0,1.19,1.12,.96)
       .add(box,SNOW,0,.85,.41,.83,.94,.13)
       .add(box,0xff5564,0,.54,.49,.79,.18,.04)
       .add(ball,0xf5bd87,0,1.54,0,1.36,1.26,1.28)
       .add(ball,0x19234b,0,1.99,-.13,1.54,.8,1.39)
       .add(soft,0x1e82a2,.12,2.18,.24,1.39,.72,.72,.2);
      for(const s of [-1,1]){
        b.add(ball,NAVY,s*.29,.16,.12,.5,.36,.78)
         .add(ball,0x52244e,s*.56,.9,.16,.58,.53,.88)
         .add(ball,NAVY,s*.19,1.36,.63,.54,.2,.17,s*.22)
         .add(ball,NAVY,s*.22,1.64,.63,.12,.2,.09)
         .add(box,NAVY,s*.24,1.8,.61,.37,.09,.09,s*.32);
      }
      b.add(ball,0xff956b,0,1.49,.68,.27);
      clipper(b,.66,1.02,.92,.44);
    }else if(type==='snow'){
      b.add(ball,0xeafaff,0,.72,0,1.71,1.54,1.65)
       .add(ball,0xf5fcff,0,1.81,0,1.48,1.37,1.43)
       .add(tube,RED,0,1.27,0,1.32,.31,1.28)
       .add(tube,0x233359,0,2.36,0,1.79,.15,1.79)
       .add(tube,NAVY,0,2.74,0,1.13,.77,1.13)
       .add(tube,RED,0,2.54,0,1.16,.19,1.16)
       .add(pine,0xff821e,0,1.76,.92,.38,.77,.38,0,0,PI/2);
      for(const s of [-1,1]){
        b.add(ball,NAVY,s*.27,1.95,.66,.17,.19,.15)
         .add(box,NAVY,s*.26,2.08,.64,.45,.1,.09,s*.38)
         .add(tube,0x572c33,s*.9,1.09,.49,.11,1.04,.13,-s*.85,.24)
         .add(ball,RED,s*1.21,1.42,.65,.49);
      }
      for(let i=0;i<6;i++)b.add(tube,i%3===0?0x1474ea:i%3===1?RED:SNOW,-1.21,1.71+i*.174,.67,.29,.18,.29);
      for(let i=0;i<3;i++)b.add(ball,NAVY,0,.44+i*.26,.78,.17);
      clipper(b,1.18,1.61,.91,.52);
    }else if(type==='razor'){
      b.add(soft,0xf8942b,0,.15,0,1.05,1.05,1.95)
       .add(box,NAVY,0,.13,.62,1.42,1.02,.65)
       .add(tube,0xc0edff,0,.22,.93,.95,1.25,.95,PI/2)
       .add(box,NAVY,0,.19,1.37,1.21,.13,.1);
      for(let j=-4;j<=4;j++)b.add(box,NAVY,j*.13,.67,.92,.052,.054,.4);
      for(const s of [-1,1]){
        b.add(box,0xff3654,.28*s,.2,1.43,.34,.1,.08,s*.39);
        const wing=new Batch().add(soft,0xebf9ff,s*.65,0,0,1.39,.21,.76)
          .add(soft,0xb8dffa,s*.51,-.08,-.32,1.07,.15,.65).mesh();
        wing.position.set(s*.23,.37,-.13);moving.push(wing);hull.add(wing);
      }
    }else if(type==='shears'){
      b.add(tube,NAVY,0,.23,0,.41,.29,.41);
      for(const s of [-1,1]){
        const blade=new Batch()
          .add(hoop,s>0?0xe01450:0xa42264,0,0,-.96,.89,1.15,.88,0,0,PI/2)
          .add(box,NAVY,0,0,-.25,.24,.14,.67)
          .add(pine,0xdaf9ff,0,0,.83,.43,1.91,.37,0,0,PI/2)
          .add(box,0x6081b1,.08*s,0,.5,.109,.13,1).mesh();
        blade.position.y=.12+s*.084;hull.add(blade);moving.push(blade);
      }
      b.add(tube,GOLD,0,.4,0,.266,.12,.266);
    }else{
      clipper(b,0,.9,0,1.86);
      for(const s of [-1,1]){
        b.add(box,SNOW,s*.52,1.57,.96,.92,.14,.69)
         .add(box,NAVY,s*.49,1.67,1.08,.23,.09,.41)
         .add(box,NAVY,s*.5,1.76,.69,1.18,.15,.29,0,s*.35)
         .add(tube,0x27355a,s*1.05,.49,.11,.91,1.38,.93,0,0,PI/2);
        for(let i=-3;i<=3;i++)b.add(box,GOLD,s*1.14,1.03,i*.29,.07,.29,.13);
      }
      const teeth=new Batch();
      for(let i=-4;i<=4;i++)teeth.add(box,0x65749b,i*.31,1.15,2.29,.19,.24,.83);
      const jaw=teeth.mesh();hull.add(jaw);moving.push(jaw);
    }
    const model=b.mesh();hull.add(model);
    g.visible=false;
    const r={barber:.59,razor:.54,shears:.63,snow:.85,boss:1.45}[type];
    const speed={barber:2.39,razor:3.17,shears:3.1,snow:2.05,boss:4.7}[type];
    return {type,g,hull,moving,r,speed,baseSpeed:speed,active:false};
  }
  const waves=[
    [0,'barber'],[0,'snow'],[2.2,'razor'],[6.1,'shears'],[12,'barber'],
    [22,'razor'],[31,'snow'],[39,'shears'],[45,'boss']
  ];
  const enemies=waves.map(([time,type])=>Object.assign(enemyModel(type),{time}));
  const boss=enemies[enemies.length-1];
  function bonusModel(type){
    const g=group(),b=new Batch();
    if(type===0){
      b.add(tube,0x00a969,0,.11,0,.73,.81,.73)
       .add(ball,0x00dc8c,0,.45,0,.75,.48,.75)
       .add(tube,0x047457,0,.71,0,.33,.31,.33)
       .add(tube,SNOW,0,.91,0,.52,.19,.52)
       .add(box,SNOW,0,.14,.38,.16,.57,.07)
       .add(box,SNOW,0,.14,.38,.53,.16,.07);
    }else if(type===1){
      const hair=makeWig(false);hair.scale.setScalar(.54);hair.position.y=-.14;g.add(hair);
      b.add(ball,0xffdfae,0,.03,.05,.97,1,.95);
      for(const s of [-1,1])b.add(ball,NAVY,.16*s,.06,.55,.092,.13,.09);
    }else if(type===2){
      const cap=beanie();cap.scale.setScalar(.64);cap.position.y=-.4;g.add(cap);
      b.add(tube,0x35b9ff,0,-.02,0,1.19,.25,1.16);
    }else if(type===3){
      b.add(box,0xf52c80,0,.61,0,1.72,.23,.24);
      b.add(box,0xff668a,-.62,.63,0,.43,.33,.31);
      for(let i=-2;i<=4;i++)b.add(box,0xd52263,.19*i,.21,0,.116,.75,.18);
      b.add(gem,SNOW,-.63,.65,.15,.2);
    }else{
      b.add(cap,GOLD,0,.08,0,.91,.92,.79)
       .add(ball,0xffeb62,0,.48,0,.7,.42,.65)
       .add(tube,0x8a4726,0,.72,0,.3,.28,.3)
       .add(box,0xd98b25,.16,.91,0,.65,.19,.28)
       .add(jewel,SNOW,0,.11,.41,.44,.67,.1);
    }
    g.add(b.mesh());
    return g;
  }
  const bonusColors=[0x00bb7b,0xb342f9,0x0080ff,0xf93f80,0xffad00];
  const items=[
    [0,-5,3],[1,-3,-5.7],[2,4.2,-4.7],[3,4.8,4.2],[4,0,-7.8],
    [0,9,-8],[1,-12,7],[2,1.1,12.5],[3,-9,-9.5],[4,8.2,9]
  ].map(([kind,x,z],i)=>({kind,x,z,homeX:x,homeZ:z,g:bonusModel(kind),phase:i*1.4,wait:0}));

  const flakeCount=740,snowGeo=new T.BufferGeometry();
  const snowPos=new T.Float32BufferAttribute(new Float32Array(flakeCount*3),3);
  for(let i=0;i<flakeCount;i++)snowPos.setXYZ(i,between(-24,24),between(.1,13),between(-21,24));
  snowGeo.setAttribute('position',snowPos);
  const flakeMat=new T.PointsMaterial({map:blurTex,size:.165,opacity:.97,depthWrite:false,color:0xffffff,transparent:true});
  const flakes=new T.Points(snowGeo,flakeMat);scene.add(flakes);flakes.frustumCulled=false;
  const chips=new T.InstancedMesh(gem,new T.MeshBasicMaterial(),260);
  chips.frustumCulled=false;scene.add(chips);
  const bits=[];
  function burst(x,y,z,color,n,force=1){
    for(let j=0;j<n;j++){
      const a=between(0,TAU),v=between(1,4.7)*force;
      bits.push({x,y,z,dx:sin(a)*v,dy:between(.3,5.6)*force,dz:cos(a)*v,t:between(.36,.88),sz:between(.08,.27),color:Array.isArray(color)?pick(color):color});
    }
    if(bits.length>260)bits.splice(0,bits.length-260);
  }
  function particles(dt,t){
    for(let i=0;i<flakeCount;i++){
      const y=snowPos.getY(i)-dt*(1.15+(i%13)*.062);
      let x=snowPos.getX(i)+dt*(.45+.49*sin(t*1.6+i*.4));
      snowPos.setXY(i,x>24?-24:x,y<0?13:y);
    }
    snowPos.needsUpdate=true;
    chips.count=0;
    for(let i=bits.length-1;i>=0;i--){
      const p=bits[i];p.t-=dt;
      if(p.t<=0||p.y<0){bits.splice(i,1);continue}
      p.x+=p.dx*dt;p.z+=p.dz*dt;p.dy-=10*dt;p.y+=p.dy*dt;
      transform.position.set(p.x,p.y,p.z);transform.rotation.set(t*9,p.y*3,i);
      const size=p.sz*min(p.t*3,1);
      transform.scale.set(size,size*1.54,size);transform.updateMatrix();
      chips.setColorAt(chips.count,colour.set(p.color));chips.setMatrixAt(chips.count++,transform.matrix);
    }
    chips.instanceMatrix.needsUpdate=true;
    if(chips.instanceColor)chips.instanceColor.needsUpdate=true;
  }

  // Состояние раунда и ввод. Секунды считаются по игровым кадрам,
  // поэтому меню паузы останавливает таймер, бонусы и перезарядку вместе.
  let mode='off', time=0, left=60, outro=0, hairs=3, bonusCount=0, castCount=0;
  let hatTime=0,wigTime=0,goldTime=0,iframes=0,stunned=0,reload=0,ringAge=10,shake=0;
  let sayTime=0,quoteIndex=0,quoteTime=0,walk=0,stepTime=0;
  let W=1,H=1,dist=18,pitch=.68,cx=0,cz=0,wind=false;
  const hero={x:0,z:0,r:.46,dx:0,dz:0,kx:0,kz:0};
  const stick={id:null,x:0,y:0,dx:0,dz:0}, keys=new Set();
  const quotes=['Линия обороны отступает!','Обнаружена угроза волосяному покрову!','Держись за последний!','Блеск обеспечен!'];
  const hasHeadgear=()=>hatTime>0||wigTime>0||goldTime>0||(mode==='win'&&!wind);
  function say(line,kind='',seconds=1.88){
    speech.dataset.kind=kind;speech.textContent=line;sayTime=seconds;
  }
  function changeHair(n){
    hairs=clamp(n,0,3);
    for(let i=0;i<3;i++)hairHUD.children[i].classList.toggle('lost',i>=hairs);
    hairHUD.setAttribute('aria-label','Волосы: '+hairs+' из 3');
  }
  function setHUD(){
    const sec=Math.ceil(left);
    const stamp=sec===60?'01:00':'00:'+String(sec).padStart(2,'0');
    if(clock.textContent!==stamp)clock.textContent=stamp;
    meter.style.transform='scaleX('+(left/60)+')';
    hud.classList.toggle('sl-boss',left<=15);
    sun.classList.toggle('waiting',reload>0);
    sun.style.setProperty('--arc',((1-reload/12)*360)+'deg');
    const remaining=reload>0?String(Math.ceil(reload)):'';
    if(cooldown.textContent!==remaining)cooldown.textContent=remaining;
    const stats=[];
    if(stunned>0)stats.push('Ослеплены '+Math.ceil(stunned)+' с');
    if(hatTime>0)stats.push('Шапка '+Math.ceil(hatTime)+' с');
    if(goldTime>0)stats.push('Грива '+Math.ceil(goldTime)+' с');
    if(wigTime>0)stats.push('Парик '+Math.ceil(wigTime)+' с');
    if(stats.length===0&&boss.active)stats.push('Босс на площади!');
    const label=stats.join('  ·  ');
    if(status.textContent!==label)status.textContent=label;
  }
  function cast(){
    if(mode!=='play'||reload>0)return;
    stunned=4;reload=12;ringAge=0;castCount++;
    flashRing.position.set(hero.x,.09,hero.z);
    say('Солнечный зайчик!','gold',1.33);sfx('freeze');sfx('chime');
    burst(hero.x,2.9,hero.z,[0xffffcc,GOLD,0xfffcf6],31,1.3);
    setHUD();
  }
  function resetInput(){
    keys.clear();stick.id=null;stick.dx=stick.dz=0;thumb.style.transform='';
  }
  const controls=['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowUp','ArrowDown','ArrowRight','Space','KeyE'];
  function interactive(){return mode==='play' && hud.getClientRects().length>0 && !root.closest('[inert]')}
  window.addEventListener('keydown',e=>{
    if(!interactive()||!controls.includes(e.code)||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.target.matches?.('input,textarea,select'))return;
    e.preventDefault();
    if(e.code==='Space'||e.code==='KeyE'){if(!e.repeat)cast()}
    else keys.add(e.code);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',resetInput);
  document.addEventListener('visibilitychange',resetInput);
  sun.addEventListener('pointerdown',e=>{e.preventDefault();cast()});
  sun.addEventListener('click',e=>{if(e.detail===0)cast()});
  function moveStick(e){
    if(e.pointerId!==stick.id)return;
    const dx=e.clientX-stick.x,dz=e.clientY-stick.y;
    const reach=joy.clientWidth*.325,unit=max(reach,hypot(dx,dz));
    stick.dx=dx/unit;stick.dz=dz/unit;
    thumb.style.transform='translate('+stick.dx*reach+'px,'+stick.dz*reach+'px)';
  }
  view.addEventListener('pointerdown',e=>{
    if(!interactive()||stick.id!==null||e.button>0)return;
    e.preventDefault();view.setPointerCapture(e.pointerId);
    const r=joy.getBoundingClientRect();
    const inside=hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<r.width*.62;
    stick.id=e.pointerId;stick.x=inside?r.left+r.width/2:e.clientX;stick.y=inside?r.top+r.height/2:e.clientY;
    moveStick(e);
  });
  view.addEventListener('pointermove',moveStick);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(name,e=>{
    if(e.pointerId===stick.id){stick.id=null;stick.dx=stick.dz=0;thumb.style.transform=''}
  });
  function keepInside(o){
    const limit=EDGE+(.46-o.r)*.61;
    o.x=clamp(o.x,-limit,limit);o.z=clamp(o.z,-limit,limit);
  }
  const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
  function collide(o,b,r){
    let dx=o.x-b.x,dz=o.z-b.z;const len=hypot(dx,dz);
    if(len>=r)return;
    if(len<.0001){o.x=b.x+r;return}
    o.x+=dx*(r-len)/len;o.z+=dz*(r-len)/len;
  }
  function movePlayer(dt){
    const key=(a,b)=>+(keys.has(a)||keys.has(b));
    let x=stick.dx+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft');
    let z=stick.dz+key('KeyS','ArrowDown')-key('KeyW','ArrowUp');
    const div=max(1,hypot(x,z));
    const smoothing=1-Math.exp(-22*dt);
    hero.dx=mix(hero.dx,x/div,smoothing);hero.dz=mix(hero.dz,z/div,smoothing);
    const speed=goldTime>0?7.46:6.16;
    hero.x+=dt*(hero.dx*speed+hero.kx);hero.z+=dt*(hero.dz*speed+hero.kz);
    hero.kx*=Math.exp(-8*dt);hero.kz*=Math.exp(-8*dt);
    for(const block of blocks)if(block.model.visible)collide(hero,block,hero.r+block.r);
    keepInside(hero);
    const moving=hypot(hero.dx,hero.dz);walk+=moving*dt*14;stepTime-=dt;
    if(moving>.33&&stepTime<=0){
      burst(hero.x-hero.dx*.51,.17,hero.z-hero.dz*.51,[SNOW,0xc0eaff],3,.43);
      stepTime=.142;
    }
  }
  function collect(it){
    it.wait=between(7,11);bonusCount++;sfx('bonus');
    burst(it.x,.71,it.z,[SNOW,bonusColors[it.kind]],20);
    if(it.kind===0){
      changeHair(hairs+1);say('Средство для роста · +1 волос','good');
    }else if(it.kind===1){
      wigTime=10;say('Парик защитит от удара','good');
    }else if(it.kind===2){
      hatTime=5;say('Шапка · 5 с неуязвимости','good');
    }else if(it.kind===3){
      sfx('whoosh');
      for(const e of enemies)if(e.active){
        const d=max(.06,distance(e,hero));
        e.kx=(e.x-hero.x)/d*28;e.kz=(e.z-hero.z)/d*28;
        e.frozen=1.34;e.charge=e.dash=0;e.attack=2;
      }
      say('Расчёска разогнала всех!','good');
    }else{
      goldTime=8;say('Золотой шампунь · грива и скорость!','gold');
    }
  }
  function itemsUpdate(dt){
    for(const it of items){
      if(it.wait>0){
        it.wait-=dt;
        if(it.wait<=0){
          for(let j=0;j<90;j++){
            it.x=between(-13.8,13.8);it.z=between(-13.8,13.8);
            if(distance(it,hero)>3&&blocks.every(o=>!o.model.visible||distance(it,o)>o.r+1.3)
              &&items.every(b=>b===it||b.wait>0||distance(it,b)>3))break;
          }
        }
      }
      if(it.wait<=0&&distance(it,hero)<1.07&&(it.kind!==0||hairs<3))collect(it);
    }
  }
  function spawn(e,i){
    e.active=true;e.g.visible=true;e.age=0;e.frozen=0;e.kx=e.kz=e.charge=e.dash=0;e.attack=1.94;
    const isBoss=e===boss;
    if(i===0){e.x=-6.75;e.z=-6.8}
    else if(i===1){e.x=6.9;e.z=-7.65}
    else for(let j=0;j<32;j++){
      const angle=between(0,TAU), radius=isBoss?7.7:between(8.7,12.5);
      e.x=hero.x+cos(angle)*radius;e.z=hero.z+sin(angle)*radius;keepInside(e);
      if(distance(e,hero)>7&&blocks.every(o=>!o.model.visible||distance(o,e)>o.r+e.r))break;
    }
    e.turn=Math.atan2(hero.x-e.x,hero.z-e.z);e.g.rotation.y=e.turn;
    if(isBoss){say('Босс! Гигантская машинка','bad',2.45);sfx('boom');shake=.39}
    burst(e.x,.25,e.z,[SNOW,RED],14);
  }
  function hit(e){
    const d=max(.1,distance(e,hero));
    iframes=2.14;shake=.31;
    const dx=(hero.x-e.x)/d,dz=(hero.z-e.z)/d;
    hero.kx=dx*9;hero.kz=dz*9;e.kx=-dx*10;e.kz=-dz*10;
    if(wigTime>0){
      wigTime=0;sfx('pop');say('Парик принял удар!','good');burst(hero.x,3,hero.z,0xbf4fff,18);
    }else{
      changeHair(hairs-1);sfx('hit');burst(hero.x,2.2,hero.z,[RED,0xffe6bc],16);
      say(hairs===1?'Держись за последний!':'Минус волос!','bad');
      if(!hairs)endRound(false);
    }
  }
  function moveThreats(dt){
    for(let i=0;i<enemies.length;i++){
      const e=enemies[i];
      if(!e.active&&time>=e.time)spawn(e,i);
      if(!e.active)continue;
      e.age+=dt;e.frozen=max(0,e.frozen-dt);
      const isBoss=e===boss, flying=e.type==='razor', still=stunned>0||e.frozen>0;
      const dx=hero.x-e.x,dz=hero.z-e.z,d=hypot(dx,dz);
      if(!still&&e.age>.32){
        const lead=flying?1.67:0;
        let heading=Math.atan2(dx+hero.dx*lead,dz+hero.dz*lead);
        const turn=heading-e.turn;
        const pace=e.speed*(1+time*.0035);
        let speed=pace;
        e.attack-=dt;
        if(e.dash>0){
          e.dash-=dt;speed=isBoss?9.6:8;
        }else if(e.charge>0){
          e.charge-=dt;speed=0;
          if(e.charge<=0){e.dash=isBoss?.91:.59;if(d<9)sfx('dash')}
        }else{
          e.turn+=Math.atan2(sin(turn),cos(turn))*min(1,dt*6.9);
          if((isBoss||e.type==='shears')&&e.attack<=0&&d<9.5){
            e.attack=isBoss?3.5:4.7;e.charge=.72;
          }
          if(e.type==='snow')e.turn+=.043*sin(time*4);
        }
        e.x+=sin(e.turn)*speed*dt;e.z+=cos(e.turn)*speed*dt;
      }
      e.x+=e.kx*dt;e.z+=e.kz*dt;e.kx*=Math.exp(-5*dt);e.kz*=Math.exp(-5*dt);
      for(const b of blocks){
        if(!b.model.visible||distance(e,b)>e.r+b.r)continue;
        if(isBoss){
          b.model.visible=false;burst(b.x,.67,b.z,[SNOW,0x965040,GOLD],32,1.24);
          shake=max(.23,shake);sfx('boom');
        }else if(!flying){
          collide(e,b,e.r+b.r);
          // Тангенциальный шаг выводит погоню из тупика перед лавкой.
          if(!still){
            const sign=((e.x-b.x)*dz-(e.z-b.z)*dx)>0?1:-1;
            const tx=e.x-b.x,tz=e.z-b.z;
            e.x-=tz*dt*sign*.85;e.z+=tx*dt*sign*.85;
          }
        }
      }
      if(!isBoss)for(const peer of enemies)if(peer!==e&&peer.active)collide(e,peer,(e.r+peer.r)*.9);
      keepInside(e);
      if(!still&&e.age>.55&&iframes<=0&&hatTime<=0&&goldTime<=0&&distance(e,hero)<e.r+hero.r){
        hit(e);
        if(mode!=='play')return;
      }
    }
  }
  function play(dt){
    left=max(0,60-time);
    if(left<.00001){left=0;endRound(true);return}
    iframes=max(0,iframes-dt);stunned=max(0,stunned-dt);reload=max(0,reload-dt);
    hatTime=max(0,hatTime-dt);wigTime=max(0,wigTime-dt);goldTime=max(0,goldTime-dt);
    sayTime-=dt;quoteTime-=dt;
    if(sayTime<=0&&speech.textContent)speech.textContent='';
    if(quoteTime<=0&&sayTime<=0){
      say(quotes[quoteIndex++%quotes.length]);quoteTime=8.42;
    }
    movePlayer(dt);itemsUpdate(dt);moveThreats(dt);
  }

  function endRound(won){
    mode=won?'win':'loss';outro=0;wind=false;
    resetInput();hud.classList.add('ended');
    iframes=hatTime=goldTime=wigTime=stunned=shake=0;ringAge=10;
    for(const o of enemies)o.g.visible=false;
    for(const it of items)it.g.visible=false;
    hero.dx=hero.dz=0;
    sfx(won?'win':'fail');
    if(won)burst(hero.x,2.4,hero.z,[GOLD,0xffe953,SNOW],55,1.42);
  }
  function finale(dt){
    outro+=dt;
    if(mode==='win'&&!wind&&outro>=2.78){
      wind=true;sfx('whoosh');sfx('laugh');
      burst(hero.x,3.8,hero.z,[0xfca630,0xffea70,SNOW],32,1.29);
    }
    const duration=mode==='win'?5.31:3.88;
    if(outro>=duration){
      const won=mode==='win';mode='off';
      finish({won,title:won?'Волосы уцелели!':'Стрижка под ноль',
        stats:[['Продержался',Math.min(60,Math.floor(60-left))+' с'],['Волосы',hairs+' из 3'],['Бонусы',bonusCount],['Вспышки',castCount]]});
    }
  }
  function animateHero(t,dt){
    const live=mode==='play',won=mode==='win';
    const moving=live?hypot(hero.dx,hero.dz):0;
    const jump=won?.075*abs(sin(t*5)):0;
    const tilt=ringAge<.8?sin(ringAge*PI/.8):0;
    player.position.set(hero.x,jump,hero.z);
    const swing=sin(walk)*moving;
    body.rotation.z=-hero.dx*.105+swing*.052+(iframes>1.82?.12*sin(t*34):0);
    body.position.y=abs(swing)*.122+.036*sin(t*4);
    for(let i=0;i<2;i++){
      const side=i*2-1;
      boots[i].rotation.x=side*swing*.98;
      arms[i].rotation.x=-side*swing*.83;
      arms[i].rotation.z=side*(won?(1.92+.19*cos(outro*8))*(1-ease((outro-3.18)/.5)):tilt+.12*cos(t*5));
    }
    let headTilt=-pitch+.22+tilt*.63;
    if(!live)headTilt=mix(headTilt,won?-.086:.382,ease(outro/1.75));
    head.rotation.set(headTilt,hero.dx*.31,hero.dx*.085+swing*.11+sin(t*3)*.033,'YXZ');
    if(wind)head.rotation.y=.27*sin((outro-2.78)*10)*ease((5.2-outro)/2.1);
    head.position.y=2.4+.057*abs(swing)-tilt*.24+(mode==='loss'?.32*ease(outro/1.82):0);
    wig.visible=wigTime>0&&!hatTime&&!goldTime;
    hat.visible=hatTime>0;
    locks.visible=won||(!hatTime&&goldTime>0);
    const lift=max(0,outro-2.78);
    locks.position.set(lift*lift*5.7+lift*.62,lift*2.35,-lift);
    locks.rotation.z=lift*-4.3+.067*sin(t*5);
    locks.rotation.y=lift*6;
    if(won)locks.scale.setScalar(.52+.48*ease(outro*2.8));
    else locks.scale.setScalar(.94);
    portraitMat.uniforms.shine.value=tilt*1.25;
    portraitMat.uniforms.zoom.value=mode==='loss'?ease((outro-.68)/1.44):0;
    combHair(t,hero.dx,hero.dz);
    disk(shadows,hero.x-.1,hero.z,2.21,1.51);
    if(live){
      const shield=hatTime>0||goldTime>0||wigTime>0;
      const tint=hatTime?0x0ae7ff:goldTime?GOLD:wigTime?0xb548ff:0x00bfa7;
      if(iframes>0||shield)disk(circles,hero.x,hero.z,2.44+.2*sin(t*11),2.44+.2*sin(t*11),shield?tint:0xff3850);
      else disk(circles,hero.x,hero.z,1.64,1.64,tint);
    }
    flashRing.visible=ringAge<.94;
    flashRing.scale.setScalar(.43+ringAge*21);
    flashRing.material.opacity=max(0,1.21-ringAge*1.3);
  }
  function animateSquare(t){
    const live=mode==='play';
    for(const o of blocks){
      const m=o.model;
      if(!m.visible)continue;
      const elevated=o.kind==='fir';
      const near=o.z>hero.z-.3&&o.z<hero.z+(elevated?5.7:2.2)&&abs(o.x-hero.x)<1.9;
      const fade=near||(!live&&abs(o.x-hero.x)<2.33&&o.z>hero.z-1.6);
      if(fade!==m.material.transparent){
        m.material.transparent=fade;m.material.depthWrite=!fade;m.material.needsUpdate=true;
      }
      m.material.opacity=fade?.21:1;
      if(!live&&fade)m.material.opacity=0;
      disk(shadows,o.x-.16,o.z,3.8*o.r,2.78*o.r);
    }
    if(!live)return;
    for(const it of items){
      const g=it.g;
      g.visible=it.wait<=0;
      if(!g.visible)continue;
      const a=t*3+it.phase;
      g.position.set(it.x,.84+.091*sin(a),it.z);g.rotation.set(-.34,.4*sin(.61*a),.095*cos(a));
      const size=1.89+.13*sin(a);
      disk(shadows,it.x,it.z,1.83);
      disk(circles,it.x,it.z,size,size,bonusColors[it.kind]);
    }
    for(const e of enemies){
      if(!e.active)continue;
      const still=stunned>0||e.frozen>0;
      const a=t*9+e.time;
      const air=e.type==='razor'||e.type==='shears';
      const bounce=air?1.28+.17*sin(a*.6):abs(sin(a))*.113;
      const g=e.g,h=e.hull;
      const dz=e.z-hero.z;
      const overHero=dz>-.18&&dz<(e===boss?2.45:1.75)&&abs(e.x-hero.x)<e.r+.56;
      for(const mesh of h.children)mesh.material=overHero?fadedEnemy:mat;
      g.position.set(e.x,bounce,e.z);g.rotation.y=e.turn;g.scale.setScalar(ease(e.age/.39));
      h.rotation.z=still?.23*sin(a):e.charge?.108*sin(t*38):.062*sin(a);
      h.rotation.x=still?.22:.06*cos(a*.53);
      if(e.type==='razor')e.moving.forEach((v,i)=>v.rotation.z=(2*i-1)*(.34+.35*sin(t*17)));
      if(e.type==='shears')e.moving.forEach((v,i)=>v.rotation.y=(2*i-1)*(.34+.235*sin(t*9.5)));
      if(e===boss)e.moving[0].position.x=still?0:.137*sin(t*56);
      const size=e.r*2.72+(e.charge>0?.47*sin(t*16):0);
      disk(shadows,e.x-.12,e.z,e.r*3.6,e.r*2.67);
      disk(circles,e.x,e.z,size,size,still?0x38afff:e.charge>0?0xff9700:0xfa3153);
    }
  }

  function resize(){
    W=max(1,root.clientWidth||innerWidth);H=max(1,root.clientHeight||innerHeight);
    const ratio=min(window.devicePixelRatio||1,1.8,sqrt(1800000/(W*H)));
    renderer.setPixelRatio(ratio);renderer.setSize(W,H,false);
    fx.width=Math.round(W*ratio);fx.height=Math.round(H*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
    camera.aspect=W/H;camera.fov=42;camera.updateProjectionMatrix();
    dist=clamp(9.72/(2*Math.tan(PI*42/360)*camera.aspect),16.7,25);
    pitch=.713+max(0,.82-camera.aspect)*.19;
  }
  function track(dt){
    const live=mode==='play',won=mode==='win';
    const blend=1-Math.exp(-dt*7.5);
    const mx=EDGE-clamp(2.74*camera.aspect,1.2,3.8);
    cx=mix(cx,clamp(hero.x+.52*hero.dx,-mx,mx),blend);
    cz=mix(cz,clamp(hero.z-.57+.41*hero.dz,-12.91,12.71),blend);
    const jolt=shake*shake*2;
    const zoom=live?0:ease(outro/(won?1.57:2.35));
    const endY=won?2.36:3.07;
    const endZ=won?0:.69;
    const endDist=won?max(7.7,5.75/camera.aspect):max(2.07,2.26/camera.aspect);
    const finalDist=min(13.4,endDist);
    const targetX=mix(cx,hero.x,zoom), targetY=mix(1.13,endY,zoom), targetZ=mix(cz,hero.z+endZ,zoom);
    const cameraPitch=mix(pitch,won?.111:.107,zoom),cameraDist=mix(dist,finalDist,zoom);
    camera.position.set(targetX+jolt*sin(time*103),targetY+cameraDist*sin(cameraPitch)+jolt*cos(time*90),targetZ+cameraDist*cos(cameraPitch));
    camera.lookAt(targetX,targetY,targetZ);
    camera.updateMatrixWorld();
    skyDome.position.copy(camera.position);
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const street of streets)street.obj.visible=frustum.intersectsBox(street.box);
  }
  const screen=V();
  function project(x,y,z){
    screen.set(x,y,z).project(camera);
    return {x:(screen.x+1)*W*.5,y:(1-screen.y)*H*.5};
  }
  function sparkle(x,y,r,fill){
    ctx.save();ctx.translate(x,y);ctx.beginPath();
    for(let j=0;j<8;j++){
      const a=j*PI*.25,rad=j%2?r*.25:r;
      ctx.lineTo(cos(a)*rad,sin(a)*rad);
    }
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.restore();
  }
  function arrow(x,y,tint){
    const dx=x-W/2,dy=y-H/2;
    const u=min((W*.5-21)/max(1,abs(dx)),(H*.5-96)/max(1,abs(dy)));
    ctx.save();ctx.translate(W/2+u*dx,H/2+u*dy);ctx.rotate(Math.atan2(dy,dx));
    ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(-7,-8);ctx.lineTo(-3,0);ctx.lineTo(-7,8);ctx.closePath();
    ctx.fillStyle=tint;ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.lineJoin='round';ctx.stroke();ctx.fill();ctx.restore();
  }
  function overlay(t){
    ctx.clearRect(0,0,W,H);
    if(mode==='play'){
      if(ringAge<.47||shake>.03){
        const vignette=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,max(W,H)*.66);
        const flash=ringAge<.47;
        vignette.addColorStop(0,flash?'#fffbd71f':'#fc207000');
        vignette.addColorStop(1,flash?'#ffe445':'#ff2468');
        ctx.fillStyle=vignette;ctx.globalAlpha=flash?1-ringAge/.47:shake*2.15;
        ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
      }
      let nearest=null;
      for(const e of enemies){
        if(!e.active)continue;
        const p=project(e.x,e===boss?2.3:e.type==='snow'?3.52:2.72,e.z);
        const ground=project(e.x,.46,e.z);
        if(ground.x<0||ground.x>W||ground.y<0||ground.y>H){
          if(e===boss||distance(hero,e)<7.8)arrow(ground.x,ground.y,'#ee2454');
        }else if(stunned>0||e.frozen>0){
          for(let j=0;j<3;j++){
            const a=t*6+TAU*j/3;
            sparkle(p.x+cos(a)*17,p.y+5*sin(a),7,'#ffb700');
            sparkle(p.x+cos(a)*17,p.y+5*sin(a),4,'#ffffcc');
          }
        }else if(e.charge>0||e===boss){
          const faceSpot=project(hero.x,2.4,hero.z);
          const hairTop=project(hero.x,4.7,hero.z);
          if(abs(p.x-faceSpot.x)<abs(faceSpot.y-hairTop.y)+22&&abs(p.y-faceSpot.y)<abs(faceSpot.y-hairTop.y)+12)p.y=hairTop.y-29;
          ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=4;ctx.strokeStyle='#fff';ctx.fillStyle='#bd1b44';
          ctx.font='900 16px Nunito,sans-serif';
          const word=e.charge?'!!!':'БОСС';ctx.strokeText(word,p.x,p.y);ctx.fillText(word,p.x,p.y);
        }
      }
      for(const it of items){
        if(it.wait>0)continue;
        const p=project(it.x,1.96,it.z);
        sparkle(p.x+sin(t+it.phase)*13,p.y,5+2*cos(t*4+it.phase),'#fff');
        if(it.kind===0&&hairs<3&&(!nearest||distance(hero,it)<distance(hero,nearest)))nearest=it;
      }
      if(nearest){
        const p=project(nearest.x,.82,nearest.z);
        if(p.x<0||p.x>W||p.y<0||p.y>H)arrow(p.x,p.y,'#05ac64');
      }
    }else{
      const gold=mode==='win', seq=gold?10:6;
      for(let j=0;j<seq;j++){
        const age=outro-j*(gold?.45:.54);
        if(age<0||age>1.36)continue;
        const ox=W*(j%2?.83:.17)+.058*W*cos(j*22),oy=H*(.24+.12*sin(j*4));
        const radius=min(W*.26,H*.25)*(1-Math.exp(-age*3.35));
        ctx.globalAlpha=1-age/1.36;
        const glow=ctx.createRadialGradient(ox,oy,0,ox,oy,12+radius);
        glow.addColorStop(0,'#fff4c488');glow.addColorStop(1,'#ffecaf00');
        ctx.fillStyle=glow;ctx.fillRect(ox-radius-12,oy-radius-12,radius*2+24,radius*2+24);
        for(let k=0;k<23;k++){
          const a=k*TAU/23+j*.5, r=radius*(.87+.13*cos(k*8));
          const x=ox+cos(a)*r,y=oy+sin(a)*r+age*age*63;
          const tint=['#ffffb0','#62ffeb','#ff8ebc','#fff','#ffb04e'][(j+k)%5];
          ctx.strokeStyle=tint;ctx.lineWidth=2.7;
          const trail=min(radius*.72,19);
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-cos(a)*trail,y-sin(a)*trail-age*7);ctx.stroke();
          if(k%3===0)sparkle(x,y,5,tint);
        }
        ctx.globalAlpha=1;
      }
      if(wind){
        for(let j=0;j<14;j++){
          const x=((outro*2.4+j*.287)%1)*W*1.4-W*.22;
          const y=(.22+j*.038+.033*sin(t*6+j))*H;
          ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+W*.093,y-15,x+W*.225,y);
          ctx.lineWidth=2.8;ctx.strokeStyle='#ffffff99';ctx.stroke();
        }
      }
      const line=gold?(wind?'Так это парик?!':'Какая шевелюра!'):'Блеск обеспечен!';
      ctx.save();ctx.font='900 '+clamp(W*.062,20,38)+'px Nunito,sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=7;
      ctx.strokeStyle='#15295b';ctx.fillStyle='#fff2a1';ctx.strokeText(line,W/2,H*.824,W*.88);ctx.fillText(line,W/2,H*.824,W*.88);ctx.restore();
    }
    if((mode==='play'&&!hasHeadgear())||mode==='loss'){
      const point=V(.37,.86,.51).applyMatrix4(head.matrixWorld);
      const p=project(point.x,point.y,point.z);
      const size=8+6*cos(t*4);
      sparkle(p.x,p.y,size*1.36,'#ffdc7777');sparkle(p.x,p.y,size,'#fff');
    }
  }
  function start(){
    resize();resetInput();
    mode='play';time=outro=0;left=60;wind=false;
    hatTime=wigTime=goldTime=iframes=stunned=reload=shake=walk=stepTime=0;
    bonusCount=castCount=quoteIndex=0;quoteTime=5.63;ringAge=10;bits.length=0;
    Object.assign(hero,{x:0,z:-1.55,dx:0,dz:0,kx:0,kz:0});
    cx=hero.x;cz=hero.z-.57;
    for(const e of enemies){e.active=false;e.g.visible=false}
    for(const b of blocks)b.model.visible=true;
    for(const it of items){it.wait=0;it.x=it.homeX;it.z=it.homeZ;it.g.visible=true}
    hud.classList.remove('ended');
    changeHair(3);say('Сохрани хотя бы один волос!', '',2.6);
    setHUD();update(0);
  }
  function update(dt){
    if(mode==='off')return;
    // На медленных устройствах делим до 0,25 с между кадрами на короткие
    // физические шаги. Часы идут в реальном времени, WebGL рисует один раз.
    const steps=max(1,Math.ceil(dt/.05)), step=dt/steps;
    for(let i=0;i<steps;i++){
      time+=step;ringAge+=step;shake=max(0,shake-step);
      if(mode==='play')play(step);else finale(step);
      if(mode==='off')return;
    }
    if(mode==='play')setHUD();
    circles.count=shadows.count=0;
    animateHero(time,dt);animateSquare(time);particles(dt,time);track(dt);
    circles.instanceMatrix.needsUpdate=shadows.instanceMatrix.needsUpdate=true;
    if(circles.instanceColor)circles.instanceColor.needsUpdate=true;
    renderer.render(scene,camera);overlay(time);
  }
  return {start,update,resize};
};
