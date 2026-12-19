'use strict'
const {Plugin,ItemView,Modal,Notice,PluginSettingTab,MarkdownView,Setting,setIcon,editorInfoField}=require('obsidian')
const {EditorView}=require('@codemirror/view')
const {spawn}=require('child_process')
const {createHash}=require('crypto')
const {existsSync}=require('fs')
const cli='C:\\Program Files\\GitHub CLI\\gh.exe'
const TYPE='ink-garden-calendar'
const day=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
function shift(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12)}
const fmt=n=>n.toLocaleString()
const words=s=>(s.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’]*/gu)||[]).length
function added(tr){
 if(!tr.docChanged || !['input','delete','move','undo','redo'].some(t=>tr.isUserEvent(t)) || tr.isUserEvent('undo') || tr.isUserEvent('redo') || tr.isUserEvent('move'))return 0
 let n=0
 tr.changes.iterChanges((a,b,c,d,insert)=>{
  if(c===d)return
  const doc=tr.startState.doc
  const l=doc.sliceString(Math.max(0,a-2),a),r=doc.sliceString(b,b+2)
  n+=Math.max(0,words(l+insert.toString()+r)-words(l+doc.sliceString(a,b)+r))
 })
 return n
}
function gh(args,body,progress){
 return new Promise((resolve,reject)=>{
  const proc=spawn(existsSync(cli)?cli:'gh',args,{windowsHide:true,cwd:require('os').homedir(),env:{...process.env,GH_HOST:'github.com',GH_NO_UPDATE_NOTIFIER:'1',NO_COLOR:'1'}})
  let out='',err=''
  proc.stdout.setEncoding('utf8').on('data',s=>out+=s)
  proc.stderr.setEncoding('utf8').on('data',s=>{err+=s;progress?.(err)})
  proc.stdin.on('error',()=>{})
  proc.on('error',()=>reject(Error('GitHub CLI could not start. Check its installation.')))
  const timer=setTimeout(()=>proc.kill(),progress?300000:90000)
  proc.on('close',code=>{
   clearTimeout(timer)
   if(code!==0)return reject(Error(err.trim().slice(-400)||'GitHub request timed out. Refresh and retry.'))
   try{resolve(out.trim()?JSON.parse(out):null)}catch{reject(Error('Unexpected GitHub response.'))}
  })
  proc.stdin.end(body?JSON.stringify(body):undefined)
 })
}
const api=(path,body,method='POST')=>gh(['api','--hostname','github.com',path,...(body?['-X',method,'--input','-']:[])],body)
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const validRepo=s=>/^[\w.-]+\/[\w.-]+$/.test(s)&&!s.split('/').some(x=>/^\.{1,2}$/.test(x))
const safePath=p=>p.split('/').every(x=>x&&!x.startsWith('.')&&!x.includes('\\'))&&/\.md$/i.test(p)
function btn(el,title,action,cta=false){
 const b=el.createEl('button',{text:title,cls:cta?'mod-cta':''})
 b.onclick=async()=>{b.disabled=true;try{await action()}catch(e){new Notice('Ink Garden · '+e.message,9000)}finally{b.disabled=false}}
 return b
}

class Garden extends Plugin{
 async onload(){
  this.data=Object.assign({days:{},user:'',repo:'',goal:500},await this.loadData())
  this.pending=Promise.resolve()
  this.registerView(TYPE,leaf=>new Calendar(leaf,this))
  this.addRibbonIcon('sprout','Open Ink Garden',()=>this.show())
  this.addCommand({id:'open',name:'Open writing calendar',callback:()=>this.show()})
  this.addCommand({id:'github',name:'Connect GitHub and choose repository',callback:()=>new Account(this).open()})
  this.addCommand({id:'push',name:'Review and push notes to GitHub',callback:()=>this.review()})
  this.addCommand({id:'push-note',name:'Review and push current note',editorCallback:(_,view)=>this.review(view.file)})
  this.addSettingTab(new Settings(this.app,this))
  this.status=this.addStatusBarItem()
  this.status.addClass('mod-clickable')
  this.status.onclick=()=>this.show()
  this.refresh()
  this.registerInterval(window.setInterval(()=>{if(this.today!==day(new Date()))this.refresh()},30000))
  this.registerEditorExtension(EditorView.updateListener.of(u=>{
   if(!u.docChanged || u.state.field(editorInfoField,false)?.file?.extension!=='md')return
   const count=u.transactions.reduce((n,t)=>n+added(t),0)
   if(!count)return
   const k=day(new Date())
   this.data.days[k]=(this.data.days[k]||0)+count
   this.status.setText('🌱 '+fmt(this.data.days[k])+' words')
   if(!this.timer)this.timer=setTimeout(()=>{this.timer=null;this.save();this.refresh()},1200)
  }))
  if(!this.data.seeded||this.data.history===undefined)await this.seed()
 }
 onunload(){if(this.timer){clearTimeout(this.timer);this.save()}}
 save(){
  this.pending=this.pending.then(()=>this.saveData(this.data)).catch(()=>new Notice('Ink Garden could not save writing data. Check vault permissions.'))
  return this.pending
 }
 refresh(){
  this.today=day(new Date())
  this.status.setText('🌱 '+fmt(this.data.days[this.today]||0)+' words')
  this.app.workspace.getLeavesOfType(TYPE).forEach(l=>l.view.draw?.())
 }
 async show(){
  const w=this.app.workspace
  let leaf=w.getLeavesOfType(TYPE)[0]
  if(!leaf){leaf=w.getLeaf('tab');await leaf.setViewState({type:TYPE,active:true})}
  await w.revealLeaf(leaf)
 }
 review(file){if(!this.data.repo)return new Account(this,file,true).open()
  new Review(this,file).open()}

 async seed(){
  const v=this.app.vault,path=v.configDir+'/plugins/keep-the-rhythm/data.json'
  try{
   if(await v.adapter.exists(path)){
    const records=JSON.parse(await v.adapter.read(path)).stats.dailyActivity
    const history={}
    for(const {date,changes} of records){
     if(!/^\d{4}-\d\d-\d\d$/.test(date)||date>day(new Date()))continue
     const n=changes.reduce((sum,c)=>sum+(Number.isInteger(c.w)?Math.max(0,c.w):0),0)
     if(n)history[date]=(history[date]||0)+n
    }
    this.data.history=Object.keys(history).length
    this.data.days={...history,...this.data.days}
   }
   this.data.history??=0;this.data.seeded=true;await this.save();this.refresh()
  }catch{new Notice('Ink Garden could not load past writing. Tracking new edits only.')}
 }
}
module.exports=Garden

function periodBounds(today,period,anchor){
 const d=anchor||today
 if(period==='month')return [new Date(d.getFullYear(),d.getMonth(),1,12),new Date(d.getFullYear(),d.getMonth()+1,0,12)]
 if(period==='week'){
  const monday=shift(d,-((d.getDay()+6)%7))
  return [monday,shift(monday,6)]
 }
 if(period==='rolling')return [shift(today,-364),today]
 return [new Date(+period,0,1,12),new Date(+period,11,31,12)]
}
class Calendar extends ItemView{
 constructor(leaf,p){super(leaf);this.p=p;this.period='month';this.anchor=null}
 getViewType(){return TYPE}
 getDisplayText(){return 'Ink Garden'}
 getIcon(){return 'sprout'}
 async onOpen(){this.draw()}
 draw(){
  const root=this.contentEl, data=this.p.data,today=shift(new Date(),0),now=day(today)
  const scroll=root.querySelector('.ig-scroll')?.scrollLeft
  root.empty();root.addClass('ig-root')
  const box=root.createDiv('ig-box')
  const head=box.createDiv('ig-row')
  setIcon(head.createSpan('ig-icon'),'sprout')
  head.createEl('h2',{text:'Ink Garden'})
  const select=head.createEl('select',{cls:'dropdown'})
  const years=new Set([today.getFullYear(),...Object.keys(data.days).map(k=>Number(k.slice(0,4)))])
  select.add(new Option('Ce mois-ci','month'))
  select.add(new Option('Cette semaine','week'))
  select.add(new Option('12 derniers mois','rolling'))
  for(const year of [...years].sort((a,b)=>b-a))select.add(new Option(String(year),String(year)))
  const short=this.period==='month'||this.period==='week'
  const [start,end]=periodBounds(today,this.period,this.anchor)
  if(this.anchor)select.add(new Option(this.period==='month'?'Par mois':'Par semaine','browse'))
  select.value=this.anchor?'browse':this.period
  select.onchange=()=>{this.period=select.value;this.anchor=null;this.draw()}
  if(short){
   const bar=box.createDiv('ig-row ig-nav')
   const move=delta=>{
    const d=shift(delta<0?start:end,delta)
    this.anchor=d>=periodBounds(today,this.period)[0]?null:d
    this.draw()
   }
   const date=d=>d.toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'})
   const title=this.period==='month'?start.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):date(start)+' – '+date(end)
   btn(bar,'‹',()=>move(-1)).ariaLabel='Période précédente'
   bar.createEl('strong',{text:title})
   const next=btn(bar,'›',()=>move(1))
   next.ariaLabel='Période suivante';next.disabled=end>=today
  }
  const first=shift(start,-start.getDay())
  let total=0,active=0,streak=0,best=0
  for(let d=start;d<=end&&d<=today;d=shift(d,1)){const n=data.days[day(d)]||0;total+=n;if(n)active++;best=Math.max(best,n)}
  for(let d=data.days[now]?today:shift(today,-1);data.days[day(d)];d=shift(d,-1))streak++
  const stats=box.createDiv('ig-stats')
  const extra=end<today?[['Record en un jour',best],['Mots / jour actif',active?Math.round(total/active):0]]:[['Série en cours',streak],['Mots aujourd’hui',data.days[now]||0]]
  for(const [label,n] of [['Mots écrits',total],['Jours d’écriture',active],...extra]){
   const el=stats.createDiv();el.createEl('strong',{text:fmt(n)});el.createDiv({text:label})
  }
  const wrap=box.createDiv('ig-scroll'),grid=wrap.createDiv(short?'ig-month':'ig-grid')
  const pos=(el,x,y)=>{el.style.gridColumn=String(x);el.style.gridRow=String(y)}
  if(short)['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].forEach(s=>grid.createSpan({text:s}))
  else ['Lun','Mer','Ven'].forEach((s,i)=>pos(grid.createSpan({text:s}),1,3+i*2))
  const footer=box.createDiv('ig-row'),detail=footer.createSpan(),legend=footer.createDiv('ig-legend')
  legend.createSpan({text:'Moins'})
  for(let i=0;i<5;i++)legend.createDiv('ig-cell ig-'+i)
  legend.createSpan({text:'Plus'})
  let last=-2
  for(let d=first,i=0;d<=end;d=shift(d,1),i++){
   const x=2+Math.floor(i/7)
   if(d<start)continue
   if(!short&&(d.getDate()===1||+d===+start)&&x-last>=3){
    const l=grid.createSpan({text:d.toLocaleString(undefined,{month:'short'})})
    pos(l,x,1);last=x
   }
   if(d>today&&!short)continue
   const k=day(d),n=data.days[k]||0
   const level=n===0?0:n>=data.goal?4:n>=data.goal*.5?3:n>=data.goal*.25?2:1
   const cell=grid.createDiv('ig-cell ig-'+level)
   if(short){
    cell.style.gridColumn=String(1+(d.getDay()+6)%7)
    cell.setText(String(d.getDate()))
    if(d>today){cell.addClass('ig-future');continue}
   }else pos(cell,x,d.getDay()+2)
   const label=d.toLocaleDateString('fr-FR',{month:'long',day:'numeric',year:'numeric'})+' · '+fmt(n)+(n>1?' mots':' mot')
   cell.title=label
   cell.onmouseenter=cell.onclick=()=>detail.setText(label)
   if(k===now)cell.addClass('ig-today')
  }
  detail.setText('Objectif quotidien · '+fmt(data.goal)+' mots')
  wrap.scrollLeft=scroll??wrap.scrollWidth
  if(data.history)box.createEl('small',{text:'Historique estimé à partir de Keep the Rhythm.'})
  const git=box.createDiv('ig-row ig-git')
  setIcon(git.createSpan(),'github')
  const desc=git.createDiv('ig-desc')
  desc.createEl('strong',{text:data.repo||'GitHub'})
  desc.createDiv({text:data.user?'@'+data.user+' · Manual pushes only':'Choose a repository to back up your notes.'})
  btn(git,data.repo?'Manage':'Connect GitHub',()=>new Account(this.p).open(),!data.repo)
  if(data.repo)btn(git,'Review & push',()=>this.p.review(),true)
  if(data.last?.repo===data.repo)box.createEl('a',{text:'Last push · '+new Date(data.last.time).toLocaleString(),href:data.last.url,cls:'external-link'})
 }
}

class Settings extends PluginSettingTab{
 constructor(app,p){super(app,p);this.plugin=p}
 display(){
  const el=this.containerEl,p=this.plugin
  el.empty()
  new Setting(el).setName('Daily word goal').setDesc('Reach this many words for the deepest green. Pasted words count. Deletions do not subtract.').addText(t=>t.setValue(String(p.data.goal)).onChange(v=>{
   if(/^[1-9]\d{0,6}$/.test(v)){p.data.goal=Number(v);p.save();p.refresh()}
  }))
  new Setting(el).setName('GitHub').setDesc('Uses GitHub CLI on this computer. No tokens are saved in the vault.').addButton(b=>b.setButtonText('Manage connection').onClick(()=>new Account(p).open()))
  new Setting(el).setName('Writing calendar').addButton(b=>b.setButtonText('Open').onClick(()=>{this.app.setting.close();p.show()}))
 }
}
class Account extends Modal{
 constructor(p,file,resume){super(p.app);this.p=p;this.file=file;this.resume=resume}
 onOpen(){
  const el=this.contentEl,p=this.p
  el.empty();el.addClass('ig-modal')
  this.setTitle('Connect GitHub')
  const info=el.createEl('p',{text:'Use the active GitHub CLI account on this computer.'})
  const row=el.createDiv('ig-row'),panel=el.createDiv()
  const connect=async()=>{
   panel.empty()
   const {login}=await api('user')
   info.setText('Connected as @'+login+' · Choose a repository')
   const input=panel.createEl('input',{type:'text',placeholder:'owner/repository'})
   input.value=p.data.user===login?p.data.repo:''
   const select=panel.createEl('select',{cls:'dropdown'})
   select.add(new Option('Loading repositories…',''))
   select.onchange=()=>{if(select.value)input.value=select.value}
   api('user/repos?per_page=100&sort=pushed').then(repos=>{
    select.options[0].text='Recently updated repositories'
    for(const r of repos)if(r.permissions?.push&&!r.archived)select.add(new Option(r.full_name+(r.private?' · Private':' · Public'),r.full_name))
   }).catch(()=>select.options[0].text='Enter owner/repository above')
   const use=async r=>{
    if(!r.permissions?.push||r.archived)throw Error('Choose a writable repository.')
    p.data.user=login;p.data.repo=r.full_name;await p.save();p.refresh();this.close()
    if(this.resume)new Review(p,this.file).open()
    else new Notice('Connected to '+r.full_name)
   }
   btn(panel,'Use repository',async()=>{
    const s=input.value.trim()
    if(!validRepo(s))throw Error('Enter owner/repository.')
    await use(await api('repos/'+s))
   },true)
   panel.createEl('h4',{text:'Create a private repository'})
   const name=panel.createEl('input',{type:'text',placeholder:'my-obsidian-notes'})
   btn(panel,'Create private repository',async()=>{
    const n=name.value.trim()
    if(!validRepo(login+'/'+n))throw Error('Use letters, numbers, dots, underscores or hyphens.')
    if((await api('user')).login!==login)throw Error('Account changed. Reconnect.')
    const r=await api('user/repos',{name:n,private:true,auto_init:true})
    await use(await api('repos/'+r.full_name))
   })
  }
  btn(row,'Use signed-in account',connect,true)
  btn(row,'Sign in via GitHub',async()=>{
   info.setText('Waiting for GitHub approval…')
   await gh(['auth','login','--hostname','github.com','--web','--git-protocol','https','--skip-ssh-key'],null,s=>{
    const code=s.match(/\b[A-Z0-9]{4}-[A-Z0-9]{4}\b/)
    if(code)info.setText('Enter '+code[0]+' at github.com/login/device in your browser. This changes the active CLI account.')
   })
   await connect()
  })
  if(p.data.repo){
   btn(row,'Disconnect',async()=>{p.data.user=p.data.repo='';delete p.data.last;await p.save();p.refresh();this.close()})
   connect().catch(e=>info.setText(e.message))
  }
 }
}

async function inspect(repo,user){
 if(!validRepo(repo))throw Error('Invalid repository.')
 if((await api('user')).login!==user)throw Error('The active account changed. Reconnect GitHub.')
 const r=await api('repos/'+repo)
 if(r.full_name!==repo||r.archived||!r.permissions?.push)throw Error('Repository changed or unavailable. Reconnect GitHub.')
 const branch=r.default_branch
 let head
 try{head=(await api('repos/'+repo+'/git/ref/heads/'+branch.split('/').map(encodeURIComponent).join('/'))).object.sha}
 catch(e){
  if(!/409|404/.test(e.message)||(await api('repos/'+repo+'/branches?per_page=1')).length)throw e
 }
 const files=new Map()
 if(head){
  const tree=await api('repos/'+repo+'/git/trees/'+head+'?recursive=1')
  if(tree.truncated)throw Error('Repository tree is too large to safely preview. Choose a smaller repository.')
  for(const entry of tree.tree)files.set(entry.path,entry)
 }
 return {repo,branch,head,files,visibility:r.visibility}
}
async function push(target,rows,message,user){
 const {repo,branch,head}=target
 const latest=await inspect(repo,user)
 if(latest.head!==head||latest.branch!==branch||latest.visibility!==target.visibility)throw Error('Repository changed. Close and reopen the preview.')
 const additions=rows.map(r=>({path:r.path,contents:r.bytes.toString('base64')}))
 if(!head){
  const a=additions[0]
  return (await api('repos/'+repo+'/contents/'+a.path.split('/').map(encodeURIComponent).join('/'),{message,content:a.contents},'PUT')).commit.html_url
 }
 const query='mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{url}}}'
 const input={branch:{repositoryNameWithOwner:repo,branchName:branch},expectedHeadOid:head,message:{headline:message},fileChanges:{additions}}
 const result=await api('graphql',{query,variables:{input}})
 return result.data.createCommitOnBranch.commit.url
}
class Review extends Modal{
 constructor(p,file){super(p.app);this.p=p;this.file=file}
 onOpen(){
  this.closed=false
  this.setTitle('Review GitHub push')
  this.contentEl.addClass('ig-modal')
  this.contentEl.setText('Comparing Markdown notes with GitHub…')
  this.load().catch(e=>this.contentEl.setText(e.message))
 }
 onClose(){this.closed=true}
 async load(){
  const p=this.p,{repo,user}=p.data,v=this.app.vault
  const target=await inspect(repo,user)
  const rows=[]
  for(const f of this.file?[this.file]:v.getMarkdownFiles()){
   if(this.closed)return
   if(!safePath(f.path)||f.path.startsWith(v.configDir+'/'))continue
   const remote=target.files.get(f.path)
   if(remote&&!['100644','100755'].includes(remote.mode))continue
   const bytes=Buffer.from(await v.readBinary(f))
   if(remote?.sha===blob(bytes))continue
   rows.push({path:f.path,bytes,remote,selected:!!this.file})
  }
  rows.sort((a,b)=>a.path.localeCompare(b.path))
  const el=this.contentEl
  el.empty()
  el.createEl('strong',{text:repo+' / '+target.branch+' · '+target.visibility.toUpperCase()})
  if(!rows.length){el.createEl('p',{text:'No eligible Markdown changes to push.'});return}
  el.createEl('p',{text:'Only checked notes will be sent. Updates replace the entire GitHub file. No remote deletions or local changes.'})
  if(!target.head)el.createEl('p',{text:'Empty repository. Choose one note for the first commit, then reopen to push the rest.'})
  const search=el.createEl('input',{type:'search',placeholder:'Filter by folder or note…'})
  const actions=el.createDiv('ig-row'),list=el.createDiv('ig-list')
  const message=el.createEl('input',{type:'text'})
  message.value='Update Obsidian notes'
  const warning=el.createEl('label',{cls:'ig-check'})
  const confirm=warning.createEl('input',{type:'checkbox'})
  const caption=warning.createSpan()
  const send=btn(el,'Push',async()=>{
   const selection=rows.filter(r=>r.selected)
   if(!selection.length||(!warning.hidden&&!confirm.checked))throw Error('Confirm the selection first.')
   if(!message.value.trim())throw Error('Enter a commit message.')
   if(p.data.repo!==repo||p.data.user!==user)throw Error('Reconnect and review again.')
   el.inert=true
   try{
    for(const r of selection){
     const f=v.getFileByPath(r.path)
     if(!f||!Buffer.from(await v.readBinary(f)).equals(r.bytes))throw Error('A note changed. Reopen the preview.')
    }
    const url=await push(target,selection,message.value.trim(),user)
    p.data.last={url,repo,time:Date.now()};await p.save();p.refresh()
    this.close();new Notice('Pushed '+selection.length+' notes to '+repo)
   }finally{el.inert=false}
  },true)
  const update=()=>{
   const selected=rows.filter(r=>r.selected),n=selected.length
   const size=selected.reduce((s,r)=>s+r.bytes.length,0)
   const overwrite=selected.filter(r=>r.remote).length
   warning.hidden=!overwrite&&target.visibility==='private'
   caption.setText('I confirm '+(overwrite?'replacing '+overwrite+' remote files':'uploading these notes')+' in this '+target.visibility+' repository.')
   send.setText(size>20*1024*1024||n>500?'Choose up to 500 notes / 20 MB':!target.head&&n>1?'Choose one note':'Push '+n+' selected')
   send.disabled=!n||(!target.head&&n>1)||n>500||size>20*1024*1024||(!warning.hidden&&!confirm.checked)
  }
  confirm.onchange=update
  const visible=()=>rows.filter(r=>r.path.toLowerCase().includes(search.value.toLowerCase()))
  function draw(){
   list.empty()
   for(const r of visible()){
    const item=list.createEl('label',{cls:'ig-check'})
    const check=item.createEl('input',{type:'checkbox'})
    check.checked=r.selected
    check.onchange=()=>{r.selected=check.checked;confirm.checked=false;update()}
    item.createSpan({text:r.path})
    item.createEl('small',{text:r.remote?'Replace':'New'})
   }
   update()
  }
  btn(actions,'Select filtered',()=>{visible().forEach(r=>r.selected=true);confirm.checked=false;draw()})
  btn(actions,'Clear all',()=>{rows.forEach(r=>r.selected=false);confirm.checked=false;draw()})
  search.oninput=draw;draw()
 }
}

