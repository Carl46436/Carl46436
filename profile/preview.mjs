// This local viewer never runs inside GitHub. Images work directly from the ZIP after extraction.
export function makePreview(rows,c,d,esc){
  const intro=esc(c.intro).replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\[([^\]]+)\]\(((?:https:\/\/|mailto:)[^)]+)\)/g,'<a href="$2">$1</a>').replaceAll('\n\n','</p><p>')
  const encode=svg=>'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
  const render=card=>{
    const {id,alt,link,w,h}=card
    const img=`<img id="${id}" width="${w}" height="${h}" src="${encode(card.dark.svg)}" data-light="${encode(card.light.svg)}" alt="${esc(alt)}">`
    return link?`<a target="_blank" rel="noopener noreferrer" href="${esc(link)}">${img}</a>`:img
  }
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(c.brand)} · GitHub profile</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0d1117;color:#e6edf3;--edge:#30363d;--ink:#e6edf3;--base:#0d1117;--muted:#9ba6b4;--focus:#ff787b;font:14px/1.45 system-ui,sans-serif}
body.light{color:#1f2328;background:#fff;--ink:#1f2328;--edge:#d0d7de;--base:white;--muted:#57606a;--focus:#a81323}
header,main{width:min(880px,96%);margin:auto}
header,nav,section{display:flex;align-items:center;gap:12px}
header{justify-content:space-between;padding:20px 0 16px;flex-wrap:wrap}
nav{gap:6px}button{border:1px solid var(--edge);font:inherit;border-radius:7px;padding:7px 13px;cursor:pointer;color:inherit;background:var(--base)}
button:hover,button[aria-pressed=true]{color:var(--base);background:var(--ink)}
a,button{outline-offset:3px}a:focus-visible,button:focus-visible{outline:3px solid var(--focus)}
a{border-radius:12px;color:inherit;text-decoration:none}a:hover{box-shadow:0 0 0 2px var(--focus)}
header span{color:var(--muted)}main{border:1px solid var(--edge);border-radius:8px;padding:24px}
.intro{font-size:16px;line-height:1.55}.intro a{color:var(--focus);text-decoration:underline}.intro a:hover{box-shadow:none}section{margin-top:14px;align-items:stretch}section:first-child{margin:0}section>*{flex:1;min-width:0}
img{width:100%;height:auto;display:block;align-self:start}
footer{text-align:center;color:var(--muted);font-size:12px;margin:18px auto 36px}
@media(max-width:600px){.intro{font-size:15px}.r2,.r4{display:grid;grid-template-columns:1fr 1fr}.r4{grid-template-columns:1fr 1fr}main{padding:8px}section{gap:8px;margin-top:9px}header{padding:13px 4px}button{padding:6px 11px}}
</style></head><body>
<header><div><strong>${esc(c.login)}</strong><span> / README.md</span></div>
<nav aria-label="Preview settings"><button id="dark" aria-pressed="true">Dark</button><button id="light" aria-pressed="false">Light</button><button id="still" aria-pressed="false">Static</button></nav>
</header>
<main>${rows.map((row,i)=>`${i===1?`<div class="intro"><p>${intro}</p></div>`:""}<section class="r${row.length}">${row.map(render).join('')}</section>`).join('\n')}</main>
<footer>GitHub profile preview · Public data through ${d.to} UTC</footer>
<script>
const get=id=>document.getElementById(id)
const imgs=Array.from(document.images)
imgs.forEach(img=>img.dataset.dark=img.src)
let mode='dark',still=window.matchMedia('(prefers-reduced-motion: reduce)').matches
function paint(){
  document.body.classList.toggle('light',mode==='light')
  for (const key of ['dark','light'])get(key).setAttribute('aria-pressed',String(key===mode))
  get('still').setAttribute('aria-pressed',String(still))
  for(const img of imgs){
    const src=img.dataset[mode]
    if(!still){img.src=src;continue}
    const [head,body]=src.split(',')
    img.src=head+','+btoa(atob(body).replace('</style>','*{animation:none!important}.snake,.demo{display:none!important}.poster{display:inline!important}</style>'))
  }
}
get('dark').onclick=()=>{mode='dark';paint()}
get('light').onclick=()=>{mode='light';paint()}
get('still').onclick=()=>{still=!still;paint()}
if(still)paint()
</script></body></html>`
}
