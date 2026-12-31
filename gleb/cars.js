/* Седаны и фургон для зимней поездки. Нос машины направлен по -Z. */
window.glebCars=function glebCars(T){
  'use strict';
  const pi=Math.PI,sin=Math.sin,cos=Math.cos,vec=(...a)=>new T.Vector3(...a);
  const solid=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:47,specular:0x303447,flatShading:true});
  const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const night=0x101427,iron=0x404963,rubber=0x111623,alloy=0xc6deec,white=0xfaffff;
  const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
  const attach=(p,geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);p.add(m);m.position.set(x,y,z);return m};
  const tint=(color,k)=>new T.Color(color).multiplyScalar(k);
  const mkTex=(w,h,paint)=>{
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    paint(cv.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;return tex;
  };
  const blank=new T.PlaneGeometry(1,1);
  const blur=mkTex(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,7,64,64,65);
    g.addColorStop(0,'#fff');g.addColorStop(.52,'#ffffffab');g.addColorStop(.84,'#ffffff24');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const shadowMat=new T.MeshBasicMaterial({map:blur,color:0x12295a,depthWrite:false,transparent:true,opacity:.61});
  const mirrorPlate=new T.MeshBasicMaterial({map:mkTex(640,148,(c,w,h)=>{
    c.fillStyle='#18202a';c.fillRect(0,0,w,h);c.fillStyle='#f9fbf4';c.fillRect(7,7,w-14,h-14);c.fillStyle='#141e31';c.fillRect(478,8,7,132);
    c.font='1000 113px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('Г Л Е Б',242,84,423);
    c.font='900 72px Arial';c.fillText('28',558,57);
    c.font='bold 34px Arial';c.fillText('RUS',527,113);
    ['#ffffff','#214cc9','#d4263a'].forEach((a,i)=>{c.fillStyle=a;c.fillRect(570,94+i*11,48,11)});
  })});
  const decal=new T.MeshBasicMaterial({map:mkTex(768,146,(c,w,h)=>{
    c.fillStyle='#ffcb37';c.fillRect(0,0,w,h);
    c.strokeStyle='#1a1b29';c.lineWidth=7;c.strokeRect(8,8,w-16,h-16);
    c.fillStyle='#15182d';c.font='italic 1000 94px Arial';c.textAlign='center';c.textBaseline='middle';
    c.fillText('ЕДУ ЗА BMW',385,80,698);
  })});
  const geometry={
    block:new T.BoxGeometry(1,1,1),round:new T.RoundedBoxGeometry(1,1,1,1,.16),
    disk:new T.CylinderGeometry(1,1,1,16),ring:new T.TorusGeometry(1,.12,6,16),
    berry:new T.SphereGeometry(1,10,7),cone:new T.ConeGeometry(1,1,8)
  };
  // Одна сетка на корпус, отдельная на самосветящиеся детали.
  function batch(){
    const a=[],col=[];
    const matrix=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),tmp=new T.Vector3();
    function part(shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      const geo=geometry[shape]||shape,idx=geo.index,position=geo.attributes.position;
      matrix.compose(vec(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),vec(w,h,d));
      const rgb=new T.Color(color);
      for(let j=0;j<(idx?idx.count:position.count);j++){
        tmp.fromBufferAttribute(position,idx?idx.getX(j):j).applyMatrix4(matrix);
        a.push(tmp.x,tmp.y,tmp.z);col.push(rgb.r,rgb.g,rgb.b);
      }
    }
    function quad(color,p0,p1,p2,p3){
      const pts=[p0,p1,p2,p3],colors=Array.isArray(color)?color.map(c=>new T.Color(c)):null,c=colors?null:new T.Color(color);
      for(const i of [0,1,2,0,2,3]){const k=c||colors[i];a.push(...pts[i]);col.push(k.r,k.g,k.b)}
    }
    function bar(color,from,to,w,d=w){
      const dir=vec(...to).sub(vec(...from)),center=vec(...from).addScaledVector(dir,.5),length=dir.length();
      const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),dir.normalize()));
      part('block',color,center.x,center.y,center.z,w,length,d,rot.x,rot.y,rot.z);
    }
    function finish(parent,m=solid){
      if(!a.length)return null;
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(a,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
      return attach(parent,geo,m);
    }
    return {part,quad,bar,finish,box:(...x)=>part('block',...x),round:(...x)=>part('round',...x)};
  }
  function tire(sport){
    const t=batch(),R=sport?.38:.356;
    t.part('disk',rubber,0,0,0,R,.267,R,0,0,pi/2);
    t.part('disk',0x292f42,0,0,0,R*.754,.28,R*.754,0,0,pi/2);
    t.part('ring',sport?0x9caec6:alloy,.146,0,0,R*.655,R*.655,.117,0,pi/2);
    const n=sport?10:6;
    for(let i=0;i<n;i++){
      const angle=i*2*pi/n;
      t.box(i%2&&sport?0x586884:alloy,.149,cos(angle)*R*.39,sin(angle)*R*.39,.031,R*.64,sport?.036:.069,angle);
    }
    t.part('disk',sport?0x22334b:0x99aabc,.161,0,0,.082,.038,.082,0,0,pi/2);
    t.part('disk',sport?0x278dea:alloy,.181,0,0,.043,.012,.043,0,0,pi/2);
    return t.finish(new T.Group()).geometry;
  }
  const wheels=[tire(false),tire(true)];
  const tailGlow=new T.SpriteMaterial({map:blur,color:0xff2727,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending});
  const boostGlow=new T.SpriteMaterial({map:blur,color:0x6eeaff,transparent:true,opacity:.93,depthWrite:false,blending:T.AdditiveBlending});
  const cache=new Map();
  function build(kind,color){
    const car=new T.Group(),bm=kind==='bmw',old=kind==='old',van=kind==='van',hero=bm||old;
    const b=batch(),shine=batch(),body=tint(color,1),under=tint(color,.51),hi=tint(color,1.31);
    const length=van?2.45:2.16;
    const shadow=attach(car,blank,shadowMat,0,.024,0);shadow.rotation.x=-pi/2;shadow.scale.set(3.76,length*2.88,1);
    // Поперечные сечения кузова. На седане сужаем бамперы, капот опускается к решётке.
    function hull(sections){
      let last;
      for(let j=0;j<sections.length;j++){
        const [z,w,h]=sections[j];
        const pts=[[-w*.94,.26,z],[-w,.38,z],[-w,h-.105,z],[-w*.88,h-.018,z],[-w*.61,h,z],[w*.61,h,z],[w*.88,h-.018,z],[w,h-.105,z],[w,.38,z],[w*.94,.26,z]];
        if(last){
          const cols=[under,body,hi,body,hi,body,hi,body,under,under];
          for(let k=0;k<10;k++){const next=(k+1)%10;b.quad(cols[k],last[k],last[next],pts[next],pts[k])}
        }
        if(!j||j===sections.length-1)for(let k=0;k<4;k++)b.quad(k?body:under,pts[k],pts[k+1],pts[8-k],pts[9-k]);
        last=pts;
      }
    }
    if(van)hull([[-2.45,.9,.91],[-2.2,.98,1.03],[-1.85,1,1.06],[2.43,1,1.05],[2.45,.97,1.04]]);
    else if(bm)hull([[-2.16,.856,.801],[-1.94,.97,.862],[-1.4,.998,.94],[-.83,.953,.964],[.12,.968,.963],[1.27,1,1.032],[1.98,.968,1.04],[2.16,.864,1.014]]);
    else hull([[-2.16,.91,.906],[-1.98,.958,.94],[-.99,.981,.956],[1.02,.985,.99],[2.08,.96,.985],[2.16,.924,.963]]);
    const roofTop=van?2.15:bm?1.465:1.55,rf=van?-1.35:bm?-.34:-.48,rr=van?2.42:bm?.775:.906;
    const bf=van?-2.07:bm?-1.095:-1.008,br=van?2.42:bm?1.542:1.47;
    const rw=van?.949:bm?.701:.754,bw=van?.978:.882;
    const low=van?1.01:.923;
    function pane(s,z0,z1){
      return [[s*bw,low,z0],[s*rw,roofTop,z1]];
    }
    const dark=0x0b1c36,sky=0x638cbd,clear=0x1f456f;
    const colors=[dark,0x0d2549,sky,clear];
    const frontL=pane(-1,bf,rf),frontR=pane(1,bf,rf),backL=pane(-1,br,rr),backR=pane(1,br,rr);
    b.quad(colors,frontL[0],frontR[0],frontR[1],frontL[1]);
    b.quad([0x132745,0x0c1932,0x537db3,0x81b3d5],backL[0],backR[0],backR[1],backL[1]);
    b.round(bm?0x15213c:hi,0,roofTop, (rf+rr)/2,rw*2+.059,.099,rr-rf+.09);
    for(const s of [-1,1]){
      const [a,d]=s<0?frontL:frontR,[bb,cc]=s<0?backL:backR;
      b.quad(colors,a,bb,cc,d);
      b.bar(body,a,d,van?.116:.08,.089);b.bar(body,bb,cc,bm?.15:.102,.119);
      b.bar(night,[s*(bw+.004),low,.099],[s*(rw+.018),roofTop,.067],.041,.081);
      b.bar(body,[s*rw,roofTop,rf],[s*rw,roofTop,rr],.071,.07);
      b.bar(bm?night:alloy,[s*bw,.956,bf],[s*bw,.985,br],.033,.032);
      if(!van){
        b.box(bm?night:alloy,s*.975,.487,.025,.039,.037,2.218);
        b.box(night,s*.986,.289,.027,.063,.071,2.20);
        for(let z of [0,.9]){
          b.box(bm?hi:alloy,s*.98,.822,z,.05,.041,.218);
          b.bar(under,[s*.982,.951,z+.185],[s*.981,.41,z+.186],.012,.013);
        }
      }else{
        b.box(body,0,1.54,.777,2.01,1.159,3.349);
        b.box(under,s*1.013,1.16,.78,.024,.185,3.32);
        b.box(0xffdf96,s*1.018,1.355,.75,.03,.063,3.127);
        b.box(dark,s*.455,1.51,2.459,.74,.65,.03);
      }
      b.round(body,s*.998,1.027,bf+.23,.241,.124,.173);
      b.box(0x1f3a5a,s*1.025,1.027,bf+.32,.167,.077,.022);
      for(const z of [-1,1]){
        const hub=z*(van?1.61:bm?1.389:1.32);
        b.part('disk',night,s*.903,.397,hub,.399,.153,.399,0,0,pi/2);
        if(hero)for(let j=0;j<8;j++){
          const a0=j*pi/8,a1=(j+1)*pi/8;
          b.bar(bm?hi:under,[s*.986,.373+.411*sin(a0),hub+.414*cos(a0)],[s*.986,.373+.411*sin(a1),hub+.414*cos(a1)],.057,.042);
        }
      }
    }
    if(bm){
      // Две отдельные секции решётки, двойные световые скобы, обвес и четыре патрубка.
      for(let s of [-1,1]){
        b.round(0x9db5ce,.219*s,.612,-2.16,.43,.317,.087);
        b.round(night,.219*s,.611,-2.179,.392,.271,.088);
        for(let j=0;j<6;j++)b.box(0x42495d,(.071+j*.058)*s,.613,-2.229,.016,.228,.015);
        b.round(night,.644*s,.65,-2.147,.442,.178,.095);
        for(let j of [.548,.743]){
          shine.bar(0xdcffff,[s*(j-.051),.678,-2.201],[s*(j-.035),.618,-2.204],.023,.022);
          shine.bar(0xbcffff,[s*(j-.035),.618,-2.204],[s*(j+.048),.625,-2.204],.023,.022);
          shine.bar(white,[s*(j+.048),.625,-2.204],[s*(j+.069),.692,-2.204],.023,.022);
        }
        b.round(0x0d1324,.691*s,.383,-2.133,.3,.151,.093);
        b.bar(hi,[s*.311,.81,-2.084],[s*.572,.962,-1.078],.037,.033);
        b.bar(night,[s*.887,.994,1.91],[s*.843,.992,2.135],.044,.035);
        b.round(night,.615*s,.786,2.144,.544,.154,.044);
        shine.box(0xff143c,.616*s,.81,2.171,.489,.048,.03);
        shine.box(0xff4348,.736*s,.759,2.17,.25,.041,.035);
        shine.box(0xff6564,.852*s,.789,2.174,.033,.104,.028);
        shine.bar(0xff142e,[s*.847,.809,2.153],[s*.974,.854,1.916],.057,.048);
        shine.box(0xf3374a,.713*s,.437,2.166,.212,.025,.027);
        for(const x of [.46,.608]){
          b.part('disk',alloy,s*x,.289,2.165,.073,.169,.073,pi/2);
          b.part('disk',night,s*x,.289,2.253,.054,.009,.054,pi/2);
        }
      }
      b.round(night,0,.332,-2.14,.91,.148,.1);b.box(night,0,.247,-2.142,1.68,.058,.119);
      b.box(night,0,.295,2.142,1.629,.137,.117);
      b.bar(night,[-.863,1.044,2.095],[.863,1.044,2.095],.054,.077);
      b.part('cone',body,0,1.545,.548,.059,.131,.148,-.28);
      for(const [z,y] of [[-2.025,.843],[2.176,.844]]){
        const ax=z<0?0:pi/2;
        b.part('disk',night,0,y,z,.086,.029,.086,ax);
        b.part('disk',alloy,0,y+(z<0?.016:0),z+(z>0?.016:0),.064,.014,.064,ax);
        for(let i=0;i<4;i++){
          const geom=new T.CylinderGeometry(.056,.056,.014,7,1,false,i*pi/2,pi/2);
          b.part(geom,i%2?white:0x2084ff,0,y+(z<0?.025:0),z+(z>0?.025:0),1,1,1,ax);geom.dispose();
        }
      }
    }else{
      b.box(iron,0,.615,-length,1.78,.309,.06);
      b.box(alloy,0,.349,-length,1.853,.133,.16);
      b.box(alloy,0,.351,length,1.87,.143,.157);
      b.box(iron,0,.347,length+.085,1.83,.049,.028);
      for(let j=0;j<4;j++)b.box(alloy,0,.499+j*.072,-length-.04,.793,.02,.025);
      for(let s of [-1,1]){
        shine.box(0xfff1a4,.634*s,.634,-length-.043,.354,.201,.054);
        shine.box(0xffac20,.862*s,.641,-length-.042,.079,.186,.05);
        b.box(night,.663*s,.645,length,.483,.232,.082);
        shine.box(0xff3138,.622*s,.645,length+.043,.278,.176,.025);
        shine.box(0xff9427,.814*s,.645,length+.043,.104,.176,.025);
      }
      b.part('disk',night,-.612,.244,length+.049,.055,.25,.055,pi/2);
    }
    if(hero){
      for(const sign of [-1,1]){
        const py=bm?(sign>0?.585:.376):.628;
        b.box(night,0,py,sign*(length+.034),.785,.20,.044);
        const plate=attach(car,blank,mirrorPlate,0,py,sign*(length+.061));
        plate.scale.set(.748,.173,1);if(sign<0)plate.rotation.y=pi;
      }
    }else b.box(white,0,.6,length+.058,.576,.137,.069);
    if(old){
      // Багаж на крыше, покрытый инеем, запасная канистра и свёрнутый плед.
      for(let z of [-.277,.618])b.box(iron,0,1.634,z,1.637,.095,.07);
      for(let s of [-1,1])b.box(alloy,s*.713,1.681,.17,.052,.082,1.192);
      b.round(0x037483,-.213,1.858,.163,.918,.382,1.037);
      b.box(0x42c7ce,-.213,1.854,.163,.94,.045,1.048);
      b.round(0xdaefff,-.218,2.037,.163,.904,.078,.953);
      for(let x of [-.51,.085])b.box(0xe4ac52,x,1.878,.16,.069,.421,1.06);
      b.round(0xf33a1a,.464,1.855,.029,.37,.391,.615);
      b.box(night,.483,2.055,.128,.17,.083,.167);
      b.part('disk',0xdaa54c,.443,1.813,.508,.145,.451,.145,0,0,pi/2);
      for(let s of [-1,1])b.box(night,s*.281,1.864,.709,.068,.035,.063);
      b.box(0x8e552b,-.211,1.871,.719,.256,.07,.07);
      const sticker=attach(car,blank,decal,0,1.219,1.23);
      sticker.scale.set(1.184,.225,1);sticker.rotation.x=-.735;
    }
    b.finish(car);shine.finish(car,light);
    return car;
  }
  function gift(car){
    const wrap=group(car),b=batch(),red=0xef093b,coral=0xff4b54;
    const path=[[-2.176,.812],[-1.935,.88],[-1.385,.957],[-1.075,.981],[-.335,1.507],[.79,1.515],[1.465,1.056],[2.116,1.059]];
    for(let i=1;i<path.length;i++){
      const [a,y]=path[i-1],[z,h]=path[i];
      b.box(red,0,(y+h)/2,(a+z)/2,.324,.033,Math.hypot(z-a,h-y)+.01,-Math.atan2(h-y,z-a));
    }
    for(const v of [-1,1]){
      b.box(red,v*.405,1.533,.29,.664,.035,.31);
      b.bar(red,[v*.717,1.513,.29],[v*.946,.944,.29],.034,.308);
      b.box(red,v*.979,.617,.29,.036,.69,.309);
      b.part('ring',red,.39*v,1.798,.179,.37,.212,1.15,0,0,v*.36);
      b.bar(coral,[0,1.608,.215],[v*.527,1.613,.619],.145,.046);
    }
    b.round(red,0,1.687,.197,.327,.297,.274);
    b.finish(wrap);wrap.visible=false;return wrap;
  }
  function create(type,color){
    if(color==null)color=type==='bmw'?0x1374fc:type==='old'?0xed511d:0x23a699;
    const key=type+color;
    if(!cache.has(key))cache.set(key,build(type,color));
    const obj=cache.get(key).clone(),bm=type==='bmw',hero=bm||type==='old',van=type==='van';
    if(bm)obj.userData.ribbon=gift(obj);
    const tires=[],radius=bm?.38:.356;
    for(const s of [-1,1])for(const sign of [-1,1]){
      const g=group(obj,s*.889,radius,sign*(van?1.61:bm?1.389:1.32));
      const wheel=attach(g,wheels[+bm],solid);wheel.scale.x=s;tires.push([g,wheel,sign]);
    }
    const stop=group(obj),boost=group(obj);stop.visible=boost.visible=false;
    if(hero)for(const side of [-1,1]){
      let m=new T.Sprite(tailGlow);stop.add(m);m.position.set(side*.68,bm?.8:.65,2.26);m.scale.set(.96,.64,1);
      const n=new T.Sprite(boostGlow);boost.add(n);n.position.set(side*(bm?.54:.64),.314,2.421);n.scale.set(.63,.86,1);
    }
    obj.userData.drive=(distance=0,steer=0,brake=false,burning=false)=>{
      for(let [g,w,s] of tires){if(s<0)g.rotation.y=-steer*.29;w.rotation.x=-distance/radius}
      stop.visible=!!brake;boost.visible=!!burning;
    };
    return obj;
  }
  return {create};
};

// Сохраняем вид тройки в том же контексте WebGL, в котором открылся подарок.
if(window.GIFT)window.GIFT.souvenir=function(renderer){
  const T=window.THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1.6,.1,24);
  const cars=window.glebCars(T),m=cars.create('bmw');
  scene.add(m,new T.HemisphereLight(0xfffcfa,0xb8c3ff,1.7));
  const key=new T.DirectionalLight(0xfff9ea,2.1),rim=new T.DirectionalLight(0xbde9ff,1.48);
  key.position.set(-5,9,5);rim.position.set(1,4,-6);scene.add(key,rim);
  camera.position.set(5,2.83,-5.7);camera.lookAt(0,.676,.025);
  renderer.setPixelRatio(1);renderer.setSize(736,460);renderer.render(scene,camera);
  const canvas=document.createElement('canvas');canvas.width=736;canvas.height=460;
  canvas.getContext('2d').drawImage(renderer.domElement,0,0);
  GIFT.sticker=canvas;
  for(const id of ['starPortrait','endPortrait']){
    const tag=document.createElement('canvas');tag.width=736;tag.height=460;tag.className='rally-car';
    tag.getContext('2d').drawImage(canvas,0,0);document.getElementById(id).appendChild(tag);
  }
  scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
};
