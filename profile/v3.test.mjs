import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sceneAt,latest,inspect,months,weekly,checkSite} from './live.mjs'
const read=f=>readFileSync(f,'utf8')
test('Philippine scene boundaries use the Manila clock, even on a UTC runner',()=>{
 for(const [h,scene] of [[0,'midnight'],[4,'midnight'],[5,'morning'],[11,'morning'],[12,'afternoon'],[16,'afternoon'],[17,'sunset'],[18,'sunset'],[19,'evening'],[21,'evening'],[22,'midnight']])
  assert.equal(sceneAt(new Date(Date.UTC(2026,11,15,h-8))),scene)
})
test('the activity trend uses all 84 days exactly once',()=>{
 const input=Array(365).fill(0);input[280]=85;input[281]=1;input[288]=4;input[364]=31
 assert.deepEqual(weekly(input),[1,4,0,0,0,0,0,0,0,0,0,31])
})
test('calendar totals cross the year boundary and only include dates in the displayed months',()=>{
 const input=Array(365).fill(0);input[0]=7;input[364]=5;input[363]=2
 const rows=months(input,'2026-01-15')
 assert.equal(rows.length,12)
 assert.equal(rows[0][0],'2025-02')
 assert.deepEqual(rows.at(-1),['2026-01',7])
 assert.equal(rows.reduce((n,r)=>n+r[1],0),7)
})
test('only recently pushed public projects with code are shown',()=>{
 const repo=(name,t=3,extra={})=>({name,pushedAt:'2026-10-0'+t+'T12:00:00Z',languages:{totalSize:42},primaryLanguage:{name:'JavaScript'},...extra})
 const input=[repo('Carl46436'),repo('Empty',5,{languages:{totalSize:0}}),repo('A',2),repo('B',4),repo('C',1),repo('D',3),repo('bad[name]',9),repo('Fork',9,{isFork:true}),repo('Secret',7,{isPrivate:true}),repo('Archived',8,{isArchived:true})]
 assert.deepEqual(latest(input,'Carl46436',[]).map(e=>e.name),['B','D','A'])
})
test('a successful HTTP response alone does not establish app health',async()=>{
 assert.equal(inspect(200,'<title>DACEConnect</title>','daceconnect'),'online')
 assert.equal(inspect(200,'This site requires Javascript to work','SeatSync'),'unverified')
 assert.equal(inspect(503,'<title>DACEConnect</title>','daceconnect'),'unavailable')
 assert.equal(inspect(403,'Forbidden','seat'),'unverified')
 const site={url:'https://example.org/',marker:'test'}
 assert.equal(await checkSite(site,async()=>{throw Error('Timeout')}),'unverified')
 assert.equal(await checkSite(site,async()=>new Response('<title>Test</title>',{status:200})),'online')
})
test('the live page includes the terminal, cat, graph, game scene, demos and résumé',()=>{
 const md=read('README.md'),head=read('profile/cards/header-dark.svg')
 assert.match(head,/@keyframes walk/);assert.match(head,/@keyframes sleep/);assert.match(head,/@keyframes terminal/)
 assert.match(read('profile/cards/footer-light.svg'),/@keyframes jump/)
 assert.match(md,/monthly-dark.svg/);assert.match(md,/Carl-James-Patenio-Resume.pdf/)
 assert.equal(read('profile/Carl-James-Patenio-Resume.pdf').slice(0,4),'%PDF')
 for(let i=1;i<=4;i++) {
   const card=read('profile/cards/project-'+i+'-dark.svg')
   assert.match(card,/data:image\/gif;base64,/)
   assert.match(card,/prefers-reduced-motion/)
   assert.match(md,new RegExp('demo-'+i+'\\.gif'))
   assert.equal(read('profile/demo-'+i+'.gif').slice(0,6),'GIF89a')
 }
})
