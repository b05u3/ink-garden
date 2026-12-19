const assert=require('node:assert/strict')
const code=require('fs').readFileSync(require('node:path').join(__dirname,'..','main.js'),'utf8')
const mock=new Proxy({},{get:()=>class{}})
const tools=new Function('require','module',code.replace('const api=', 'let api=')+'\nreturn {added,blob,safePath,api,inspect,push,set:f=>api=f}')(k=>k==='obsidian'||k.startsWith('@')?mock:require(k),{})
const {added,blob,safePath,api,inspect,push}=tools
const edit=(before,s,kind='input.type')=>added({docChanged:true,isUserEvent:t=>kind.startsWith(t),startState:{doc:{sliceString:(a,b)=>before.slice(a,b)}},changes:{iterChanges:fn=>fn(before.length,before.length,before.length,before.length+s.length,s)}})
assert.equal(edit('','Hello world'),2)
assert.equal(edit('hello','w'),0)
assert.equal(edit('hello',' there!'),1)
assert.equal(edit('','a b c','input.paste'),3)
assert.equal(edit('','test','undo'),0)
assert(!safePath('.obsidian/a.md'));assert(!safePath('private/.secret/a.md'));assert(safePath('Notes/😀.md'))
assert.equal(blob(Buffer.alloc(0)),'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391')
async function run(){
 if(process.argv[2]){
 const login=(await api('graphql',{query:'query{viewer{login}}'})).data.viewer.login
 const repo=(await api('user/repos?per_page=20&sort=pushed')).find(r=>r.permissions.push&&!r.archived&&r.size>0)
 console.log(login,repo?'repository read '+!!(await inspect(repo.full_name,login)).head:'no repo')
 }
 let sha='abc',sent
 tools.set(async(path,body)=>{if(path==='user')return {login:'user'}
 if(path==='repos/user/test')return {visibility:'private',full_name:'user/test',permissions:{push:true},default_branch:'main'}
 if(path.includes('/ref/'))return {object:{sha}}
 if(path.includes('/trees/'))return {tree:[]}
 if(path==='graphql'){sent=body;return {data:{createCommitOnBranch:{commit:{url:'ok'}}}}}
 throw Error(path)})
 const target=await inspect('user/test','user'),rows=[{path:'Hello.md',bytes:Buffer.from('héllo')}]
 assert.equal(await push(target,rows,'Update','user'),'ok')
 assert.equal(sent.variables.input.expectedHeadOid,'abc')
 assert.equal(sent.variables.input.fileChanges.additions[0].contents,rows[0].bytes.toString('base64'))
 sha='def';await assert.rejects(push(target,rows,'Update','user'),/changed/)
 console.log('tests passed')
}
run()
