const refStarts=[[0,3,1],[0,2,1],[0,1,2],[0,2,6],[0,3,4],[0,4,5],[0,1,4],[0,2,1],[6,0,2],[3,0,6],[1,5,4],[5,0,1],[0,2,3],[1,2,3],[0,1,5],[0,9,5],[1,2,5],[0,1,7],[0,1,6],[0,1,5],[1,3,4],[0,2,1],[0,5,1],[1,5,7],[2,0,6],[6,0,7]]
const titles=['第 1 章','第 2 章','第 3 章','第 4 章 · 1–2 节','第 4 章 · 3–4 节','第 4 章 · 5–6 节','第 4 章 · 7–9 节','第 5 章','第 6 章','第 7 章','第 8 章']
function notation(x,display=false){try{return katex.renderToString(x,{throwOnError:true,displayMode:display,strict:'ignore',output:'htmlAndMathml'})}catch(e){console.warn('math',x,e.message);return '<span class="manual">'+esc(x)+'</span>'}}
function rich(s){return s.startsWith('@')?'<div class="equation">'+notation(s.slice(1),true)+'</div>':s.split('$').map((x,i)=>i%2?notation(x):esc(x)).join('')}
function conventional(s){
return s.replaceAll('□','u').replaceAll('Cₙ','Fₙ').replaceAll('C₀','F₀').replaceAll('Gτ','gτ').replaceAll('G₂(t)','g₂(t)')
.replaceAll('LTI',' LTI ')}
function toTex(x){
let t=x.replace(/−/g,'-').replace(/⁻¹/g,'^{-1}').replace(/⁻²/g,'^{-2}').replace(/⁻/g,'^{-}').replace(/⁺/g,'^{+}').replace(/ᵀ/g,'^{T}').replace(/([₀₁₂₃₄₅₆₇₈₉ₙᵢ]+)/g,a=>'_{'+Array.from(a,m=>'0123456789ni'['₀₁₂₃₄₅₆₇₈₉ₙᵢ'.indexOf(m)]).join('')+'}').replace(/_zs|_zi/g,a=>'_{'+a.slice(1)+'}').replace(/²/g,'^2').replace(/³/g,'^3').replace(/⁴/g,'^4').replace(/′/g,"'").replace(/½/g,'\\tfrac12 ').replace(/¾/g,'\\tfrac34 ').replace(/⅛/g,'\\tfrac18 ')
.replace(/\^\[([^\]]+)\]|\^\(([^()]*)\)/g,(_,a,b)=>'^{'+(a||b)+'}').replace(/([πΩωεσφτδλΔαβΦν∞∫Σ≤≥≠±×÷→∗↔√·])/g,a=>'\\'+({'π':'pi','Ω':'Omega','ω':'omega','ε':'varepsilon','σ':'sigma','φ':'varphi','τ':'tau','δ':'delta','λ':'lambda','Δ':'Delta','α':'alpha','β':'beta','Φ':'Phi','ν':'nu','∞':'infty','∫':'int','Σ':'sum','≤':'le','≥':'ge','≠':'ne','±':'pm','×':'times','÷':'div','→':'to','∗':'ast','↔':'leftrightarrow','√':'surd','·':'cdot'})[a]+' ')
.replace(/sin|cos|det|min|max/g,a=>'\\'+a+' ').replace(/Sa/g,'\\operatorname{Sa}').replace(/\[\[([^;]+?)\],\[([^;]+?)\]\]/g,(_,a,b)=>'\\begin{bmatrix}'+a.replaceAll(',','&')+'\\\\'+b.replaceAll(',','&')+'\\end{bmatrix}')
return t.replace(/(?<![a-zA-Z0-9}])(\d+)\/(\d+)(?![\dA-Za-z])/g,'\\tfrac{$1}{$2}')}
function fmt(s){return conventional(s).split(/([a-zA-Z0-9πΩωεσφτδλΔαβΦν∞∫Σ≤≥≠±×÷→∗↔√·+\-−=()<>[\]₀-₉ₙᵢ^²³⁴⁻¹⁺½¾⅛′ᵀ_|°/., ]+)/g).map((x,i)=>{
if(i%2===0||!x.trim()||/^(?:LTI|BIBO|ROC|RC|RLC|Hz|kHz|ms|rad\/s|S|Z|V|KCL|KVL|PDF|A|B|C|D|E)$/.test(x.trim()))return esc(x)
let clean=x.trim();return (x.startsWith(' ')?' ':'')+notation(toTex(clean))+(x.endsWith(' ')?' ':'')}).join('')}
function heading(n){return String(n).padStart(2,'0')}
function pageName(p){let [f,n]=p.split('-');return titles[f]+'　P.'+n}
function source(i,j){let n=refStarts[i][j];return '<details class="source" data-n="'+n+'" ontoggle="if(this.open&&!this.querySelector(\'img\'))slide(this,0)"><summary><span class="bookicon">▤</span> 看老师原页 <small>'+pageName(lessons[i].pics[n])+'</small></summary><div></div></details>'}
function slide(el,step){let pics=lessons[cur].pics,n=(Number(el.dataset.n)+step+pics.length)%pics.length;el.dataset.n=n;el.querySelector("summary small").textContent=pageName(pics[n])
el.lastElementChild.innerHTML='<div class="row spread"><button onclick="slide(this.closest(&quot;details&quot;),-1)">←</button><select aria-label="选择课件页" onchange="slide(this.closest(&quot;details&quot;),+this.value-Number(this.closest(&quot;details&quot;).dataset.n))">'+pics.map((p,k)=>'<option value="'+k+'" '+(n===k?'selected':'')+'>'+pageName(p)+'</option>').join('')+'</select><button onclick="slide(this.closest(&quot;details&quot;),1)">→</button></div><div class="shot"><img src="slides/'+pics[n]+'.webp" alt="'+pageName(pics[n])+'" onclick="this.parentElement.classList.toggle(&quot;zoom&quot;)"></div><div class="row spread"><small>第 '+(n+1)+' / '+pics.length+' 张 · 点图放大，再点还原</small><button onclick="this.closest(&quot;details&quot;).open=false">收起 ↑</button></div>'}
function wave(i){let a='';for(let k=0;k<19;k++){let d=[];for(let n=0;n<=140;n++){let x=2*n,y=78+((k-9)*4.6)+Math.sin(x/31+i*.7+k*.14)*Math.sin(x*Math.PI/280)*42;d.push((n?'L':'M')+x+' '+y.toFixed(1))}a+='<path d="'+d.join('')+'" fill="none" stroke="'+(k===8?'#df6427':'#5148ad')+'" opacity="'+(k===8?1:.25+k*.027)+'" stroke-width="'+(k===8?2.5:1.15)+'"/>'}return '<svg class="wave" viewBox="0 0 280 170" aria-hidden="true">'+a+'</svg>'}
function lesson(i){let [d,p,t,src,intro,math,method,ex,ans,tip]=D[i],l=lessons[i]
return '<div class="row spread crumb"><span>第 '+d+' 天　/　'+names[d-1]+'</span><button class="jump" onclick="returnExtra()">返回</button></div><div class="cover">'+wave(i)+'<div class="over">LESSON　'+heading(i+1)+'　 /　 26</div><h1>'+t+'</h1><div>'+l.tag+'</div><div class="row"><button class="go" onclick="jump(&quot;practice&quot;)">随堂练习 ↓</button><button onclick="openOriginal()">看老师原页 ↓</button><button onclick="openPad(&quot;L&quot;+cur,D[cur][7])">✎ 随讲写画</button></div></div><div class="sub">课件 '+p+' 页　 ·　 '+src+'</div><div class="toc">'+['概念精讲','数学补习','题型通解','分步例题','练习'].map((s,n)=>'<button onclick="jump(&quot;part'+n+'&quot;)">'+s+'</button>').join('')+'</div><div id="part0"></div>'+
l.parts.map(([title,...r],j)=>'<section class="story"><div class="over">0'+(j+1)+'　 /　'+['起步','推导','应用'][j]+'</div><h2>'+title+'</h2>'+r.map(s=>s.startsWith('@')?rich(s):'<p>'+rich(s)+'</p>').join('')+source(i,j)+'</section>').join('')+
'<div id="lab"></div><section class="quick"><span class="tag">停下来，先自己试一次</span><h3>'+rich(l.quiz[0])+'</h3><details><summary>核对思路</summary>'+rich(l.quiz[1])+'</details></section><section id="part1"><span class="over">04　 /　数学补习</span><h2>把用到的数学再过一遍</h2>'+tutor(i)+'<div class="math"><b>本讲要点</b><p>'+fmt(math)+'</p></div></section><section id="part2"><span class="over">05　 /　题型通解</span><h2>考场上按什么顺序写？</h2>'+steps(method)+'</section><section id="part3"><span class="over">06　 /　例题精讲</span><div class="task">'+fmt(ex)+'</div>'+steps(ans)+'<div class="tip"><b>检查一下　</b>'+fmt(tip)+'</div></section><div id="part4"></div><h2 id="practice">随堂练习</h2><small>每题都有独立草稿。写完再看解析，做错的题可以加入错题本。</small>'+[0,1,2].map(j=>card(i+'_'+j)).join('')+'<div class="row spread"><button onclick="go('+Math.max(0,i-1)+')">上一讲</button><button id="complete" onclick="finish()">'+(state.ok[i]?'✓ 已学完':'标记学完')+'</button><button class="go" onclick="next()">'+(i===25?'复盘计划':'下一讲 →')+'</button></div>'}
function jump(id){$(id).scrollIntoView({block:'start'})}


function openOriginal(){
 const el=document.querySelector('details.source')
 el.open=true
 el.scrollIntoView({block:'start'})
}
