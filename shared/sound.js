window.winterSound=function winterSound(icon){
  const $=n=>document.getElementById(n),music=$('music'),opening=$('opening'),level=$('volume'),mute=$('mute'),button=$('sound'),menu=$('mixer');
  const pref='gift2027:'+GIFT.id;
  let volume=64,saved=64,ctx,out,musicMix,noise,paused=false,active=false;
  try{const item=localStorage.getItem(pref);if(item!==null&&isFinite(+item))volume=Math.max(0,Math.min(100,+item))}catch{}
  function sync(){
    if(volume>0)saved=volume;
    level.value=volume;$('percent').textContent=volume+'%';
    mute.innerHTML=button.innerHTML=icon(volume===0?'off':'sound');
    mute.setAttribute('aria-label',volume===0?'Включить звук':'Выключить звук');
    const v=volume/100;
    if(out)out.gain.setTargetAtTime(v,ctx.currentTime,.01);
    music.muted=opening.muted=!volume;
    music.volume=musicMix?1:.64*v;
    opening.volume=musicMix?1:v;
    try{localStorage.setItem(pref,String(volume))}catch{}
  }
  function init(){
    if(!ctx){
      const Engine=window.AudioContext||window.webkitAudioContext;
      if(!Engine)return;
      ctx=new Engine();out=ctx.createGain();out.connect(ctx.destination);
      // В некоторых браузерах iOS громкость элемента меняется лишь через Web Audio.
      if(location.protocol!=='file:'||music.getAttribute('src').startsWith('data:')){
        musicMix=ctx.createGain();musicMix.gain.value=.64;
        ctx.createMediaElementSource(music).connect(musicMix).connect(out);
        ctx.createMediaElementSource(opening).connect(out);
      }
      noise=ctx.createBuffer(1,ctx.sampleRate*.65,ctx.sampleRate);
      const x=noise.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;
      sync();
    }
    if(!paused&&ctx.state!=='running')ctx.resume().catch(()=>{});
  }
  // Непрерывно меняющиеся отклики управления, столкновений и подбора предметов.
  function glide(a,b,len,amp,wave='sine',delay=0){
    const t=ctx.currentTime+delay;
    const o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;
    o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+len);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+.006);
    g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(g).connect(out);o.start(t);o.stop(t+len+.01);
  }
  function hiss(center,to,len,amp,delay=0,Q=1.5){
    const t=ctx.currentTime+delay,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
    s.buffer=noise;f.type='bandpass';f.Q.value=Q;f.frequency.setValueAtTime(center,t);f.frequency.exponentialRampToValueAtTime(to,t+len);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+len*.14);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    s.connect(f).connect(g).connect(out);s.start(t);s.stop(t+len);
  }
  const last={};
  function sfx(name,pitch=1){
    if(!ctx||!volume||paused||!out)return;
    const time=ctx.currentTime;
    if(last[name]!=null&&time-last[name]<.035)return;
    last[name]=time;const p=(.965+Math.random()*.07)*(typeof pitch==='number'&&pitch>0&&pitch<3?pitch:1);
    switch(name){
      case 'spark':case 'zap':hiss(6500,1100,.22,.4);glide(720,42,.27,.15,'sawtooth');for(let i=0;i<5;i++)hiss(4000,620,.05,.6,i*.041);break;
      case 'bad':case 'fail':glide(272,80,.48,.21,'triangle');glide(167,48,.42,.13,'square',.16);hiss(390,190,.34,.23);break;
      case 'hit':case 'boom':glide(160,29,.37,.45);hiss(1900,70,.56,.64);if(name==='hit')glide(280,77,.36,.25,'triangle',.09);break;
      case 'jump':glide(190,1000,.37,.22,'triangle');hiss(635,3300,.23,.09);break;
      case 'pop':glide(246*p,950*p,.15,.25);break;
      case 'crunch':hiss(3360,470,.13,.39);hiss(2450,160,.12,.19,.066);glide(240*p,125*p,.22,.23,'triangle');break;
      case 'bonus':case 'chime':case 'win':{
        const long=name==='win';const base=name==='bonus'?620:850;
        for(let i=0;i<(long?12:5);i++){let f=base*(1+Math.random()*.27+i*.15);glide(f,f*1.12,long?.54:.39,.091,'sine',i*(long?.063:.03))}
        if(long){hiss(390,2200,.6,.24);glide(192,745,.63,.24,'triangle')}break;
      }
      case 'good':glide(530*p,960*p,.21,.17);glide(1140*p,1260*p,.25,.085,'sine',.043);break;
      case 'tick':glide(940,380,.076,.122,'square');break;
      case 'freeze':hiss(800,7300,.55,.3);glide(2600,800,.44,.075);break;
      case 'laugh':for(let i=0;i<3;i++){glide(382-33*i,140,.19,.24,'triangle',i*.123);hiss(864,460,.12,.15,i*.123)}break;
      case 'dash':case 'whoosh':hiss(230,3250,.42,.4);hiss(2700,170,.38,.28,.14);break;
      default:glide(500*p,225*p,.095,.15,'triangle');
    }
  }
  const play=el=>el.play().catch(()=>{});
  button.onclick=()=>{
    init();menu.hidden=!menu.hidden;button.setAttribute('aria-expanded',String(!menu.hidden));sfx('tap');
  };
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#soundMenu')){menu.hidden=true;button.setAttribute('aria-expanded','false')}},true);
  level.oninput=()=>{init();volume=+level.value;sync()};level.onchange=()=>sfx('tap');
  mute.onclick=()=>{init();volume=volume?0:saved;sync();sfx('pop')};
  sync();
  return {sfx,open(){
    init();active=true;play(opening);play(music);sfx('whoosh');
  },start(){init();if(active&&music.paused)play(music)},pause(on){
    paused=on;
    if(on){music.pause();opening.pause();ctx?.suspend().catch(()=>{})}
    else if(active){init();play(music)}
  }};
};
