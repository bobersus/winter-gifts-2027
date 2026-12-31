/* Объёмная коробка. При запуске игры освобождаем геометрию, текстуры и контекст. */
window.createGiftBox=function createGiftBox(host,T){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,60);
  const surface=document.createElement('canvas'), gl=surface.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
  if(!gl){
    // Резервный CSS-куб для 2D-игры в браузерах без WebGL.
    host.innerHTML='<div class="paperBox"><div><i></i><i></i><i></i><b>🎀</b></div></div>';
    return {resize(){},draw(t,open){host.firstChild.classList.toggle('popUp',open>.5)},dispose(){host.replaceChildren()}};
  }
  host.dataset.webgl="2";
  const renderer=new T.WebGLRenderer({canvas:surface,context:gl,alpha:true,antialias:true});
  host.append(surface);
  const v=(x,y,z)=>new T.Vector3(x,y,z),pi=Math.PI;
  camera.position.set(0,3.72,11.55);camera.lookAt(0,0,0);
  const add=(parent,o,x=0,y=0,z=0)=>{parent.add(o);o.position.set(x,y,z);return o};
  const group=(parent,...pos)=>add(parent,new T.Group(),...pos);
  const whole=group(scene),body=group(whole),lid=group(whole,0,.49,0);
  const mesh=(parent,geometry,mat,...pos)=>add(parent,new T.Mesh(geometry,mat),...pos);
  const cube=(p,m,w,h,d,x,y,z,r=.035)=>mesh(p,new T.RoundedBoxGeometry(w,h,d,2,Math.min(w/2,h/2,d/2,r)),m,x,y,z);
  const texture=(size,fn)=>{
    const sheet=document.createElement('canvas');sheet.width=sheet.height=size;fn(sheet.getContext('2d'),size);
    const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex;
  };
  const paper=texture(768,(c,s)=>{
    const gradient=c.createLinearGradient(0,0,s*.15,s);
    gradient.addColorStop(0,'#c27924');gradient.addColorStop(.21,'#ffd472');gradient.addColorStop(.8,'#ffb742');gradient.addColorStop(1,'#e18320');c.fillStyle=gradient;c.fillRect(0,0,s,s);
    function flake(x,y,size){
      c.save();c.translate(x,y);c.rotate(.32);c.scale(size,size);
      c.lineCap='round';c.lineJoin='round';c.strokeStyle='#fff2af';c.lineWidth=5;c.beginPath();
      for(let j=0;j<6;j++){
        c.rotate(pi/3);c.moveTo(0,0);c.lineTo(0,-55);c.moveTo(-14,-41);c.lineTo(0,-29);c.lineTo(14,-41);c.moveTo(-8,-22);c.lineTo(0,-16);c.lineTo(8,-22);
      }c.stroke();c.restore();
    }
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      const x=77+154*i,y=75+154*j;
      if((i+j)%2===0)flake(x,y,.94);else{
        c.fillStyle='#ffec98';c.beginPath();
        for(let l=0;l<8;l++){let r=l%2?7:29;c.lineTo(x+r*Math.sin(pi*l/4),y+r*Math.cos(pi*l/4))}c.fill();
      }
      c.beginPath();c.arc(x+73,y+71,6,0,pi*2);c.fillStyle='#fff5ca';c.fill();
    }
    c.strokeStyle='#fff1b1';c.lineWidth=5;c.strokeRect(15,15,s-30,s-30);
  });
  const mat=(color,metalness=.1,roughness=.4,other={})=>new T.MeshStandardMaterial({color,metalness,roughness,...other});
  const print=mat(0xfff9ea,.085,.48,{map:paper}),gold=mat(0xffc552,.36,.25),cream=mat(0xffe9a1,.25,.29),red=mat(0xe50931,.12,.27,{side:T.DoubleSide}),deep=mat(0x860f29),edge=mat(0xff7770,.13,.32),inner=mat(0xffeac3);
  const frontLight=add(scene,new T.DirectionalLight(0xfff5df,2.1),-4,7,5);
  add(scene,new T.HemisphereLight(0xfffbf5,0xffd5ec,1.31));
  add(scene,new T.DirectionalLight(0xffcf98,2.7),2,3,-4);
  add(scene,new T.DirectionalLight(0x99ccff,.68),5,0,2);
  const shine=add(whole,new T.PointLight(0xffef99,0,5),0,.64,.25);
  // Коробка полая, кромка остаётся после вылета крышки.
  cube(body,gold,2.38,.13,2.08,0,-1.13,0,.05);
  for(let i=0;i<4;i++){
    const side=group(body);side.rotation.y=i*pi/2;
    const w=i%2?2.08:2.4,z=i%2?1.158:1;
    cube(side,print,w,1.58,.088,0,-.39,z,.044);
    cube(side,cream,w,.044,.105,0,.354,z,.018);
    cube(side,red,.406,1.59,.05,0,-.39,z+.05,.024);
    for(let k of [-1,1])cube(side,edge,.015,1.57,.013,k*.17,-.39,z+.075,.006);
    cube(side,deep,w,.082,.022,0,.26,z+.045,.007);
  }
  cube(lid,gold,2.57,.412,2.27,0,0,0,.087);
  cube(lid,cream,2.59,.042,2.29,0,-.122,0,.019);
  cube(lid,cream,2.54,.035,2.24,0,.155,0,.012);
  cube(lid,red,.487,.452,2.313,0,.002,0,.044);
  cube(lid,red,2.61,.457,.477,0,0,0,.042);
  for(let k of [-1,1]){
    cube(lid,edge,.014,.446,2.323,k*.206,.003,0,.006);
    cube(lid,edge,2.62,.451,.014,0,.003,k*.19,.006);
  }
  const glow=mesh(body,new T.PlaneGeometry(2.2,1.92),new T.MeshBasicMaterial({color:0xfffbb2,side:T.DoubleSide}),0,.28,0);
  glow.rotation.x=-pi/2;
  // Параметрические ленты с поперечным изгибом и светлыми кромками.
  function ribbon(points,width,tail=false){
    const curve=new T.CatmullRomCurve3(points),N=48,W=12,verts=[],index=[],uv=[],edgeA=[],edgeB=[];
    for(let i=0;i<=N;i++){
      const t=i/N,mid=curve.getPoint(t),tangent=curve.getTangent(t);
      let axis=v(0,0,1);
      if(tail)axis=v(1,.23*Math.cos(t*pi),.18);
      const side=points[0].x>0?1:-1;
      const roll=tail?.22*Math.sin(t*5):side*(.32+.41*Math.cos(t*5.7));
      axis.addScaledVector(tangent,-axis.dot(tangent)).normalize().applyAxisAngle(tangent,roll);
      const normal=new T.Vector3().crossVectors(tangent,axis).normalize();
      for(let j=0;j<=W;j++){
        let f=j/W*2-1;
        const p=mid.clone().addScaledVector(axis,width*f*(.63+.37*Math.sin(pi*(tail?t*.66:t)))).addScaledVector(normal,(.03-.052*f*f)*Math.sin(t*pi));
        if(tail&&t>.91)p.addScaledVector(tangent,(Math.abs(f)-.5)*.11*(t-.91)/.09);
        if(!j)edgeA.push(p);if(j===W)edgeB.push(p);
        verts.push(...p.toArray());uv.push(j/W,t);
        if(i<N&&j<W){const a=i*(W+1)+j,b=a+W+1;index.push(a,b,b+1,a,b+1,a+1)}
      }
    }
    const geo=new T.BufferGeometry();geo.setIndex(index);geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();mesh(lid,geo,red);
    for(let line of [edgeA,edgeB])mesh(lid,new T.TubeGeometry(new T.CatmullRomCurve3(line),36,.009,5),edge);
  }
  for(const k of [-1,1]){
    ribbon([v(.06*k,.32,0),v(.39*k,.692,-.02),v(.81*k,.81,-.02),v(1.055*k,.626,.04),v(.97*k,.368,.095),v(.59*k,.29,.118),v(.092*k,.32,.045)],.265);
    ribbon([v(.02*k,.29,0),v(.31*k,.33,.32),v(.57*k,.266,.77),v(.72*k,.238,1.07),v(.78*k,.124,1.18),v(.84*k,-.236,.98+(.28*k)*k)],.18,true);
  }
  cube(lid,red,.49,.468,.535,0,.422,.04,.162);
  // Подвеска с золотой звездой.
  const path=new T.CatmullRomCurve3([v(-.35,.265,.65),v(-.4,.221,1.08),v(-.42,.12,1.201),v(-.51,-.42,1.22)]);
  mesh(lid,new T.TubeGeometry(path,27,.014,6),cream);
  const star=group(lid,-.51,-.4,1.25);
  const shape=new T.Shape();
  for(let j=0;j<10;j++){let r=j%2?.1:.208;shape.lineTo(Math.sin(j*pi/5)*r,Math.cos(j*pi/5)*r)}
  shape.closePath();
  const badge=mesh(star,new T.ExtrudeGeometry(shape,{depth:.045,bevelSize:.02,bevelThickness:.018,bevelSegments:3}),gold,0,-.142,.02);
  badge.rotation.z=.2;
  mesh(star,new T.TorusGeometry(.046,.014,6,14),cream,0,.053,.025);
  const shadowTex=texture(128,c=>{const g=c.createRadialGradient(64,64,3,64,64,64);g.addColorStop(0,'#0e2656ce');g.addColorStop(.5,'#0d347686');g.addColorStop(1,'#1c497000');c.fillStyle=g;c.fillRect(0,0,128,128)});
  const shadow=mesh(scene,new T.PlaneGeometry(4.5,3.31),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}),0,-1.45,0);
  shadow.rotation.x=-pi/2;
  let compact=false;
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;compact=w<h;
    if(!w||!h)return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2,1900/Math.max(w,h)));
    renderer.setSize(w,h);camera.aspect=w/h;
    camera.fov=2*Math.atan(Math.max(7.56,4.52/camera.aspect)/(2*camera.position.length()))*180/pi;
    camera.updateProjectionMatrix();camera.projectionMatrix.elements[9]=compact?.091:.056;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  const clamp=n=>Math.min(1,Math.max(0,n));
  function draw(t,opened){
    let u=clamp((opened-.54)*1.8),shake=opened>0&&opened<.6?Math.sin(opened*54)*(.46+opened):0;
    const float=.075*Math.sin(t*2.7);
    whole.rotation.y=-.412+.128*Math.sin(t*1.14)+shake*.12;
    whole.rotation.z=.025*Math.sin(t*1.6)+shake*.085;
    whole.position.y=float+.04-.12*shake-.17*u;
    whole.scale.set(1+.02*shake,1+.05*shake,1+.02*shake);
    star.rotation.z=.15*Math.sin(t*2.57)+shake*.54;
    shadow.material.opacity=.86-float*1.95;
    lid.position.y=.49+u*5.8;lid.position.x=u*u*2.6;lid.rotation.z=-u*1.4;lid.rotation.x=-u*.72;
    body.position.y=-Math.pow(clamp((opened-.81)*2.1),2)*6;
    shine.intensity=u>0?7*Math.sin(pi*u):0;
    renderer.render(scene,camera);
  }
  function dispose(souvenir){
    if(souvenir)souvenir(renderer);
    scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}});
    renderer.dispose();renderer.forceContextLoss();host.replaceChildren();
  }
  resize();return {draw,resize,dispose};
};
