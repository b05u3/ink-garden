const assert=require("node:assert/strict")
const src=require('fs').readFileSync(require('node:path').join(__dirname,'..','main.js'),'utf8')
class El{
 constructor(){this.children=[];this.style={}}
 empty(){this.children=[]}
 querySelector(){return null}
 addClass(){}
 createEl(tag,opt={}){const e=new El();e.text=opt.text;e.cls=opt.cls;this.children.push(e);return e}
 createDiv(cls){return this.createEl('div',{cls})}
 createSpan(opt){return this.createEl('span',opt)}
 setText(t){this.text=t}
 add(){}
}
const mock=new Proxy({setIcon:()=>{}},{get:(t,k)=>t[k]||class{}})
const Calendar=new Function('require','module','Option','Date',src+';return Calendar')(k=>k==='obsidian'||k.startsWith('@')?mock:require(k),{},class{},class extends Date{constructor(...a){super(...(a.length?a:[2026,11,18,12]))}})
const c=new Calendar(null,{data:{days:{'2026-12-03':321,'2026-11-03':1234},goal:500,repo:''}})
c.contentEl=new El()
const box=()=>c.contentEl.children[0].children
function check(n,count){assert.equal(box()[2].children[0].children[0].text,n.toLocaleString());assert.equal(box()[3].children[0].children.length,count+7)}
c.draw();check(321,31)
box()[1].children[0].onclick();check(1234,30)
box()[1].children[2].onclick();check(321,31)
const sel=box()[0].children[2];sel.value='week';sel.onchange();check(0,7)
console.log('Month, navigation and week rendering passed')
