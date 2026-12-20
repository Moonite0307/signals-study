(()=>{
const navBtn=document.createElement('button')
navBtn.textContent='结论库'
navBtn.id='clipNav'
$('err').after(navBtn)
document.body.insertAdjacentHTML('beforeend',`
<div id="markerBar" hidden><button id="hlPen" aria-pressed="false"><i></i>荧光笔</button><button hidden id="hlApply">标亮收藏</button><button hidden id="hlExit">取消</button></div>
<dialog id="clipBox" aria-labelledby="clipTitle"><div class="clipTop"><div class="row spread"><h2 id="clipTitle">结论库 <small id="clipTotal"></small></h2><button id="clipClose">关闭</button></div>
<div class="row"><input id="clipSearch" type="search" placeholder="搜索结论或单元名" aria-label="搜索结论"><select id="clipChapter" aria-label="筛选章节"><option value="">全部章节</option>${Array.from({length:8},(_,k)=>'<option value="'+k+'">第 '+(k+1)+' 章</option>').join('')}</select></div></div>
<div id="clipFeed"></div><small>保存在当前浏览器，随学习台备份一起导出。</small></dialog>`)
const bar=$('markerBar'),pen=$('hlPen'),apply=$('hlApply'),exit=$('hlExit'),box=$('clipBox')
let active=false,pending=[],removeId=null
const unit=()=>view==='U'+unitID()&&!!$('depth')
const clips=()=>Array.isArray(state.clips)?state.clips:[]
const current=()=>clips().filter(c=>c.i===unitID())
const blocks=()=>[...main.querySelectorAll('section p,section li,section .equation,section .task,section h3,section .tip')].filter(el=>!el.closest('#original,.endU')&&!el.querySelector('li,p,.equation,.task,button,input,textarea,svg'))
// Treat every typeset formula as one token, keeping the original TeX.
function scan(el,r){
 let str='',parts=[],a=Infinity,b=0
 function walk(n){
  const math=n.nodeType===1&&n.matches('.katex')
  if(n.nodeType===3||math){
   const val=math?'⟦'+n.querySelector('annotation').textContent+'⟧':n.data
   let start=str.length;str+=val
   parts.push({n,math,start,end:str.length})
   if(r&&r.intersectsNode(n)){
    let left=start+(!math&&r.startContainer===n?r.startOffset:0)
    let right=!math&&r.endContainer===n?start+r.endOffset:str.length
    if(right>left){a=Math.min(a,left);b=Math.max(b,right)}
   }
  }else n.childNodes.forEach(walk)
 }
 walk(el)
 return {str,parts,a:r?a:0,b:r?b:str.length}
}
function extract(r,target){
 let arr=[]
 blocks().forEach((el,k)=>{
  if(target?el!==target:!r.intersectsNode(el)||!el.getClientRects().length)return
  const {str,a,b}=scan(el,r),text=str.slice(a,b)
  if(text.trim())arr.push({k,a,b,text})
 })
 return arr
}
function reset(){
 pending=[];removeId=null;apply.hidden=exit.hidden=true;pen.hidden=false
}
function toggle(on){
 active=on;pen.setAttribute('aria-pressed',String(on));pen.innerHTML='<i></i>'+(on?'结束标亮':'荧光笔')
 main.classList.toggle('marking',on)
}
function paint(){
 main.querySelectorAll('mark[data-clip]').forEach(m=>{let p=m.parentNode;m.replaceWith(document.createTextNode(m.textContent));p.normalize()})
 main.querySelectorAll('.katex[data-clip]').forEach(m=>delete m.dataset.clip)
 const els=blocks()
 for(const c of current())for(const {k,a,b,text} of c.parts){
  if(!els[k])continue
  const v=scan(els[k])
  if(v.str.slice(a,b)!==text)continue
  for(const p of v.parts){
   if(p.start>=b||p.end<=a)continue
   if(p.math)p.n.dataset.clip=c.id
   else{
    let range=document.createRange(),m=document.createElement('mark')
    range.setStart(p.n,Math.max(0,a-p.start));range.setEnd(p.n,Math.min(b,p.end)-p.start)
    m.dataset.clip=c.id;range.surroundContents(m)
   }
  }
 }
}
function persist(list){
 const old=state.clips;state.clips=list
 try{localStorage.setItem(key,JSON.stringify(state))}
 catch{state.clips=old;toast('存储空间不足，未保存，请先导出备份');return false}
 if(unit())paint()
 return true
}
function collect(arr){
 if(!arr.length)return
 const hit=current().find(c=>c.parts.some(x=>arr.some(y=>x.k===y.k&&x.a<y.b&&x.b>y.a)))
 if(hit){toast('这里已有标亮，点亮色部分可取消');return}
 if(persist([{id:Date.now(),i:unitID(),parts:arr},...clips()]))toast('已标亮 · 已收入结论库')
}
function forget(id){
 if(persist(clips().filter(c=>c.id!==id)))toast('已取消标亮并移出结论库')
}
pen.onclick=()=>{toggle(!active);if(active)toast('轻点段落或公式即可收藏')}
bar.onpointerdown=e=>{if(!apply.hidden)e.preventDefault()}
exit.onclick=()=>{getSelection().removeAllRanges();reset()}
apply.onclick=()=>{
 const arr=pending,id=removeId
 exit.click()
 if(id!=null)forget(id);else collect(arr)
}
function offer(id=null){
 removeId=id;pen.hidden=true;apply.hidden=exit.hidden=false
 apply.textContent=id==null?'标亮收藏':'取消标亮'
 exit.textContent=id==null?'取消':'保留'
}
document.addEventListener('selectionchange',()=>{
 if(!unit()||box.open||!pad.hidden)return
 const s=getSelection()
 if(!s.rangeCount||s.isCollapsed||!main.contains(s.anchorNode)||!main.contains(s.focusNode)){
  if(removeId==null)reset()
  return
 }
 pending=extract(s.getRangeAt(0))
 if(pending.length)offer();else reset()
})
main.addEventListener('click',e=>{
 if(!unit()||!getSelection().isCollapsed||e.target.closest('button,summary,textarea,input,a'))return
 const m=e.target.closest('[data-clip]')
 if(m){offer(+m.dataset.clip);return}
 reset()
 if(active){
  const el=blocks().find(n=>n.contains(e.target))
  if(el)collect(extract(null,el))
 }
})
function render(){
 const search=$('clipSearch').value.trim().toLowerCase(),ch=$('clipChapter').value,feed=$('clipFeed')
 feed.replaceChildren()
 const filtered=clips().filter(c=>(!ch||chap(c.i)===+ch)&&(units[c.i][6]+c.parts.map(p=>p.text).join('')).toLowerCase().includes(search))
 $('clipTotal').textContent=filtered.length+' 条'
 if(!filtered.length)feed.innerHTML=clips().length?'<p>没有匹配的结论，换个关键词或章节试试。</p>':'<section><h3>收藏你的第一条结论</h3>打开任意单元，选中文字后点「标亮收藏」。在平板上，也可以打开右下角的「荧光笔」，轻点整段讲解或公式。<p>点已标亮的内容，可以取消收藏。</p></section>'
 for(const c of filtered){
  const item=document.createElement('section')
  item.innerHTML='<div class="tag">第 '+(chap(c.i)+1)+' 章 · '+esc(units[c.i][6])+'</div>'+c.parts.map(p=>'<div class="clipQuote">'+p.text.split(/⟦([^⟧]*)⟧/g).map((s,i)=>i%2?notation(s):esc(s)).join('')+'</div>').join('')+'<div class="row spread"><button class="jump">回到原文 ↗</button><button>取消标亮</button></div>'
  const [back,del]=item.querySelectorAll('button')
  del.onclick=()=>{if(confirm('从结论库移除，并取消原文标亮？')){forget(c.id);render()}}
  back.onclick=()=>{
   box.close()
   if(!unit()||unitID()!==c.i)browse(c.i)
   const el=[...main.querySelectorAll('[data-clip]')].find(n=>n.dataset.clip===String(c.id))
   if(!el)return toast('原文已变化，已打开对应单元')
   for(let n=el;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true
   el.scrollIntoView({block:'center',inline:'nearest'})
   el.animate([{backgroundColor:'#f6af26'},{backgroundColor:'#ffea91'}],{duration:1300})
  }
  feed.append(item)
 }
}
navBtn.onclick=()=>{getSelection().removeAllRanges();reset();toggle(false);$('clipSearch').value=$('clipChapter').value='';render();box.showModal();box.scrollTop=0;$('clipClose').focus()}
$('clipClose').onclick=()=>box.close()
$('clipSearch').oninput=$('clipChapter').onchange=render
const readBefore=readUnit,markBefore=mark
readUnit=function(...args){reset();toggle(false);readBefore(...args);if(unit())paint()}
mark=function(...args){markBefore(...args);if(unit())paint()}
new MutationObserver(()=>{bar.hidden=!unit();if(bar.hidden){reset();toggle(false)}}).observe(main,{childList:true})
})()

