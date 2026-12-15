import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const load=name=>existsSync(name)?readFileSync(name,'utf8'):''
const cfg=JSON.parse(load('profile/config.json'))
test('all project and contact cards are separately actionable, with human-readable alt text',()=>{
  const doc=load('README.md')
  assert.ok(doc.length>0,'README has not been built')
  const links=[...doc.matchAll(/<a href="([^"]+)">\s*<picture>[\s\S]*?alt="([^"]+)"/g)]
  for(const [name,href] of [...cfg.projects.map(x=>[x.name,x.url]),...cfg.links.map(([name,,url])=>[name,url])]){
    assert.ok(links.some(([,url,alt])=>url===href&&alt.includes(name)),name)
  }
})
test('paired GitHub pictures point to accessible, animated, self-contained SVGs',()=>{
  const doc=load('README.md')
  const pics=[...doc.matchAll(/<picture>([\s\S]*?)<\/picture>/g)]
  assert.ok(pics.length>=16,'Expected full card set')
  for(const [,pic] of pics){
    assert.match(pic,/prefers-color-scheme: dark/)
    assert.match(pic,/alt="[^"]+"/)
    const files=[...pic.matchAll(/(?:srcset|src)="([^"]+)"/g)].map(x=>x[1])
    assert.equal(files.length,2)
    for(const path of files){
      const svg=load(path)
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'),path)
      assert.ok(/<title\b[^>]*>[^<]+<\/title>/.test(svg)&&svg.includes('prefers-reduced-motion')&&svg.includes('@keyframes')&&svg.includes('data:font/woff2;base64,'),path)
      assert.doesNotMatch(svg,/<script|<foreignObject|href="https?:|url\(['"]?https?:/i)
    }
  }
})
test('preview contains both offline themes and no remote image requests',()=>{
  const html=load('preview.html')
  assert.ok(html.includes('data:image/svg+xml;base64,'))
  assert.doesNotMatch(html,/<(?:script|img)[^>]*\bsrc="https?:/i)
})
