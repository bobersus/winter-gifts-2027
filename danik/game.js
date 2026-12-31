/* Даник: электрик от Бога. All distances on the puzzle faceplate use a 368×406 grid. */
'use strict';
window.makeGame = ({root, face, sfx, finish}) => {
  const canvas = document.createElement('canvas'), safe = document.createElement('div');
  canvas.className = 'dn-stage'; safe.className = 'dn-insets';
  canvas.setAttribute('role','application');
  root.replaceChildren(canvas,safe);
  let c = canvas.getContext('2d',{alpha:false});
  let W,H,dpr,wide,layout,backdrop;
  const TAU = Math.PI*2, sin=Math.sin, cos=Math.cos, rnd=Math.random;
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
  const dist=(x,y)=>Math.hypot(x,y);
  const ease=t=>1-(1-clamp(t))**3;
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const ink='#111434', edge='#161c49', ice='#f1fcff', cyan='#50f8ff', sun='#ffdb42', red='#ff5777';
  const colors=['#ff526e','#38e6ff','#ffd12e','#7df851'];
  const titles=['Соедини цвета','Найди выключатель','Почини цепь','Повтори огоньки','Подключи мозги'];
  const lines=['Первая извилина обнаружена!', 'Вторая пока в отпуске.', 'Кажется, проблема не в проводке.',
               'Даник, ты уверен, что ты электрик?', 'Электричество есть. Мыслей пока нет.', 'Мозг не отвечает. Повторить попытку?'];
  const puzzles=[
    ['Найди того, кто крякает','Кря! Ой, это была утка.'],
    ['Жми на то, что летит на Луну','Минус одна ракета!'],
    ['Ищи лакомство с дырками','Кто-то заказал сыр?'],
    ['Что греет пальцы на ногах?','Верните второй носок!'],
    ['Кто мурчит и любит коробки?','Мяу! Я теперь кот?'],
    ['Ищи того, кто боится оттепели','Снеговики атакуют!'],
    ['Что дарят завёрнутым в фантик?','Сладкое замыкание!'],
    ['Кто дышит жабрами?','Рыбный день!'],
    ['Ищи летающую тарелку','Меня заберут первым!']
  ];
  let run=false, t, left, iq, errors, stage, transition, shock, say, sayTime, messageQueue;
  let puzzle, pointer, particles, gags, end, lit, tick;
  const save=()=>c.save(), restore=()=>c.restore();
  function at(x,y,s=1,a=0){save();c.translate(x,y);if(a)c.rotate(a);c.scale(s,s)}
  function paint(fill,stroke,lw=1){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
  }
  function box(x,y,w,h,r,f,s,l){c.beginPath();c.roundRect(x,y,w,h,r);paint(f,s,l)}
  function circle(x,y,r,f,s,l){c.beginPath();c.arc(x,y,r,0,TAU);paint(f,s,l)}
  function oval(x,y,rx,ry,f,s,l){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);paint(f,s,l)}
  function path(points,f,s,l=1,closed=!!f){
    c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    if(closed)c.closePath();paint(f,s,l)
  }
  function line(color,w,...p){path(p,null,color,w)}
  function gradient(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
  }
  function glow(x,y,r,color,alpha=.4){
    save();c.globalAlpha*=alpha;
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');
    circle(x,y,r,g);restore()
  }
  function star(x,y,r,fill=sun,points=5,inner=.48,stroke='',lw=1){
    let p=[];for(let i=0;i<points*2;i++){let a=i*Math.PI/points,b=i%2?r*inner:r;p.push(x+sin(a)*b,y-cos(a)*b)}
    path(p,fill,stroke,lw)
  }
  function bolt(x,y,s,color=sun,stroke){
    at(x,y,s);path([-1,-14,9,-14,2,-3,10,-3,-6,15,-2,3,-10,3],color,stroke,1.8);restore()
  }
  function text(str,x,y,size,color=ice,font='Nunito',width=1000,weight=900){
    c.font=weight+' '+size+'px "'+font+'",sans-serif';c.fillStyle=color;
    c.textAlign='center';c.textBaseline='middle';c.fillText(String(str),x,y,width)
  }
  function heading(str,x,y,size,color=ice,width=340){text(str,x,y,size,color,'Unbounded',width,700)}
  function burst(x,y,n=15,color=cyan,s=1,sky=false){
    for(let i=0;i<n;i++){
      const a=i*TAU/n+rnd()*.4, v=(50+rnd()*130)*s, life=(.28+rnd()*.48)*(sky?1.5:1);
      particles.push({x,y,vx:cos(a)*v,vy:sin(a)*v-(sky?30:42)*s,life,age:0,color,s,sky})
    }
  }
  function talk(str){
    if(!messageQueue.length)messageQueue=shuffle([...lines]);
    say=str||messageQueue.pop();sayTime=3.9
  }
  function resetPointer(){pointer=null}
  function bad(x,y,line){
    if(shock>.4)return;
    shock=.79;errors++;iq-=5;talk(line);
    sfx('zap');burst(x,y,22,sun);burst(x,y,12,'#ff778b');
    resetPointer()
  }
  function complete(){
    if(transition||end)return;
    iq+=10; transition=.74; sfx('good'); burst(184,250,42,cyan,1.45);
    burst(184,250,26,sun,1.3);resetPointer();
    if(stage!==1)talk()
  }
  const rotate=m=>((m<<1)&15)|(m>>3);
  const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
  function lightTiles(){
    const a=puzzle.tiles, visited=new Set(), stack=(a[3]&8)?[3]:[];
    while(stack.length){
      const k=stack.pop();if(visited.has(k))continue;
      visited.add(k);dirs.forEach(([dx,dy],i)=>{
        if(!(a[k]&(1<<i)))return;
        const x=k%3+dx, y=Math.floor(k/3)+dy,j=x+3*y;
        if(x>=0&&x<3&&y>=0&&y<3&&(a[j]&(1<<((i+2)%4))))stack.push(j)
      })
    }
    puzzle.live=visited;
    return visited.has(5)&&!!(a[5]&2)
  }
  function nextStage(n){
    resetPointer();stage=n;transition=0;gags=[];
    switch(stage){
      case 0:
        puzzle={sides:[[0,1,2,3],shuffle([1,0,3,2])],done:[],sel:null};
        if(puzzle.sides[1].some((v,i)=>v===i))puzzle.sides[1]=rnd()<.5?[2,3,1,0]:[3,2,0,1];
        break;
      case 1:
        puzzle={items:shuffle([...puzzles.keys()]),goal:Math.floor(rnd()*9),hit:-1,stamp:-1};break;
      case 2:{
        // Four compass bits per cell (N E S W). The two layouts have the same route, mirrored.
        const tiles=rnd()<.5?[6,12,5,9,5,6,3,3,9]:[6,6,12,12,5,3,3,9,10];
        for(let i of [3,5,...shuffle([0,1,2,4,6,7,8]).slice(0,4)])
          for(let j=rnd()<.8?3:2;j;j--)tiles[i]=rotate(tiles[i]);
        puzzle={tiles,angle:tiles.map(()=>0)};
        if(lightTiles()){tiles[3]=3;lightTiles()}
        break
      }
      case 3:puzzle={seq:shuffle([0,1,2,3]),placed:0,show:0,active:-1,flash:0};break;
      case 4:puzzle={path:[],blocked:rnd()<.5?[6,8,3,11]:[6,8,1,13]};break
    }
    canvas.setAttribute('aria-label',titles[n]+'. '+prompt())
  }
  function prompt(){
    switch(stage){
      case 0:return 'Выбирай пары одинаковых кристаллов';
      case 1:return puzzles[puzzle.goal][0];
      case 2:return 'Поворачивай плитки от искры до лампы';
      case 3:return puzzle.show>=0?'Запомни порядок вспышек':'Нажми на лампы в том же порядке';
      case 4:return 'Соедини извилины по точкам, обходя ×'
    }
  }
  function start(){
    resize();run=true;t=0;left=60;iq=30;errors=0;shock=0;end=null;lit=false;tick=60;
    messageQueue=[];particles=[];talk('В городе темно… Где тут включается ёлка?');nextStage(0);draw()
  }
  function ending(won){
    end={won,time:0,fire:0};transition=0;lit=won;resetPointer();
    if(won){sfx('win');talk('Я сделал это!')}
    else{shock=1.1;sfx('fail');talk('Уже полночь?!')}
  }
  function update(dt){
    if(!run)return;
    t+=dt;shock=Math.max(0,shock-dt);
    particles=particles.filter(p=>{
      p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*(p.sky?100:230)*p.s;
      return p.age<p.life
    });
    gags=gags.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*315;return p.life>0});
    if(end){
      end.time+=dt;
      if(end.won&&lit){
        if(end.time>end.fire){
          end.fire+=.22;sfx('boom');burst(W*(.1+.8*rnd()),H*(.07+.4*rnd()),58,colors[Math.floor(rnd()*4)],Math.min(1.7,W/340),true)
        }
        if(end.time>=1.55){lit=false;sfx('zap');talk('…А кто выключил?');shock=.28}
      }
      if(end.time>=(end.won?3.05:1.75)){
        run=false;
        const rank=!end.won?(stage>=3?'Ученик Деда Мороза':'Стажёр тьмы'):
          errors===0?'Бог электричества':errors<=2?'Мастер искр':errors<=5?'Гроза гирлянд':'Чемпион замыканий';
        finish({won:end.won,title:end.won?'Ёлка зажглась!':'Время вышло!',
          stats:[['Итоговый IQ',iq],['Ошибки',errors],['Извилины',Math.max(0,2-Math.floor(errors/3))],['Квалификация',rank]]});
        return
      }
    }else{
      if(!(transition&&stage===4))left=Math.max(0,left-dt);
      if(!left)ending(false);
      else {
        if(Math.ceil(left)!==tick){tick=Math.ceil(left);if(tick<=10)sfx('tick')}
        if(transition){
          transition=Math.max(0,transition-dt);
          if(!transition){if(stage===4)ending(true);else nextStage(stage+1)}
        }else if(stage===3){
          if(puzzle.show>=0){
            puzzle.show+=dt;
            const i=Math.floor((puzzle.show-.38)/.69);
            if(i>=4){puzzle.show=-1;puzzle.active=-1}
            else if(i>=0&&puzzle.active!==i){
              puzzle.active=i;puzzle.flash=.46;sfx(['pop','chime','tap','jump'][puzzle.seq[i]])
            }
          }
        }
        if(stage===2)puzzle.angle=puzzle.angle.map(n=>Math.max(0,n-11*dt));
        if(stage===3)puzzle.flash=Math.max(0,puzzle.flash-dt);
        if((sayTime-=dt)<=0)talk()
      }
    }
    draw()
  }
  function boardPoint(e){
    const r=canvas.getBoundingClientRect(), l=layout;
    return {x:((e.clientX-r.left)*W/r.width-l.x)/l.s,y:((e.clientY-r.top)*H/r.height-l.y)/l.s}
  }
  const jewel=(side,i)=>[side?301:67,136+i*68];
  const pad=i=>[78+(i%3)*106,144+Math.floor(i/3)*91];
  const tile=i=>[105+i%3*79,243+(Math.floor(i/3)-1)*79];
  const bulb=i=>[104+i%2*160,154+Math.floor(i/2)*113];
  const neuron=i=>[62+i%5*61,156+Math.floor(i/5)*50];
  function nearby(x,y,coords,n,w,h){
    for(let i=0;i<n;i++){
      const [a,b]=coords(i);if(h?Math.abs(x-a)<w&&Math.abs(y-b)<h:dist(x-a,y-b)<w)return i
    }
    return -1
  }
  function selectGem(x,y,dropping=false){
    const side=Number(x>184), i=nearby(x,y,j=>jewel(side,j),4,35);
    if(i===-1)return;
    const id=puzzle.sides[side][i], sel=puzzle.sel;
    if(puzzle.done.includes(id))return;
    if(!sel||sel.side===side){if(!dropping){puzzle.sel={id,side,i};sfx('pop')}return}
    puzzle.sel=null;
    if(sel.id!==id){bad(x,y);return}
    puzzle.done.push(id);burst(x,y,12,colors[id]);sfx('chime');
    if(puzzle.done.length===4)complete()
  }
  function trace(x,y,drag){
    let k=nearby(x,y,neuron,15,24);if(k<0)return;
    const a=puzzle.path, prev=a[a.length-1];
    if(k===prev)return;
    if(!a.length){
      if(k!==5&&k!==9){if(!drag)sfx('tap');return}
      a.push(k);sfx('spark');return
    }
    if(a.includes(k)){a.splice(a.indexOf(k)+1);sfx('tap');return}
    if(k%5!==prev%5&&Math.floor(k/5)!==Math.floor(prev/5))return;
    const step=Math.sign(k-prev)*(k%5===prev%5?5:1);
    for(let j=prev+step;;j+=step){
      if(puzzle.blocked.includes(j)){
        if(drag&&dist(x-neuron(j)[0],y-neuron(j)[1])>17)return;
        bad(...neuron(j));return
      }
      a.push(j);burst(...neuron(j),6,cyan,.38);
      if(j===5||j===9){complete();return}
      if(j===k)break
    }
    sfx('spark')
  }
  function press(x,y){
    let i;
    switch(stage){
      case 0:selectGem(x,y);break;
      case 1:{
        i=nearby(x,y,pad,9,47,41);if(i<0)return;
        const item=puzzle.items[i];puzzle.hit=i;puzzle.stamp=t;
        if(item===puzzle.goal){complete();return}
        for(let k=0;k<11;k++)gags.push({x,y,vx:rnd()*330-165,vy:-180-rnd()*200,life:1.6,item});
        bad(x,y,puzzles[item][1]);break
      }
      case 2:
        i=nearby(x,y,tile,9,39.5,39.5);if(i<0)return;
        puzzle.tiles[i]=rotate(puzzle.tiles[i]);puzzle.angle[i]=Math.PI/2;sfx('tap');
        if(lightTiles())complete();else if(puzzle.live.has(i))burst(...tile(i),8,cyan,.62);
        break;
      case 3:
        if(puzzle.show>=0)return;
        if(y>335&&y<394&&x>76&&x<292){
          puzzle.placed=0;puzzle.show=0;puzzle.active=-1;puzzle.flash=0;sfx('tap');return
        }
        i=nearby(x,y,bulb,4,73,53);if(i<0)return;
        if(puzzle.seq[puzzle.placed]!==i){
          bad(x,y);puzzle.placed=0;puzzle.active=-1;puzzle.show=0;puzzle.flash=0;return
        }
        sfx(['pop','chime','tap','jump'][i]);burst(x,y,10,colors[i],.8);
        puzzle.active=puzzle.placed++;puzzle.flash=.35;
        if(puzzle.placed===4)complete();
        break;
      case 4:trace(x,y,false);break
    }
  }
  const playable=()=>run&&!end&&!transition&&shock<.48;
  canvas.addEventListener('pointerdown',e=>{
    if(!playable()||pointer||e.button>0)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    const {x,y}=boardPoint(e);pointer={id:e.pointerId,x,y};press(x,y)
  });
  canvas.addEventListener('pointermove',e=>{
    const {x,y}=boardPoint(e);
    canvas.style.cursor=playable()&&x>10&&x<358&&y>96&&y<390?'pointer':'default';
    if(!playable()||pointer?.id!==e.pointerId)return;
    if(stage===4){
      const a=pointer.x,b=pointer.y,n=Math.ceil(dist(a-x,b-y)/9);
      for(let i=1;i<=n&&pointer&&playable();i++)trace(a+(x-a)*i/n,b+(y-b)*i/n,true)
    }
    if(pointer){pointer.x=x;pointer.y=y}
  });
  canvas.addEventListener('pointerup',e=>{
    if(pointer?.id!==e.pointerId)return;
    const {x,y}=boardPoint(e);
    if(playable()&&stage===0)selectGem(x,y,true);
    resetPointer()
  });
  canvas.addEventListener('lostpointercapture',e=>{if(pointer?.id===e.pointerId)resetPointer()});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());

  /* Scenery is cached at the current pixel density. The town lights and the tree animate separately. */
  function resize(){
    W=Math.max(1,canvas.clientWidth||innerWidth);H=Math.max(1,canvas.clientHeight||innerHeight);
    dpr=Math.min(devicePixelRatio||1,2.4,Math.sqrt(4e6/(W*H)));
    canvas.width=W*dpr;canvas.height=H*dpr;
    const css=getComputedStyle(safe), top=parseFloat(css.paddingTop)||0,bottom=parseFloat(css.paddingBottom)||0;
    const available=Math.max(175,H-top-bottom),hudS=Math.max(.56,Math.min(1.22,(W-124)/220,available/505));
    const head=top+Math.min(82,Math.max(51,64*hudS)), rest=available-(head-top);
    wide=W/available>1.08;
    const s=wide?Math.min((W-18)/727,rest/430,1.65):Math.min((W-14)/368,rest/611,1.62);
    const y=wide?head+(rest-412*s)/2:head+rest-421*s-Math.max(0,rest-705*s)*.38;
    const hS=wide?1.13*s:Math.min(1.16*s,(y-head)/207);
    layout={s,x:W/2-(wide?20:184)*s,y,head,top,hudS,hS,
      hx:W/2-(wide?184:92)*s,hy:wide?y+89*s:y-206*hS,
      sx:W/2+(wide?-187:87)*s,sy:wide?y+41*s:y-127*hS,
      treeX:wide?W/2-307*s:W/2+68*s,treeBase:wide?y+364*s:y+13*s};
    resetPointer();scenery();if(run)draw()
  }
  function scenery(){
    const main=c;backdrop=document.createElement('canvas');
    backdrop.width=canvas.width;backdrop.height=canvas.height;
    c=backdrop.getContext('2d',{alpha:false});c.scale(dpr,dpr);c.lineJoin='round';c.lineCap='round';
    let seed=127;
    const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
    const l=layout,s=l.s, ground=l.treeBase, houseScale=Math.max(.5,s), mx=W*.79,my=Math.min(H*.19,ground*.42);
    box(0,0,W,H,0,gradient(0,ground,'#0b1045','#34348a','#6e6dbf','#339dd5'));
    glow(W*.32,ground*.49,ground*.67,'#278cf5',.7);
    for(let i=0;i<130;i++){
      const x=rand()*W,y=rand()*ground*.9;
      if(i%11===1)star(x,y,(2+rand()*4)*houseScale,'#a8e9ff',4,.22);
      else circle(x,y,.4+rand()*1.1,'#e1faffaa')
    }
    const mr=34*houseScale;
    glow(mx,my,mr*3,'#b3fbff',.46);circle(mx,my,mr,'#e1faff');
    for(let i=0;i<10;i++){
      const a=i/10*TAU,r=rand()*.85*mr;circle(mx+cos(a)*r,my+sin(a)*r,mr*(.04+rand()*.09),'#b2dcff80')
    }
    for(let x=-90*s;x<W;x+=42*s){
      let h=(100+rand()*100)*s;
      box(x,ground-h,48*s,h,2,'#424298');box(x,ground-h,48*s,4*s,2,'#8485d9')
    }
    layout.windows=[];layout.festoon=[];
    for(let x=-50*houseScale;x<W;){
      const size=houseScale*(.82+rand()*.37),height=82+rand()*72;
      at(x,ground,size);
      const f=['#39488f','#353a78','#4055a1','#554086','#2f396f'][Math.floor(rand()*5)];
      box(0,-height,103,height+7,2,f,'#172958',3);
      box(70,-height-36,15,34,2,'#374688','#172958',3);box(67,-height-39,21,8,4,'#c7e9ff');
      path([-4,-height,51,-height-39,107,-height],f,'#172958',4);
      line('#7299dc',14,-4,-height-1,51,-height-40,107,-height-1);
      line('#d8efff',9,-4,-height-4,51,-height-43,107,-height-4);
      for(let j=0;j<20;j++){
        const a=rand()*101;
        line('#cff2ff',3,a,-height-5-Math.min(a,101-a)*.7,a,-height+rand()*12-Math.min(a,101-a)*.7)
      }
      for(let j=0;j<9;j++){
        const px=3+j*12,py=-height+5-Math.min(px,102-px)*.68;
        circle(px,py,2.4,'#748cd1',edge,1);
        layout.festoon.push([x+px*size,ground+py*size,size])
      }
      circle(51,-height-10,9,'#122655','#718cd1',3);
      for(let i=0;i<3;i++)for(let y=-height+12;y<-24;y+=35){
        const left=10+i*31;
        box(left,y,19,23,3,'#172455','#7085bc',2);
        line('#3f5094',2,left+9,y,left+9,y+22);
        box(left-2,y+22,23,4,2,'#acccf6');
        layout.windows.push([x+left*size,ground+y*size,size])
      }
      restore();x+=106*size
    }
    box(0,ground,W,H,0,gradient(ground,Math.max(100,H-ground),'#7fb0ed','#4f7bd4','#2e4b9d'));
    for(let i=0;i<W/(36*houseScale);i++)
      oval(i*36*houseScale,ground,52*houseScale,(6+rand()*10)*houseScale,'#b0e1ff');
    for(let i=0;i<104;i++)oval(rand()*W,ground+rand()*(H-ground),rand()*16*houseScale,1.3,'#d7f0ff66');
    for(let side of [-1,1]){
      at(side===1?0:W,l.top-12);c.scale(side,1);
      const sw=Math.min(W*.54,510*s),sag=(wide?89:73)*s;
      c.beginPath();c.moveTo(-2,5);c.quadraticCurveTo(sw*.48,sag*2,sw,-8);paint(null,edge,4);
      const count=Math.floor(sw/(25*s));
      for(let j=1;j<count;j++){
        const k=(j+.2)/count,x=(k*.96+.04*k*k)*sw,y=(1-k)**2*5+4*k*(1-k)*sag-8*k*k;
        at(x,y,s,.55-k);box(-3,-1,6,9,2,edge);oval(0,10,4,6,colors[j%4]+'ba',edge,1);
        oval(-1,8,1.6,2.6,'#ffffffaa');restore()
        layout.festoon.push([side===1?x-10*s*sin(.55-k):W-x+10*s*sin(.55-k),l.top-12+y+10*s*cos(.55-k),s*1.35])
      }
      restore()
    }
    c=main
  }
  function tree(x,y,s,on){
    at(x,y,s);
    oval(0,0,83,10,'#202d7260');box(-12,-54,24,53,4,'#5c315a',edge,3);
    for(let i=0;i<4;i++){
      const b=-21-i*41,w=83-i*14;
      path([-w,b,0,b-86,w,b,w*.55,b-5,w*.38,b+4,w*.12,b-3,0,b+4,-w*.44,b-4,-w*.72,b+3],
        gradient(b-80,80,'#3ac9b8','#0b678b','#173d65'),edge,3);
      path([-w,b,0,b-86,w,b,w*.58,b-19,w*.5,b-14,0,b-48,-w*.5,b-12,-w*.71,b-14],on?'#fbfeff':'#ace4ff');
      for(let j=-2;j<=2;j++){
        const px=j*w*.33,py=b-9-j*j*3,color=colors[(j+3*i+4)%4];
        if(on)glow(px,py,22,color,.97);
        circle(px,py,4.7,on?color:'#6e82ac',edge,1);circle(px-1.6,py-2,1.4,ice)
      }
    }
    if(on)glow(0,-231,69,'#ffec96',.9);
    star(0,-231,23,on?sun:'#b2c2e4',5,.5,edge,2);star(-3,-236,8,ice,4,.27);restore()
  }
  function town(){
    c.drawImage(backdrop,0,0,W,H);
    if(lit){
      for(const [x,y,size] of layout.windows){
        box(x,y,19*size,22*size,2,'#ffcf64');
        line('#c77845',2*size,x+9*size,y,x+9*size,y+22*size);
        glow(x+9*size,y+11*size,27*size,'#ffd56c',.48)
      }
      box(0,0,W,H,0,'#ffdb6a22')
      layout.festoon.forEach(([x,y,size],i)=>{
        const color=colors[i%4],power=.8+.2*sin(t*12+i);
        glow(x,y,16*size*power,color,.92);
        circle(x,y,3.8*size*power,color);circle(x-.6*size,y-size,1.3*size,ice)
      })
    }
    const l=layout,anim=end?ease(end.time/.62):0;
    tree(l.treeX+(W*.69-l.treeX)*anim,l.treeBase+(H*.83-l.treeBase)*anim,
         l.s*(wide?1.03:.78)*(1-anim)+Math.min(W/386,H/473)*anim,lit);
    if(end?.won&&!lit)box(0,0,W,H,0,'#030526cc');
    for(let i=0;i<103;i++){
      let x=(i*67.32+sin(t*.72+i)*16+W)%W, y=(i*81.24+t*(14+i%17))%H;
      circle(x,y,.6+i%7*.25,'#efffffaf')
    }
  }
  function hat(){
    box(-60,-1,120,59,27,gradient(0,58,'#ffec6e','#ffcc1a','#ff9116'),ink,3.8);
    oval(0,30,58,33,'#ffcc1a');
    box(-13,-5,26,52,9,'#ffae14','#ac6218',2);
    box(-11,-5,22,44,7,'#ffdc2f');line('#fff288',4,-8,2,-8,28);
    for(const dir of [-1,1]){
      at(36*dir,7,1,dir*.15);box(-4,0,9,37,5,'#ef940d');box(-7,0,8,36,5,'#ffe45b');restore()
    }
    circle(0,23,17,ink,'#fff3a9',2);bolt(0,23,.9,sun);
    box(-69,40,138,15,7,'#e17b0d',ink,3.2);
    box(-67,40,134,10,5,'#ffd02c');box(-58,41,95,3,2,'#fff5b1')
  }
  function skull(){
    save();c.shadowColor='#69ffff';c.shadowBlur=14;
    box(-48,39,96,81,35,ice,ink,3);box(-27,104,54,30,9,ice,ink,3);
    for(let d of [-1,1]){
      oval(d*21,81,15,16,ink);star(d*21,80,7,cyan,4)
    }
    path([0,91,7,103,-7,103],ink);line(ink,3,-23,118,23,118);
    for(let i=-2;i<3;i++)line(ink,2,i*8,113,i*8,125);restore()
  }
  function worker(x,y,s){
    const zap=shock>.26,sk=zap&&(Math.floor(shock*15)%3!==0),victory=!!end?.won&&lit;
    const bob=sin(t*3.1)*2-(victory?Math.abs(sin(t*8))*19:0);
    at(x,y+bob,s,zap?.083*sin(t*106):.012*sin(t*2.7));
    oval(0,259,59,9,'#0b1c5360');
    for(const dir of [-1,1]){
      at(18*dir,212,1,-dir*.1);box(-14,0,28,40,9,'#225cc9',ink,3);box(-16,21,32,8,1,sun,ink,2);
      box(-16+(dir<0?-5:0),30,37,17,7,'#2c3459',ink,3);
      box(-17+(dir<0?-5:0),42,39,6,2,ink);restore()
    }
    box(-39,138,78,83,22,gradient(140,72,'#45baff','#224dd5'),ink,4);
    for(const dir of [-1,1]){
      at(dir*34,151,1,-dir*(victory?2.45:zap?1.43:.42+sin(t*3+dir)*.14));
      box(-12,-9,24,53,10,'#226ed4',ink,3);
      box(-12,18,24,11,2,sun,ink,2.5);
      box(-13,36,26,26,12,'#ffb927',ink,3);oval(-9*dir,46,6,8,'#ffcf3f',ink,2);
      if(dir===1){
        at(-2,54,1,.65);line(ink,11,-9,1,19,0,36,-15);
        line('#a5dfff',5,-9,1,19,0,36,-15);
        bolt(37,-16,.76,sun,ink);restore()
      }
      restore();
      line(ink,13,dir*22,135,dir*20,172);line('#2a54c3',8,dir*22,135,dir*20,172);circle(dir*20,171,4,sun,ink,1.8)
    }
    path([-15,172,15,172,15,188,0,194,-15,188],'#2764df',ink,2);bolt(0,181,.55,ice);
    box(-40,196,80,14,4,'#6e3f2a',ink,2.6);
    box(-13,194,26,18,4,'#feb629',ink,2.6);box(-7,198,14,9,1,'#67422f');
    at(-38,196,1,.16);line(ink,8,0,1,-7,-15);circle(-7,-15,7,'#a2dbff',ink,2);circle(-7,-15,3,ink);
    box(-14,0,29,25,5,'#b56928',ink,2.5);box(-14,0,29,8,3,'#f59635',ink,2);restore();
    at(34,199,1,-.12);
    for(let j=-1;j<2;j++){box(j*7-3,-17,6,22,3,j===0?red:sun,ink,1.7)}
    box(-13,0,26,22,5,'#b56928',ink,2.5);restore();
    at(0,77,1,.055*sin(t*2.1));c.translate(0,-77);
    if(sk){
      skull();
      line(ice,5,0,135,0,195);
      for(let j=0;j<4;j++)oval(0,152+j*10,19-j*2,6,null,ice,3)
    }else{
      const fw=clamp(128*face.width/face.height,86,124);
      save();c.shadowColor=ink;c.shadowBlur=2;c.shadowOffsetY=3;
      c.drawImage(face,-fw/2,24,fw,128);restore();
      if(shock>0){
        glow(-24,108,24,'#171423',shock);glow(24,72,29,'#171423',shock);glow(7,116,29,'#171423',shock);
        for(let i=0;i<18;i++)circle(cos(i*42)*33,88+sin(i*3)*34,1+i%3,'#29243591')
      }
      if(victory){
        at(0,114,1,.015);c.beginPath();c.moveTo(-21,-3);c.quadraticCurveTo(0,2,21,-4);
        c.bezierCurveTo(17,21,-16,21,-21,-3);paint('#4e2034',ink,1.8);
        c.clip();oval(0,16,12,8,'#ff7981');oval(0,-4,23,9,'#fff9e6');restore()
      }
    }
    hat();
    if(shock>0){
      for(let j=0;j<5;j++){
        let f=((1-shock)+j*.17)%1;
        save();c.globalAlpha=.72*(1-f);
        circle(8+sin(f*13+j)*9,-3-70*f,6+17*f,'#d8dcf3',ink,1);restore()
      }
      for(let d of [-1,1])line(sun,4,d*60,70,d*86,54,d*72,82,d*96,70)
    }
    restore();restore()
  }
  function speech(x,y,s,balloonDown){
    at(x,y,s,-.035);
    const lines=[],words=say.split(' ');let row='';
    c.font='900 16px "Nunito",sans-serif';
    for(const w of words){
      const next=row?row+' '+w:w;
      if(row&&c.measureText(next).width>162){lines.push(row);row=w}else row=next
    }
    lines.push(row);
    const h=21+19*lines.length;
    box(-94,-h/2+5,188,h,18,'#15194688');
    box(-94,-h/2,188,h,18,'#fff8df',ink,3);
    if(balloonDown)path([-16,h/2-2,-4,h/2+15,7,h/2-2],'#fff8df',ink,3,false);
    else path([-92,1,-111,16,-92,19],'#fff8df',ink,3,false);
    lines.forEach((v,i)=>text(v,0,(i-(lines.length-1)/2)*19+1,16,ink,'Nunito',168));
    restore()
  }

  /* The five fantasy puzzles */
  function dashboard(){
    box(1,9,366,397,28,'#121942',ink,4);
    box(1,0,366,398,27,gradient(0,397,'#88d9ff','#3979df','#5843bd'),ink,3.8);
    box(6,4,356,385,23,'#26428e','#c3f3ff',2.4);
    box(10,9,348,378,21,gradient(0,380,'#254799','#23286e','#191a50'),edge,2.4);
    box(15,98,338,284,17,gradient(98,283,'#0b153f','#16245b'),'#5979b9',1.8);
    for(let i=0;i<15;i++)for(let j=0;j<12;j++)
      circle(30+22*i,117+22*j,1.3,'#6d8dfe30');
    for(let x of [22,346]){
      for(let y of [22,377]){
        circle(x,y,5.5,'#5882c7',edge,1.9);line(edge,1.7,x-1.6,y+1.6,x+1.6,y-1.6)
      }
    }
    for(let i=0;i<5;i++){
      const x=88+i*20;
      box(x,22,17,10,3,i<=stage?sun:'#0e204c',ink,1.7);
      if(i<=stage)box(x+1.4,23.5,13,2.6,1.2,'#fff2a1')
    }
    heading('ЭТАП '+(stage+1)+' / 5',233,27,12,sun,90);
    heading(titles[stage],184,55,22,ice,319);
    text(prompt(),184,82,16,'#cbeaff','Nunito',317);
    for(let j=0;j<7;j++)box(144+j*12,390,8,3,1.5,edge);
    for(let d of [-1,1]){
      at(184+123*d,393,1);c.transform(1,0,-.52,1,0,0);
      for(let j=-2;j<3;j++)box(j*9,-3,5,6,0,'#1d2970');restore()
    }
    switch(stage){
      case 0:gems();break;case 1:switches();break;case 2:tracks();break;case 3:lamps();break;case 4:brain();break
    }
    for(const g of gags)icon(g.item,g.x,g.y,.7,g.life*5);
    sparks(false);
    if(transition){
      const pop=ease((.74-transition)/.17);
      at(184,232,.88+.12*pop,-.08);
      box(-110,-27,220,60,14,ink);
      box(-110,-33,220,60,14,'#53ffb0',ink,3);
      heading('+10 IQ',0,-2,31,ink);
      star(-82,-4,12,ice);star(82,-4,12,ice);
      restore()
    }
  }
  function gem(x,y,id,selected,done){
    const color=colors[id];
    at(x,y);
    circle(0,3,30,ink);circle(0,0,30,'#142250',selected?ice:done?color:'#5268ae',selected?3:2);
    glow(0,0,selected||done?44:31,color,selected?.78:.42);
    at(0,selected?-2:0,selected?1.13:1,sin(t*2+id)*.07);
    const n=[5,4,6,8][id],pts=[],offset=id===3?Math.PI/8:0;
    for(let i=0;i<n;i++){
      let a=i*TAU/n+offset;pts.push([sin(a)*21,-cos(a)*22])
    }
    path(pts.flat(),color,'#f4fcff',1.8);
    for(let i=0;i<n;i++){
      const a=pts[i],b=pts[(i+1)%n];
      path([...a,...b,1,-1],i<n/2?'#ffffff65':'#17286161')
    }
    path(pts.flat().map(n=>n*.56),color,'#ffffff8e',1);
    star(-8,-9,6,ice,4,.28);
    if(done){line(ink,5,-8,0,-1,7,10,-7);line(ice,2.6,-8,0,-1,7,10,-7)}
    restore();restore()
  }
  function wire(x,y,a,b,color){
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+(a-x)*.43,y,x+(a-x)*.57,b,a,b);
    for(const [w,f] of [[11,ink],[6,color],[2,ice]])paint(null,f,w)
  }
  function gems(){
    const a=puzzle;
    if(!a.done.length&&!a.sel){
      for(let i=0;i<4;i++){
        const y=jewel(0,i)[1];
        for(let j=0;j<9;j++)circle(120+j*16,y,1.9,'#5168ba')
      }
    }
    if(!a.done.length){circle(184,238,34,'#0f1b49','#42539e',2);bolt(184,238,1.53,'#4260b0')}
    a.done.forEach(id=>wire(...jewel(0,id),...jewel(1,a.sides[1].indexOf(id)),colors[id]));
    if(pointer&&a.sel){
      const {x,y}=pointer;wire(...jewel(a.sel.side,a.sel.i),clamp(x,22,346),clamp(y,110,370),colors[a.sel.id])
    }
    for(let side of [0,1])a.sides[side].forEach((id,i)=>gem(...jewel(side,i),id,
      a.sel?.side===side&&a.sel.i===i,a.done.includes(id)))
  }
  function icon(i,x,y,s=1,a=0){
    at(x,y,s,a);
    const yellow='#ffdc35',orange='#ff8835',pink='#ff7190',blue='#6ddcff';
    switch(i){
      case 0:
        oval(0,8,23,14,yellow,ink,2.3);circle(8,-9,13,yellow,ink,2.3);
        path([15,-7,29,-5,17,1],orange,ink,1.7);circle(10,-11,2.5,ink);
        oval(-6,8,11,6,orange);break;
      case 1:
        c.rotate(.68);path([0,-3,17,4,20,19,0,13,-20,19,-17,4],red,ink,2);
        path([0,31,-6,13,6,13],sun,ink,2);oval(0,-5,11,22,ice,ink,2);
        path([-8,-17,0,-29,8,-17],red,ink,1.7);circle(0,-5,6,blue,ink,2);break;
      case 2:
        path([-24,0,14,-20,25,-2,25,17,-24,17],yellow,ink,2.3);
        path([-23,0,25,-2,25,17,-23,17],'#ffb321',ink,2);
        for(let [a,b,r] of [[-13,6,4],[12,9,6],[8,-9,3]])circle(a,b,r,'#cb671d');break;
      case 3:
        c.rotate(.28);box(-7,-22,24,44,9,pink,ink,2.4);box(-22,5,38,19,10,pink,ink,2.4);
        box(-10,-25,30,10,4,ice,ink,2.2);line(ice,5,-5,-5,15,-5);circle(-13,15,7,ice);break;
      case 4:
        path([-22,-1,-21,-23,-7,-13,7,-13,21,-24,22,-1],orange,ink,2);
        oval(0,3,23,17,orange,ink,2);for(let d of [-1,1]){
          circle(d*9,-1,3,ink);oval(d*5,9,6,4,ice);line(ink,2,d*14,7,d*27,9)
        }
        path([-4,5,4,5,0,9],ink);break;
      case 5:
        circle(0,9,16,ice,ink,2.2);circle(0,-10,13,ice,ink,2.2);
        line(red,6,-13,0,14,0);line(red,6,8,0,13,12);
        box(-11,-28,22,11,2,ink);box(-17,-21,34,4,2,ink);
        circle(-5,-12,1.7,ink);circle(4,-12,1.7,ink);path([0,-10,15,-7,0,-5],orange);break;
      case 6:
        c.rotate(-.63);path([-28,-12,-12,0,-28,12],pink,ink,2);path([28,-12,12,0,28,12],pink,ink,2);
        circle(0,0,16,red,ink,2.3);line(ice,6,-12,-5,-3,12);line(ice,6,2,-12,11,6);break;
      case 7:
        path([-6,0,-26,-13,-26,13],orange,ink,2);
        path([-9,-7,5,-21,14,-5],blue,ink,2);
        oval(4,0,20,14,blue,ink,2.4);circle(13,-3,4,ice);circle(14,-3,2.5,ink);oval(-3,4,7,4,'#2791dc');break;
      case 8:
        oval(0,-6,15,15,cyan,ink,2.3);oval(0,-4,8,12,'#8bd849',ink,1.7);
        circle(-3,-8,1.7,ink);circle(3,-8,1.7,ink);
        oval(0,5,27,10,'#b592ff',ink,2.3);
        for(let j=-1;j<2;j++)circle(14*j,5,3,sun,ink,1.7);break
    }
    restore()
  }
  function switches(){
    puzzle.items.forEach((v,i)=>{
      const [x,y]=pad(i), hit=puzzle.hit===i&&t-puzzle.stamp<.34;
      at(x,y);box(-46,-37,92,77,16,ink,ink,2);
      box(-45,-36,90,73,15,'#293882','#617bbb',2);
      at(0,hit?4:-3);box(-44,-36,88,68,14,gradient(-37,70,...(hit?[red,'#99255d']:['#698bed','#3248a7'])),'#9ccfff',1.8);
      icon(v,0,-2,1.04,sin(t*2+i)*.065);restore();restore()
    })
  }
  function tracks(){
    const a=puzzle,win=!!transition;
    line(ink,18,40,243,326,243);line('#6373ad',10,40,243,326,243);
    line(cyan,7,39,243,72,243);
    if(win)line(cyan,7,295,243,326,243);
    glow(42,243,39,'#fed95a',.6);circle(41,243,22,'#522954',sun,2);bolt(41,243,1.08,sun);
    for(let i=0;i<9;i++){
      const [x,y]=tile(i), on=a.live.has(i);
      at(x,y);box(-38,-36,76,76,11,ink);box(-38,-38,76,74,11,gradient(-38,72,'#3b5da7','#254185'),'#7299d6',1.6);
      c.rotate(-a.angle[i]);
      const points=[];
      dirs.forEach(([dx,dy],k)=>{if((a.tiles[i]>>k)&1)points.push(dx*38,dy*38)});
      points.splice(2,0,0,0);
      line(ink,20,...points);line(on?cyan:'#8eace8',11,...points);
      if(on){line(ice,3,...points);glow(0,0,37,cyan,.36)}
      circle(0,0,11,ink);circle(0,0,7,on?'#52fff3':'#6d85be');circle(0,0,3,ice);restore()
    }
    at(327,244);circle(0,0,22,'#242a5f',win?sun:'#7c8ec0',2);
    if(win)glow(0,0,34,sun,.7);
    circle(0,-5,12,win?sun:'#b6c1ee',ink,2);
    box(-6,3,12,11,3,win?sun:'#c9dfed',ink,2);
    line(ink,1.6,-4,-7,0,0,4,-7);line(ink,1.6,-6,8,6,8);restore()
  }
  function lamps(){
    const a=puzzle;
    for(let i=0;i<4;i++){
      const active=a.flash>0&&a.seq[a.active]===i, color=colors[i];
      at(...bulb(i));
      box(-72,-46,144,97,18,ink,edge,2);box(-72,-48,144,94,18,active?color:'#232f69',active?ice:'#5167a5',2);
      oval(0,28,27,13,ink);
      box(-15,8,30,26,6,'#8e9dc0',ink,2);
      for(let j=0;j<3;j++)line(ink,2,-13,18+j*5,13,17+j*5);
      if(active){glow(0,-5,84,color,.88);star(0,-6,49,'#ffffff8c',12,.52)}
      circle(0,-9,29,active?ice:color+'91',active?ice:color,2.4);
      oval(-13,-23,7,4,'#ffffff9e');
      heading(i+1,0,-8,22,active?ink:ice);
      restore()
    }
    for(let j=0;j<4;j++)circle(151+j*22,329,5,j<a.placed||a.show>=0&&j<=a.active?sun:'#5367a7',ink,1);
    const wait=a.show>=0;
    box(90,342,188,32,14,wait?'#293679':'#2a63b9',wait?'#475aa1':'#64cfff',1.5);
    text(wait?'Смотри внимательно':'↻  Показать ещё раз',184,359,16,ice)
  }
  function squiggle(x,y,connected){
    at(x,y);
    const s=1+sin(t*4)*.06;
    glow(0,0,38,connected?cyan:sun,.7);
    circle(0,0,22*s,connected?'#42dce6':'#ffafce',ink,2.6);
    c.beginPath();c.moveTo(-12,5);c.bezierCurveTo(-17,-12,-5,-17,-4,0);
    c.bezierCurveTo(-3,18,8,12,6,-2);c.quadraticCurveTo(6,-14,13,-5);
    paint(null,ink,8);paint(null,connected?ice:'#fff1b1',4);
    restore()
  }
  function brain(){
    const a=puzzle.path;
    // The upper part of the portrait is behind the candy-coloured cutaway.
    const fw=145*face.width/face.height;
    c.drawImage(face,184-fw/2,233,fw,145);
    c.beginPath();c.moveTo(132,279);c.bezierCurveTo(46,299,4,245,48,173);
    c.bezierCurveTo(59,115,132,100,184,121);c.bezierCurveTo(252,101,313,125,320,173);
    c.bezierCurveTo(360,250,316,299,236,279);c.quadraticCurveTo(184,294,132,279);
    paint(gradient(118,166,'#ee799b','#bf5986','#763c74'),ink,8);paint(null,'#ffb5a2',3.3);
    for(let i=0;i<15;i++){
      const [x,y]=neuron(i);
      if(i%5!==4)line('#632c5e',5,x,y,x+61,y);
      if(i<10)line('#632c5e',5,x,y,x,y+50)
    }
    if(a.length>=2){const p=a.flatMap(neuron);line(ink,12,...p);line(cyan,8,...p);line(ice,2,...p)}
    for(let i=0;i<15;i++){
      const [x,y]=neuron(i),on=a.includes(i),blocked=puzzle.blocked.includes(i);
      if(i===5||i===9){squiggle(x,y,on);continue}
      const adj=a.length&&dist(x-neuron(a[a.length-1])[0],y-neuron(a[a.length-1])[1])<=61;
      if(adj&&!on&&!blocked)glow(x,y,22,cyan,.85);
      circle(x,y,blocked?14:on?10:9,blocked?'#a82757':on?cyan:ice,ink,2.5);
      if(blocked){line(ice,3,x-5,y-5,x+5,y+5);line(ice,3,x-5,y+5,x+5,y-5)}
      else circle(x,y,3.8,on?ice:'#99578c')
    }
    if(!a.length){
      text('Старт',65,325,15,sun);
      line(sun,2,65,307,45,282,41,253);line(sun,2,35,262,41,253,49,260)
    }else{
      const k=a[a.length-1];circle(...neuron(k),15+sin(t*6)*2,null,sun,2.2)
    }
  }
  function hud(){
    const l=layout;
    at(W/2,l.top+8+23*l.hudS,l.hudS);
    box(-111,-22,222,48,21,'#10173b',ink,3);
    box(-110,-23,220,45,20,'#14245a','#588acb',2);
    line('#4f75bc',2,9,-12,9,12);
    const urgent=left<=10, color=urgent?red:cyan;
    circle(-87,-1,11,ink,color,2.5);line(color,2,-87,-7,-87,-1,-81,1);
    line(color,2.5,-90,-16,-84,-16);
    const n=Math.ceil(left);
    heading(n===60?'1:00':'0:'+String(n).padStart(2,'0'),-36,-1,19,urgent?color:ice,65);
    const label=shock>0?red:transition?'#6cffa2':sun;
    heading('IQ',35,-1,16,label,26);
    heading(iq,75,-1,21,ice,43);restore()
  }
  function sparks(sky){
    for(let p of particles){
      if(p.sky!==sky)continue;
      save();c.globalAlpha=clamp(1-p.age/p.life);
      line(p.color,p.s*3,p.x,p.y,p.x-p.vx*.085,p.y-p.vy*.085);
      circle(p.x,p.y,1.7*p.s,ice);restore()
    }
  }
  function draw(){
    c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round';
    const l=layout,anim=end?ease(end.time/.6):0;
    town();sparks(true);save();
    if(shock>.38)c.translate(sin(t*139)*5*shock,cos(t*121)*4*shock);
    const s=Math.min(H/425,W/340),x=l.hx+(W*.32-l.hx)*anim,y=l.hy+(H*.83-s*259-l.hy)*anim;
    worker(x,y,l.hS+(s-l.hS)*anim);
    if(!end)speech(l.sx,l.sy,l.s,wide);
    else if(anim>.92)speech(W*.5,Math.min(y-53*s,H*.17),s,true);
    if(anim<1){
      at(l.x,l.y+anim*H,l.s);dashboard();restore();hud()
    }
    restore()
  }
  return {start,resize,update}
};
