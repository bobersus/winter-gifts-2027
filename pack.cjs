/* Сборка автономных HTML без npm и внешних зависимостей. Запуск: node pack.cjs [папка]. */
const fs = require('node:fs');
const path = require('node:path');
const output = path.resolve(process.argv[2] || './offline');
const ids = ['timofey','tikhon','sloan','danik','gleb'];
const toText = file => fs.readFileSync(file, 'utf8');
const mime = {woff2:'font/woff2',webp:'image/webp',mp3:'audio/mpeg',png:'image/png'};
function uri(file) {
  const type = mime[file.split('.').pop()];
  if (!type) throw Error('Нет типа ресурса ' + file);
  return 'data:' + type + ';base64,' + fs.readFileSync(file, 'base64');
}
function style(file){
  return toText(file).replace(/url\((['"]?)([^"')]+)\1\)/g,(part,quote,asset)=>{
    if (asset.startsWith('data:') || asset.startsWith('#')) return part;
    return 'url(' + uri(path.resolve(path.dirname(file),asset)) + ')';
  });
}
fs.mkdirSync(output, {recursive:true});
for (const id of ids) {
  if (process.argv[3] && !process.argv.slice(3).includes(id)) continue;
  const resolve = p => path.resolve(__dirname,id,p);
  let page = toText(resolve('index.html'));
  page = page.replace(/<link rel="stylesheet" href="(.+?)">/g,(part,css) => '<style>\n'+style(resolve(css))+'\n</style>')
    .replace(/src="([^"]+\.mp3)"/g,(part,sound)=>'src="'+uri(resolve(sound))+'"')
    .replace(/<script src="([^"]+)"><\/script>/g,(part,js)=>'<script>\n'+toText(resolve(js)).replace(/<\/script/gi,'<\\/script')+'\n</script>');
  const legal = ['three','nunito','unbounded'].map(n=>toText(resolve('../shared/'+n+'-LICENSE.txt'))).join('\n');
  page=page.replace('</body>', '<!--\n'+legal.replace(/--/g,'—')+'\n-->\n</body>');
  const target=path.resolve(output,id+'.html');
  fs.writeFileSync(target,page);
  console.log(id,fs.statSync(target).size);
}
