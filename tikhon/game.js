/* Майонезный апокалипсис • Тихон, 2027 */
window.makeGame = function ({root, face, THREE: T, sfx, finish}) {

  const wrap = document.createElement('div');
  wrap.className = 'mayo-city';
  wrap.innerHTML =
    '<div class="m-boom"></div>'+
    '<div class="m-top"><div class="m-stats">'+
      '<strong><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><circle cx="12" cy="13" r="8.5"/><path d="M12 9v4l3 2M9 2h6m4 5 2-2"/></svg><span class="m-clock"></span></strong>'+
      '<strong><svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 8h16l3 13H1z"/><circle cx="12" cy="6" r="4" fill="none" stroke="currentColor" stroke-width="3"/><path d="M7 12h10" stroke="#fff9cd" stroke-width="2.5"/></svg><span class="m-mass"></span></strong>'+
    '</div><div class="m-meter"><i></i></div><div class="m-target"></div></div>'+
    '<div class="m-stick"><svg viewBox="0 0 100 100"><path d="M50 3 57 12H43ZM50 97 43 88H57ZM3 50 12 43V57ZM97 50 88 57V43Z"/></svg><b></b></div>'+
    '<div class="m-gauge"><b>67%</b><em>ПРОВАНСАЛЬ</em></div>'+
    '<div class="m-notice" aria-live="polite"></div>'+
    '<div class="m-score"></div><div class="m-score"></div><div class="m-score"></div>';
  root.appendChild(wrap);
  const el = key => wrap.querySelector('.m-'+key);
  const ui = { clock:el('clock'), mass:el('mass'), gauge:el('gauge'), notice:el('notice'),
    target:el('target'), bar:el('meter i'), scores:wrap.querySelectorAll('.m-score'),
    stick:el('stick'), puck:el('stick b') };
  const names = ['Пакетики', 'Банки', 'Вёдра', 'Тазики оливье', 'Автоматы', 'Палеты', 'Грузовики', 'Супермаркет', 'Завод', 'Всё открыто!'];
  const titles = ['Любитель салатов','Майонезный сомелье','Угроза холодильника','Повелитель оливье','Божество Провансаля'];
  const kg = [0.2,0.7,5,32,144,560,2700,16700,81500];
  const portions = [7,5,5,4,4,3,3,2,1];
  const reach = [.36,.48,.64,1.02,1.02,1.55,2.1,4.7,6.6];
  const height = [.97,1.11,1.36,1.29,3.2,2.4,3.7,5.6,11.8];
  const {sin,cos,abs,min,max,pow,hypot,floor,ceil,PI} = Math, TAU = 2*PI;
  const mix = (a,b,f) => a+(b-a)*f, clamp = (x,l=0,h=1) => max(l,min(h,x));
  const ease = t => t*t*(3-2*t);
  const vec = (x,y,z) => new T.Vector3(x,y,z);
  const group = parent => { const obj = new T.Group(); parent.add(obj); return obj; };
  const canvas = (w,h) => {
    const c = document.createElement('canvas');
    c.width=w; c.height=h;
    return c;
  };
  function tex(c) {
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  // The park, distant houses and small decorations are identical on each replay.
  let seed = 2027;
  const rnd = () => ((seed = Math.imul(1664525, seed)+1013904223>>>0) / 4294967296);
  const render = new T.WebGLRenderer({antialias:true, alpha:false, powerPreference:'high-performance'});
  render.domElement.setAttribute('aria-label','Заснеженный город Тихона');
  wrap.prepend(render.domElement);
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0xd0ceef, .018);
  const world = group(scene), party = group(scene);
  party.visible = false;
  const camera = new T.PerspectiveCamera(54,1,.08,285);
  const hemi = new T.HemisphereLight(0xfffcf1,0xc0cef7,2.1);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffeed9,1.72);
  sun.position.set(-5,9,5);
  scene.add(sun);
  const rim = new T.DirectionalLight(0xdde8ff,.8);
  rim.position.set(6,5,-4);
  scene.add(rim);
  const sky = canvas(512,512), skyctx = sky.getContext('2d');
  const skyGrad = skyctx.createLinearGradient(0,0,0,230);
  skyGrad.addColorStop(0,'#527bd4'); skyGrad.addColorStop(.36,'#e7b6dc');
  skyGrad.addColorStop(.63,'#ffd3b8'); skyGrad.addColorStop(1,'#d0ceef');
  skyctx.fillStyle = skyGrad; skyctx.fillRect(0,0,512,512);
  for(let i=0;i<200;i++){
    skyctx.fillStyle='rgba(255,255,255,'+(.3+rnd()*.7)+')';
    skyctx.beginPath(); skyctx.arc(rnd()*512,rnd()*100,rnd()*.86,0,TAU); skyctx.fill();
  }
  scene.background = tex(sky);
  // One atlas for every label, window, awning & sign. White texel area for the solids.
  const atlas = canvas(1024,1024), pen = atlas.getContext('2d');
  pen.fillStyle='#fff'; pen.fillRect(0,0,1024,1024);
  const paper='#fffbe0', red='#e3263f', green='#009879', gold='#ffbe25', navy='#203354';
  function rect(x,y,w,h,c) { pen.fillStyle=c; pen.fillRect(x,y,w,h); }
  function letters(label,x,y,w,font,c) {
    pen.textBaseline='middle'; pen.textAlign='center';
    pen.font='900 '+font+'px Arial,sans-serif'; pen.fillStyle=c;
    pen.fillText(label,x,y,w);
  }
  function oval(x,y,rx,ry,c) {
    pen.beginPath(); pen.ellipse(x,y,rx,ry,0,0,TAU); pen.fillStyle=c; pen.fill();
  }
  const label = [0,0,256,320], shopSign=[256,0,512,112], plantSign=[256,112,512,112];
  const miniSign = [256,224,512,96], stamp=[768,0,256,256], windows=[];
  rect(...label,paper);
  for(let i=0;i<22;i++){
    pen.save(); pen.translate(128,197); pen.rotate(i*TAU/22);
    pen.beginPath(); pen.moveTo(0,0); pen.lineTo(-23,-185); pen.lineTo(-1,-185);
    pen.fillStyle='#ffde75'; pen.fill(); pen.restore();
  }
  rect(0,0,256,18,green); rect(0,296,256,24,green);
  oval(128,188,70,68,'#fff'); oval(128,191,55,53,'#ffb517');
  letters('67%',128,193,99,51,navy);
  pen.save(); pen.translate(128,76); pen.rotate(-.07);
  rect(-128,-34,256,68,red); letters('МАЙОНЕЗ',0,1,228,48,'white'); pen.restore();
  letters('ПРОВАНСАЛЬ',128,271,220,28,green);
  rect(...shopSign,red); letters('СУПЕРМАРКЕТ',512,59,480,88,paper);
  rect(...plantSign,green); letters('МАЙОЗАВОД',512,172,476,89,paper);
  rect(...miniSign,red); letters('ПРОВАНСАЛЬ',512,276,477,79,'white');
  rect(...stamp,gold); oval(896,128,119,119,paper); oval(896,128,110,110,red);
  letters('67%',896,134,182,98,'white');
  const palette=['#4f6db2','#539aa4','#b55e78','#756cbe','#ba7f6a','#4478a0'];
  for(let i=0;i<6;i++) {
    const x=(i%3)*336,y=336+floor(i/3)*325;
    windows.push([x,y,336,320]); rect(x,y,336,320,palette[i]);
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      const wx=x+col*80+28, wy=y+row*79+14, warm=rnd()>.25;
      rect(wx-4,wy-5,49,60,'#2c3960');
      rect(wx,wy,41,49,warm?(rnd()>.5?'#ffcd6a':'#ffe19b'):'#526599');
      rect(wx+18,wy,4,49,'#4e4b6d'); rect(wx,wy+13,41,4,'#4e4b6d');
      rect(wx-6,wy+51,54,6,'#d9e8ff');
    }
    rect(x,y,336,7,'#c7e4ff');
  }
  const atlasMap=tex(atlas);
  atlasMap.anisotropy=min(4,render.capabilities.getMaxAnisotropy());
  const mat = new T.MeshLambertMaterial({map:atlasMap,vertexColors:true});
  const luminous = new T.MeshBasicMaterial({map:atlasMap,vertexColors:true});
  const snow='#f9ffff', snowBlue='#c6e2fc', pine='#147775', pineDark='#145969', berry='#c41f43', cyan='#49d9dd';
  const shapes = new Map(), commonBox = new T.BoxGeometry(), plane = new T.PlaneGeometry();
  const primitive = (key,build) => {
    if(!shapes.has(key)) shapes.set(key,build());
    return shapes.get(key);
  };
  const ball = new T.SphereGeometry(1,10,7), stone = new T.IcosahedronGeometry(1,0), gem = new T.OctahedronGeometry(1,0);
  const cyl = (ratio,n=12) => primitive('c'+ratio+'-'+n,()=>new T.CylinderGeometry(ratio,1,1,n));
  // Bake object-local transforms into indexed batches. One draw call per moving part
  // or per collectible class, even when a whole block is on screen.
  const tmp = new T.Object3D(), normal = new T.Matrix3(), v = vec(), color = new T.Color();
  class Batch {
    p=[]; n=[]; c=[]; u=[]; i=[];
    add(g,x,y,z,w,h,d,tint,rx=0,ry=0,rz=0,tile=null,rotation=null) {
      tmp.position.set(x,y,z); tmp.scale.set(w,h,d);
      if(rotation) tmp.quaternion.copy(rotation);
      else tmp.rotation.set(rx,ry,rz);
      tmp.updateMatrix(); normal.getNormalMatrix(tmp.matrix); color.set(tint);
      const a=g.attributes, start=this.p.length/3, tinted=!!a.color;
      for(let j=0;j<a.position.count;j++){
        v.fromBufferAttribute(a.position,j).applyMatrix4(tmp.matrix); this.p.push(v.x,v.y,v.z);
        v.fromBufferAttribute(a.normal,j).applyNormalMatrix(normal); this.n.push(v.x,v.y,v.z);
        if(tinted) this.c.push(a.color.getX(j),a.color.getY(j),a.color.getZ(j));
        else this.c.push(color.r,color.g,color.b);
        if(tile) this.u.push((tile[0]+3+a.uv.getX(j)*(tile[2]-6))/1024,1-(tile[1]+3+(1-a.uv.getY(j))*(tile[3]-6))/1024);
        else if(tinted) this.u.push(a.uv.getX(j),a.uv.getY(j));
        else this.u.push(.89,.72);
      }
      if(g.index) for(const j of g.index.array) this.i.push(start+j);
      else for(let j=0;j<a.position.count;j++) this.i.push(start+j);
      return this;
    }
    box(...args) {return this.add(commonBox,...args)}
    sphere(...args) {return this.add(ball,...args)}
    barrel(x,y,z,r,h,c,ratio=1,n=12,rx=0,rz=0) {return this.add(cyl(ratio,n),x,y,z,r,h,r,c,rx,0,rz)}
    bevel(x,y,z,w,h,d,c,ry=0) {return this.add(stone,x,y,z,w,h,d,c,0,ry)}
    print(tile,x,y,z,w,h,ry=0,rx=0) {return this.add(plane,x,y,z,w,h,1,'#fff',rx,ry,0,tile)}
    pipe(a,b,r,c,ratio=1,n=7) {
      const dir=vec().subVectors(b,a),center=vec().lerpVectors(a,b,.5);
      const h=dir.length(), q=new T.Quaternion().setFromUnitVectors(vec(0,1,0),dir.normalize());
      return this.add(cyl(ratio,n),center.x,center.y,center.z,r,h,r,c,0,0,0,null,q);
    }
    geo() {
      const g=new T.BufferGeometry();
      for(const [key,arr,n] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.u,2]]) {
        g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
      }
      g.setIndex(this.i);
      return g;
    }
    mesh(parent,material=mat) {
      const m = new T.Mesh(this.geo(),material);
      parent.add(m); return m;
    }
  }
  function instances(parent,geometry,count,material=mat) {
    const m=new T.InstancedMesh(geometry,material,count);
    m.frustumCulled=false;
    m.count=0; m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(m); return m;
  }
  function put(m,x,y,z,size=1,ry=0,rx=0,rz=0,h=size,d=size) {
    tmp.position.set(x,y,z); tmp.scale.set(size,h,d); tmp.rotation.set(rx,ry,rz);
    tmp.updateMatrix(); m.setMatrixAt(m.count++,tmp.matrix);
  }
  function upload(...meshes) {
    for(const m of meshes) if(m.count) m.instanceMatrix.needsUpdate=true;
  }

  // Nine food silhouettes, from a screw-top packet to a bottling plant.
  const milk = '#fff5c3', yellow='#ffc834', tin='#7796aa', teal='#04a288';
  const gifts=[];
  {
    let b=new Batch();
    b.box(0,.43,0,.62,.77,.24,paper).box(0,.095,0,.64,.12,.25,yellow)
     .box(0,.778,0,.635,.066,.24,green)
     .barrel(.19,.872,0,.075,.14,milk)
     .barrel(.19,.954,0,.091,.11,red)
     .print(label,0,.433,.122,.609,.695).print(label,0,.433,-.122,.609,.695,PI);
    gifts.push(b.geo());
    b=new Batch();
    b.barrel(0,.46,0,.414,.83,milk,1,16).barrel(0,.922,0,.414,.135,paper,.82)
     .barrel(0,1.05,0,.392,.138,red).barrel(0,.068,0,.436,.079,gold)
     .barrel(0,.52,0,.42,.55,yellow)
     .print(label,0,.5,.426,.62,.69).print(label,0,.5,-.426,.62,.69,PI);
    gifts.push(b.geo());
    b=new Batch();
    b.barrel(0,.606,0,.476,1.183,paper,1.3,16)
     .barrel(0,1.22,0,.663,.146,teal).barrel(0,1.307,0,.61,.077,green)
     .barrel(0,.18,0,.526,.18,yellow)
     .print(label,0,.675,.566,.88,.85,0,.112).print(label,0,.675,-.566,.88,.85,PI,-.112);
    for(const s of [-1,1]) {
      b.pipe(vec(.6*s,1.07,0),vec(.46*s,.687,.562),.035,tin);
      b.pipe(vec(.46*s,.687,.562),vec(.25*s,.577,.633),.035,tin);
    }
    b.box(0,.577,.633,.5,.113,.11,red); gifts.push(b.geo());
    b=new Batch();
    b.barrel(0,.46,0,.645,.84,red,1.62,16).barrel(0,.873,0,1.09,.135,green,1,16)
     .barrel(0,.949,0,.97,.061,milk).barrel(0,.111,0,.668,.139,paper)
     .sphere(0,.938,0,.914,.284,.914,milk);
    for(let i=0;i<34;i++) {
      const r=.9*Math.sqrt(rnd()),a=rnd()*TAU;
      b.box(sin(a)*r,1.235-r*r*.31,cos(a)*r,.177,.164,.161,
        ['#65c358','#ff8329',milk,'#ef9398'][i%4],rnd(),a,0);
    }
    for(let i=0;i<12;i++){
      const a=i/12*TAU;
      b.add(gem,.899*sin(a),.548,.899*cos(a),.107,.12,.107,paper);
    }
    gifts.push(b.geo());
    b=new Batch();
    b.box(0,1.578,0,1.87,3.083,1.06,red)
     .box(-.26,1.735,.533,1.108,1.92,.082,navy)
     .box(.569,1.732,.58,.362,.87,.13,tin)
     .box(.569,1.937,.652,.278,.202,.03,cyan)
     .box(.569,1.664,.658,.171,.096,.03,gold)
     .box(0,.41,.536,1.424,.42,.093,navy)
     .box(0,3.124,0,2.01,.167,1.15,snow)
     .print(miniSign,0,2.866,.546,1.64,.327);
    for(let j=0;j<3;j++){
      b.box(-.25,.84+j*.61,.604,1.128,.074,.115,paper);
      for(let i=0;i<3;i++) b.print(label,-.6+i*.35,1.142+j*.61,.597,.292,.441);
    }
    gifts.push(b.geo());
    b=new Batch();
    for(let i=-1;i<=1;i++) b.box(i*1.1,.127,0,.32,.227,2.33,'#ac633e');
    b.box(0,.301,0,2.982,.154,2.38,'#d79853');
    for(let i=0;i<2;i++)for(let j=0;j<2;j++) {
      const x=(i-.5)*1.417,y=.879+j*.987;
      b.box(x,y,0,1.388,.945,2.17,i===j?yellow:paper)
       .print(miniSign,x,y,1.09,1.235,.356)
       .box(x,y,0,.096,.962,2.157,green)
       .print(stamp,x+Math.sign(x)*.699,y,0,.734,.734,Math.sign(x)*PI/2);
    }
    gifts.push(b.geo());
    function van(c=red) {
      const m=new Batch();
      m.box(0,.74,0,5.772,.564,2.34,navy)
       .box(-.966,2.06,0,4.24,2.518,2.56,yellow)
       .box(-.966,3.36,0,4.31,.178,2.634,snow)
       .box(2.121,1.786,0,1.794,2.048,2.351,c)
       .box(2.136,2.22,0,1.778,.813,2.383,navy)
       .box(3.018,2.219,0,.081,.778,2.2,navy)
       .box(2.102,2.817,0,1.858,.116,2.444,snow)
       .box(3.043,1.337,0,.075,.537,1.098,tin)
       .box(3.034,.842,0,.176,.25,2.36,'#576582')
       .print(stamp,-3.092,2.034,0,1.74,1.74,-PI/2);
      for(const s of [-1,1]){
        m.print(miniSign,-.972,2.093,1.291*s,3.871,.924,s>0?0:PI)
         .box(3.052,1.326,.851*s,.067,.312,.494,'#fff595');
        for(const x of [-1.937,2.107]){
          m.barrel(x,.552,1.13*s,.553,.413,'#172a46',1,12,PI/2)
           .barrel(x,.552,1.348*s,.285,.051,'#c1d5e0',1,10,PI/2);
        }
      }
      return m;
    }
    gifts.push(van().geo());
    b=new Batch();
    b.box(0,2.224,0,9.37,4.398,6.03,teal)
     .box(0,4.533,0,9.731,.386,6.40,snow)
     .box(0,4.858,2.435,7.991,1.614,.326,paper)
     .print(shopSign,0,4.851,2.602,7.779,1.375)
     .box(0,1.808,3.04,8.898,3.477,.19,navy)
     .box(0,.223,3.164,9.35,.355,.99,paper);
    for(let i=0;i<9;i++){
      b.box((i-4)*.972,1.817,3.159,.908,2.969,.074,i===4?'#71dbe4':'#ffce78')
       .box((i-4)*1.056,3.692,3.499,1.049,.323,1.67,i%2?paper:red,.2)
       .box((i-4)*1.056,3.334,4.296,1.049,.567,.115,i%2?paper:red);
    }
    for(const s of [-1,1]){
      b.box(s*4.721,2.178,0,.153,2.253,5.176,yellow)
       .print(stamp,4.808*s,2.21,0,2.158,2.158,s*PI/2);
    }
    gifts.push(b.geo());
    b=new Batch();
    b.box(0,3.418,0,16.125,6.841,10.354,'#da7258')
     .box(0,6.822,0,16.694,.445,10.782,snow)
     .box(0,7.623,4.176,13.411,2.852,.554,paper)
     .print(plantSign,0,7.642,4.467,13.016,2.46)
     .box(0,1.814,5.211,4.811,3.676,.317,teal)
     .print(miniSign,0,1.951,5.381,4.46,1.179);
    for(const s of [-1,1]){
      b.barrel(8.336*s,4.347,2.895,2.126,8.735,milk)
       .barrel(8.336*s,8.696,2.895,2.243,.499,red)
       .barrel(8.336*s,9.027,2.895,2.166,.259,snow)
       .barrel(8.336*s,3.017,2.895,2.153,.588,green)
       .print(stamp,8.336*s,5.587,5.024,2.901,2.901)
       .barrel(5.086*s,9.52,-2.066,1.22,6.0,red,.74);
      for(let i=0;i<3;i++) b.barrel(5.086*s,7.981+2*i,-2.066,1.164-.101*i,.879,snow);
      b.barrel(5.086*s,12.436,-2.066,1.163,.321,tin);
      for(let i=0;i<3;i++)for(let j=0;j<2;j++){
        b.box(s*(2.933+1.336*i),3.166+j*2.166,5.208,1.111,1.408,.158,navy)
         .box(s*(2.933+1.336*i),3.166+j*2.166,5.322,.918,1.217,.107,gold);
      }
    }
    gifts.push(b.geo());
    b=new Batch();
    b.barrel(0,.57,0,.053,1.077,'#ff630d',6,8,0,-.231);
    for(const s of [-1,0,1]) b.bevel(.19+.114*s,1.24,0,.144,.276,.153,s===0?'#239645':'#52bc3c',s);
    b.box(.109,.863,.291,.293,.074,.035,'#c33a18');
    gifts.push(b.geo());
    b=new Batch();
    b.barrel(0,.396,0,.146,.724,'#a7d95a',.9,8,.09,.13);
    for(let i=0;i<6;i++) {
      const a=i/6*TAU;
      b.pipe(vec(-.047,.33,0),vec(sin(a)*.264,.824,cos(a)*.264),.062,'#9bce51',1.31,5);
      b.bevel(sin(a)*.294,.915,cos(a)*.294,.338,.317,.307,i%2?'#198a53':'#45ac55',a);
    }
    b.bevel(0,1.161,0,.383,.343,.383,'#62b841');
    gifts.push(b.geo());
  }
  const limits = {left:-44, right:44, front:-49, back:46};
  const foods=[];
  function cluster(kind, points) {
    for(const [x,z,r=0] of points) foods.push({kind,x,z,r,id:foods.length,live:true,cool:0});
  }
  cluster(8,[[10,-41]]);
  cluster(7,[[-29,-22],[34,6],[-34,28]]);
  cluster(6,[[24,-23,.26],[-16,-32,-.32],[-22,6,.22],[19,19,-.33],[-31,39,-.08]]);
  cluster(5,[[12,-27],[-7,-23],[-18,-9],[19,-6],[-23,20],[9,33],[-4,42],[-36,-5]]);
  cluster(4,[[4,-19],[-6,-12],[10,-5],[21,7],[-13,3],[-13,25],[28,34],[-27,12],[-37,-31],[-22,-38],[33,-15]]);
  cluster(3,[[4,-12],[2,-7],[6,-4],[-5,1],[-9,-5],[-5,14],[14,6],[9,18],[-13,14],[-16,36],[23,-12],[32,22],[-2,35],[0,-30],[-29,-12]]);
  cluster(2,[[-3,8],[1,8],[2,4],[4,2],[0,0],[6,9],[10,10],[-6,18],[-10,9],[-8,29],[15,26],[4,36],[-11,39],[25,24],[-20,14],[33,-8],[-1,-14],[17,-17],[-12,-18]]);
  cluster(1,[[1,16],[3,15],[3,12],[0,12],[-2,14],[-5,11],[6,19],[9,23],[-7,24],[-12,19],[-17,30],[11,29],[3,32],[-6,34],[12,39],[-5,5],[9,1],[-24,32],[17,0],[-13,-11],[13,-13],[28,12]]);
  cluster(0,[[0,26],[0,23.9],[-1,22.1],[0,20.2],[1,18.3],[2.5,20.7],[-3.4,21.1],[-4.5,23.7],[-2.8,26.8],[3.3,26],[4.4,23.6],[3.5,29.9],[-3.4,30.5],[-5,28],[0,33],[-3,33.5],[7,29],[10,34],[-6.5,15],[-7,8],[7.5,12],[-13,22],[6,5],[14,16],[15,35],[-13,31],[-17,21],[-17,9],[15,11],[6,-1],[-10,-2],[14,-7],[-4,-6],[2,-23]]);
  cluster(9,[[-3.6,18],[4.98,27.7],[-6,31],[6,14],[-2,3],[-7.4,11],[-1.2,-2],[7,-9],[-11,-10],[13,1],[9,25],[-15,33],[18,30],[-17,19],[-12,7],[20,-15],[-4,-19],[14,-21],[29,14],[-27,-2],[1,38],[-26,-31],[-5,-38],[-20,-18],[29,-28],[21,-34],[-31,20],[-14,-28]]);
  const foodMeshes = gifts.map((g,i)=>instances(world,g,foods.filter(f=>f.kind===min(i,9)).length));
  const vegetable=f=>f.kind===9 && f.id%2 ? 10 : f.kind;
  const banana = new T.MeshBasicMaterial({color:'#fff698',transparent:true,opacity:.93,depthWrite:false});
  const halos = instances(world, new T.RingGeometry(.832,1,24).rotateX(-PI/2),foods.length,banana);
  const warning = instances(world,halos.geometry,30,new T.MeshBasicMaterial({color:'#ff5364',transparent:true,opacity:.89,depthWrite:false}));
  const shades = canvas(64,64), sh = shades.getContext('2d');
  const radial = sh.createRadialGradient(32,32,1,32,32,32);
  radial.addColorStop(0,'rgba(39,77,144,.55)'); radial.addColorStop(.55,'rgba(39,77,144,.39)'); radial.addColorStop(1,'rgba(39,77,144,0)');
  sh.fillStyle=radial; sh.fillRect(0,0,64,64);
  const shadowMat = new T.MeshBasicMaterial({map:tex(shades),transparent:true,depthWrite:false});
  const shadeGeo = new T.PlaneGeometry(2,2).rotateX(-PI/2);
  const shadows = instances(world,shadeGeo,foods.length+16,shadowMat);


  // Snowy streets, tyre tracks, crosswalks, lamp posts & a decorated town square.
  const floorArt=canvas(1536,1536), fp=floorArt.getContext('2d');
  fp.scale(12,12); fp.translate(64,64);
  fp.fillStyle='#ddedf9'; fp.fillRect(-64,-64,128,128);
  function street(x,horizontal=false) {
    fp.save(); if(horizontal) fp.rotate(-PI/2); fp.translate(x,0);
    fp.fillStyle='#b9daef'; fp.fillRect(-5.45,-64,10.9,128);
    fp.fillStyle='#effaff'; fp.fillRect(-5.66,-64,.26,128); fp.fillRect(5.4,-64,.26,128);
    for(const s of [-1,1]){
      fp.fillStyle='#accce7'; fp.fillRect(2.7*s,-64,.26,128); fp.fillRect(1.7*s,-64,.2,128);
    }
    fp.fillStyle='#f0faff';
    for(let i=-16;i<=16;i++) fp.fillRect(-.096,i*4,.192,1.81);
    fp.restore();
  }
  for(const z of [-32,-8,17,40]) street(z,true);
  for(const x of [-21,0,23]) street(x);
  for(const z of [-32,-8,17,40])for(const x of [-21,0,23]){
    fp.fillStyle='#b9daef'; fp.fillRect(x-5.7,z-5.7,11.4,11.4);
    fp.fillStyle='#ebfaff';
    for(let i=-4;i<=4;i++) fp.fillRect(x+i-.3,z+5.9,.6,1.38);
  }
  for(let i=0;i<6800;i++){
    const x=rnd()*128-64, z=rnd()*128-64;
    fp.fillStyle=rnd()>.5?'#ffffff66':'#7fa7c52a';
    fp.beginPath(); fp.ellipse(x,z,.045+rnd()*.15,.039+rnd()*.09,rnd()*PI,0,TAU); fp.fill();
  }
  for(const [x,z,r,c] of [[-.5,-9.6,6.6,'#efffff'],[-.5,-9.6,6.1,'#93bfd8'],[-.5,-9.6,5.6,'#d7e8ef'],[-.5,-9.6,3.8,'#b1dae6']]){
    fp.beginPath(); fp.arc(x,z,r,0,TAU); fp.fillStyle=c; fp.fill();
  }
  const groundTex=tex(floorArt);
  groundTex.anisotropy=min(4,render.capabilities.getMaxAnisotropy());
  const floorMesh = new T.Mesh(new T.PlaneGeometry(128,128).rotateX(-PI/2),new T.MeshBasicMaterial({map:groundTex}));
  world.add(floorMesh);
  const city = new Batch(), bulbs=['#ff2961','#ffd958','#47ffbc','#ffaccd','#fff8e9'], lamps = new Batch();
  city.box(0,-.37,0,490,.64,490,snowBlue);
  for(let i=0;i<32;i++){
    const a=TAU*i/32, x=122*sin(a), z=122*cos(a);
    const h=21+15*(1+sin(a*14.37));
    city.barrel(x,h*.5,z,21,h,'#7f98c8',0,7)
      .barrel(x,h*.82,z,7.88,h*.376,snow,0,7);
  }
  function house(x,z,w,h,i){
    city.box(x,h*.5,z,w,h,w,palette[i])
      .box(x,h,z,w+.47,.52,w+.47,snow)
      .box(x+w*.28,h+.79,z,w*.14,1.51,w*.181,palette[(i+2)%6])
      .box(x+w*.28,h+1.6,z,w*.16,.18,w*.2,snow);
    for(let j=0;j<4;j++) {
      const a=j*PI*.5;
      city.print(windows[i],x+sin(a)*(w*.5+.02),h*.5,z+cos(a)*(w*.5+.02),w,h,a);
    }
  }
  for(let i=-5;i<=5;i++){
    house(i*10,-57,8+rnd()*1.7,5.9+rnd()*8,floor(rnd()*6));
    if(i===-5 || i===5) continue;
    for(const s of [-1,1]) house(s*52,i*10,8+rnd()*1.9,6.5+rnd()*7,floor(rnd()*6));
  }
  for(let i=-7;i<=7;i++){
    house(i*13,-70,11.5,12+rnd()*16,floor(rnd()*6));
    for(const s of [-1,1]) house(s*67,i*13,12,10+rnd()*17,floor(rnd()*6));
  }
  for(const z of [limits.back+.8,limits.front-.8]){
    city.box(0,.433,z,90,.332,.368,'#47a2c2').box(0,.644,z,90,.152,.39,snow);
    for(let x=-44;x<=44;x+=4) city.box(x,.46,z,.46,.91,.46,red).box(x,.98,z,.53,.19,.53,snow);
  }
  for(const x of [limits.left-.8,limits.right+.8]){
    city.box(x,.43,-1,.37,.33,96,'#47a2c2').box(x,.644,-1,.39,.152,96,snow);
    for(let z=-49;z<=47;z+=4) city.box(x,.46,z,.46,.91,.46,red).box(x,.98,z,.53,.19,.53,snow);
  }
  for(const z of [-42,-30,-16,-4,9,20,34,43])for(const x of [-40,-28,-16,16,28,40]){
    city.barrel(x,1.59,z,.103,3.18,navy,1,6).barrel(x,.31,z,.261,.62,teal,.68,6)
      .barrel(x,3.9,z,.429,.48,navy,0,6).barrel(x,4.018,z,.37,.39,snow,0,6);
    lamps.barrel(x,3.421,z,.259,.54,'#ffec72',1.29,6);
  }
  for(const [x,z,tint] of [[-25,35,berry],[25,-2,cyan],[-37,-14,yellow],[-25,-35,teal],[30,40,berry],[-39,11,cyan],[40,-24,red],[40,31,yellow]]){
    city.box(x,.729,z,2.14,.802,3.921,tint)
      .box(x,1.424,z-.1,1.97,.83,2.03,navy)
      .box(x,1.894,z-.1,2.096,.195,2.185,snow);
    for(const s of [-1,1]){
      lamps.box(x+s*.677,.815,z+1.967,.449,.321,.09,'#fff291');
      for(const f of [-1,1]) city.barrel(x+s*1.036,.414,z+f*1.179,.428,.21,navy,1,10,0,PI/2);
    }
  }
  city.mesh(world); lamps.mesh(world,luminous);
  function star(r) {
    const shape=new T.Shape();
    for(let i=0;i<10;i++){
      const a=PI*i/5, d=i%2?r*.51:r;
      if(!i) shape.moveTo(0,d); else shape.lineTo(sin(a)*d,cos(a)*d);
    }
    shape.closePath();
    return new T.ExtrudeGeometry(shape,{depth:.085,bevelEnabled:false});
  }
  const fir=new Batch(), firLights=new Batch();
  fir.barrel(0,.647,0,.257,1.288,'#92543d',1,7);
  for(let j=0;j<3;j++){
    const r=1.27-j*.233,y=1.587+j*.812;
    fir.barrel(0,y,0,r,1.751,j%2?pine:pineDark,.08,9)
      .barrel(0,y+.275,0,r*.795,1.35,snow,0,9);
    for(let k=0;k<9;k++){
      const a=(k+.5)*TAU/9;
      firLights.bevel(sin(a)*r*.873,y-.688,cos(a)*r*.873,.098,.126,.098,bulbs[(k+j)%5]);
    }
  }
  firLights.add(star(.323),0,4.273,0,1,1,1,gold);
  const trees=[[-.5,-9.6,2.54],[-5.7,19.5,1.39],[5.98,20.97,1.19],[8,6,1.17],[-12.68,6,1.068],[-15,28,1.66],[-8,-1,1.1],[14,-15,1.3],[26,1,1.31],[-6,-32,1.4],[19,31,1.07],[-21,-19,1.32]];
  for(let i=0;i<16;i++) {
    trees.push([-40+i*5.25,-48,1+rnd()*1.16]);
    for(const s of [-1,1]) trees.push([42.4*s,-44+i*5.56,1+rnd()*.87]);
  }
  const firMesh=instances(world,fir.geo(),trees.length);
  const lightMesh=instances(world,firLights.geo(),trees.length,luminous);
  const treeShadows=instances(world,shadeGeo,trees.length,shadowMat);
  const festiveArch = new Batch(), festiveLights = new Batch();
  for(const s of [-1,1]){
    festiveArch.barrel(5.96*s,2.653,0,.102,5.304,teal)
      .barrel(5.96*s,.38,0,.267,.76,red,.85);
    for(let j=1;j<=6;j++) festiveArch.barrel(5.96*s,.532+j*.65,0,.105,.311,paper);
    festiveLights.bevel(5.96*s,5.343,0,.232,.267,.232,gold);
  }
  function cord(i){const x=(i/24-.5)*11.92; return vec(x,4.227+x*x*.031,0)}
  for(let j=0;j<=24;j++){
    const p=cord(j);
    if(j) festiveArch.pipe(cord(j-1),p,.024,navy,1,4);
    festiveLights.bevel(p.x,p.y-.102,0,.101,.146,.11,bulbs[j%bulbs.length]);
  }
  const archGeometry=festiveArch.geo(), garlandGeometry=festiveLights.geo();
  const arches=[];
  for(const [x,z] of [[0,18],[0,2],[0,-26],[0,39],[-21,-1],[-21,-25],[23,-10],[23,28]]){
    const g=group(world); g.position.set(x,0,z);
    g.add(new T.Mesh(archGeometry,mat),new T.Mesh(garlandGeometry,luminous));
    arches.push(g);
  }


  // A bobble-head skater. The photo sits on a curved surface. Only the jaw
  // rebounds when he swallows, and the face stays turned towards the camera.
  const hero=group(scene), torso=group(hero), head=group(torso), arms=[], legs=[];
  const costume=[];
  const wear=(b,parent)=>{ const m=b.mesh(parent); costume.push(m); return m; };
  const hair='#684023';
  const faceTexture=tex(face), photoMat=new T.MeshBasicMaterial({map:faceTexture,alphaTest:.16,fog:false});
  const photoGeo=new T.PlaneGeometry(1.924,1.924*face.height/face.width,24,24);
  const photoVert=photoGeo.attributes.position;
  for(let i=0;i<photoVert.count;i++){
    const x=photoVert.getX(i), y=photoVert.getY(i);
    photoVert.setZ(i,.724-.425*x*x-.403*y*y);
  }
  const basePhoto = photoVert.array.slice();
  const portrait = new T.Mesh(photoGeo,photoMat);
  head.add(portrait);
  head.position.y=1.864;
  const pom = group(head);
  {
    const coat=new Batch();
    coat.sphere(0,.801,0,.531,.629,.423,'#03a08a')
      .barrel(0,.523,0,.492,.151,pineDark,1.01,14)
      .barrel(0,1.145,0,.486,.142,paper,1.08)
      .box(0,.758,.409,.068,.451,.025,paper)
      .box(.008,.604,.394,.156,.118,.069,gold)
      .box(.296,.845,.352,.183,.16,.054,red)
      .box(-.316,.845,.352,.176,.16,.054,red);
    wear(coat,torso);
    const hat=new Batch();
    hat.sphere(0,.064,-.048,.842,.765,.665,hair)
      .pipe(vec(0,.536,0),vec(.148,1.033,-.169),.777,berry,.58,14)
      .pipe(vec(.134,.974,-.142),vec(.644,.94,-.106),.439,red,.438,14)
      .pipe(vec(.555,1.026,-.091),vec(.977,.632,.12),.223,red,.3,12)
      .sphere(.213,1.028,-.138,.401,.309,.396,red)
      .sphere(.554,1.012,-.11,.227,.221,.214,red);
    for(let i=0;i<16;i++){
      const a=i/16*TAU;
      hat.sphere(sin(a)*.681,.586+.044*sin(a),cos(a)*.533,.202,.147,.18,snow);
    }
    hat.add(star(.137),-.165,.562,.724,.93,.93,.93,yellow);
    wear(hat,head);
    pom.position.set(.995,.564,.153);
    wear(new Batch().sphere(0,0,0,.192,.212,.211,snow),pom);
    for(const s of [-1,1]){
      const arm=group(torso);
      arm.position.set(.411*s,1.039,0);
      wear(new Batch().pipe(vec(0,0,0),vec(.199*s,-.379,.123),.146,teal,.971)
        .sphere(.172*s,-.302,.104,.157,.109,.159,paper)
        .sphere(.205*s,-.46,.164,.174,.198,.18,berry)
        .sphere(.102*s,-.447,.269,.079,.12,.099,red),arm);
      arms.push(arm);
      const leg=group(hero);
      leg.position.set(.219*s,.517,0);
      wear(new Batch().barrel(0,-.157,0,.128,.33,navy)
        .sphere(0,-.347,.06,.199,.17,.261,'#e8931f')
        .box(0,-.426,.034,.337,.078,.49,navy)
        .box(0,-.476,.043,.082,.059,.479,tin)
        .barrel(0,-.249,0,.16,.071,paper),leg);
      legs.push(leg);
    }
    for(const part of costume){
      const goldCopy=part.geometry.clone();
      const colors=goldCopy.attributes.color;
      for(let i=0;i<colors.count;i++){
        const Y=.2126*colors.getX(i)+.7152*colors.getY(i)+.0722*colors.getZ(i);
        colors.setXYZ(i,.88+Y*.12,.411+Y*.451,.022+Y*Y*.35);
      }
      part.userData.normal=part.geometry;
      part.userData.gold=goldCopy;
    }
  }
  const arrowBody = new Batch().barrel(0,.067,0,.442,.505,gold,0,4)
    .barrel(0,-.221,0,.426,.068,paper,1,4);
  const pointer = group(world);
  const pointerMesh=arrowBody.mesh(pointer,luminous);
  pointerMesh.rotation.x=PI;
  pointerMesh.renderOrder=5;
  const magnetRings=[];
  for(let j=0;j<2;j++){
    const ring=new T.Mesh(new T.RingGeometry(.963,1,48).rotateX(-PI/2),
      new T.MeshBasicMaterial({color:'#fff589',transparent:true,opacity:.8,depthWrite:false}));
    world.add(ring); magnetRings.push(ring);
  }
  // Fireworks, powder, milk splashes and star particles share small mesh pools.
  const fx=[], particles=instances(scene,stone,330,new T.MeshBasicMaterial());
  particles.frustumCulled=false;
  function burst(x,y,z,c,n,s,power=1,fire=false) {
    for(let i=0;i<n;i++) {
      if(fx.length>=330) fx.shift();
      const a=i/n*TAU+rnd()*.23, speed=(.42+rnd()*.87)*s*power, t=(fire?.71:.37)+rnd()*.32;
      fx.push({x,y,z,dx:sin(a)*speed,dy:fire?cos(a)*speed+1.3:(rnd()+.35)*speed,
        dz:fire?rnd()*.36*speed:cos(a)*speed,s:s*(.043+rnd()*.065),life:t,t,c,gravity:fire?4.7:8.83*s});
    }
  }
  function drawFX(dt,visible) {
    particles.count=0;
    for(let i=fx.length-1;i>=0;i--){
      const p=fx[i];
      p.t-=dt;
      if(p.t<=0){fx.splice(i,1);continue;}
      p.x+=dt*p.dx; p.y+=dt*p.dy; p.z+=dt*p.dz; p.dy-=dt*p.gravity;
      if(!visible) continue;
      const r=p.s*Math.sqrt(p.t/p.life);
      particles.setColorAt(particles.count,color.set(p.c));
      put(particles,p.x,p.y,p.z,r,p.t*3,0,p.t*6,r*1.72,r);
    }
    if(!visible) return;
    if(particles.instanceColor)particles.instanceColor.needsUpdate=true;
    upload(particles);
  }
  const flakes=instances(scene,gem,270,new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.81,depthWrite:false}));
  const snowflakes = Array.from({length:270},()=>[rnd()-.5,rnd(),rnd(),.23+rnd()*.77]);
  const steam=instances(world,stone,15,new T.MeshBasicMaterial({color:'#fff6f9',transparent:true,opacity:.47,depthWrite:false}));
  const feast = instances(party,gifts[0],26);
  const throne = group(party);
  {
    const b=new Batch();
    b.barrel(0,-.103,0,14,.18,snow)
      .barrel(0,.075,0,3.728,.167,teal)
      .barrel(0,.187,0,3.597,.076,gold)
      .barrel(0,.319,0,3.085,.211,red)
      .barrel(0,.422,0,3.07,.037,milk)
      .box(0,1.143,.067,2.911,.212,1.601,red)
      .box(0,1.3,.048,2.858,.143,1.589,yellow);
    for(let j=-3;j<=3;j++) {
      const num=5-abs(j);
      for(let k=0;k<num;k++) b.add(gifts[1],j*.683,.443+k*.819,-.807,.742,.735,.742,paper);
      b.add(gifts[1],j*.683,.443,.243,.742,.735,.742,paper);
    }
    for(const s of [-1,1]) {
      b.add(gifts[1],s*1.223,1.381,.363,.744,.712,.744,paper);
      b.add(star(.352),s*2.045,2.416,-.821,1,1,1,gold);
    }
    b.add(star(.433),0,4.876,-.804,1,1,1,gold);
    b.mesh(throne);
  }
  const festivalSky=canvas(256,512), festivalPen=festivalSky.getContext('2d');
  const dusk=festivalPen.createLinearGradient(0,0,0,512);
  dusk.addColorStop(0,'#1c275d'); dusk.addColorStop(.59,'#5963b2'); dusk.addColorStop(.8,'#fea9a5'); dusk.addColorStop(1,'#ffe68f');
  festivalPen.fillStyle=dusk; festivalPen.fillRect(0,0,256,512);
  const blueSky=scene.background, darkSky=tex(festivalSky);



  const compass=document.createElement('div');
  compass.className='m-compass';
  compass.innerHTML='<svg viewBox="0 0 56 48"><path d="M27 5 Q28 4 29 5 L50 29 Q52 34 47 34 L38 32 L38 40 Q38 44 34 44 H22 Q18 44 18 40 V32 L9 34 Q4 34 6 29Z" fill="#ffb309" stroke="#98421f" stroke-width="4"/><path d="M28 6 L48 29 L28 22 L8 29Z" fill="#fff271"/></svg>';
  wrap.append(compass);

  const keys=new Set(), allowed=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
  let drag=null, stickX=0, stickZ=0, width=0, viewH=0, dpr=1;
  let mode='waiting', time=0, finalTime=0, showUntil=0, phase=0, mass=0, count=0,
      power=0, superTime=0, rank=0, extra=0, loss=0, chew=0, hurt=0,
      stride=0, pointIndex=0, target=null, nextBurst=0, stepCooldown=0,
      cameraScale=1, lastShown=-1, lastSecond=61, nextChew=0;
  let px=0,pz=29,vx=0,vz=0,scale=1,faceTilt=.55,lastVeg=-3,latestScore=null;
  const flying=[], pending=[];
  const weightFmt=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1});
  const kgText=n=>weightFmt.format(n)+' кг';
  const factor=()=>1+.224*phase+.0357*phase*phase+extra;
  const speed=()=>min(13.9,5.25+.84*phase)*(superTime>0?1.34:1);
  const tier=()=>min(8,floor(phase+1e-6));
  const size=()=>factor()*(1-loss);
  const radius=k=>(superTime>0?2.24:1.04)*scale+reach[k];
  function joystick(x,z) {
    stickX=x; stickZ=z;
    const d=ui.stick.offsetWidth*.21;
    ui.puck.style.transform='translate('+x*d+'px,'+z*d+'px)';
  }
  function release() {
    keys.clear(); drag=null; joystick(0,0);
  }
  window.addEventListener('keydown',e=>{
    if(mode!=='play' || !allowed.has(e.code) || e.altKey || e.ctrlKey || e.metaKey)return;
    if(document.getElementById('pausePanel')?.hidden===false)return;
    e.preventDefault(); keys.add(e.code);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',release);
  document.querySelector('#pause')?.addEventListener('click',release);
  function point(e) {
    if(!drag||drag.id!==e.pointerId)return;
    let x=e.clientX-drag.x, z=e.clientY-drag.y;
    const mag=hypot(x,z), norm=max(drag.r,mag);
    if(mag<4) joystick(0,0);
    else joystick(x/norm,z/norm);
  }
  wrap.addEventListener('pointerdown',e=>{
    if(mode!=='play'||drag||e.button!==0) return;
    const b=ui.stick.getBoundingClientRect();
    const cx=b.x+b.width/2,cy=b.y+b.height/2;
    const onPad=hypot(e.clientX-cx,e.clientY-cy)<b.width*.67, mouse=e.pointerType==='mouse';
    drag={id:e.pointerId,x:onPad?cx:mouse?width*.5:e.clientX,y:onPad?cy:mouse?viewH*.58:e.clientY,r:b.width*.314};
    if(wrap.setPointerCapture) wrap.setPointerCapture(e.pointerId);
    point(e); e.preventDefault();
  });
  wrap.addEventListener('pointermove',point);
  for(const name of ['pointerup','pointercancel','lostpointercapture']) wrap.addEventListener(name,e=>{
    if(drag?.id===e.pointerId){ drag=null;joystick(0,0) }
  });

  function say(text,kind='',duration=1.28) {
    ui.notice.className='m-notice m-visible '+kind;
    ui.notice.textContent=text; showUntil=time+duration;
  }
  function note(label,kind='',duration=1.2) {
    pending.push({label,kind,duration});
  }
  function callouts() {
    if(time>=showUntil) {
      if(pending.length){
        const m=pending.shift(); say(m.label,m.kind,m.duration);
      } else ui.notice.classList.remove('m-visible');
    }
    for(const n of ui.scores) {
      const t=(time-(n.begin??-2))/.76;
      n.style.opacity=String(clamp((1-t)*2));
      if(t<1)n.style.transform='translate(-50%,'+(-50-219*t)+'%) rotate(5deg) scale('+(.76+.26*sin(PI*t))+')';
    }
  }
  function number(delta) {
    const changed=!latestScore || time-latestScore.begin>.27;
    const n=changed?ui.scores[pointIndex++%3]:latestScore;
    if(changed) { n.begin=time; n.sum=0; }
    n.sum+=delta;
    n.textContent='+'+kgText(n.sum);
    n.style.left=pointIndex%2?'71%':'29%';
    n.style.opacity='1';
    latestScore=n;
  }
  function suit(golden) {
    for(const part of costume)part.geometry=golden?part.userData.gold:part.userData.normal;
    photoMat.color.set(golden?'#ffedaa':'#ffffff');
    wrap.classList.toggle('m-super',golden);
  }
  function hud() {
    const second=max(0,ceil(60-time-1e-8)), page=min(9,floor(phase+1e-6));
    if(lastSecond!==second){
      ui.clock.textContent=second===60?'1:00':'0:'+String(second).padStart(2,'0');
      ui.clock.parentNode.classList.toggle('m-late',second<=10);
      if(second<=5&&second>0)sfx('tick');
      lastSecond=second;
    }
    if(page!==lastShown){
      ui.target.innerHTML='<span>'+min(9,page+1)+'/9</span>'+names[page];
      lastShown=page;
    }
    ui.gauge.style.setProperty('--charge',(superTime>0?superTime/5:power)*360+'deg');
    ui.bar.style.transform='scaleX('+clamp(phase/9)+')';
    ui.mass.textContent=kgText(mass);
    callouts();
  }
  function collect(k,item) {
    chew=.36;
    const s=scale;
    const x=px-.089*s,y=2.1*s,z=pz+.62*s;
    if(k===9){
      hurt=.43;
      loss=min(.61,loss+.14);
      power=max(0,power-.11);
      const isCarrot=vegetable(item)===9;
      if(time-lastVeg>2.6 && time>=showUntil-.16 && !pending.length){
        say((isCarrot?'Морковь':'Брокколи')+'! Размер ↓','m-red',.94);
        lastVeg=time;
      }
      burst(x,y,z,isCarrot?'#ff7b32':'#95d757',13,s,2.38);
      sfx('bad'); return;
    }
    count++; mass=Math.round((mass+kg[k])*10)/10;
    if(time>nextChew){sfx(k>=5?'crunch':'pop'); nextChew=time+.104}
    number(kg[k]);
    burst(x,y,z,'#ffffff',12,s,2.55);
    burst(x,y,z,'#fff09a',4,s,3.54);
    const prev=tier();
    const growth=pow(.36,max(0,prev-k))/portions[prev];
    if(phase<8 || k===8) phase=min(9,phase+growth);
    else extra+=.023;
    // Keep vegetables meaningful without removing already unlocked foods.
    loss=max(0,loss-.022);
    extra+=.0041;
    const t=tier();
    if(t>prev) {
      sfx('good'); burst(px,2.9*s,pz,'#ffd12d',19,s,3.2);
      const next=min(4,floor(t/2));
      if(next>rank){rank=next; note(titles[rank],'',1.25);}
      else note('Теперь в меню • '+names[t].toLowerCase(),'',.93);
    }
    if(k===8) {
      say('Завод съеден!','m-gold',1.6); sfx('win');
      burst(px,2.8*s,pz,'#fff054',35,s,4.2);
    }
    if(superTime<=0) {
      power=min(1,power+(k<3?.093:.143));
      if(power>=.9999){
        superTime=5; power=0; suit(true);
        sfx('bonus'); note('ПРОВАНСАЛЬ 67%','m-gold',1.3);
        burst(px,2.5*s,pz,gold,37,s,4);
      }
    }
  }
  function grab(obj) {
    obj.live=false;
    const k=obj.kind;
    obj.cool=k===8||k===9?Infinity:time+10+1.55*k;
    flying.push({f:obj,k,x:obj.x,z:obj.z,t:0,duration:.288+k*.015,y:k<4?.19:0,s:k===9?min(1.7,.67+scale*.23):1});
    if(k>=4 && k!==9) sfx('whoosh');
  }
  function motion(dt) {
    const l=keys.has('KeyA')||keys.has('ArrowLeft'), r=keys.has('KeyD')||keys.has('ArrowRight');
    const u=keys.has('KeyW')||keys.has('ArrowUp'), d=keys.has('KeyS')||keys.has('ArrowDown');
    let dx=r-l, dz=d-u;
    if(dx===0&&dz===0){dx=stickX; dz=stickZ;}
    const normal=max(1,hypot(dx,dz)), v=speed()/normal;
    vx=mix(vx,dx*v,1-Math.exp(-14*dt));
    vz=mix(vz,dz*v,1-Math.exp(-14*dt));
    px=clamp(px+vx*dt,limits.left,limits.right);
    pz=clamp(pz+vz*dt,limits.front,limits.back);
    const moving=hypot(vx,vz)/speed();
    stride+=dt*(2.2+moving*10.4);
    if(moving>.32 && time>stepCooldown){
      burst(px,.086*scale,pz+.014*scale,superTime>0?yellow:snow,3,.59*scale,1.31);
      stepCooldown=time+.091;
    }
    scale=mix(scale,size(),1-Math.exp(-6*dt));
    cameraScale=mix(cameraScale,scale,1-Math.exp(-4.81*dt));
    if(superTime>0) {
      superTime=max(0,superTime-dt);
      if(!superTime) suit(false);
    }
    let best=Infinity;
    target=null;
    for(const f of foods) {
      const dx=f.x-px,dz=f.z-pz,dist=hypot(dx,dz),k=f.kind;
      if(!f.live && k<8 && f.cool<time && dist>radius(k)+scale*1.78) f.live=true;
      if(!f.live)continue;
      if(k===9) {
        if(dist<scale*.717+.234)grab(f);
      }else if(k<=tier()){
        if(dist<radius(k)) grab(f);
        else {
          let cost=max(.4,dist-reach[k])*pow(1.78,tier()-k)+(tier()-k)*2;
          if(phase>=8 && phase<9 && k===8) cost=0;
          else if(phase>=9) cost=(dist-reach[k])/(1+.115*k);
          if(cost<best){best=cost;target=f}
        }
      }
    }
    for(let i=flying.length-1;i>=0;i--){
      const item=flying[i]; item.t+=dt;
      if(item.t>=item.duration) {collect(item.k,item.f); flying.splice(i,1);}
    }
    chew=max(0,chew-dt); hurt=max(0,hurt-dt);
  }

  function pose(clock,dt,sitting=false){
    const moving=clamp(hypot(vx,vz)/speed()), walk=sin(stride)*moving;
    const bite=sin(chew/.36*PI)*sin(chew*21);
    const nod=sitting?sin(clock*6)*.055:0;
    torso.position.y=(sitting?-.34:.029)+abs(walk)*.097+.027*sin(clock*3.1)+.056*bite;
    torso.rotation.z=walk*.084-.118*vx/speed()+sin(clock*48)*hurt*.34;
    head.rotation.x=-faceTilt+.039*sin(clock*2.7)+bite*.064+nod;
    head.rotation.y=.286*vx/speed()+sin(clock*1.96)*.062;
    head.scale.set(1+.044*bite,1-.056*bite,1);
    pom.position.y=.564+.079*sin(clock*4.11)+walk*.047;
    for(let j=0;j<2;j++){
      const sign=j?1:-1;
      legs[j].rotation.x=sitting?-1.27+.087*sin(clock*5+PI*j):-.81*walk*sign;
      legs[j].rotation.z=sign*(sitting?.16:.051);
      legs[j].position.y=sitting?.174:.51;
      arms[j].rotation.x=sitting?-.86:.68*walk*sign-.13;
      arms[j].rotation.z=sign*(sitting?.67+.13*sin(clock*4):.146+abs(walk)*.249+chew*.7);
    }
    for(let i=0;i<photoVert.count;i++){
      const x=basePhoto[i*3], y=basePhoto[i*3+1];
      const jaw=clamp((.02-y)*4);
      photoVert.setXY(i,x*(1+jaw*bite*.055),y-jaw*.064*bite);
    }
    photoVert.needsUpdate=true;
    if(!sitting){ hero.position.set(px,0,pz); hero.scale.setScalar(scale); }
  }


  function drawTown() {
    const s=scale, cs=cameraScale, aspect=width/viewH;
    const zoom=9.7*cs*(1+.025*phase);
    const pitch=.412+min(.377,phase*.042);
    const targetY=2.018*cs;
    faceTilt=pitch*.83;
    const shake=sin(hurt*42)*hurt*.204*s;
    camera.position.set(px+shake,targetY+zoom*sin(pitch),pz+zoom*cos(pitch));
    camera.lookAt(px,targetY,pz);
    scene.fog.density=.0195/pow(cs,.71);
    const tan=Math.tan(camera.fov*PI/360);
    function inView(x,z,r){
      const dz=z-pz;
      return dz<zoom*.69+r && dz>-87*cs-r && abs(x-px)<(zoom-dz*cos(pitch))*tan*aspect+r*1.65;
    }
    function avoid(x,z,r,h) {
      // Lower a tall foreground prop as the camera passes over it.
      if(z<=pz-r*.46 || abs(x-px)>r+1.1*s || h<1.46*s) return 1;
      const gap=max(z-pz-r,0);
      if(gap*tan>h)return 1;
      return clamp((abs(x-px)-.72*s-r*.65)/(r*.35+.38*s),0,1);
    }
    firMesh.count=lightMesh.count=treeShadows.count=steam.count=0;
    for(const [x,z,r] of trees){
      if(!inView(x,z,1.3*r))continue;
      const sz=r*avoid(x,z,r,4.23*r);
      if(sz<.15)continue;
      put(firMesh,x,0,z,sz); put(lightMesh,x,0,z,sz);
      put(treeShadows,x,.024,z,sz*1.82);
    }
    for(const g of arches){
      const z=g.position.z;
      g.visible=inView(g.position.x,z,6) && (z<pz-.59 || z>pz+8.8*s);
    }
    for(const m of foodMeshes) m.count=0;
    shadows.count=halos.count=warning.count=0;
    put(shadows,px,.036,pz,1.33*s,0,0,0,1.33*s,.86*s);
    const level=tier();
    for(const f of foods) {
      const k=f.kind;
      if(!f.live || !inView(f.x,f.z,k===9?1:reach[k]))continue;
      if(k===9) {
        const sz=min(1.7,.67+scale*.23);
        put(foodMeshes[vegetable(f)],f.x,.06,f.z,sz,.114*sin(time*1.66+f.id),0,.131*cos(time*2.7+f.id));
        put(warning,f.x,.046,f.z,.521*sz);
        put(shadows,f.x,.033,f.z,.72*sz);
        continue;
      }
      const edible=k<=level;
      const avoidScale=avoid(f.x,f.z,reach[k],height[k]);
      if(avoidScale<.12)continue;
      const sz=avoidScale*(k<4&&edible?1+.045*sin(time*4.85+f.id):1);
      const spin=k<4?.27*sin(time*1.963+f.id):f.r;
      const bob=k<4&&edible?.172+.064*sin(time*3.93+f.id):.016;
      put(foodMeshes[k],f.x,bob,f.z,sz,spin);
      const r=reach[k]*sz;
      put(shadows,f.x,.025,f.z,r*1.86,spin,0,0,r,r*(k>=5?1.162:1.75));
      if(edible) put(halos,f.x,.042,f.z,r*1.237+.174+.035*sin(time*4.58));
      if(k===8&&avoidScale>.96) {
        for(const sign of [-1,1]) for(let j=0;j<7;j++){
          const p=(time*.49+j/7)%1;
          put(steam,f.x+5.1*sign+p*p*4,12.284+p*7,f.z-2.082,(.62+.96*p)*(1-p*p),p*TAU);
        }
      }
    }
    for(const a of flying) {
      const p=clamp(a.t/a.duration), lerp=ease(p);
      const w=a.s*(1-.977*pow(p,1.39)), r=sin(PI*p)*s;
      const x=mix(a.x,px-.084*s,lerp)+r*.397;
      const z=mix(a.z,pz+.829*s,lerp)+r*.276;
      put(foodMeshes[vegetable(a.f)],x,mix(a.y,2.1*s,lerp)+r*1.413,z,w,a.f.r+p*TAU,p*2.78,p*.671);
    }
    compass.hidden=!target; pointer.visible=!!target;
    if(target) {
      const k=target.kind;
      pointer.position.set(target.x,height[k]+s*(.47+.099*cos(time*5.77)),target.z);
      pointer.scale.setScalar(.54*s);
      pointer.rotation.y=time*2.9;
      const ang=Math.atan2(target.x-px,pz-target.z);
      compass.style.left=width*.5+sin(ang)*min(viewH*.206,width*.324)+'px';
      compass.style.top=viewH*(.549-cos(ang)*.222)+'px';
      compass.style.transform='translate(-50%,-50%) rotate('+ang+'rad)';
    }
    for(let i=0;i<2;i++){
      const m=magnetRings[i]; m.visible=superTime>0;
      if(m.visible) {
        const p=(time*1.18+i*.5)%1;
        m.position.set(px,.132*s,pz); m.scale.setScalar((1-p)*3.81*s+.42*s);
        m.material.opacity=.83*sin(PI*p);
      }
    }
    upload(...foodMeshes,shadows,halos,warning,firMesh,lightMesh,treeShadows,steam);
  }
  function snowing(t,x,z,s=1) {
    flakes.count=0;
    for(const [a,b,c,r] of snowflakes) {
      const y=((b-t*.097*(.36+r))%1+1)%1;
      put(flakes,x+(a*21+.541*sin(4*y+a*8))*s,9*y*s,z+(c*18-12)*s,(.014+r*.021)*s,t*r);
    }
    upload(flakes);
  }
  function conclude(){
    for(const a of flying) collect(a.k,a.f);
    flying.length=fx.length=pending.length=0;
    release(); mode='party'; finalTime=0; nextBurst=0;
    vx=vz=chew=hurt=0;
    world.visible=false; party.visible=true;
    scene.background=darkSky;
    scene.fog.density=.0094;
    wrap.classList.add('m-ending');
    compass.hidden=true;
    for(const n of ui.scores)n.style.opacity=0;
    say(kgText(mass)+' за минуту!','m-gold',6);
    suit(phase>=9);
    hero.position.set(0,1.348,.52);
    hero.scale.setScalar(1);
    sfx('win');
  }
  function finale(dt,visible) {
    finalTime+=dt;
    const t=finalTime;
    if(t>=nextBurst){
      const side=rnd()<.5?-1:1;
      const x=side*(1.38+min(4,4*width/viewH)*rnd()),y=3.23+rnd()*2.68;
      burst(x,y,-1.62,bulbs[floor(rnd()*5)],41,.727,4.39,true);
      burst(x,y,-1.62,'#fff78b',18,.521,4.27,true);
      if(t<3.6)sfx('boom');
      nextBurst=t+.382+rnd()*.16;
    }
    if(!visible) return;
    faceTilt=.171;
    pose(t,dt,true);
    const distance=max(7.7,5.62*viewH/width);
    camera.position.set(-1.6*Math.exp(-t*.97),3.593+.22*cos(t),distance+1.014*Math.exp(-t));
    camera.lookAt(0,2.34,0);
    feast.count=0;
    for(let i=0;i<26;i++){
      const p=(t*.361+i*.081)%1;
      const x=(i%2?1:-1)*(.87+((i*.5987)%1)*4.611)+.28*sin(p*TAU);
      put(feast,x,7.36-8.3*p,(i%4-2)*1.21,.66,.85*sin(i+t*2.21),p*5+i,p*4.57+i);
    }
    upload(feast);
    snowing(t,0,0,1);
  }
  function start() {
    mode='play'; time=phase=mass=power=superTime=rank=count=extra=loss=chew=hurt=stride=stepCooldown=nextChew=0;
    px=0;pz=29;vx=vz=0;scale=cameraScale=1;lastShown=-1;lastSecond=61;latestScore=null;lastVeg=-3;
    flying.length=fx.length=pending.length=0;
    for(const f of foods){f.live=true;f.cool=0}
    for(const n of ui.scores){n.begin=-2;n.style.opacity=0}
    wrap.classList.remove('m-ending');
    world.visible=true; party.visible=false;
    scene.background=blueSky;
    ui.bar.style.transition='none';
    ui.bar.style.transform='scaleX(0)';
    suit(false); release(); resize();
    ui.bar.style.removeProperty('transition');
    say(titles[0],'',1.64);
    update(0);
  }
  function resize(){
    width=max(1,wrap.clientWidth||window.innerWidth); viewH=max(1,wrap.clientHeight||window.innerHeight);
    camera.aspect=width/viewH;
    camera.fov=width/viewH<.49?59:54;
    camera.updateProjectionMatrix();
    dpr=min(window.devicePixelRatio||1,2,Math.sqrt(1760000/(width*viewH)));
    render.setPixelRatio(dpr);
    render.setSize(width,viewH,false);
  }
  function update(dt) {
    if(mode==='waiting'||mode==='done')return;
    // Slow WebGL frames still need every collision test, but only one scene upload.
    const steps=max(1,ceil(dt/.05)), step=dt/steps;
    for(let i=0;i<steps;i++){
      const visible=i===steps-1;
      if(mode==='play'){
        time+=step;
        motion(step);
        if(visible) {
          drawTown();
          pose(time,step);
          snowing(time,px,pz,cameraScale);
          hud();
        }
        if(time>=60-1e-8)conclude();
      }
      if(mode==='party')finale(step,visible);
      drawFX(step,visible);
    }
    render.render(scene,camera);
    if(mode==='party'&&finalTime>=4.262) {
      mode='done';
      finish({won:count>0,title:phase>=9?'Завод съеден!':count?'Пир удался!':'Майонез уцелел!',
        stats:[['Съедено',kgText(mass)],['Порций',String(count)],['Звание',titles[rank]]]});
    }
  }
  return {start, update, resize};
};
