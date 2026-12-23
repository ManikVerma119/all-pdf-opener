import {spawn,spawnSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const dir=dirname(fileURLToPath(import.meta.url)),venv=join(dir,'.venv')
const py=join(venv,process.platform==='win32'?'Scripts/python.exe':'bin/python')
const ok=(c,a)=>spawnSync(c,a,{stdio:'ignore'}).status===0
const run=(c,a)=>{if(spawnSync(c,a,{stdio:'inherit'}).status!==0){console.error('\nSERVER SETUP FAILED. Send the lines above.');process.exit(1)}}
if(!existsSync(py)||!ok(py,['-c','import sys'])){
  const found=[['py',['-3']],['python',[]],['python3',[]]].find(([c,a])=>ok(c,[...a,'-c','import sys;sys.exit(sys.version_info<(3,10))']))
  if(!found){console.error('\nPYTHON NOT FOUND. Install Python 3.10+ from python.org (tick "Add python.exe to PATH"), then restart VS Code.');process.exit(1)}
  rmSync(venv,{recursive:true,force:true});console.log('Creating Python environment...');run(found[0],[...found[1],'-m','venv',venv])
}
const req=join(dir,'requirements.txt'),stamp=join(venv,'installed.txt')
if(!existsSync(stamp)||readFileSync(stamp,'utf8')!==readFileSync(req,'utf8')){
  console.log('Installing Python packages (first time takes a few minutes)...')
  run(py,['-m','pip','install','-r',req]);writeFileSync(stamp,readFileSync(req))
}
spawn(py,['-m','uvicorn','main:app','--app-dir',dir,'--host','127.0.0.1','--port','8000'],{stdio:'inherit'}).on('exit',c=>process.exit(c??1))
