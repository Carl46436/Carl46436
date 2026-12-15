import {sceneAt,weekly,months} from './live.mjs'
import {arcade} from './arcade.mjs'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import subsetFont from 'subset-font'
import * as icons from 'simple-icons'
import {studio} from './studio.mjs'
import {snake} from './snake.mjs'
import {wordmark,lines,palettes} from './art.mjs'
import {offset,shares,streaks,validate} from './data.mjs'
import {makePreview} from './preview.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const readJson=async f=>JSON.parse(await readFile(f,'utf8'))
const c=await readJson('profile/config.json')
const d=validate(await readJson(existsSync('profile/data/github.json')?'profile/data/github.json':'profile/snapshot.json'),c.login)
const summary=streaks(d.activity),languages=shares(d.languages)
const font=await readFile('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const n=x=>Math.round(x*100)/100
const date=(day,year=false)=>new Date(day+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',day:'numeric',month:'short',...(year?{year:'numeric'}:{})})
const range=summary.best?date(offset(d.from,summary.start))+' – '+date(offset(d.from,summary.end)):'No streak yet'
const days=v=>v+' day'+(v===1?'':'s')
const fmt=v=>v<10000?String(v):new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(v)
const hash=message=>createHash('sha1').update(message).digest('hex').slice(0,7)
const repeat=(length,fn)=>Array.from({length},(_,i)=>fn(i)).join('')
const wrap=(sentence,width)=>{
  const s=['']
  for(const word of sentence.split(' ')){
    const line=(s.at(-1)+' '+word).trim()
    if(line.length>width) s.push(word);else s[s.length-1]=line
  }
  return s
}
await mkdir('profile/cards',{recursive:true})
const letterGrid=wordmark(c.brand)
const cards=[]
const style=`
text{font-family:JB,"Liberation Mono",monospace;font-weight:600}
@keyframes reveal{0%{opacity:0;transform:translateY(6px)}4%,100%{opacity:1;transform:none}}
@keyframes pop{0%{transform:scale(.15);opacity:0}3%{transform:scale(1.05);opacity:1}5%,100%{transform:scale(1);opacity:1}}
@keyframes flip{0%{transform:scaleX(.04);opacity:.1}5%,100%{transform:none;opacity:1}}
@keyframes drop{0%{opacity:0;transform:translateY(-24px)}3%,100%{opacity:1;transform:none}}
@keyframes light{0%{opacity:.05}3%{opacity:1}10%{filter:brightness(1)}14%{filter:brightness(1.6)}19%,100%{filter:brightness(1);opacity:1}}
@keyframes draw{0%{transform:scaleY(0)}10%,100%{transform:scaleY(1)}}
@media (prefers-reduced-motion:no-preference){
 .m{transform-box:fill-box;transform-origin:center;animation:reveal 12s ease-in-out var(--t,0ms) 1 both}
 .pop{animation-name:pop}.drop{animation-name:drop}.light{animation-name:light}.flip{animation-name:flip}.draw{animation-name:draw;transform-origin:top}
}
@media (prefers-reduced-motion:reduce){.m{animation:none!important}}
`
const motion=(t=0,kind='reveal')=>`class="m ${kind}" style="--t:${Math.round(t)}ms"`
const group=(s,t,kind)=>`<g ${motion(t,kind)}>${s}</g>`
const rect=(x,y,w,h,fill,r=0,attr='')=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" fill="${fill}" ${attr}/>`
const dot=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const box=(x,y,w,h,fill,stroke,r=14)=>rect(x,y,w,h,fill,r,`stroke="${stroke}" stroke-width="2"`)
let p,chars
const text=(x,y,size,label,color=p.fg,anchor='start',maxWidth=Infinity)=>{
  const s=String(label);chars+=s
  const px=Math.min(size,maxWidth/(.6*s.length))
  return `<text x="${n(x)}" y="${n(y)}" font-size="${n(px)}" text-anchor="${anchor}" fill="${color}">${esc(s)}</text>`
}
function icon(key,x,y,size,color=p.accent){
  const logo=icons['si'+key]
  const path=logo?`<path fill="${color}" d="${logo.path}"/>`:
    `<path fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="${lines[key]||lines.Code}"/>`
  return `<g transform="translate(${x} ${y}) scale(${size/24})">${path}</g>`
}
const heading=(key,title,side='')=>group(icon(key,42,36,38)+text(100,68,36,title)+(side?text(1236,65,24,side,p.sub,'end'):''),0)
const tiles=(x,y,count,w,step)=>repeat(count,i=>rect(x+i*step,y,w,w,p.heat[i%5],3))
const fonts=new Map()
async function add(id,w,h,alt,draw,link=null){
  const card={id,w,h,alt,link}
  for(const theme of ['dark','light']){
    p=palettes[theme];chars=''
    const body=await draw(theme)
    const letters=Array.from(new Set(chars+' ')).sort().join('')
    if(!fonts.has(letters))fonts.set(letters,(await subsetFont(font,letters,{targetFormat:'woff2'})).toString('base64'))
    const css=`@font-face{font-family:JB;src:url(data:font/woff2;base64,${fonts.get(letters)}) format('woff2');font-weight:600}`+style
    const frame=box(1,1,w-2,h-2,p.bg,p.edge,Math.min(24,h/5))
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="title"><title id="title">${esc(alt)}</title><style>${css}</style>${frame}${body}</svg>`
    const file=`profile/cards/${id}-${theme}.svg`
    await writeFile(file,svg)
    card[theme]={file,svg}
  }
  cards.push(card)
}

const scene=sceneAt(new Date(d.checks?.checkedAt||Date.now()))
await add('header',1280,512,`${c.name} (@${c.login}) • ${c.brand} • ${c.role} in ${c.location}. Pixel art of Carl coding beside an orange cat in Cebu, ${scene}.`,async theme=>{
  const pitch=512/(6*c.brand.length-1)
  let body=await studio(scene,p.bg)
  body+=`<style>
    @keyframes terminal{0%{transform:scaleX(0)}21%,92%{transform:scaleX(1)}98%,100%{transform:scaleX(0)}}
    @keyframes typing{0%{transform:translateX(0)}21%,92%{transform:translateX(337px)}98%,100%{transform:translateX(0)}}
    @media(prefers-reduced-motion:no-preference){
      .command{transform-origin:102px 0;animation:terminal 14s steps(17) infinite}
      .typeCursor{animation:typing 14s steps(17) infinite}
    }
  </style><defs><clipPath id="typing"><rect class="command" x="102" y="47" width="337" height="57"/></clipPath></defs>`
  body+=icon('Terminal',47,52,43)+'<g clip-path="url(#typing)">'+text(102,88,33,'echo "@'+c.login+'"',p.accent)+'</g>'
  body+='<g class="typeCursor" transform="translate(337 0)">'+rect(109,59,15,34,p.accent,2,'class="caret"')+'</g>'
  for(const cell of letterGrid){
    const {x,y,on}=cell,px=49+x*pitch,py=137+y*pitch
    const rand=(x*97+y*79+13*x*y+x*x*13)%19
    body+=rect(px,py,pitch-1.55,pitch-1.55,rand<3?p.edge:p.heat[0],1.75)
    if(on)body+=rect(px,py,pitch-1.55,pitch-1.55,rand%5===2?p.heat[4]:p.accent,1.75,motion(50+x*22+y*10,'light'))
  }
  body+=text(47,299,47,c.name,p.fg,'start',526)
  body+=text(48,360,39,c.role,p.fg,'start',526)
  body+=icon('Pin',46,389,32,p.accent)+text(90,416,31,c.location,p.sub,'start',473)
  body+=dot(61,461,7,p.accent)+text(90,471,28,scene.toUpperCase()+'  /  PHT',p.accent)
  return body
})

await add('about',1280,365,'About me. '+c.about.map(([when,line])=>line+' ('+when+')').join('. '),()=>{
  let b=heading('Branch','git log --graph')+group(text(1236,66,26,'HEAD → main',p.accent,'end'),90)
  b+=rect(42,97,1196,2,p.edge)
  b+=rect(60,145,4,165,p.heat[2],2,motion(70,'draw'))
  c.about.forEach(([when,line],i)=>{
    const y=145+i*55
    b+=group(dot(62,y,13,p.bg)+dot(62,y,9,i?p.heat[2]:p.accent)+
      text(100,y+10,26,hash(line),p.accent)+text(250,y+10,30,line,p.fg,'start',797)+
      text(1236,y+10,25,when,p.sub,'end'),90+275*i)
  })
  return b
})

await add('stack',1280,120+Math.ceil(c.stack.length/8)*150,'Tech stack. '+c.stack.map(x=>x[0]).join(', '),()=>{
  let b=heading('Layers','Tech stack')
  c.stack.forEach(([label,key],i)=>{
    const x=42+151*(i%8),y=103+150*Math.floor(i/8)
    b+=group(box(x,y,138,134,p.tile,p.edge,14)+icon(key,x+41,y+20,56,p.fg)+
      text(x+69,y+111,23,label,p.sub,'middle',122),65*i,'flip')
  })
  return b
})

const metrics=[['Commits',d.commits],['PRs',d.prs],['Issues',d.issues],['Stars',d.stars],['Repos',d.repos]]
await add('stats',630,438,`Public GitHub activity through ${d.to}. ${metrics.map(([k,v])=>k+' '+v).join(', ')}. Commits, PRs and issues cover 365 days. Stars and repositories are totals.`,()=>{
  let b=heading('Chart','GitHub stats')
  const max=Math.max(...metrics.map(([,value])=>value),1)
  metrics.forEach(([name,value],i)=>{
    const x=80+117*i
    const h=value===0?0:Math.max(1,Math.round(8*Math.log1p(value)/Math.log1p(max)))
    for(let j=0;j<8;j++)for(let k=0;k<3;k++){
      const cellX=x-34+k*24,cellY=307-24*j
      b+=rect(cellX,cellY,20,20,p.heat[0],3)
      if(j<h)b+=rect(cellX,cellY,20,20,j===h-1?p.heat[4]:p.heat[2+Math.round(1.3*j/h)],3,motion(j*84+i*90+k*22,'drop'))
    }
    b+=group(text(x,115,32,fmt(value),p.fg,'middle',98)+text(x,363,23,name,p.fg,'middle'),100+90*i)
  })
  return b+rect(30,378,334,2,p.edge)+rect(383,378,215,2,p.edge)+text(197,410,21,'Past 365 days',p.sub,'middle')+text(490,410,21,'Totals',p.sub,'middle')
})
await add('languages',630,438,'Public code by size. '+languages.map(([l,v])=>l+' '+v+'%').join(', ')+'. Excludes forks and this profile.',()=>{
  let b=heading('Code','Languages')
  let start=0
  languages.forEach(([lang,pct],i)=>{
    const y=142+54*i
    b+=group(rect(339,y-19,20,20,p.lang[i],4)+text(372,y,25,lang,p.fg,'start',150)+text(595,y,25,pct+'%',p.sub,'end'),i*150)
    for(let j=start;j<start+pct;j++){
      const x=42+j%10*27,top=110+Math.floor(j/10)*27
      b+=rect(x,top,23,23,p.lang[i],4,motion(j*10,'pop'))
    }
    start+=pct
  })
  if(!languages.length)return b+text(315,225,26,'No public code yet',p.sub,'middle')
  return b+text(315,408,20,'1 square = 1% of public code',p.sub,'middle')
})
await add('streak',1280,415,`Activity from ${d.from} to ${d.to}. ${summary.total} contributions. Current streak ${days(summary.current)}. Longest ${days(summary.best)} (${range}).`,()=>{
  let b=heading('Calendar','Contribution map',date(d.from,true)+' – '+date(d.to,true))
  const pad=new Date(d.from+'T00:00:00Z').getUTCDay()
  const step=1196/Math.ceil((d.activity.length+pad)/7)
  const peak=Math.max(1,...d.activity)
  let prev=-3
  d.activity.forEach((v,i)=>{
    const day=offset(d.from,i),col=Math.floor((i+pad)/7),row=(i+pad)%7
    const x=43+col*step,y=132+row*step
    if((day.endsWith('01')||i===0)&&col-prev>=2&&col<=50){
      b+=text(x,116,20,new Date(day+'T00:00:00Z').toLocaleString('en-US',{month:'short',timeZone:'UTC'}),p.sub)
      prev=col
    }
    const level=v?Math.ceil(Math.sqrt(v/peak)*4):0
    b+=rect(x,y,step-3.8,step-3.8,p.heat[0],3.4)
    if(v)b+=rect(x,y,step-3.8,step-3.8,p.heat[level],3.4,motion(col*11,'pop'))
    if(i>=summary.start&&i<=summary.end)b+=rect(x+.6,y+.6,step-5,step-5,'none',3.4,
      `stroke="${p.fg}" stroke-width="2.4" ${motion(670+660*(i-summary.start)/summary.best,'light')}`)
  })
  b+=snake(d.activity,pad,step,p)
  const metrics=[
    [44,summary.total,'contributions','Last 365 days'],
    [437,days(summary.current),'current streak','As of '+date(d.to,true)],
    [843,days(summary.best),'longest streak',range]
  ]
  metrics.forEach(([x,amount,label,detail],i)=>{
    const str=String(amount)
    const width=Math.min(209,38*.6*str.length)
    b+=group(text(x,343,38,str,p.fg,'start',209)+text(x+width+16,342,25,label,p.accent,'start',365-width-16)+text(x,381,24,detail,p.sub),250+i*170)
    if(i)b+=rect(x-31,312,2,70,p.edge)
  })
  return b
})
const localCheck=d.checks?.checkedAt?new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Manila',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(new Date(d.checks.checkedAt))+' PHT':'Pending'
await add('projects',1280,110,'Featured projects. Public homepage checks as of '+localCheck,()=>icon('Grid',41,33,42)+text(106,71,40,'Featured projects')+text(1234,68,27,'Checked '+localCheck,p.sub,'end',615))
for(const [i,project] of c.projects.entries()){
  const {name,description,label,url,tags}=project
  const demo=await readFile('profile/demo-'+(i+1)+'.gif')
  const still=await sharp(demo,{page:14}).webp({quality:86}).toBuffer()
  const status=d.checks?.sites?.find(s=>s.name===name)?.status
  const state=({online:'Online',unverified:'Unverified',unavailable:'Unavailable'})[status]??'Unchecked'
  await add('project-'+(i+1),1280,476,`${name}. Homepage ${state.toLowerCase()}. ${description} ${tags.join(', ')}. ${label}.`,theme=>{
    const ink=status==='online'?(theme==='dark'?'#75e0b0':'#0a6246'):status==='unavailable'?p.accent:p.sub
    let b=dot(56,52,10,ink)+text(80,62,29,state,ink)+text(545,62,28,label,p.accent,'end')+icon('Arrow',557,34,34)
    b+=text(39,156,72,name,p.fg,'start',555)
    const rows=wrap(description,25)
    if(rows.length>3)throw Error('Shorten the project description for '+name)
    rows.forEach((row,j)=>b+=text(43,231+54*j,37,row,p.fg,'start',552))
    let x=44
    for(const tag of tags){
      const w=tag.length*16.8+41
      b+=box(x,384,w,59,p.tile,p.edge,9)+text(x+w/2,423,28,tag,p.sub,'middle')
      x+=w+14
    }
    b+=box(622,37,624,401,p.tile,p.edge,15)
    b+=dot(648,61,6,p.accent)+dot(669,61,6,p.heat[2])+dot(690,61,6,p.heat[1])
    b+=text(1223,69,22,'DEMO  /  0'+(i+1),p.sub,'end')
    b+=`<style>.demo{display:none}@media(prefers-reduced-motion:no-preference){.demo{display:inline}.poster{display:none}}</style>
    <image class="poster" x="633" y="82" width="602" height="346" href="data:image/webp;base64,${still.toString('base64')}"/>
    <image class="demo" x="633" y="82" width="602" height="346" href="data:image/gif;base64,${demo.toString('base64')}"/>`
    return b
  },url)
}
const periods=months(d.activity,d.to)
const series=periods.map(([,v])=>v)
const lastWeek=weekly(d.activity).at(-1)
await add('monthly',1280,396,'Monthly GitHub contributions through '+d.to+'. '+periods.map(([day,v])=>day+', '+v).join('. '),()=>{
  let b=heading('Chart','Monthly contributions',fmt(lastWeek)+' in the last 7 days')
  const max=Math.max(1,...series),base=308
  for(let i=0;i<=3;i++)b+=rect(43,base-54*i,1193,2,p.edge)
  series.forEach((v,i)=>{
    const h=162*v/max,x=91+i*99.5
    b+=rect(x-24,base-(h||3),48,h||3,v?p.heat[i===11?4:3]:p.sub,5,'class="bar" style="animation-delay:'+i*40+'ms"')
    b+=text(x,base-16-h,29,fmt(v),v?p.fg:p.sub,'middle',91)
    b+=text(x,362,26,date(periods[i][0]+'-01').split(' ')[0],p.sub,'middle')
  })
  return b+`<style>@keyframes riseBar{from{transform:scaleY(.05)}}@media(prefers-reduced-motion:no-preference){.bar{transform-origin:0 308px;animation:riseBar .65s ease-out both}}</style>`
})
const recent=d.recent??[]
if(recent.length){
  await add('recent',1280,109,'Latest public projects by most recent push',()=>icon('Branch',42,32,44)+text(105,71,40,'Latest public projects')+text(1236,68,26,'By last push',p.sub,'end'))
  for(const [i,r] of recent.entries()){
    const pushed=date(r.pushedAt.slice(0,10),true)
    await add('repo-'+i,1280,103,`${r.name}, ${r.language}. Pushed ${pushed}.`,()=>{
      const name=r.name.length>31?r.name.slice(0,29)+'…':r.name
      return icon('Github',46,30,42,p.fg)+text(113,65,35,name,p.accent,'start',640)+text(795,62,28,r.language,p.sub,'start',180)+text(1188,62,26,pushed,p.fg,'end',201)+icon('Arrow',1200,35,32)
    },`https://github.com/${c.login}/${r.name}`)
  }
}

for(const [i,[name,key,url]] of c.links.entries()){
  await add('link-'+(i+1),450,96,`${name} · ${url.replace('mailto:','')}`,()=>{
    const x=(450-60-name.length*20.4)/2
    return group(icon(key,x,26,44)+text(x+62,60,34,name),100*i,'flip')
  },url)
}
await add('footer',1280,276,'Salamat sa pagbisita! A pixel cat collects coins along the Cebu skyline. Contact Carl by email.',()=>{
  return arcade()+text(640,64,41,'Salamat sa pagbisita!','#fff5d4','middle')
},c.links.find(([name])=>name==='Email')[2])

function picture(card){
  const {w,alt,dark,light,link}=card
  const pct=w===1280?100:49
  const img=`<picture><source media="(prefers-color-scheme: dark)" srcset="${dark.file}"><img src="${light.file}" width="${pct}%" alt="${esc(alt)}"></picture>`
  return link?`<a href="${esc(link)}">${img}</a>`:img
}
const groups=[['header'],['projects'],...c.projects.map((_,i)=>['project-'+(i+1)]),
  ...(recent.length?[['recent'],...recent.map((_,i)=>['repo-'+i])]:[]),
  ['stack'],['about'],['monthly'],['streak'],['stats','languages'],['link-1','link-2'],['link-3','link-4'],['footer']]
const rows=groups.map(g=>g.map(id=>cards.find(card=>card.id===id)))
const doc=rows.map((row,i)=>{
  let html=(i===1?c.intro+'\n\n':'')+'<p align="center">\n'+row.map(picture).join('\n')+'\n</p>'
  const id=row[0].id
  if(id.startsWith('project-')){
    const n=Number(id.split('-')[1]),project=c.projects[n-1]
    const words=[`[Watch ${project.name} GIF](profile/demo-${n}.gif)`]
    if(project.label==='Live app')words.unshift(`[Live demo](${project.url})`)
    words.push(`[Case study](${c.links[0][2]}projects/${project.slug})`)
    html+='\n\n'+words.join(' · ')
  }
  return html
}).join('\n\n')
await writeFile('README.md',doc+'\n')
await writeFile('preview.html',makePreview(rows,c,d,esc))
console.log('Rendered '+cards.length*2+' SVGs, README.md and preview.html for @'+c.login+' through '+d.to)
