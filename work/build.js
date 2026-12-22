const fs=require('node:fs'), esbuild=require('esbuild');
const read=(f)=>fs.readFileSync(__dirname+'/'+f,'utf8');
const bundled=esbuild.buildSync({entryPoints:[__dirname+'/rally.mjs'],bundle:true,format:'iife',minify:true,target:'es2021',write:false}).outputFiles[0].text;
const src=['engine','routes-a','routes-b','world','graphics','sound','poster','app'].map(n=>read(n+'.js')).join('\n;\n');
const script='/*! Three.js r180\n'+read('node_modules/three/LICENSE')+'*/\n'+bundled+'\n;\n'+src;
new Function(script);
const art=Object.fromEntries(['cover','cars','land','stages','more','dirt','shale','night','tempest','summitSky',...Array.from({length:6},(_,i)=>'region'+(i+1))].map(n=>[n,'data:image/webp;base64,'+fs.readFileSync(__dirname+'/'+n+'.webp').toString('base64')]));
const out=read('shell.html').replace('/*STYLE*/',()=>read('style.css')).replace('/*ART*/{}',()=>JSON.stringify(art)).replace('/*SCRIPTS*/',()=>script.replace(/<\/script/gi,'<\\/script'));
fs.mkdirSync(__dirname+'/../outputs',{recursive:true});
fs.writeFileSync(__dirname+'/../outputs/赛博禁区.html',out);

// Publish only the self-contained game and its link preview to the Pages branch.
if(process.argv.includes('--site')){
 const site=__dirname+'/site';
 fs.mkdirSync(site,{recursive:true});
 fs.writeFileSync(site+'/index.html',out);
 fs.copyFileSync(__dirname+'/cover.webp',site+'/cover.webp');
 fs.writeFileSync(site+'/.nojekyll','');
}
