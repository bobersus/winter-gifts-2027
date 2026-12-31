(function(){
'use strict';
const $=id=>document.getElementById(id),root=$('game'),present=$('present'),cover=$('cover'),results=$('results');
const data=GIFT,doc=document.documentElement;
doc.style.setProperty('--theme',data.color);
doc.style.setProperty('--ink',data.ink);
doc.style.setProperty('--accent',data.accent);
const shapes={
  speed:'<path d="M3.3 18a10 10 0 1 1 17.4 0zM12 14l5-6M5 11l1.5.6M11 5v2M19 11l-1.6.7"/><circle cx="12" cy="14" r="1.5" fill="currentColor"/>',
  hand:'<path d="M7.8 13V4a2 2 0 1 1 4 0v7-2a1.8 1.8 0 0 1 3.6 0v2-1a1.7 1.7 0 0 1 3.4 0v2a1.6 1.6 0 0 1 3.2 0v3a7 7 0 0 1-7 7h-1c-3.1 0-5.3-1.6-7.3-4L3 13.5c-1.6-2 1-4 2.5-2.7Z"/><path d="m3 4 1.2 1M9.8 0v.5M16 3l1-1"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',
  off:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="m16 9 6 6m-6 0 6-6"/>',
  pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  x:'<path d="m6 6 12 12M6 18 18 6"/>',
  play:'<path d="M6 4v16l14-8z" fill="currentColor"/>',
  replay:'<path d="M4 10a8.6 8.6 0 1 1 1.4 7.7M3.5 4v6h6"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  heart:'<path d="M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5Z" fill="currentColor"/>',
  sun:'<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1"/>',
  crown:'<path d="m2 6 5 5 5-8 5 8 5-5-2 11H4Z" fill="currentColor"/><path d="M5 21h14"/>',
  bolt:'<path d="M12 2h7l-6 8h6L7 22l3-9H5Z" fill="currentColor"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[name]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=icon(n.dataset.icon));
const audio=winterSound(icon),sfx=audio.sfx,box=createGiftBox($('gift3d'),THREE);
const flakes=$('flakes'),c=flakes.getContext('2d'),rand=Math.random;
let W,H,scale,game,face,result,phase='box',clock=0,elapsed=0,last=0,shown=false,burst=false,busy=false;
let white=[],foil=[];
const ready=Promise.all([window.faceReady,document.fonts.ready]).then(([pic])=>{
  face=pic;
  for(let id of ['starPortrait','endPortrait']){
    const n=document.createElement('canvas');n.width=pic.width;n.height=pic.height;n.getContext('2d').drawImage(pic,0,0);$(id).append(n);
  }
  return pic;
});
function resize(){
  W=present.hidden?document.body.clientWidth:present.clientWidth;H=document.body.clientHeight;scale=Math.min(devicePixelRatio||1,2);
  if(!W||!H)return;
  flakes.width=Math.round(W*scale);flakes.height=Math.round(H*scale);
  c.setTransform(scale,0,0,scale,0,0);
  white=Array.from({length:Math.min(190,Math.round(W*H/3900)+39)},()=>({x:rand()*W,y:rand()*H,r:rand()**2*2.7+.55,phase:rand()*6.28}));
  if(phase==='box'||phase==='opening')box.resize();
  if(!root.hidden&&game)game.resize();
}
const colours=['#ff5270','#ffc63c','#fffaaf','#41f6eb','#709bff','#ff7be4','#edfffc'];
function spray(x,y){
  foil=Array.from({length:Math.min(200,Math.ceil(W*.5))},()=>({x,y,vx:(rand()-.5)*Math.min(W*2,1150),vy:-H*(.36+rand()*.77),s:3+rand()*5,a:rand()*6,w:12*rand()+3,color:colours[Math.floor(rand()*colours.length)]}));
}
function gleam(x,y,r){
 c.save();c.translate(x,y);c.fillStyle='#fffdcd';c.shadowColor='#ffc82b';c.shadowBlur=10;c.beginPath();c.moveTo(0,-r);
 c.quadraticCurveTo(.1*r,-.1*r,.73*r,0);c.quadraticCurveTo(.1*r,.1*r,0,r);
 c.quadraticCurveTo(-.1*r,.1*r,-.73*r,0);c.quadraticCurveTo(-.1*r,-.1*r,0,-r);c.fill();c.restore();
}
function weather(dt){
  c.clearRect(0,0,W,H);
  if(phase!=='result'){
    const opacity=phase==='intro'?.45:1;
    for(let d of white){
      d.x+=(Math.cos(d.phase+clock*.65)*11+4)*dt; d.y+=(14+d.r*13)*dt;
      if(d.y>H+5){d.y=-4;d.x=rand()*W}
      c.fillStyle='rgba(255,255,255,'+((.48+.23*Math.sin(clock+d.phase))*(d.r>2.7?.65:1)*opacity)+')';
      c.beginPath();c.arc(d.x,d.y,d.r,0,Math.PI*2);c.fill();
    }
    if(phase==='box'||phase==='opening'){
      let s=Math.min(H/7.56,W/4.52);
      for(let i=0;i<14;i++){
        const a=i/14*6.28,r=1.97+.16*Math.sin(i+clock);
        const t=Math.sin(clock*2.5+13*i)**6;
        if(t>.02)gleam(W*.5+Math.cos(a)*r*s,H*.54+Math.sin(a)*1.5*s,s*(.06+.106*t));
      }
    }
  }
  for(const d of foil){
    d.a+=d.w*dt;d.vy+=H*1.35*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;
    d.vx*=Math.exp(-dt*.75);
    if(d.y>H)continue;
    c.save();c.translate(d.x,d.y);c.rotate(d.a*.56);c.fillStyle=d.color;c.fillRect(-d.s/2,-d.s/2,d.s*.86,d.s*1.95*Math.sin(d.a));c.restore();
  }
  foil=foil.filter(d=>d.y<H+20);
}
function open(){
  if(phase!=='box')return;
  phase='opening';elapsed=0;audio.open();present.classList.add('opening');
  $('openGift').disabled=true;
}
present.addEventListener('click',open);
function introduce(){
  if(shown)return;
  shown=true;phase='intro';present.classList.add('revealed');$('invitation').hidden=false;
  cover.hidden=$('openGift').hidden=true;document.title=data.title+' • 2027';
  window.setTimeout(()=>box.dispose(data.souvenir),435);
}
function support(){
  const alert=$('support');alert.hidden=false;
  alert.innerHTML='<h2>Нужен WebGL 2</h2><p>Открой подарок в браузере с аппаратным ускорением.</p><button class="cta">Повторить</button>';
  alert.querySelector('button').onclick=()=>location.reload();
}
async function start(){
  if(busy||!['intro','result'].includes(phase))return;busy=true;
  audio.start();sfx('tap');
  await ready;
  if(data.id!=='danik'&&!$('gift3d').dataset.webgl){support();return}
  root.hidden=false;root.inert=false;
  if(!game)game=window.makeGame({root,face,THREE,sfx,finish});
  phase='game';present.hidden=results.hidden=flakes.hidden=true;$('pause').hidden=false;
  audio.closeMenu();
  game.resize();game.start();game.resize();game.update(0);
  busy=false;last=performance.now();
}
$('playGame').onclick=$('replay').onclick=start;
function finish(info){
  if(phase!=='game')return;
  phase='result';result=info;audio.closeMenu();
  root.inert=true;root.hidden=$('pause').hidden=true;
  results.hidden=flakes.hidden=false;
  $('endTitle').textContent=info.title;$('greeting').textContent=data.greeting;
  const stats=$('endStats');stats.replaceChildren();
  for(const [key,value] of info.stats){
    let div=document.createElement('div'),label=document.createElement('span'),count=document.createElement('b');
    label.textContent=key;count.textContent=value;div.append(label,count);stats.append(div);
  }
  results.scrollTop=0;foil=[];
  if(data.id==='gleb')sfx('engine',-1);
  if(info.won){sfx('win');spray(W/2,H*.48)}else sfx('fail');
  weather(0);
}
function pause(){
  if(phase!=='game')return;
  phase='pause';window.dispatchEvent(new Event('blur'));root.inert=true;
  $('pausePanel').hidden=false;$('pause').hidden=true;audio.pause(true);
}
function resume(){
  if(phase!=='pause')return;
  phase='game';last=performance.now();root.inert=false;
  $('pausePanel').hidden=true;$('pause').hidden=false;audio.pause(false);sfx('tap');
}
$('pause').onclick=pause;$('resume').onclick=resume;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pause();audio.pause(true)}
  else{last=performance.now();if(phase!=='pause')audio.pause(false)}
});
window.addEventListener('pagehide',()=>{pause();audio.pause(true)});
window.addEventListener('pageshow',()=>{if(phase!=='pause')audio.pause(false)});
const card=$('postcard'),save=$('saveCard');
let link=null;
save.onclick=async()=>{
 if(!result||save.disabled)return;
 save.disabled=true;sfx('chime');
 try{
  const png=await window.createPostcard(face,result,data);
  if(link)URL.revokeObjectURL(link);
  link=URL.createObjectURL(png);
  const a=$('downloadCard'),img=$('pngPreview'),share=$('shareCard');
  img.src=link;a.href=link;a.download=data.id+'-2027.png';
  card.hidden=false;share.hidden=true;
  if(window.File && navigator.canShare){
    const files=[new File([png],a.download,{type:'image/png'})];
    if(navigator.canShare({files})){
      share.hidden=false;share.onclick=()=>navigator.share({files,title:data.title}).catch(()=>{});
    }
  }
  if(matchMedia('(pointer:fine)').matches)a.click();
 }finally{save.disabled=false}
};
$('closeCard').onclick=()=>card.hidden=true;
window.addEventListener('keydown',e=>{
  if(e.code==='Escape'){
    if(!card.hidden){card.hidden=true;return}
    if(!$('mixer').hidden){$('sound').click();return}
    if(phase==='game')pause();else if(phase==='pause')resume();
  }
  if(phase==='pause'||phase==='result' || e.target.closest?.('#soundMenu')){
    e.stopImmediatePropagation();
  }
  if((e.code==='Space'||e.code==='Enter')&&!e.repeat&&!e.target.closest?.('button,input,a')){
    if(phase==='box'){e.preventDefault();open()}
    else if(phase==='intro'){e.preventDefault();start()}
  }
},true);
function frame(t){
  const dt=last?Math.min(.25,Math.max(0,(t-last)*.001)):0;last=t;clock+=dt;
  if(phase==='game')game.update(dt);
  else if(phase!=='pause'){
    if(phase==='box'||phase==='opening'){
      if(phase==='opening'){
        elapsed+=dt;
        if(elapsed>.565&&!burst){burst=true;spray(W/2,H*.469);sfx('pop')}
        if(elapsed>1.16&&face)introduce();
      }
      box.draw(clock,elapsed);
    }
    if(phase!=='result'||foil.length)weather(dt);
  }
  requestAnimationFrame(frame);
}
window.addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
resize();requestAnimationFrame(frame);
})();
