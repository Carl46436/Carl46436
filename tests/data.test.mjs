import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const data = existsSync('profile/data.mjs') ? await import('../profile/data.mjs') : {}
test('streaks use consecutive days, include yesterday until today ends and retain the earliest tied run',()=>{
  assert.ok(data.streaks)
  const summary=data.streaks([1,3,0,1,3,0])
  assert.deepEqual(summary,{total:8,current:2,best:2,start:0,end:1})
  assert.equal(data.streaks([1,0,0]).current,0)
  assert.equal(data.streaks([0,1,1]).current,2)
  assert.equal(data.streaks([0]).best,0)
})
test('largest remainder fills exactly 100 squares, consolidates small languages, and never fabricates data',()=>{
  assert.ok(data.shares)
  assert.deepEqual(data.shares({A:1,B:1,C:1}),[['A',34],['B',33],['C',33]])
  assert.deepEqual(data.shares({A:30,B:25,C:20,D:10,E:8,F:7}),[['A',30],['B',25],['C',20],['D',10],['Other',15]])
  assert.deepEqual(data.shares({A:0}),[])
})
test('UTC windows contain 365 days across leap day and do not silently accept missing days',()=>{
  assert.ok(data.windowFor)
  assert.deepEqual(data.windowFor('2024-03-01'),{from:'2023-03-03',to:'2024-03-01'})
  const d=JSON.parse(readFileSync('profile/snapshot.json'))
  assert.ok(data.validate(d,d.login))
  assert.throws(()=>data.validate({...d,activity:d.activity.slice(1)},d.login))
  assert.throws(()=>data.validate({...d,commits:null},d.login))
  assert.throws(()=>data.validate(d,'unrelated'))
})
test('a local run without a token preserves cached stats',()=>{
  const path='profile/data/github.json'
  const cached=()=>existsSync(path)?readFileSync(path,'utf8'):null
  const before=cached()
  const {status,stdout}=spawnSync(process.execPath,['profile/fetch.mjs'],{env:{...process.env,GITHUB_TOKEN:''},encoding:'utf8'})
  assert.equal(status,0)
  assert.match(stdout,/GITHUB_TOKEN/)
  assert.equal(cached(),before)
})
test('public aggregation respects pagination, leaves out forks and generated profile code, and rejects missing dates',async()=>{
  const {collect}=await import('../profile/fetch.mjs')
  const dates=Array.from({length:365},(_,i)=>({date:new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10),contributionCount:i===200?3:0}))
  const repo=(name,n,isFork=false)=>({name,isFork,stargazerCount:n,languages:{totalSize:n,edges:[{size:n,node:{name:'JS'}}]}})
  const fixture=async (path,body)=>{
    if(path.startsWith('search/commits?'))return {total_count:2}
    if(path.startsWith('search/issues?'))return {total_count:0}
    const page2=body.variables.after==='next'
    return {data:{user:{followers:{totalCount:1},contributionsCollection:{contributionCalendar:{weeks:[{contributionDays:dates}]}},
      repositories:{totalCount:4,pageInfo:{hasNextPage:!page2,endCursor:'next'},nodes:page2?[repo('App',4),repo('Carl46436',7)]:[repo('A',8),repo('B',40,true)]}}}}
  }
  const result=await collect(fixture,'2026-12-31')
  assert.deepEqual({...result.languages},{JS:12})
  assert.equal(result.stars,19)
  assert.equal(result.activity[200],3)
  assert.equal(result.repos,4)
  dates.splice(280,1)
  await assert.rejects(collect(fixture,'2026-12-31'),/incomplete/)
})
