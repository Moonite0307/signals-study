(()=>{
const navBtn=document.createElement('button')
navBtn.textContent='笔记本'
navBtn.id='clipNav'
$('err').after(navBtn)
document.body.insertAdjacentHTML('beforeend',`
<div id="markerBar" hidden><button id="quickNote">写笔记</button><button id="hlPen" aria-pressed="false"><i></i>荧光笔</button><button hidden id="hlApply">标亮收藏</button><button hidden id="hlExit">取消</button></div>
<dialog id="clipBox" aria-labelledby="clipTitle"><div class="clipTop"><div class="row spread"><h2 id="clipTitle">笔记本 <small id="clipTotal"></small></h2><button id="clipClose">关闭</button></div>
<div class="row"><button id="noteList">我的笔记</button><button id="clipList">标亮结论</button><button id="addNote">＋ 新建笔记</button></div><div class="row"><input id="clipSearch" type="search" placeholder="搜索结论或单元名" aria-label="搜索结论"><select id="clipChapter" aria-label="筛选章节"><option value="">全部章节</option>${Array.from({length:8},(_,k)=>'<option value="'+k+'">第 '+(k+1)+' 章</option>').join('')}</select></div></div>
<div id="clipFeed"></div><small>保存在当前浏览器，随学习台备份一起导出。</small>
<div id="noteEdit"><div class="row spread"><button id="noteBack">‹ 我的笔记</button><button class="go" id="noteDone">完成</button></div><p><select id="noteScope" aria-label="关联单元"></select></p><input id="noteName" placeholder="笔记标题（选填）" aria-label="笔记标题"><div id="noteRef"></div><textarea id="noteBody" placeholder="写下自己的理解、疑问或解题思路…" aria-label="笔记正文"></textarea><div class="row spread"><button id="noteInk">＋ 手写页</button><small id="noteStatus" role="status"></small></div></div></dialog>`)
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
 if(persist([{id:Date.now(),i:unitID(),parts:arr},...clips()]))toast('已收入笔记本 · 标亮结论')
}
function forget(id){
 if(persist(clips().filter(c=>c.id!==id)))toast('已取消标亮')
}
pen.onclick=()=>{toggle(!active);if(active)toast('点一下收藏，再点一下取消')}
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
 if(m){if(active){reset();forget(+m.dataset.clip)}else offer(+m.dataset.clip);return}
 reset()
 if(active){
  const el=blocks().find(n=>n.contains(e.target))
  if(el){
   const arr=extract(null,el),hit=current().find(c=>c.parts.length===1&&c.parts[0].k===arr[0]?.k&&c.parts[0].text===arr[0]?.text)
   if(hit)forget(hit.id);else collect(arr)
  }
 }
})
let notesTab=false,draft=null,returnInk=false
const notes=()=>state.notebook||[]
const quote=parts=>parts.map(p=>'<div class="clipQuote">'+p.text.split(/⟦([^⟧]*)⟧/g).map((s,i)=>i%2?notation(s):esc(s)).join('')+'</div>').join('')
const source=i=>i==null?'自由笔记':'第 '+(chap(i)+1)+' 章 · '+units[i][6]
const scope=$('noteScope'),title=$('noteName'),body=$('noteBody'),status=$('noteStatus')
scope.innerHTML='<option value="">自由笔记</option>'+all.map(i=>'<option value="'+i+'">'+esc(source(i))+'</option>').join('')
function commitNote(force=false){
 if(!draft)return true
 const n={...draft,title:title.value,body:body.value,i:scope.value===''?null:+scope.value}
 if(!force&&!n.title.trim()&&!n.body.trim()&&!n.ink&&!notes().some(x=>x.id===n.id))return true
 const old=notes()
 n.time=Date.now()
 state.notebook=[n,...old.filter(x=>x.id!==n.id)]
 try{localStorage.setItem(key,JSON.stringify(state))}
 catch{state.notebook=old;status.textContent='保存失败，请先复制文字并导出备份';return false}
 draft=n;status.textContent='已自动保存到本机';return true
}
function editNote(n,clip){
 reset();toggle(false);getSelection().removeAllRanges()
 draft=n?{...n}:{id:Date.now(),i:clip?clip.i:unit()?unitID():null,parts:clip?.parts||[],ref:clip?.id}
 box.classList.add('editing')
 title.value=draft.title||'';body.value=draft.body||''
 scope.value=draft.i??'';scope.disabled=!!draft.parts.length
 $('noteRef').innerHTML=quote(draft.parts)
 status.textContent=n?'已保存在本机':'输入后自动保存'
 $('noteInk').textContent=draft.ink?'查看 / 续写手写页':'＋ 手写页'
 if(!box.open)box.showModal()
 box.scrollTop=0;body.focus({preventScroll:true})
}
function finishEdit(){
 if(!draft)return true
 if(status.textContent.includes('失败')&&!commitNote())return false
 draft=null;box.classList.remove('editing')
 switchTab(true);return true
}
for(const el of [title,body,scope])el.oninput=()=>commitNote()
$('noteDone').onclick=()=>{if(finishEdit())box.close()}
$('noteBack').onclick=finishEdit
box.oncancel=e=>{if(!finishEdit())e.preventDefault()}
$('noteInk').onclick=async()=>{
 draft.ink=true
 if(!commitNote(true))return
 returnInk=true;box.close()
 const prompt=(draft.title||source(draft.i))+' '+draft.body.slice(0,180)
 await openPad('Unote'+draft.id,'')
 $('prompt').innerHTML=esc(prompt)+quote(draft.parts)
 fit()
}
const closeBefore=closePad
closePad=function(){
 closeBefore()
 if(returnInk){returnInk=false;editNote(draft);body.blur()}
}
function showNotes(){
 const q=$('clipSearch').value.trim().toLowerCase(),ch=$('clipChapter').value,feed=$('clipFeed')
 const list=notes().filter(n=>(!ch||n.i!=null&&chap(n.i)===+ch)&&(source(n.i)+n.title+n.body+n.parts.map(p=>p.text).join('')).toLowerCase().includes(q))
 $('clipTotal').textContent=list.length+' 条'
 feed.replaceChildren()
 if(!list.length)feed.innerHTML=notes().length?'<p>没有匹配的笔记，试试其他关键词或章节。</p>':'<section><h3>写下你自己的理解</h3>点「新建笔记」自由记录，也可以在讲义里点「写笔记」关联当前单元，或在标亮结论旁添加批注。</section>'
 for(const n of list){
  const card=document.createElement('section')
  card.innerHTML='<div class="tag">'+esc(source(n.i))+'</div><h3>'+esc(n.title|| (n.parts.length?'结论批注':n.ink&&!n.body?'手写笔记':'随记'))+'</h3>'+quote(n.parts)+'<div class="noteText">'+esc(n.body)+'</div><small>'+new Date(n.time).toLocaleString('zh-CN')+(n.ink?' · 含手写页':'')+'</small><div class="row"><button class="jump">查看 / 编辑</button><button class="jump">回到原文 ↗</button><button>删除</button></div>'
  const [edit,back,del]=card.querySelectorAll('button')
  edit.onclick=()=>editNote(n)
  back.hidden=n.i==null
  back.textContent=n.ref?'回到原文 ↗':'打开单元 ↗'
  back.onclick=()=>{
   box.close();browse(n.i)
   const el=n.parts.length&&blocks()[n.parts[0].k]
   if(el){for(let t=el;t;t=t.parentElement)if(t.tagName==='DETAILS')t.open=true;el.scrollIntoView({block:'center'})}
  }
  del.onclick=()=>{
   if(!confirm('删除这条笔记和附带的手写页？原文标亮会保留。'))return
   const old=notes();state.notebook=old.filter(x=>x.id!==n.id)
   try{localStorage.setItem(key,JSON.stringify(state))}catch{state.notebook=old;alert('删除未保存');return}
   if(n.ink){delete volatile['Unote'+n.id];if(db)db.transaction('ink','readwrite').objectStore('ink').delete('Unote'+n.id)}
   render()
  }
  feed.append(card)
 }
}
function switchTab(on){
 notesTab=on
 $('noteList').classList.toggle('go',on);$('clipList').classList.toggle('go',!on)
 $('clipSearch').placeholder=on?'搜索笔记或单元名':'搜索结论或单元名'
 $('clipSearch').value=$('clipChapter').value=''
 render();box.scrollTop=0
}
$('noteList').onclick=()=>switchTab(true)
$('clipList').onclick=()=>switchTab(false)
$('addNote').onclick=()=>editNote()
$('quickNote').onclick=()=>{
 const ref=removeId!=null?clips().find(c=>c.id===removeId):pending.length?{i:unitID(),parts:pending}:null
 editNote(null,ref)
}

function render(){
 if(notesTab)return showNotes()
 const search=$('clipSearch').value.trim().toLowerCase(),ch=$('clipChapter').value,feed=$('clipFeed')
 feed.replaceChildren()
 const filtered=clips().filter(c=>(!ch||chap(c.i)===+ch)&&(units[c.i][6]+c.parts.map(p=>p.text).join('')).toLowerCase().includes(search))
 $('clipTotal').textContent=filtered.length+' 条'
 if(!filtered.length)feed.innerHTML=clips().length?'<p>没有匹配的结论，换个关键词或章节试试。</p>':'<section><h3>收藏你的第一条结论</h3>打开任意单元，选中文字后点「标亮收藏」。在平板上，也可以打开右下角的「荧光笔」，轻点整段讲解或公式。<p>点已标亮的内容，可以取消收藏。</p></section>'
 for(const c of filtered){
  const item=document.createElement('section')
  item.innerHTML='<div class="tag">第 '+(chap(c.i)+1)+' 章 · '+esc(units[c.i][6])+'</div>'+c.parts.map(p=>'<div class="clipQuote">'+p.text.split(/⟦([^⟧]*)⟧/g).map((s,i)=>i%2?notation(s):esc(s)).join('')+'</div>').join('')+'<div class="row spread"><button class="jump">回到原文 ↗</button><button>取消标亮</button></div>'
  const [back,del]=item.querySelectorAll('button')
  const add=document.createElement('button')
  add.className='jump';add.textContent='写批注';add.onclick=()=>editNote(null,c);del.before(add)
  for(const n of notes().filter(n=>n.ref===c.id)){
   const a=document.createElement('button');a.className='noteLink';a.textContent='✎ '+(n.title||n.body||'手写批注');a.onclick=()=>editNote(n);item.append(a)
  }
  del.onclick=()=>{if(confirm('取消原文标亮？已写批注将保留。')){forget(c.id);render()}}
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
navBtn.onclick=()=>{getSelection().removeAllRanges();reset();toggle(false);$('clipSearch').value=$('clipChapter').value='';switchTab(!clips().length||notes().length>0);box.showModal();box.scrollTop=0;$('clipClose').focus()}
$('clipClose').onclick=()=>box.close()
$('clipSearch').oninput=$('clipChapter').onchange=render
const readBefore=readUnit,markBefore=mark
readUnit=function(...args){reset();toggle(false);readBefore(...args);if(unit())paint()}
mark=function(...args){markBefore(...args);if(unit())paint()}
new MutationObserver(()=>{bar.hidden=!unit();if(bar.hidden){reset();toggle(false)}}).observe(main,{childList:true})
})()

