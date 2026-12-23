// runs automatically before "npm run dev"
import {existsSync,readFileSync} from 'node:fs'
import {execSync} from 'node:child_process'
const pkg=JSON.parse(readFileSync('package.json','utf8'))
const missing=Object.keys({...pkg.dependencies,...pkg.devDependencies}).some(d=>!existsSync(`node_modules/${d}/package.json`))
if(missing){console.log('Installing packages, first time only...');execSync('npm install',{stdio:'inherit'})}
