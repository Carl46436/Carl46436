import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import subsetFont from 'subset-font'
import * as icons from 'simple-icons'
import {art,wordmark,lines,palettes} from './art.mjs'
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
const [left,top,width,height]=c.crop
const portrait=await sharp('profile/'+c.avatar).rotate().extract({left,top,width,height}).resize(40,40).greyscale().normalise().raw().toBuffer()
const letterGrid=wordmark(c.brand)
const cards=[]
const style=`
text{font-family:JB,"Liberation Mono",monospace;font-weight:600}
@keyframes reveal{0%,100%{opacity:0;transform:translateY(6px)}4%,93%{opacity:1;transform:none}98%{opacity:0;transform:none}}
@keyframes pop{0%,100%{transform:scale(.15);opacity:0}3%{transform:scale(1.05);opacity:1}5%,93%{transform:scale(1);opacity:1}98%{transform:scale(.3);opacity:0}}
@keyframes flip{0%,100%{transform:scaleX(.04);opacity:.1}5%,93%{transform:none;opacity:1}98%{transform:scaleX(.04);opacity:0}}
@keyframes drop{0%,100%{opacity:0;transform:translateY(-24px)}3%,93%{opacity:1;transform:none}98%{opacity:0;transform:none}}
@keyframes light{0%,100%{opacity:.05}3%{opacity:1}10%{filter:brightness(1)}14%{filter:brightness(1.6)}19%,93%{filter:brightness(1);opacity:1}98%{opacity:.05}}
@keyframes draw{0%,100%{transform:scaleY(0)}10%,93%{transform:scaleY(1)}98%{transform:scaleY(0)}}
@media (prefers-reduced-motion:no-preference){
 .m{transform-box:fill-box;transform-origin:center;animation:reveal 12s ease-in-out var(--t,0ms) infinite both}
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
    const body=draw()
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

await add('header',1280,420,`${c.name} (@${c.login}) • ${c.brand} • ${c.role} in ${c.location}`,()=>{
  const pitch=800/(6*c.brand.length-1)
  let body=box(37,37,346,346,p.tile,p.edge,16)
  // Group by diagonal, so the portrait uses 79 animation tracks instead of 1,600.
  const diagonals=Array(79).fill('')
  portrait.forEach((lum,i)=>{
    const x=i%40,y=Math.floor(i/40)
    const level=Math.min(6,Math.floor(Math.pow(lum/255,.79)*7))
    diagonals[x+y]+=rect(50+x*8,50+y*8,7.48,7.48,p.portrait[level],.95)
  })
  body+=diagonals.map((line,i)=>group(line,11*i,'reveal')).join('')
  body+=group(text(430,78,30,'@'+c.login,p.accent)+icon('Pin',897,50,31,p.sub)+text(1230,77,28,c.location,p.sub,'end',289),20)
  for(const cell of letterGrid){
    const {x,y,on}=cell,px=430+x*pitch,py=118+y*pitch
    const rand=(x*97+y*79+13*x*y+x*x*13)%19
    body+=rect(px,py,pitch-2.6,pitch-2.6,rand<3?p.edge:p.heat[0],3.4)
    if(on)body+=rect(px,py,pitch-2.6,pitch-2.6,[p.accent,p.accent,p.heat[4],p.accent,p.accent][rand%5],3.4,motion(55+x*26+y*12,'light'))
    else if(rand<4)body+=rect(px,py,pitch-2.6,pitch-2.6,p.heat[2],3.4,`opacity=".18"`)
  }
  body+=group(text(430,322,46,c.name,p.fg,'start',789)+text(430,373,31,c.role,p.sub),480)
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
await add('projects',1280,102,'Selected projects',()=>heading('Grid','Selected projects')+tiles(1116,40,5,20,25))
for(const [i,project] of c.projects.entries()){
  const {name,description,label,url,tags}=project
  await add('project-'+(i+1),630,318,`${name} — ${label}. ${description} ${tags.join(', ')}.`,()=>{
    let b=''
    const ink=['none',p.heat[1],p.heat[3],p.accent,p.fg]
    const grid=art[project.icon]||art.folder
    grid.forEach((line,y)=>{
      let row=''
      Array.from(line).forEach((ch,x)=>{if(ch!=='.')row+=rect(35+x*6.5,32+y*6.5,6.2,6.2,ink[+ch],.8)})
      b+=group(row,40*y,'pop')
    })
    b+=group(text(158,76,43,name,p.fg,'start',372)+text(158,116,24,label,p.accent)+icon('Arrow',555,43,40),100)
    const lines=wrap(description,32)
    if(lines.length>2)throw Error('Shorten the two-line description for '+name)
    lines.forEach((str,i)=>b+=group(text(36,183+i*40,30,str,p.fg,'start',558),320+110*i))
    let x=38
    tags.forEach((tag,i)=>{
      b+=group(rect(x,267,14,14,p.heat[i?3:4],2)+text(x+26,283,24,tag,p.sub),580+90*i)
      x+=tag.length*14.4+67
    })
    return b
  },url)
}
for(const [i,[name,key,url]] of c.links.entries()){
  await add('link-'+(i+1),300,98,`${name} · ${url.replace('mailto:','')}`,()=>{
    const x=(300-50-name.length*17.4)/2
    return group(icon(key,x,30,38)+text(x+53,59,29,name),100*i,'flip')
  },url)
}
await add('footer',1280,103,'git push origin main — Everything up-to-date',()=>{
  const blocks=repeat(20,i=>rect(471+18*i,43,15,18,p.heat[0],3)+rect(471+18*i,43,15,18,p.heat[1+Math.floor(i/5)],3,motion(i*60,'pop')))
  return icon('Terminal',37,32,39)+text(94,62,27,'git push origin main')+blocks+group(text(1238,62,27,'Everything up-to-date',p.sub,'end'),1260)
})

function picture(card){
  const {w,alt,dark,light,link}=card
  const pct=w===1280?100:w===630?49:24
  const img=`<picture><source media="(prefers-color-scheme: dark)" srcset="${dark.file}"><img src="${light.file}" width="${pct}%" alt="${esc(alt)}"></picture>`
  return link?`<a href="${esc(link)}">${img}</a>`:img
}
const groups=[[0],[1],[2],[3,4],[5],[6],[7,8],[9,10],[11,12,13,14],[15]]
const rows=groups.map(g=>g.map(i=>cards[i]))
const doc=rows.map(row=>'<p align="center">\n'+row.map(picture).join('\n')+'\n</p>').join('\n\n')
await writeFile('README.md',doc+'\n')
await writeFile('preview.html',makePreview(rows,c,d,esc))
console.log('Rendered '+cards.length*2+' SVGs, README.md and preview.html for @'+c.login+' through '+d.to)
