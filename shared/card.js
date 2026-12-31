/* В открытку попадают только данные завершённого раунда и локальная текстура героя. */
window.createPostcard=async function(face,result,d){
  await document.fonts.ready;
  const paper=document.createElement('canvas'),W=1080,H=1440;
  paper.width=W;paper.height=H;
  const c=paper.getContext('2d'),tau=Math.PI*2;
  let seed=2027;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const palettes={timofey:['#4b1043','#b01c57','#32183f'],tikhon:['#063b49','#157776','#082e44'],danik:['#1b1663','#26379a','#141744'],sloan:['#0c294e','#07638b','#031e41'],gleb:['#10224e','#204496','#0b1838']};
  const [night,mid,bottom]=palettes[d.id],yellow='#ffde8d',white='#fffcf0';
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,night);g.addColorStop(.33,mid);g.addColorStop(.73,night);g.addColorStop(1,bottom);
  c.fillStyle=g;c.fillRect(0,0,W,H);
  function circle(x,y,r,color){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()}
  function round(x,y,w,h,r,fill,line,lw=3){
    c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
    if(fill){c.fillStyle=fill;c.fill()}if(line){c.lineWidth=lw;c.strokeStyle=line;c.stroke()}
  }
  function star(x,y,r,tint=yellow,n=4){
    c.beginPath();for(let i=0;i<2*n;i++){let size=i%2?r*.32:r;c.lineTo(x+Math.sin(i*Math.PI/n)*size,y-Math.cos(i*Math.PI/n)*size)}
    c.closePath();c.fillStyle=tint;c.fill();
  }
  function text(str,y,size,font='Nunito',color=white,width=918,x=540,align='center',weight=900){
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
    c.font=weight+' '+size+'px '+font+', Arial, sans-serif';
    const measured=c.measureText(str).width;
    if(measured>width)c.font=weight+' '+Math.floor(size*width/measured)+'px '+font+', Arial, sans-serif';
    c.fillText(str,x,y,width);
  }
  function crown(x,y,r){
    c.save();c.translate(x,y);
    for(let i=0;i<20;i++){c.rotate(tau/20);c.beginPath();c.moveTo(0,r*.42);c.lineTo(0,r*(i%2?.73:1));c.lineCap='round';c.lineWidth=4;c.strokeStyle=i%2?d.color:yellow;c.stroke();circle(0,r*1.12,3,white)}
    star(0,0,13);c.restore();
  }
  for(let i=0;i<230;i++){
    const x=rand()*W,y=rand()*H;
    if(y>630&&x>92&&x<988)continue;
    if(i%11===0)star(x,y,rand()*13+4);else circle(x,y,1+rand()*3,'#e3f2ff91');
  }
  crown(163,332,87);crown(915,374,83);
  round(28,28,W-56,H-56,60,null,yellow,5);
  round(42,42,W-84,H-84,50,null,'#ffecbc64',2);
  // Сосны из цветной бумаги по нижнему краю.
  for(let i=0;i<24;i++){
    let x=25+i*45,w=33+rand()*30,h=67+rand()*100;
    c.fillStyle=i%2?'#a6dcff47':'#83cfff35';c.beginPath();
    for(let j=0;j<3;j++){let y=H-h+j*h*.34;let s=w*(.6+j*.2);c.moveTo(x,y);c.lineTo(x+s,y+h*.54);c.lineTo(x-s,y+h*.54)}c.fill();
  }
  text(d.name.toUpperCase()+'   •   2027',102,36,'Unbounded',yellow,770,540,'center',700);
  text(d.title,177,62,'Unbounded',white,927,540,'center',700);
  const cx=540,cy=404;
  circle(cx,cy,177,yellow);circle(cx,cy,171,night);circle(cx,cy,163,d.color);
  for(let i=0;i<16;i++){
    c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,162,i*tau/16,i*tau/16+tau/32);c.fillStyle='#fffbda53';c.fill();
  }
  c.save();c.translate(cx,cy-8);c.rotate(-.05);c.shadowColor='#080c2b85';c.shadowBlur=12;c.shadowOffsetY=8;
  const scale=Math.min(342/face.height,352/face.width);
  c.drawImage(face,-face.width*scale*.5,-face.height*scale*.5,face.width*scale,face.height*scale);c.restore();
  star(708,277,36,white);star(363,472,32);star(384,529,10,white);
  if(d.sticker){
    c.save();c.shadowColor='#030a33a6';c.shadowBlur=15;c.shadowOffsetY=10;
    c.drawImage(d.sticker,613,408,298,186);c.restore();
  }
  text(result.title,638,51,'Unbounded',yellow,899,540,'center',700);
  const stats=result.stats,length=stats.length;
  const row=Math.min(88,272/length),height=row*length;
  let y=820-height/2;
  round(95,y,890,height,30,'#0613396b','#ffffff30');
  for(const [key,val] of stats){
    text(key,y+row/2,36,'Nunito','#ccedff',328,125,'left',800);
    text(String(val),y+row/2,39,'Nunito',white,487,955,'right',1000);
    y+=row;
    if(y<820+height/2-2)round(126,y,828,2,1,'#ffffff30');
  }
  const lines=[];let phrase='';c.font='900 48px Nunito,Arial,sans-serif';
  for(let word of d.greeting.split(' ')){
    const trial=(phrase+' '+word).trim();
    if(c.measureText(trial).width>882&&phrase){lines.push(phrase);phrase=word}else phrase=trial;
  }lines.push(phrase);
  lines.forEach((s,i)=>text(s,1066+56*(i-(lines.length-1)/2),48,'Nunito',white,889));
  star(540,1190,15);round(338,1189,165,2,1,yellow);round(577,1189,165,2,1,yellow);
  text('С Новым 2027 годом! 🎄',1256,49,'Nunito',yellow);
  text('С любовью, Арсений ❤️',1319,46);
  return new Promise((resolve,reject)=>paper.toBlob(blob=>blob?resolve(blob):reject(Error('PNG')),'image/png'));
};
