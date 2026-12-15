// Fetch only public aggregate data. A failure never overwrites the previous render.
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {offset,windowFor,validate} from './data.mjs'
import {latest,monitor} from './live.mjs'
const {login,projects,excludeRecent}=JSON.parse(await readFile(new URL('config.json',import.meta.url)))
const token=process.env.GITHUB_TOKEN
const request=async (path,payload)=>{
  const response=await fetch('https://api.github.com/'+path,{
    headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
    ...(payload?{method:'POST',body:JSON.stringify(payload)}:{}),signal:AbortSignal.timeout(35000)
  })
  if(!response.ok) throw Error('GitHub '+path.split('?')[0]+' returned '+response.status)
  const json=await response.json()
  if(json.errors?.length || json.incomplete_results) throw Error(json.errors?.[0]?.message || 'Incomplete GitHub search')
  return json
}
export async function collect(api,today){
  const {from,to}=windowFor(today)
  const query=`query Profile($login:String!, $from:DateTime!, $to:DateTime!, $after:String) {
    user(login:$login) {
      followers {totalCount}
      contributionsCollection(from:$from,to:$to) {
        contributionCalendar { weeks { contributionDays { date contributionCount } } }
      }
      repositories(first:50,after:$after,ownerAffiliations:[OWNER],privacy:PUBLIC) {
        pageInfo {hasNextPage endCursor}
        totalCount
        nodes {
          name isFork isArchived isPrivate pushedAt primaryLanguage { name } stargazerCount
          languages(first:100,orderBy:{field:SIZE,direction:DESC}) {
            totalSize edges { size node { name } }
          }
        }
      }
    }
  }`
  const languages=Object.create(null), calendar=new Map()
  const actualRepos=[]
  let stars=0,followers,repos,after=null,seen=0
  do{
    const variables={login,from:from+'T00:00:00Z',to:to+'T23:59:59Z',after}
    const {data:{user}}=await api('graphql',{query,variables})
    followers=user.followers.totalCount
    for(const week of user.contributionsCollection.contributionCalendar.weeks)
      for(const d of week.contributionDays) calendar.set(d.date,d.contributionCount)
    const page=user.repositories
    repos=page.totalCount
    for(const repo of page.nodes){
      seen++
      actualRepos.push(repo)
      if(repo.isFork) continue
      stars+=repo.stargazerCount
      if(repo.name.toLowerCase()===login.toLowerCase()) continue
      let left=repo.languages.totalSize
      for(const {size,node} of repo.languages.edges){
        languages[node.name]=(languages[node.name]||0)+size;left-=size
      }
      if(left>0) languages.Other=(languages.Other||0)+left
    }
    after=page.pageInfo.hasNextPage?page.pageInfo.endCursor:null
  }while(after)
  if(seen!==repos) throw Error('Public repository list changed while loading')
  const activity=Array.from({length:365},(_,i)=>calendar.get(offset(from,i)))
  const search=async(type,filter)=>{
    const q=encodeURIComponent('author:'+login+' '+filter+from+'..'+to+' is:public')
    return (await api('search/'+type+'?q='+q+'&per_page=1')).total_count
  }
  const commits=await search('commits','author-date:')
  const prs=await search('issues','type:pr created:')
  const issues=await search('issues','type:issue created:')
  return validate({login,from,to,followers,repos,stars,languages,activity,commits,prs,issues,recent:latest(actualRepos,login,excludeRecent)},login)
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  if(!token) console.log('No GITHUB_TOKEN. Keeping the last public snapshot.')
  else {
    const [result,checks]=await Promise.all([collect(request,new Date().toISOString().slice(0,10)),monitor(projects)])
    result.checks=checks
    const directory=new URL('data/',import.meta.url)
    await mkdir(directory,{recursive:true})
    await writeFile(new URL('github.tmp',directory),JSON.stringify(result,null,2)+'\n')
    await rename(new URL('github.tmp',directory),new URL('github.json',directory))
    console.log('Public activity through '+result.to)
  }
}
