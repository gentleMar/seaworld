const fs=require('fs')
const modules=['shell.html','ocean.js','clearance.js','reef.js','habitat.js','flora.js','bake.js','console.js','aster.js','flock.js','swim.js','motion.js','contact.js','dive.js','play.js']
let src=modules.map(n=>fs.readFileSync(n,'utf8')).join('\n')
for(const name of ['Aster','Halo','Glacier','Ember'])src=src.replace('__'+name.toUpperCase()+'_BINARY__',fs.readFileSync(name+'.glb').toString('base64'))
for(const [key,name] of [['FLORA','Flora.bin'],['BLADE','Blade.png'],['RIBS','Ribs.png'],['RELIEF','Relief.png']])src=src.replace('__'+key+'__',fs.readFileSync(name).toString('base64'))
fs.writeFileSync('Undertide.html',src+'\n</script></html>')
