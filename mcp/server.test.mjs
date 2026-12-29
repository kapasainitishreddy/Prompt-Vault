import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=dirname(fileURLToPath(import.meta.url));
const entry=resolve(process.env.PROMPT_VAULT_TEST_SERVER||join(here,'server.mjs'));
const toolNames=['search_app_patterns','get_app_pattern','list_app_journeys','get_app_journey',
  'compose_app_brief','search_website_sections','get_website_section'];

test('portable manifest and compatibility entrypoints agree',()=>{
 const root=join(here,'plugin');
 const p=JSON.parse(readFileSync(join(root,'plugin.json'),'utf8'));
 const c=JSON.parse(readFileSync(join(root,'.codex-plugin/plugin.json'),'utf8'));
 const m=JSON.parse(readFileSync(join(root,'mcp.json'),'utf8'));
 const cm=JSON.parse(readFileSync(join(root,'.codex-mcp.json'),'utf8'));
 assert.equal(p.name,'prompt-vault');
 assert.equal(p.name,c.name);assert.equal(p.version,c.version);
 assert.deepEqual(p.extensions['com.openai'].interface,c.interface);
 assert.ok(c.interface.shortDescription.length<=30);
 assert.ok(!('interface' in p)&&!('mcpServers' in p)&&!('skills' in p));
 assert.equal(m.mcpServers['prompt-vault'].type,'stdio');
 for(const x of [m,cm]) assert.ok(x.mcpServers['prompt-vault'].args[0].endsWith('/mcp/server.mjs'));
 assert.match(readFileSync(join(root,'skills/prompt-vault/SKILL.md'),'utf8'),/^---\nname: prompt-vault\n/);
});

test('real stdio protocol: discovery, complete positive and negative catalog paths', {timeout:20000}, async(t)=>{
 const child=spawn(process.execPath,[entry],{cwd:here,stdio:['pipe','pipe','pipe']});
 let stderr='';child.stderr.on('data',x=>stderr+=x.toString());
 const lines=createInterface({input:child.stdout});
 const waiting=new Map();let next=0;
 lines.on('line',line=>{let response;try{response=JSON.parse(line)}catch(err){for(const {reject} of waiting.values())reject(err);return}
   if(response.id!==undefined){const p=waiting.get(response.id);if(p){waiting.delete(response.id);p.resolve(response)}}});
 child.on('exit',code=>{for(const {reject} of waiting.values())reject(new Error('Server exited '+code+': '+stderr));waiting.clear()});
 t.after(()=>{child.stdin.end();child.kill();lines.close()});
 const request=(method,params)=>new Promise((resolve,reject)=>{const id=++next;waiting.set(id,{resolve,reject});child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')});
 const init=await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'prompt-vault-test',version:'1.0'}});
 assert.equal(init.result.serverInfo.name,'prompt-vault-atlas');
 assert.equal(init.result.serverInfo.version,'0.2.0');
 child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
 const discovered=(await request('tools/list',{})).result.tools;
 assert.deepEqual(discovered.map(x=>x.name).sort(),toolNames.sort());
 for(const tool of discovered){
   assert.equal(tool.annotations.readOnlyHint,true);
   assert.equal(tool.annotations.destructiveHint,false);
   assert.equal(tool.annotations.openWorldHint,false);
 }
 const call=async(name,args)=>await request('tools/call',{name,arguments:args});
 const ok=async(name,args)=>{const r=await call(name,args);assert.ok(r.result&&!r.result.isError,JSON.stringify(r));return r.result.content[0].text};
 const json=async(name,args)=>JSON.parse(await ok(name,args));
 const app=await json('search_app_patterns',{query:'ONBOARDING',limit:1});
 assert.ok(app.count>=1);assert.equal(app.patterns.length,1);
 const web=await json('search_website_sections',{query:'hero'});
 assert.ok(web.sections.some(x=>x.id==='hero'));
 const all=await json('list_app_journeys',{});
 assert.equal(all.count,20);assert.equal(all.total,20);assert.equal(all.journeys.length,20);
 const filtered=await json('list_app_journeys',{query:'  JOURNAL  '});
 assert.equal(filtered.count,filtered.journeys.length);assert.ok(filtered.count<20&&filtered.count>0);
 const detail=await json('get_app_journey',{id:'journal'});
 assert.equal(detail.journey.id,'journal');assert.ok(detail.orderedPatterns.length>0);
 assert.equal(detail.orderedPatterns.length,detail.journey.flows.length);
 const a=await json('get_app_pattern',{id:'onboarding',includePrompt:true});
 assert.ok(a.designPrompt.length>100);assert.ok(a.source.startsWith('https://github.com/'));
 const b=await json('get_website_section',{id:'hero',includePrompt:true});
 assert.ok(b.prompt.length>100);
 const noPrompt=await json('get_app_pattern',{id:'onboarding',includePrompt:false});
 assert.ok(!('designPrompt' in noPrompt));
 const args={idea:'A private journal for daily reflection',journeyId:'journal',platform:'Android and iOS',style:'Quiet editorial'};
 const brief=await ok('compose_app_brief',args);
 assert.equal(brief,await ok('compose_app_brief',args));
 assert.match(brief,/private journal/i);assert.match(brief,/Do not invent/);assert.match(brief,/not provided/);
 const missing=await json('search_app_patterns',{query:'no-such-pattern-949rng'});
 assert.equal(missing.count,0);assert.deepEqual(missing.patterns,[]);
 const negative=[
 ['search_app_patterns',{query:'  '}],['search_website_sections',{query:'  '}],
 ['search_app_patterns',{query:'hero',limit:99}],['get_app_pattern',{id:'../../.env',includePrompt:true}],
 ['get_website_section',{id:'../../LICENSE',includePrompt:true}],['get_app_journey',{id:'unknown'}],
 ['compose_app_brief',{...args,journeyId:'missing'}],['compose_app_brief',{...args,idea:'          '}],
 ['compose_app_brief',{...args,platform:'desktop'}],['unknown_write_tool',{}]];
 for(const [name,input] of negative){const r=await call(name,input);assert.ok(r.error||r.result?.isError,JSON.stringify(r))}
 // Exercise every shipped entry, rather than extrapolating from the two examples.
 const root=dirname(dirname(entry));
 const catalog=(file,key)=>JSON.parse(readFileSync(join(root,'docs/data',file),'utf8'))[key];
 for(const f of catalog('app.json','flows')){
   const item=await json('get_app_pattern',{id:f.id,includePrompt:true});
   assert.equal(item.pattern.id,f.id);assert.ok(item.designPrompt.length>100);
 }
 for(const f of catalog('website.json','sections')){
   const item=await json('get_website_section',{id:f.id,includePrompt:true});
   assert.equal(item.section.id,f.id);assert.ok(item.prompt.length>100);
 }
 for(const journey of catalog('guided-apps.json','blueprints')){
   const item=await json('get_app_journey',{id:journey.id});
   assert.equal(item.orderedPatterns.length,journey.flows.length);
   assert.ok(item.source.endsWith('/guides/app/'+journey.id+'.md'));
 }
 // Negative requests must not poison the server.
 assert.equal((await json('get_website_section',{id:'hero'})).section.id,'hero');
});
