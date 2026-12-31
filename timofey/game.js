/* Догони Кабилджона. Дорога движется к камере, координаты событий заданы в метрах. */
window.makeGame=function({root,face,THREE:T,sfx,finish}){
  const {min,max,sin,cos,abs,PI,floor,pow}=Math, TAU=PI*2, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const clamp=(a,b,c)=>max(b,min(c,a)), mix=(a,b,k)=>a+(b-a)*k;
  const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
  const laneWidth=2.15, target=25, limit=45;
  root.innerHTML=`<div class="tm-stage">
    <canvas class="tm-sky" aria-hidden="true"></canvas>
    <canvas class="tm-gl" aria-label="Новогодняя погоня по трём полосам"></canvas>
    <canvas class="tm-fx" aria-hidden="true"></canvas>
    <div class="tm-target"><div class="tm-quote" hidden></div><div class="tm-name">KABILJON</div></div>
    <div class="tm-hud">
      <div class="tm-meter">
        <div><svg class="tm-heart" viewBox="0 0 34 31" fill="none"><path d="M17 29C13 26 1.8 18 1.8 10A8.3 8.3 0 0 1 17 5.7 8.3 8.3 0 0 1 32.2 10C32 18 21 26 17 29Z" fill="#ff3676" stroke="#ffe0ed" stroke-width="2.5"/><path d="M14 7Q6 4 6 12" stroke="white" stroke-width="2.5" stroke-linecap="round"/></svg>
        <b class="tm-count">0</b><span>/ 25</span></div>
        <i></i>
        <div><svg viewBox="0 0 32 32" stroke="#ffe07e" stroke-width="2.8" stroke-linecap="round" fill="none"><circle cx="16" cy="18" r="11.5"/><path d="M16 11V18L21 20M13 2H19M16 6V3M25 9L28 6"/></svg><b class="tm-clock">0:45</b></div>
        <div class="tm-ruler"><strong></strong></div>
      </div>
      <div class="tm-boost" hidden></div>
    </div>
    <div class="tm-pads">
      <button type="button" aria-label="Влево" data-act="-1"><svg viewBox="0 0 30 30"><path d="M17 5L6 15L17 25M7 15H26" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <button type="button" class="tm-jump" data-act="0"><svg viewBox="0 0 30 30"><path d="M5 13L15 4L25 13M15 5V25" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>Прыжок</button>
      <button type="button" aria-label="Вправо" data-act="1"><svg viewBox="0 0 30 30"><path d="M13 5L24 15L13 25M23 15H4" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </div>
  </div>`;
  const ui=k=>root.querySelector('.tm-'+k);
  const stage=ui('stage'), nameplate=ui('target'), quote=ui('quote'), heart=ui('heart'), clock=ui('clock'), jumpButton=ui('jump');
  const count=ui('count'), meter=ui('ruler').firstChild, boostText=ui('boost');
  const sky=ui('sky').getContext('2d'), fx=ui('fx').getContext('2d');
  const renderer=new T.WebGLRenderer({canvas:ui('gl'),antialias:true,alpha:true,powerPreference:'high-performance'});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.08,120);
  scene.fog=new T.Fog(0x666fc5,14,66);
  scene.add(new T.HemisphereLight(0xfffaff,0x8797ea,1.95));
  const key=new T.DirectionalLight(0xffedde,1.85);
  key.position.set(-5,9,5);scene.add(key);
  const rim=new T.DirectionalLight(0xa6ecff,1.55);
  rim.position.set(1,4,-6);scene.add(rim);
  let seed=239;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
  function mesh(parent,geo,mat,x=0,y=0,z=0){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
  }
  function texture(w,h,paint){
    const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
  }
  const lit=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
  const luminous=new T.MeshBasicMaterial({vertexColors:true});
  const geom={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,12,8),orb:new T.SphereGeometry(1,8,6),
    cone:new T.ConeGeometry(1,1,9),disc:new T.CylinderGeometry(1,1,1,12),gem:new T.OctahedronGeometry(1),
    round:new T.RoundedBoxGeometry(1,1,1,2,.15)};
  // Статичные детали улицы объединяем в два набора геометрии, с освещением и без.
  function batch(){
    const layers=[[],[]], mat=new T.Matrix4(), quat=new T.Quaternion(), vec=V(), size=V(), euler=new T.Euler();
    function part(shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,e=0){
      const geo=(geom[shape]||shape).clone();
      mat.compose(vec.set(x,y,z),quat.setFromEuler(euler.set(rx,ry,rz)),size.set(w,h,d));
      geo.applyMatrix4(mat);
      const n=geo.attributes.position.count, data=new Float32Array(n*3), c=new T.Color(color);
      for(let i=0;i<n;i++)c.toArray(data,i*3);
      geo.setAttribute('color',new T.BufferAttribute(data,3));
      layers[e].push(geo.index?geo.toNonIndexed():geo);
    }
    const box=(...a)=>part('box',...a), ball=(...a)=>part('ball',...a), orb=(...a)=>part('orb',...a);
    function line(color,x,y,z,u,v,w,r,glow=0){
      const axis=V(u-x,v-y,w-z),len=axis.length(),rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.normalize()));
      part('disc',color,(x+u)/2,(y+v)/2,(z+w)/2,r,len,r,rot.x,rot.y,rot.z,glow)
    }
    function done(parent,x=0,y=0,z=0){
      const g=group(parent,x,y,z);
      layers.forEach((list,k)=>{if(list.length)mesh(g,T.mergeGeometries(list,false),k?luminous:lit)});
      return g
    }
    return {box,ball,orb,line,part,done}
  }
  const white=0xf9fcff,snow=0xd6e8ff,ice=0x9ec2ef,navy=0x21254c,red=0xe91c47,gold=0xffc32d,lemon=0xffea8c;
  const fairy=[0xff668a,0xffdb69,0x76fff4,0xffb0ef,0xffecbd];
  const unitPlane=new T.PlaneGeometry(1,1);
  function halo(color){
    return texture(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,color);g.addColorStop(.38,color+'85');g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(0,0,128,128)
    })
  }
  const shadowMat=new T.MeshBasicMaterial({map:halo('#2b2350'),transparent:true,opacity:.72,depthWrite:false});
  function shadow(parent,w,d){
    const m=mesh(parent,unitPlane,shadowMat,0,.025,0);m.rotation.x=-PI/2;m.scale.set(w,d,1);return m
  }
  const streetGlow=new T.MeshBasicMaterial({map:halo('#fff0ad'),transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending});
  function pine(b,x,z,h,decorated){
    const k=h/4;
    b.part('disc',0x542a37,x,.48*k,z,.16*k,.98*k,.16*k);
    for(let i=0;i<3;i++){
      const radius=k*(1.16-i*.21), y=k*(1.48+i*.81);
      b.part('cone',i%2?0x00897c:0x15576a,x,y,z,radius,1.94*k,radius);
      b.part('cone',snow,x,y+.31*k,z,radius*.86,1.66*k,radius*.86);
      if(decorated)for(let j=0;j<7;j++){
        const a=j*TAU/7+i*2;
        b.part('gem',fairy[(i+j)%5],x+cos(a)*radius*.93,y-.71*k,z+sin(a)*radius*.93,.109*k,.124*k,.109*k,0,.37,0,1);
      }
    }
    for(let i=0;i<3;i++)b.part('gem',gold,x,h*1.065,z,.124*k,.36*k,.127*k,0,0,i*PI/3,1)
  }
  function lamp(b,x,z){
    b.part('disc',navy,x,1.8,z,.055,3.55,.055);
    b.part('disc',navy,x,.27,z,.16,.54,.16);
    b.part('disc',gold,x,3.25,z,.15,.13,.15);
    b.box(0xffdf8d,x,3.65,z,.39,.61,.39,0,0,0,1);
    b.part('cone',navy,x,4.07,z,.43,.33,.43);
    b.orb(white,x,4.21,z,.28,.14,.29)
  }
  const roadMap=texture(512,2048,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0);
    for(const [k,col] of [[0,'#7684c8'],[.11,'#acc4ed'],[.28,'#ceddff'],[.5,'#dae9ff'],[.78,'#ceddff'],[.9,'#acc4ed'],[1,'#7684c8']])g.addColorStop(k,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<15000;i++){
      c.fillStyle=i%2?'#ffffff30':'#4653b924';c.fillRect(random()*w,random()*h,random()*3+1,random()*9+1)
    }
    for(const x of [w/3,2*w/3]){
      c.fillStyle='#809ace77';c.fillRect(x-1,0,3,h);
      for(let y=0;y<h;y+=128){
        c.fillStyle='#7d94c988';c.fillRect(x-4,y,8,59);
        c.fillStyle='#ffffff';c.fillRect(x-4,y-2,8,58)
      }
    }
    for(let i=0;i<8;i++){
      let x=i%2?20:w-20,y=(i+1)*h/9;
      let a=c.createRadialGradient(x,y,0,x,y,220);a.addColorStop(0,'#ffe9a585');a.addColorStop(1,'#ffe6e300');
      c.fillStyle=a;c.fillRect(x-220,y-220,440,440)
    }
  });
  const tileLength=36;
  const roadMat=new T.MeshBasicMaterial({map:roadMap});
  function street(){
    const seg=group(scene), b=batch(), garland=batch(), lanterns=[];
    const road=mesh(seg,unitPlane,roadMat,0,0,0);road.rotation.x=-PI/2;road.scale.set(laneWidth*3,tileLength+.01,1);
    const facades=[0xb94256,0x386393,0x464797,0xb86e60,0x324a80,0x266b70];
    for(const side of [-1,1]){
      const x=side*6.8;
      b.box(0xc9dcfd,x,-.06,0,7.15,.42,tileLength);
      for(let i=0;i<18;i++){
        const z=17-i*2;
        b.box(i%2?0xc93b68:0xc2cef6,side*3.35,.11,z,.27,.25,2);
        b.orb(snow,side*3.51,.18,z,.35,.21+random()*.2,1.47)
      }
      for(let i=0;i<6;i++){
        const z=15-i*6, wall=facades[(i+(side>0?3:0))%6], floors=2+floor(random()*3),h=2.15*floors+1;
        b.box(wall,x+side*2.7,h/2,z,5.6,h,5.85);
        b.box(navy,x+side*2.7,h,z,6.35,.35,6.03);
        b.box(white,x+side*2.7,h+.32,z,6.62,.36,6.06);
        b.box(0xb46a7e,x+side*2,h+1,z-1.6,.7,1.5,.85);
        b.box(white,x+side*2,h+1.79,z-1.6,.9,.16,1.06);
        for(let l=0;l<floors;l++)for(let j=-1;j<2;j++){
          const base=1.6+l*2.16, wz=z+1.8*j;
          const light=random()>.23?(random()>.5?0xffe398:0xffb477):0x555084;
          b.box(navy,x-side*.1,base,wz,.13,1.53,1.19);
          b.box(light,x-side*.18,base,wz,.06,1.3,1.01,0,0,0,1);
          b.box(navy,x-side*.23,base,wz,.04,1.3,.07);
          b.box(navy,x-side*.23,base+.24,wz,.04,.06,1.1);
          b.box(white,x-side*.25,base-.74,wz,.42,.13,1.36)
        }
        for(let j=0;j<10;j++)b.box(j%2?(i%2?0x1f927c:0xd12659):white,x-side*.59,2.77,z-2.25+.5*j,1.08,.22,.5,0,0,side*.26);
        if(i%2===0)pine(b,side*5.05,z-1.5,4.3+random(),true);
        lamp(b,side*4.05,z+1.6);lanterns.push([side*4.05,z+1.6])
      }
    }
    // Поднимаем гирлянду над камерой, в том числе на вытянутых экранах.
    for(let j=-10;j<=10;j++){
      const x=.62*j, y=8.38+.026*x*x;
      garland.box(navy,x,y,0,.7,.045,.045,0,0,Math.atan(.052*x));
      garland.orb(fairy[(j+10)%5],x,y-.12,0,.098,.153,.098,0,0,0,1);
    }
    garland.done(seg,0,0,-8).name='tm-garland';
    b.done(seg);
    const glows=new T.InstancedMesh(unitPlane,streetGlow,lanterns.length);
    lanterns.forEach(([x,z],i)=>glows.setMatrixAt(i,new T.Matrix4().makeScale(2.4,2.4,1).setPosition(x,3.7,z+.12)));
    seg.add(glows);return seg
  }
  const city=street(),blocks=[city,city.clone(),city.clone()];
  scene.add(blocks[1],blocks[2]);
  const garlands=blocks.map(g=>g.getObjectByName('tm-garland'));

  function bouquet(parent){
    const b=batch();
    b.part('cone',0xffd498,0,.41,0,.42,.89,.42,PI);
    b.part('disc',0xe52e59,0,.31,0,.18,.12,.19);
    for(let i=0;i<9;i++){
      const a=i*TAU/9,r=i<2?.13:.36,x=cos(a)*r,z=sin(a)*r,y=1.05+random()*.22;
      b.line(0x108664,0,.53,0,x,y,z,.03);
      b.part('gem',0x2aae6e,x*1.1,.92,z*1.1,.13,.29,.12,sin(a)*.69,0,-cos(a)*.69);
      b.orb([0xff143c,0xff6588,0xffb3c2][i%3],x,y,z,.21,.23,.22);
      for(let j=-1;j<2;j++)b.orb([0xff3d63,0xff83a8,0xffcccb][i%3],x+cos(j*2.094)*.126,y+.114,z+sin(j*2.094)*.126,.113,.123,.114);
      b.orb(lemon,x,y+.16,z,.1,.1,.1);
    }
    const flowers=b.done(parent);flowers.rotation.z=-.29;return flowers
  }
  function character(hero){
    const g=group(scene), body=group(g), torso=batch(), suit=hero?red:0x087bb5;
    torso.part('round',suit,0,.98,0,1.05,.95,.73);
    torso.ball(suit,0,1.23,0,.55,.31,.38);
    if(hero){
      torso.box(white,0,1.05,.38,.13,.81,.04);
      torso.part('round',navy,0,.89,0,1.11,.2,.77);
      torso.box(gold,0,.89,.39,.29,.19,.075);
      torso.box(navy,0,.89,.44,.17,.1,.02);
      torso.part('round',white,0,.61,0,1.11,.2,.78);
      torso.ball(white,0,1.34,-.03,.57,.17,.37)
    }else{
      for(let i=0;i<=12;i++){
        const x=(i-6)*.072,y=1.05+x*x*1.58;
        torso.orb(gold,x,y,.41,.054,.06,.04,0,0,0,1)
      }
      torso.part('disc',gold,0,.94,.442,.14,.045,.14,PI/2);
      torso.part('disc',lemon,0,.94,.467,.108,.023,.108,PI/2,0,0,1);
      for(const side of [-1,1])for(const offset of [0,.12])torso.box(white,side*(.29+offset),1,-.38,.054,.85,.042);
      torso.part('round',navy,0,.61,0,1.12,.15,.78);
    }
    torso.done(body);
    const head=group(body,0,2.095,.055), hat=batch(), limbs=[];
    if(hero){
      const map=new T.CanvasTexture(face);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      const photo=mesh(head,unitPlane,new T.MeshBasicMaterial({map,transparent:true,alphaTest:.1,side:T.DoubleSide}),0,0,.37);
      photo.scale.set(1.87*face.width/face.height,1.87,1);
      hat.part('cone',red,-.075,1.155,.171,.723,.981,.407,0,0,.146);
      hat.ball(0xef1e46,-.32,1.33,.115,.39,.29,.42,0,0,-.2);
      hat.part('cone',red,-.673,1.26,.12,.32,.94,.38,0,0,2.28);
      hat.ball(white,-.985,.93,.29,.225,.23,.21);
      hat.ball(white,-.025,.665,.31,.89,.205,.425,0,0,-.053);
      for(let j=0;j<12;j++){
        const a=j*TAU/12;
        hat.orb(white,-.025+.75*cos(a),.657-.044*cos(a),.31+.337*sin(a),.155,.172,.137)
      }
      const costume=hat.done(head);costume.rotation.z=.09;
    }else{
      const skin=0xc9764e, dark=0x251a32;
      hat.part('round',skin,0,-.06,0,1.45,1.29,1.24);
      hat.part('round',dark,0,.41,-.09,1.53,.55,1.41);
      hat.part('round',dark,0,-.06,-.48,1.46,1.15,.42);
      for(let j=-2;j<3;j++)hat.ball(dark,.275*j,.65-abs(j)*.04,.32,.31,.26,.45);
      for(const side of [-1,1]){
        hat.ball(skin,.752*side,-.17,0,.15,.21,.14);
        hat.ball(gold,.796*side,-.35,.04,.079,.084,.073);
        hat.part('round',gold,side*.341,.02,.642,.65,.38,.085,0,0,side*.062);
        hat.part('round',0x151336,side*.341,.02,.69,.575,.306,.075,0,0,side*.062);
        hat.box(0x7384d4,side*.34,.02,.735,.046,.277,.01,0,0,-.57);
      }
      hat.box(gold,0,.073,.656,.21,.064,.071);
      hat.ball(skin,0,-.174,.625,.12,.1,.096);
      hat.part('round',white,.04,-.398,.625,.49,.114,.036,0,0,.12);
      hat.done(head)
    }
    for(const side of [-1,1]){
      const arm=batch(),leg=batch();
      arm.part('round',suit,0,-.27,0,.365,.655,.365);
      arm.ball(suit,0,-.045,0,.19,.18,.18);
      arm.part('disc',white,0,-.568,0,.2,.145,.2);
      arm.ball(hero?0xba1434:0xc9764e,0,-.725,0,.205,.211,.207);
      leg.part('round',hero?0xc01438:suit,0,-.237,0,.402,.512,.41);
      leg.part('round',hero?navy:white,0,-.453,.079,.455,.282,.61);
      leg.box(hero?0x353461:navy,0,-.584,.079,.445,.062,.61);
      if(!hero)for(const dz of [-.064,.064]){
        leg.box(white,side*.205,-.172,dz,.026,.356,.049);
        arm.box(white,side*.189,-.277,dz,.025,.512,.043)
      }
      limbs.push({side,arm:arm.done(body,.613*side,1.231,0),leg:leg.done(body,.26*side,.628,0)})
    }
    const footShade=shadow(g,2.65,1.67);
    return {g,body,head,limbs,footShade}
  }
  const tim=character(true),kab=character(false);
  const proposal=bouquet(tim.body);proposal.visible=false;
  const heartShape=new T.Shape();
  heartShape.moveTo(0,-.453);
  heartShape.bezierCurveTo(-.12,-.33,-.513,-.074,-.513,.193);
  heartShape.bezierCurveTo(-.515,.483,-.194,.592,0,.338);
  heartShape.bezierCurveTo(.194,.592,.515,.483,.513,.193);
  heartShape.bezierCurveTo(.513,-.074,.12,-.33,0,-.453);
  const heartGeo=new T.ExtrudeGeometry(heartShape,{depth:.155,curveSegments:8,bevelSegments:2,bevelSize:.069,bevelThickness:.063});
  const redHeart=new T.MeshPhongMaterial({color:0xff104a,emissive:0xc50439,specular:0xffb8cd,shininess:27});
  const glowMat=new T.MeshBasicMaterial({map:halo('#ff8987'),transparent:true,opacity:.66,blending:T.AdditiveBlending,depthWrite:false});
  function pickup(kind){
    const g=new T.Group();
    if(kind==='heart'){
      const m=mesh(g,heartGeo,redHeart,0,0,-.075);
      const b=batch();
      b.ball(white,-.296,.31,.182,.098,.055,.022,0,0,.51,1);b.done(m);
      mesh(g,unitPlane,glowMat,0,0,-.15).scale.set(2.4,2.4,1)
    }else{
      const flowers=bouquet(g);flowers.position.set(-.19,-.76,0);flowers.scale.setScalar(1.19);
      mesh(g,unitPlane,streetGlow,0,0,-.3).scale.set(3.35,3.35,1)
    }
    return g
  }
  function obstacle(kind){
    const g=new T.Group(),b=batch();
    if(kind==='car'){
      b.part('round',0xfa5b2b,0,.55,0,1.85,.78,2.56);
      b.part('round',0x273c6c,0,1.135,-.1,1.58,.81,1.65);
      b.part('round',snow,0,1.525,-.1,1.65,.18,1.64);
      b.box(navy,0,.468,1.29,1.79,.187,.079);
      b.box(white,0,.565,1.34,.61,.173,.027);
      for(let i of [-1,1]){
        b.box(0xffe98a,i*.67,.755,1.282,.33,.204,.044,0,0,0,1);
        for(let j of [-1,1]){
          b.part('disc',navy,.88*i,.314,j*.737,.313,.207,.313,0,0,PI/2);
          b.part('disc',ice,.987*i,.314,j*.737,.16,.03,.16,0,0,PI/2)
        }
      }
    }else if(kind==='tree')pine(b,0,0,2.43,true);
    else if(kind==='snowman'){
      b.ball(white,0,.569,0,.699,.612,.62);
      b.ball(white,0,1.414,0,.476,.488,.467);
      b.part('disc',red,0,1.046,0,.502,.207,.502);
      b.box(red,.314,.86,.54,.223,.62,.084,0,0,.197);
      b.part('disc',navy,0,1.768,0,.523,.1,.522);
      b.part('disc',navy,0,1.967,0,.36,.404,.36);
      b.part('disc',red,0,1.868,0,.375,.104,.375);
      b.part('cone',0xff7705,0,1.361,.571,.093,.423,.093,1.42);
      for(let i of [-1,1]){
        b.orb(navy,.169*i,1.488,.438,.064,.075,.062);
        b.line(0x57252e,.52*i,.775,0,.93*i,1.206,0,.048);
        b.orb(navy,0,.525+i*.174,.606,.071,.071,.074)
      }
    }else if(kind==='bench'){
      for(let i of [-1,1]){
        b.box(navy,.672*i,.319,0,.145,.619,.636);
        b.box(navy,.67*i,.87,-.264,.122,.86,.124,-.18);
      }
      for(let j=0;j<2;j++)b.box(0xb75032,0,.92+j*.32,-.206-j*.06,1.89,.267,.128,-.18);
      b.box(0xe58747,0,.598,0,1.92,.17,.74);
      b.part('round',snow,0,.721,0,1.93,.11,.73);
      b.box(snow,0,1.391,-.267,1.883,.062,.154)
    }else{
      b.part('round',0x056d77,0,.732,0,1.63,1.274,.99);
      b.box(0x224466,0,1.31,0,1.76,.161,1.15);
      b.part('round',snow,0,1.428,0,1.771,.152,1.139);
      b.box(0xfbbc47,0,.824,.502,1.42,.352,.034);
      for(let j=-2;j<=2;j++)b.box(0x342851,j*.259,.823,.526,.126,.377,.024,0,0,-.358);
      for(let i of [-1,1])b.orb(navy,.625*i,.109,0,.153,.143,.157)
    }
    b.done(g);shadow(g,2.67,kind==='car'?3.76:1.75);return g
  }
  const types=['bin','snowman','bench','car','tree'], prototypes={heart:pickup('heart'),flowers:pickup('flowers')};
  for(let name of types)prototypes[name]=obstacle(name);
  // Коллекционные предметы и препятствия передвигаются из пула, без загрузок и сборки на ходу.
  const pools=Object.fromEntries(Object.keys(prototypes).map(k=>[k,[]]));
  function take(k){
    if(pools[k].length)return pools[k].pop();
    const m=prototypes[k].clone();scene.add(m);return m
  }
  function put(o){o.m.visible=false;pools[o.kind].push(o.m)}
  const trail=new T.InstancedMesh(unitPlane,new T.MeshBasicMaterial({color:0x627bb7,opacity:.41,transparent:true,depthWrite:false}),28);
  const trailDummy=new T.Object3D();trail.frustumCulled=false;scene.add(trail);
  const prints=[];
  const snowGeo=new T.BufferGeometry(),flakeData=new Float32Array(400*3);
  for(let i=0;i<flakeData.length;i+=3){flakeData[i]=random()*19-9.5;flakeData[i+1]=random()*13;flakeData[i+2]=random()*44-36}
  snowGeo.setAttribute('position',new T.BufferAttribute(flakeData,3));
  const flakes=new T.Points(snowGeo,new T.PointsMaterial({color:white,size:.095,map:halo('#ffffff'),transparent:true,depthWrite:false,opacity:.94}));
  flakes.frustumCulled=false;scene.add(flakes);

  const skyline=document.createElement('canvas'), staticSky=skyline.getContext('2d');
  let W=1,H=1,pr=1,cameraZ=10,cameraY=6,pitch=.247,fov=55,worldClock=0;
  let time=0,dist=0,speed=0,hearts=0,hitCount=0,bonusCount=0,lastTimer=-1;
  let mode='off',timerEnd=0,won=false,arrived=0,escapeX=0;
  let lane=0,x=0,jumpY=0,jumpV=0,stun=0,shield=0,boost=0,shake=0,steps=0,foot=0;
  let roadPlan=[],cursor=0,entities=[],stars=[],captions=[],targetLane=0;
  let kabZ=-13,kabX=0,say=0,phraseIndex=0,fireTimer=0,swipe=null,feedback=0;
  const phrases=['Тимофей, отстань!','Я просто хотел дружить!','У меня уже есть планы на Новый год!','Ты опять?!'];
  function resize(){
    W=root.clientWidth||innerWidth;H=root.clientHeight||innerHeight;
    pr=min(devicePixelRatio||1,1.7,Math.sqrt(2350000/(W*H)));
    renderer.setPixelRatio(pr);renderer.setSize(W,H,false);
    for(const c of [sky,fx,staticSky]){
      c.canvas.width=Math.round(W*pr);c.canvas.height=Math.round(H*pr);
      c.setTransform(pr,0,0,pr,0,0)
    }
    const ratio=W/H, tall=clamp((1.17-ratio)*1.62,0,1);
    camera.aspect=ratio;pitch=mix(.227,.259,tall);fov=mix(50,56,tall);
    cameraZ=mix(9.4,10.48,tall)*max(1,.538/ratio);
    cameraY=cameraZ*mix(.59,.673,tall);
    for(let g of garlands)g.position.y=max(0,cameraY-6.97);
    camera.fov=fov;camera.updateProjectionMatrix();
    const c=staticSky,g=c.createLinearGradient(0,0,0,H*.44);
    g.addColorStop(0,'#100d3d');g.addColorStop(.4,'#363592');g.addColorStop(.63,'#867ada');g.addColorStop(1,'#9686d8');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    for(let i=0;i<225;i++){
      c.fillStyle=i%2?'#ffffffab':'#ffd78a';const r=random()*1.25;
      c.beginPath();c.arc(random()*W,random()*H*.315,r,0,TAU);c.fill()
    }
    const mx=W*.5-H*.094,my=H*.164,r=H*.028;
    c.fillStyle='#ffefb5';c.shadowColor='#ffedac';c.shadowBlur=H*.043;
    c.beginPath();c.arc(mx,my,r,0,TAU);c.fill();c.shadowBlur=0;
    c.fillStyle='#edbd7780';
    for(let [a,b,size] of [[-.43,.07,.29],[.29,.43,.15],[-.04,-.41,.2],[-.37,.57,.11]]){
      c.beginPath();c.arc(mx+a*r,my+b*r,r*size,0,TAU);c.fill()
    }
    for(let i=0;i<34;i++){
      const tx=(i/34)*W,w=W/34+1,ty=H*(.225+random()*.05);
      c.fillStyle='#5e60ad';c.fillRect(tx,ty,w,H*.22);
      c.fillStyle='#ffcc9b';c.fillRect(tx+w*.2,ty+3,2,3);c.fillRect(tx+w*.6,ty+3,2,3)
    }
    // Заснеженная башня с часами на дальней площади.
    const tw=H*.035;
    c.save();c.translate(W/2,H*.216);
    c.fillStyle='#995584';c.fillRect(-tw/2,0,tw,tw*4.8);
    c.fillStyle='#ffcb9c';for(let j=0;j<4;j++)for(let u of [-.26,0,.26])c.fillRect(tw*(u-.055),tw*(1.12+j*.53),tw*.11,tw*.23);
    c.fillStyle='#7d6a9c';c.fillRect(-tw*.634,tw*.943,tw*1.268,tw*.1);
    c.fillStyle='#d4e4ff';c.fillRect(-tw*.637,tw*.928,tw*1.274,tw*.048);
    c.fillStyle='#46397d';c.beginPath();c.moveTo(-tw*.72,0);c.lineTo(0,-tw*1.35);c.lineTo(tw*.72,0);c.fill();
    c.fillStyle='#ffe792';c.beginPath();c.arc(0,tw*.59,tw*.344,0,TAU);c.fill();
    c.strokeStyle='#493068';c.lineWidth=1.6;c.beginPath();c.moveTo(0,tw*.35);c.lineTo(0,tw*.59);c.lineTo(-tw*.13,tw*.427);c.stroke();
    c.fillRect(-tw*.055,-tw*1.43,tw*.11,tw*.19);c.restore();
    const fog=c.createLinearGradient(0,H*.253,0,H*.315);
    fog.addColorStop(0,'#666fc500');fog.addColorStop(1,'#666fc5');
    c.fillStyle=fog;c.fillRect(0,H*.253,W,H*.27)
  }
  function burst(px,py,n,color,skyward=false){
    for(let i=0;i<n;i++){
      const a=i*TAU/n+Math.random()*.13,v=(skyward?.04:.065)*H*(.41+Math.random());
      const duration=skyward?1.31:.33+Math.random()*.32;
      stars.push({x:px,y:py,vx:v*cos(a),vy:v*sin(a)-(skyward?0:H*.063),r:skyward?1.3:2+Math.random()*3,
        t:0,duration,color:i%5?color:'#fffde6',skyward})
    }
  }
  function show(text,px,py,color='#ffda65'){
    captions.push({text,px:clamp(px,76,W-76),py,t:0,color})
  }
  function sparkle(c,x,y,r){
    c.beginPath();for(let j=0;j<8;j++){
      const a=j*PI/4,rd=j%2?r*.35:r;c.lineTo(x+rd*cos(a),y+rd*sin(a))
    }c.closePath();c.fill()
  }
  function drawFX(dt){
    sky.drawImage(skyline,0,0,W,H);fx.clearRect(0,0,W,H);
    if((fireTimer-=dt)<=0){
      burst(W*.5+(Math.random()-.5)*min(W*.7,H*.39),H*(.116+Math.random()*.074),34,fairy[floor(Math.random()*5)].toString(16).padStart(6,'0').replace(/^/,'#'),true);
      fireTimer=mode==='ending'?.32:1+Math.random()*1.4
    }
    if(boost>0){
      const size=Math.hypot(W,H)*.55,g=fx.createRadialGradient(W/2,H/2,0,W/2,H/2,size);
      g.addColorStop(.42,'#fff6b100');g.addColorStop(1,'#ffb63466');fx.fillStyle=g;fx.fillRect(0,0,W,H);
      fx.strokeStyle='#ffe582ad';fx.lineWidth=2;
      for(let j=0;j<40;j++){
        const a=j*TAU/40,d=.47+(worldClock*1.63+j*.293)%1;
        fx.beginPath();fx.moveTo(W/2+W*d*cos(a),H*.4+H*d*sin(a));
        fx.lineTo(W/2+W*(d-.11)*cos(a),H*.4+H*(d-.11)*sin(a));fx.stroke()
      }
    }
    if(shake>.08){fx.fillStyle='rgba(255,32,103,'+shake*.75+')';fx.fillRect(0,0,W,H)}
    // Короткое предупреждение, когда высокую преграду уже закрывает голова героя.
    let urgent=false;
    if(mode==='run'&&shield<=0&&boost<=0&&jumpY<=0){
      for(const o of entities){
        if(o.lane!==lane||o.used||o.kind==='heart'||o.kind==='flowers')continue;
        const remaining=(o.d-dist)/speed;
        if(remaining<.06||remaining>.63)continue;
        urgent=true;
        const [u,v]=screen(o.lane*laneWidth,2.1,dist-o.d);
        const r=clamp(H*.022,10,19);
        fx.save();fx.translate(u,min(v-12,H*.536)+sin(worldClock*16)*3);
        fx.fillStyle='#ea225e';fx.strokeStyle='white';fx.lineWidth=2;
        fx.beginPath();fx.arc(0,0,r,0,TAU);fx.fill();fx.stroke();
        fx.lineWidth=3.2;fx.lineCap='round';fx.lineJoin='round';
        fx.beginPath();fx.moveTo(-r*.48,-r*.04);fx.lineTo(0,-r*.53);fx.lineTo(r*.48,-r*.04);fx.moveTo(0,-r*.53);fx.lineTo(0,r*.5);fx.stroke();
        fx.restore();break
      }
    }
    jumpButton.classList.toggle('tm-now',urgent);
    for(let j=stars.length-1;j>=0;j--){
      const p=stars[j],k=(p.t+=dt)/p.duration;
      if(k>=1){stars.splice(j,1);continue}
      const c=p.skyward?sky:fx;
      p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=dt*H*(p.skyward?.046:.24);
      c.globalAlpha=1-k*k;c.fillStyle=p.color;
      if(p.skyward){
        c.lineWidth=1.6;c.strokeStyle=p.color;c.beginPath();
        c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.12,p.y-p.vy*.12);c.stroke()
      }else sparkle(c,p.x,p.y,p.r*1.5);
      c.globalAlpha=1
    }
    fx.textAlign='center';fx.textBaseline='middle';fx.lineJoin='round';
    for(let i=captions.length-1;i>=0;i--){
      const l=captions[i],t=(l.t+=dt);
      if(t>.85){captions.splice(i,1);continue}
      const f=clamp(W*.046,15,28)*(1+.18*sin(min(1,t*5)*PI));
      fx.font='700 '+f+'px Unbounded, Nunito, sans-serif';fx.globalAlpha=min(1,(.85-t)*4);
      fx.lineWidth=5;fx.strokeStyle='#501f47';fx.fillStyle=l.color;
      const y=l.py-H*(.035+.13*t);
      fx.strokeText(l.text,l.px,y,W*.7);fx.fillText(l.text,l.px,y,W*.7);fx.globalAlpha=1
    }
  }
  const screenPoint=V();
  function screen(x,y,z){
    screenPoint.set(x,y,z).project(camera);
    return [(screenPoint.x+1)*W*.5,(1-screenPoint.y)*H*.5]
  }
  function buildTrack(){
    roadPlan=[];
    const row=(d,lane,kind)=>roadPlan.push({d,lane,kind});
    const route=[0,-1,0,1,1,0,-1,-1,0,1,0,-1,0,1,1,0,-1,0];
    for(let i=0;i<route.length;i++){
      const l=route[i],z=15+32*i,prev=route[max(0,i-1)],next=route[(i+1)%route.length];
      for(let j=0;j<4;j++)row(z+j*3.93,l,'heart');
      const other=[-1,0,1].filter(a=>a!==l);
      row(z+4.4,other[i%2],types[i%5]);
      if(i>0)row(z+8.35,other[1-i%2],types[(i+2)%5]);
      if(i%4===1)row(z+17,l,'flowers');
      if(l===next||i===2||i===8||i===12||i===15)row(z+21.4,l,types[(i+1)%5]);
      else if(i>0&&prev!==l)row(z+22.6,other.find(m=>m!==next),types[(i+3)%5]);
    }
    roadPlan.sort((a,b)=>a.d-b.d);cursor=0
  }
  function controls(action){
    if(mode!=='run'||root.hidden||stun>.48)return;
    const pad=stage.querySelector('[data-act="'+action+'"]');
    pad.classList.add('tm-pressed');setTimeout(()=>pad.classList.remove('tm-pressed'),100);
    if(action===0){
      if(jumpY<.017&&jumpV<=0){jumpV=11.8;jumpY=.02;sfx('jump')}
    }else{
      const prev=lane;lane=clamp(lane+action,-1,1);if(lane!==prev)sfx('whoosh')
    }
  }
  root.querySelectorAll('.tm-pads button').forEach(button=>{
    button.addEventListener('pointerdown',e=>{e.preventDefault();controls(+button.dataset.act)});
    button.addEventListener('click',e=>{if(e.detail===0)controls(+button.dataset.act)})
  });
  const hotkeys={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1,ArrowUp:0,KeyW:0,Space:0,KeyS:0,ArrowDown:0};
  window.addEventListener('keydown',e=>{
    if(mode!=='run'||root.hidden||e.repeat||e.ctrlKey||e.altKey||e.metaKey||!(e.code in hotkeys))return;
    const paused=document.getElementById('pausePanel');
    if((paused&&!paused.hidden)||e.target?.tagName==='INPUT')return;
    if((e.code==='ArrowDown'||e.code==='KeyS')&&jumpY>0)jumpV=min(jumpV,-11);
    else controls(hotkeys[e.code]);
    e.preventDefault()
  });
  stage.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||mode!=='run')return;
    stage.setPointerCapture(e.pointerId);
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY}
  });
  function gesture(e,ended){
    if(!swipe||swipe.id!==e.pointerId)return;
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
    if(max(abs(dx),abs(dy))>=clamp(W*.05,16,34)){
      if(abs(dx)>abs(dy))controls(Math.sign(dx));
      else if(dy<0)controls(0);
      else if(jumpY>0)jumpV=min(jumpV,-11);
      swipe=null
    }else if(ended){controls(0);swipe=null}
  }
  stage.addEventListener('pointermove',e=>gesture(e,false));
  stage.addEventListener('pointerup',e=>gesture(e,true));
  stage.addEventListener('pointercancel',()=>swipe=null);
  function hud(){
    const left=max(0,Math.ceil(limit-time));
    if(lastTimer!==left){
      if(left>0&&left<=5)sfx('tick');
      clock.textContent='0:'+String(left).padStart(2,'0');lastTimer=left;
      ui('meter').classList.toggle('tm-short',left<=8)
    }
    count.textContent=String(hearts);meter.style.transform='scaleX('+(hearts/target)+')';
    boostText.hidden=boost<=0;
    if(boost>0)boostText.textContent='Букет-турбо • '+Math.ceil(boost)+' с'
  }
  function nextPhrase(phrase){
    quote.textContent=phrase;quote.hidden=false;say=2.65
  }
  function moveObjects(dt){
    while(cursor<roadPlan.length&&roadPlan[cursor].d-dist<49){
      const a=roadPlan[cursor++],m=take(a.kind);
      m.visible=true;entities.push({...a,m,used:false})
    }
    for(let i=entities.length-1;i>=0;i--){
      const o=entities[i],{kind,m}=o,z=dist-o.d,dx=abs(o.lane*laneWidth-x),isHeart=kind==='heart',gift=kind==='flowers';
      if(z>8){put(o);entities.splice(i,1);continue}
      const y=isHeart?1.22+.127*sin(o.d+worldClock*4):gift?1.08+.174*sin(worldClock*5):0;
      m.position.set(o.lane*laneWidth,y,z);
      if(isHeart||gift){
        m.rotation.y=sin(worldClock*3.9+o.d*.17)*.49;
        if(isHeart)m.rotation.z=sin(worldClock*4+o.d*.24)*.097;
      }
      if(o.used||mode!=='run'||z>1.3)continue;
      if(isHeart||gift){
        if(z<-.78||dx>1.12||stun>.44)continue;
        o.used=true;m.visible=false;
        const [u,v]=screen(x,2.25+jumpY,0);
        if(gift){
          bonusCount++;boost=3.65;sfx('bonus');burst(u,v,24,'#ffe256');show('Ускорение!',W/2,H*.46)
        }else{
          hearts++;feedback=.23;sfx('good',.93+(hearts%4)*.078);
          burst(u,v,12,'#ff3178');show('+1',u+32,v,'#fff4fa')
        }
        if(hearts>=target){hud();ending(true)}
      }else if(z>-(kind==='car'?1.52:1.04)&&dx<1.135&&jumpY<.69&&shield<=0){
        o.used=true;
        const [u,v]=screen(x,1.53,0);
        if(boost>0){m.visible=false;burst(u,v,24,'#fff196');sfx('boom');continue}
        const lost=min(3,hearts);hearts-=lost;hitCount++;stun=.93;shake=.28;shield=1.5;
        jumpY=jumpV=0;sfx('hit');m.visible=false;
        show(lost?'−'+lost+' ♥':'Ой!',u,v,'#ff93ad');burst(u,v,23,'#fffde1')
      }
    }
  }

  function run(dt){
    time=min(limit,time+dt);
    stun=max(0,stun-dt);shield=max(0,shield-dt);boost=max(0,boost-dt);
    speed=mix(speed,stun>.35?4:boost>0?14.5:10.25+time*.032,1-Math.exp(-dt*8));
    dist+=speed*dt;
    x=mix(x,lane*laneWidth,1-Math.exp(-dt*13.8));
    if(jumpY>0 ||jumpV>0){
      jumpY+=jumpV*dt-13.25*dt*dt;jumpV-=26.5*dt;
      if(jumpY<=0){
        jumpY=jumpV=0;
        const [u,v]=screen(x,.24,0);burst(u,v,10,'#e1faff');sfx('tap')
      }
    }
    moveObjects(dt);
    if(mode!=='run')return;
    if(say>0&&(say-=dt)<=0){quote.hidden=true;sfx('dash')}
    if(time>=1.25+phraseIndex*5.18){
      nextPhrase(phrases[phraseIndex++%phrases.length]);sfx('laugh')
    }
    if(time>=limit)ending(false);
    hud()
  }
  function ending(success){
    mode='ending';timerEnd=0;won=success;arrived=x;escapeX=kabX;
    stage.classList.add('tm-cinema');quote.hidden=true;boost=shield=0;
    for(const o of entities)o.m.visible=false;
    sfx(won?'win':'fail');fireTimer=.1;
    if(!won)nextPhrase('Ты опять?!')
  }
  function stride(actor,phase,factor,lean=0){
    const stride=sin(phase)*factor;
    for(let limb of actor.limbs){
      limb.leg.rotation.x=stride*limb.side*.98;
      limb.arm.rotation.x=-stride*limb.side*1.04;
      limb.arm.rotation.z=limb.side*(.23+factor*.054);
      limb.leg.rotation.z=0;
      limb.leg.position.y=.628;limb.leg.position.z=0;
    }
    actor.body.position.set(0,abs(cos(phase))*.128*factor,0);
    actor.body.rotation.set(lean,0,.053*stride);
    actor.head.rotation.set(.08*factor*abs(stride),0,.072*stride)
  }
  function stepMark(px,pz,side,size){
    prints.unshift({px:px+side*.263,z0:pz-dist,side,size});
    if(prints.length>28)prints.pop()
  }
  function actors(dt){
    const tilt=(lane*laneWidth-x)*.13;
    stride(tim,dist*1.96,jumpY>0?.68:1,.056);
    tim.g.position.set(x,jumpY,0);tim.body.rotation.z-=tilt;
    tim.head.rotation.x=-.19;tim.head.rotation.z+=tilt*.47;
    tim.body.rotation.y=tilt*.61;
    tim.footShade.position.y=.025-jumpY;
    if(jumpY>0){
      tim.body.rotation.x=-.15;
      for(let limb of tim.limbs){
        limb.arm.rotation.z=limb.side*(1.17+jumpY*.274);
        limb.leg.rotation.x=limb.side*.77-.22
      }
    }
    if(shield>0){
      const f=clamp(stun>.65?(.93-stun)/.28:stun/.65,0,1);
      tim.body.rotation.z=(lane>0?1:-1)*1.32*Math.sin(f*PI*.5);
      tim.body.rotation.x=-f*.31;tim.body.position.y+=f*.63;
      tim.body.rotation.y=.27*sin(shield*19);
      tim.limbs.forEach(l=>{l.arm.rotation.x=sin(stun*32)*1.52;l.leg.rotation.x=cos(stun*24)*l.side*1.37});
      tim.head.rotation.z=-f*.431;
      tim.body.scale.setScalar(stun===0?1+.047*sin(shield*28):1)
    }else tim.body.scale.setScalar(1);
    const glance=clamp(min(say*2.7,(2.65-say)*2.7),0,1);
    const fleeing=say<=0&&time>1;
    if(phraseIndex>0&&say>0)targetLane=[1,-1,.87,-.81,1,-1][(phraseIndex-1)%6];
    kabX=mix(kabX,laneWidth*targetLane,1-Math.exp(-dt*2.3));
    const gap=boost>0?8.7:glance>.1?10.4:fleeing?15.7:12.9;
    kabZ=mix(kabZ,-gap,1-Math.exp(-dt*(fleeing?1.57:1.04)));
    let hop=0;
    for(const o of entities){
      if(o.kind==='heart'||o.kind==='flowers'||o.used||abs(o.lane*laneWidth-kabX)>1.24)continue;
      hop=max(hop,1-((o.d-dist+kabZ)/4.99)**2)
    }
    kab.g.position.set(kabX,hop*2.39,kabZ);kab.footShade.position.y=.025-kab.g.position.y;
    stride(kab,dist*2.12+worldClock*2.9,fleeing?1.33:.94,.12);
    kab.body.rotation.y=PI-glance*PI*.8;
    kab.head.rotation.y=-glance*.69;
    if(glance>.4){kab.limbs[1].arm.rotation.z=2.24+.385*sin(worldClock*18);kab.limbs[1].arm.rotation.x=0}
    steps+=speed*dt;
    while(steps>1.61){
      steps-=1.61;foot=-foot;
      if(!jumpY&&!stun)stepMark(x,0,foot,1);
      if(hop<.08)stepMark(kabX,kabZ,foot,.86)
    }
  }
  function cine(dt){
    timerEnd+=dt;
    const t=timerEnd, approach=smooth(t/1.53), bend=won?smooth((t-1.42)/.73):0;
    speed*=Math.exp(-dt*2.18);dist+=dt*speed;
    tim.body.scale.setScalar(1);
    tim.g.position.set(mix(arrived,won?-1.045:0,approach),max(0,jumpY-t*7),0);
    kab.footShade.position.y=.025;
    tim.footShade.position.y=.025-tim.g.position.y;
    stride(tim,dist*1.91,(1-approach),0);
    tim.body.rotation.y=bend*.428;tim.head.rotation.x=-.122;
    tim.head.rotation.y=-bend*.315;
    tim.body.position.y-=bend*.275;
    tim.body.rotation.z+=bend*-.071;
    if(won){
      const zoom=smooth((t-3.74)/1.44), showBouquet=smooth((t-1.91)/.6);
      tim.head.rotation.z=.116*sin(3*t)*bend+.083*zoom;
      tim.limbs[0].leg.rotation.x=bend*1.36;tim.limbs[0].leg.position.y-=bend*.114;
      tim.limbs[1].leg.rotation.x=-bend*.87;tim.limbs[1].leg.position.z+=bend*.243;
      tim.limbs[0].arm.rotation.x=-bend*.374;
      tim.limbs[1].arm.rotation.x=-bend*1.53;tim.limbs[1].arm.rotation.z=.59*bend;
      proposal.visible=showBouquet>0;
      const lower=smooth((t-2.95)/.71);
      proposal.position.set(.71,.91-lower*.14,.73);proposal.rotation.z=-.139-lower*1.04;
      proposal.scale.setScalar(showBouquet*(1.48+.059*sin(t*8)));
      const escape=max(0,t-3.05);
      kab.g.position.set(mix(escapeX,1.384,approach)+smooth(escape/.39)*.58,0,mix(kabZ,-.47,approach)-pow(escape,1.66)*11.8);
      stride(kab,worldClock*22,(1-approach)*.79+min(1.48,escape*6),.072);
      kab.body.rotation.y=mix(PI,-.49,approach)+3.62*smooth(escape/.39);
      kab.g.position.y=t>2.42&&t<3.12?.52*sin((t-2.42)/.7*PI):0;
      if(t-dt<2.35&&t>=2.35){sfx('chime');burst(W/2,H*.55,45,'#ff577d')}
      if(t-dt<3.05&&t>=3.05){sfx('dash');quote.hidden=true}
      if(t-dt<4.02&&t>=4.02)sfx('whoosh');
      nameplate.hidden=t>4.06
    }else{
      tim.head.rotation.z=-approach*.23;
      tim.head.rotation.x=.114*sin(t*5);
      tim.limbs.forEach(l=>l.arm.rotation.z=l.side*approach*1.12);
      kab.g.position.set(kabX,0,kabZ-7*t*t);
      stride(kab,worldClock*17,1.17);
      kab.body.rotation.y=PI;nameplate.hidden=t>1.83
    }
    if(t>(won?5.93:2.86)){
      mode='done';
      finish({won,title:won?'Букет доставлен!':'Кабилджон сбежал!',stats:[['Сердечки',hearts+' / 25'],['Время',time.toFixed(1).replace('.',',')+' с'],['Букеты',bonusCount],['Столкновения',hitCount]]})
    }
  }
  function view(){
    const t=timerEnd,approach=mode==='ending'?smooth(t/1.7):0;
    const zoom=mode==='ending'?(won?smooth((t-3.72)/1.58):smooth((t-1.09)/1.37)*.68):0;
    const horizontal=W/H;
    const cx=mix(x*.135,0,approach),cy=mix(cameraY,2.52,approach);
    const cz=mix(cameraZ,max(5.45,4.42/horizontal),approach);
    camera.position.set(mix(cx,tim.g.position.x+.18,zoom)+shake*(Math.random()-.5),mix(cy,2.05,zoom)+shake*(Math.random()-.5),mix(cz,max(2.72,2.04/horizontal),zoom));
    camera.fov=fov+smooth(boost/.41)*3.2;
    camera.rotation.set(-mix(mix(pitch,.102,approach),.04,zoom),0,shake*.056*sin(worldClock*77));
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    const [u,v]=screen(kab.g.position.x,kab.g.position.y+3.18,kab.g.position.z);
    const bh=H<510?44:65;
    const margin=quote.hidden?51:min(W*.284,119);
    nameplate.style.transform='translate3d('+clamp(u,margin,W-margin)+'px,'+max(v,bh+21)+'px,0) translate(-50%,-100%)'
  }
  function ambience(dt){
    for(let i=0;i<blocks.length;i++){
      const local=(dist+tileLength*i+2*tileLength)% (tileLength*3)-2*tileLength;
      blocks[i].position.z=local;
      blocks[i].visible=local<camera.position.z+tileLength*.5+1;
    }
    trail.count=prints.length;
    for(let i=0;i<prints.length;i++){
      const p=prints[i];
      trailDummy.position.set(p.px,.016,p.z0+dist);trailDummy.rotation.set(-PI/2,0,p.side*.116);
      trailDummy.scale.set(.213*p.size,.422*p.size,1);trailDummy.updateMatrix();trail.setMatrixAt(i,trailDummy.matrix)
    }
    trail.instanceMatrix.needsUpdate=true;
    for(let i=0;i<flakeData.length;i+=3){
      flakeData[i]+=.201*dt*sin(i+worldClock*.85);
      flakeData[i+1]-=dt*(1.65+.93*sin(i));flakeData[i+2]+=dt*speed*.67;
      if(flakeData[i+1]<0)flakeData[i+1]+=13;
      if(flakeData[i+2]>cameraZ-.9)flakeData[i+2]-=44
    }
    snowGeo.attributes.position.needsUpdate=true;
    if(feedback>0){
      feedback=max(0,feedback-dt);heart.style.transform='scale('+(1+.34*sin(PI*feedback/.23))+')'
    }
  }
  function start(){
    resize();mode='run';time=worldClock=dist=hearts=hitCount=bonusCount=0;lastTimer=-1;
    x=lane=steps=jumpY=jumpV=stun=shield=boost=shake=feedback=0;foot=1;speed=10.25;
    kabZ=-13;kabX=laneWidth;targetLane=1;timerEnd=phraseIndex=say=0;fireTimer=.35;
    quote.hidden=true;nameplate.hidden=false;swipe=null;stage.classList.remove('tm-cinema');
    stars.length=prints.length=captions.length=0;
    heart.style.transform='';proposal.visible=false;
    for(const o of entities)put(o);entities.length=0;
    buildTrack();hud();update(0)
  }
  function update(dt){
    if(mode!=='run'&&mode!=='ending')return;
    // Подшаги не позволяют проскочить через сердце или преграду на медленном телефоне.
    const substeps=max(1,Math.ceil(dt/.04)),step=dt/substeps;
    for(let i=0;i<substeps;i++){
      worldClock+=step;shake=max(0,shake-step);
      if(mode==='run'){
        run(step);if(mode==='run')actors(step)
      }else if(mode==='ending')cine(step)
    }
    if(mode==='done')return;
    ambience(dt);view();drawFX(dt);renderer.render(scene,camera)
  }
  return {start,update,resize}
};
