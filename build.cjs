// node build.cjs -> standalone, no network requests.
const fs=require('node:fs');
let html=fs.readFileSync('index.html','utf8');
const css=fs.readFileSync('style.css','utf8').replace(/url\((assets\/[^)]+\.webp)\)/g,(_,p)=>'url(data:image/webp;base64,'+fs.readFileSync(p).toString('base64')+')');
html=html.replace(/<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">/,()=>'<style>'+css+'</style>').replace(/<script src="([^"]+)"><\/script>/g,(_,p)=>'<script>'+fs.readFileSync(p.split('?')[0],'utf8').replaceAll('</script>','<\\/script>')+'</script>');
fs.writeFileSync('Camelot.html',html);
