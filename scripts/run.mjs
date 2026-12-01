import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const candidates=[process.execPath,process.env.NODE_BINARY,path.join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe')].filter(Boolean);
const node=candidates.find(candidate=>{
  if(!existsSync(candidate))return false;
  const result=spawnSync(candidate,['--version'],{encoding:'utf8'});
  const [major,minor]=(result.stdout||'').trim().replace(/^v/,'').split('.').map(Number);
  return result.status===0&&(major>22||(major===22&&minor>=12));
});
if(!node){console.error('Instale Node.js 24 LTS (ou 22.12+) para executar o Garden Park.');process.exit(1);}
const mode=process.argv[2];
const commands={
  dev:['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5180','--strictPort'],
  build:['node_modules/vite/bin/vite.js','build'],
  preview:['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4180'],
  test:['--test','tests/parking.test.mjs']
};
if(!commands[mode])throw new Error('Ação desconhecida. Use dev, build, preview ou test.');
const result=spawnSync(node,commands[mode],{cwd:root,stdio:'inherit',windowsHide:true});
process.exit(result.status??1);
