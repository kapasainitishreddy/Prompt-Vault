import {cp, mkdir, readFile, writeFile, readdir, stat} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const mcpDir=dirname(fileURLToPath(import.meta.url));
const repo=dirname(mcpDir);
// Output belongs under an ignored local build directory; never overwrite a prior package.
const dest=resolve(repo,'.qa-artifacts','prompt-vault');
await mkdir(dirname(dest),{recursive:true});
await mkdir(dest);
for(const name of await readdir(join(mcpDir,'plugin')))
 await cp(join(mcpDir,'plugin',name),join(dest,name),{recursive:true,errorOnExist:true,force:false});
for(const path of ['LICENSE','mcp/server.mjs','mcp/package.json','mcp/package-lock.json','mcp/README.md',
 'docs/data/app.json','docs/data/website.json','docs/data/guided-apps.json',
 'prompts/app/flows','prompts/website/sections']){
 const target=join(dest,path);
 await mkdir(dirname(target),{recursive:true});
 await cp(join(repo,path),target,{recursive:true,errorOnExist:true,force:false});
}
const runtimePath=join(dest,'mcp/package.json');
const runtimePackage=JSON.parse(await readFile(runtimePath,'utf8'));
runtimePackage.scripts={start:'node server.mjs',check:'node --check server.mjs'};
await writeFile(runtimePath,JSON.stringify(runtimePackage,null,2)+'\n');
const manifest=JSON.parse(await readFile(join(dest,'plugin.json'),'utf8'));
if(manifest.name!=='prompt-vault')throw new Error('Unexpected plugin identity');
if((await stat(join(dest,'mcp/server.mjs'))).size<1)throw new Error('Server missing');
console.log('Local plugin package: '+dest);
console.log('Install locked runtime dependencies in the package mcp/ directory before local host use.');
