const stageNames=['未开始','学习中','待练习','待重做','已通过']
const problemIds=i=>['U'+i+'_0','U'+i+'_1']
const tried=id=>[1,-1].includes(state.status[id])
const readOK=i=>!!state.ok['U'+i]||problemIds(i).every(tried)
function phase(i){
 const q=problemIds(i)
 if(q.some(id=>state.status[id]===-1))return 3
 if(q.every(id=>state.status[id]===1))return 4
 if(readOK(i)||q.some(tried))return 2
 return state.visits?.[i]?1:0
}
const passed=i=>phase(i)===4
const count=(a,f)=>a.filter(f).length
const moreWork=(d,k)=>!!state.checks?.[d+'-'+k]
function entries(d){
 return routes[d].flatMap(([m,a,b,t],k)=>typeof a==='number'?all.filter(i=>i>=a&&i<=b).map(i=>({i,d,k,t:units[i][6],done:passed(i)})):[{d,k,t:a,link:b,done:b==='exam'?mockDone():moreWork(d,k)}])
}
const remaining=()=>routes.flatMap((_,d)=>entries(d)).find(e=>!e.done)
let selectedDay=0,lookupMode=false,backTo=null
const pause=()=>{if(typeof view==='string'&&/^U\d+$/.test(view)&&!lookupMode)remember()}
const nextDay=()=>remaining()?.d??4
const wrongs=()=>Object.values(state.status).filter(x=>x===-1).length
function jumpDay(d){home(d);jump('daily')}
function itemAction(e){
 if(!e)return "go('exam')"
 if(e.i!=null)return 'studyUnit('+e.i+',true)'
 if(e.link==='exam')return "go('exam')"
 return 'jumpDay('+e.d+');jump("extra'+e.k+'")'
}
function action(e,label,cls='go'){return '<button class="'+cls+'" onclick="'+itemAction(e).replaceAll('"','&quot;')+'">'+label+'</button>'}
function summaryMeter(title,n,total){return '<div><small>'+title+'</small><strong>'+n+' <small>/ '+total+'</small></strong><progress aria-label="'+title+'" value="'+n+'" max="'+total+'"></progress></div>'}
function sidePanel(){
 $('err').textContent='错题'+(wrongs()?' '+wrongs():'')
 const i=unitID(),d=view==='home'?selectedDay:lookupMode?day(state.resume??0):day(i)
 side.innerHTML='<div class="row spread"><b style="margin:0">五天学习路线</b><small>'+count(all,passed)+' / 78 通过</small></div><progress value="'+count(all,passed)+'" max="78"></progress>'+
 ranges.map((r,j)=>'<details '+(j===d?'open':'')+'><summary>第 '+(j+1)+' 天　'+names[j]+'</summary><button class="sindex" onclick="jumpDay('+j+')">当日任务 · '+count(entries(j),a=>a.done)+' / '+entries(j).length+'</button>'+r.map(k=>'<button class="'+(view==='U'+k?'on':'')+'" onclick="studyUnit('+k+',true)"><small>'+(passed(k)?'✓':phase(k)===3?'↻':heading(k+1))+'</small>'+units[k][6]+'</button>').join('')+'</details>').join('')+
 '<button onclick="catalog()">按章查课件</button><button onclick="go(\'exam\')">120 分钟模拟卷</button><button onclick="home();jump(\'localData\')">备份与恢复</button>'
}
nav=sidePanel
function topbar(tab){document.querySelectorAll('header button:not(#menu)').forEach((b,i)=>b.classList.toggle('active',i===tab))}
function home(d){
 pause();lookupMode=false;selectedDay=d??(Number.isInteger(state.resume)&&units[state.resume]&&!passed(state.resume)?day(state.resume):nextDay());activate('home',0)
 let e=remaining(),last=state.resume,keep=Number.isInteger(last)&&units[last]&&!passed(last),focus=keep?{i:last,t:units[last][6],d:day(last)}:e
 let today=entries(selectedDay),done=count(today,a=>a.done)
 main.innerHTML='<div class="cover hub">'+wave(focus?.d??1)+'<div class="over">'+(focus?'第 '+(focus.d+1)+' 天　/　'+(keep?'上次停在这里':'下一项任务'):'五天任务已完成')+'</div><h1>'+ (focus?.t||'回看模拟卷和错题')+'</h1><div>'+ (focus?.i!=null?'单元 '+heading(focus.i+1)+'　·　'+rank[units[focus.i][4]]+'　·　'+stageNames[phase(focus.i)]:'完成后回到学习台核对进度')+'</div><div class="row">'+action(focus,keep?'继续学习 →':focus?'开始任务 →':'查看模拟卷')+(e&&keep&&e.i!==last?action(e,'待补 · '+(e.i!=null?heading(e.i+1):'第 '+(e.d+1)+' 天'),''):'')+'</div></div>'+
 '<section class="stats"><div class="numbers">'+summaryMeter('讲义已读',count(all,readOK),78)+summaryMeter('已判随堂题',count(newIds,tried),156)+summaryMeter('两题都通过',count(all,passed),78)+'</div><details><summary>进度怎么算？</summary><p>读完可点「已读讲义」。两道随堂题都自评后也计入已读。两题均能独立做对才算通过，任意一道标错就回到待重做。翻页、查原图、选做加练都不会自动算作通过。</p><p>旧版已学完保留为已读。错题本还包含选做题，所以数量可能比待重做单元多。进度按你的自评统计，不能换算成考试分数。</p></details></section>'+
 '<div id="daily" class="days">'+ranges.map((r,j)=>'<button onclick="jumpDay('+j+')" class="'+(selectedDay===j?'picked':'')+'">第 '+(j+1)+' 天<small>'+count(entries(j),x=>x.done)+' / '+entries(j).length+'</small></button>').join('')+'</div>'+
 '<section class="daily"><div class="over">第 '+(selectedDay+1)+' 天　·　计划 8 小时　·　已完成 '+done+' / '+today.length+' 项</div><h2>'+names[selectedDay]+'</h2><p class="guide">按下列顺序学。每节先读讲解和推导，试做变式，再独立完成两道随堂题。遇到不会的题，标记重做后可继续往下学。</p>'+
 routes[selectedDay].map(([m,a,b,t],k)=>{
 let group=today.filter(z=>z.k===k),x=group[0],active=(today.find(z=>!z.done)?.k===k||group.some(z=>z.i!=null&&z.i===last&&!z.done))
 if(typeof a==='number')return '<details class="block" '+(active?'open':'')+'><summary>'+m+' 分钟　'+t+' <small>'+count(group,z=>z.done)+' / '+group.length+'</small></summary>'+group.map(z=>action(z,'<small>'+heading(z.i+1)+'</small><span>'+z.t+'</span><small class="phase'+phase(z.i)+'">'+stageNames[phase(z.i)]+'</small>','indexRow')).join('')+'</details>'
 return '<div id="extra'+k+'" class="addon"><small>'+m+' 分钟　·　'+(x.done?'✓ 已完成':'待完成')+'</small><p>'+a+'</p><div class="row">'+(b===undefined?'<button onclick="go(\'err\')">查看错题</button>':'<button onclick="go('+(typeof b==='number'?b:"'"+b+"'")+')">'+(b==='exam'?'进入模拟卷':b==='err'?'重做错题':'打开电路专题')+'</button>')+(b==='exam'?'':'<button onclick="toggleCheck('+selectedDay+','+k+')">'+(x.done?'撤销完成':'完成这项任务')+'</button>')+'</div></div>'
 }).join('')+(done===today.length&&selectedDay<4?'<button class="go" onclick="jumpDay('+(selectedDay+1)+')">看下一天 →</button>':'')+'</section>'+
 '<section class="scoreBox"><div class="over">考前检验　/　120 分钟</div><h2>'+mockResult()+'</h2><p>用一套独立编写的综合题检查能否闭卷做出来。交卷后对照分步答案给分，按失分点回到对应单元。</p><button onclick="go(\'exam\')">进入模拟卷 →</button></section>'+
 '<details class="info"><summary>课件覆盖范围与备考建议</summary><p>八章 11 份课件，612 页都有原图和对应单元。讲义按知识点合并相邻页，每节有推导、例题和变式自检。先用讲义独立学习，需要核对课件原貌时再展开原图。试卷资料中没有本次 A 级期末的官方考纲或评分细则。</p><p>重点自查能否独立完成 2020–21 期中二第 5、7、8、9 题和第三大题涉及的频谱反演、分段画图、多支路卷积、读图和框图全响应。第 5–8 章再检查 ROC、逆变换、稳定性和状态方程。目录可按关键词定位。</p></details>'+
 '<section id="localData"><h3>本机记录</h3><p>进度与手写保存在当前浏览器。换设备或清理浏览器前请导出，恢复会覆盖当前记录。</p><div class="row"><button onclick="backup()">导出备份</button><button onclick="$(\'file\').click()">恢复备份</button></div></section>'
}
function toggleCheck(d,k){state.checks??={};state.checks[d+'-'+k]=!moreWork(d,k);save();home(d);jump('extra'+k)}
function remember(){
 if(lookupMode||view!=='U'+unitID()||!$('exU'))return
 let i=unitID(),pos=['testU','exU','methodU'].find(k=>$(k)&&$(k).getBoundingClientRect().top<112)||'top'
 if(pos==='top')pos=depthSpot()||atTeacherPage()
 if($('original')?.open&&$('original').getBoundingClientRect().bottom>100&&$('original').getBoundingClientRect().top<innerHeight*.55)pos='p'+$('original').dataset.p
 state.spots??={};if(state.spots[i]!==pos){state.spots[i]=pos;save()}
}
let scrollJob
window.addEventListener('scroll',()=>{clearTimeout(scrollJob);if(view==='U'+unitID())scrollJob=setTimeout(remember,300)},{passive:true})
window.addEventListener('pagehide',pause)
function studyUnit(i,resume=false){pause();lookupMode=false;readUnit(i,undefined,resume)}
function browse(i,p){pause();lookupMode=true;readUnit(i,p)}
function updateProgress(){
 const i=unitID()
 if(view!=='U'+i||!$('progressU'))return
 $('progressU').textContent=stageNames[phase(i)]+'　·　已判 '+count(problemIds(i),tried)+' / 2 题'
 $('doneU').textContent=problemIds(i).every(tried)?'✓ 已读讲义':state.ok['U'+i]?'✓ 已读 · 撤销':'标为已读'
 $('doneU').disabled=problemIds(i).every(tried)
}
function finishUnit(){let k='U'+unitID();state.ok[k]=!state.ok[k];save();nav();updateProgress()}
const previousMark=mark
mark=(id,v)=>{previousMark(id,v);updateProgress()}
function showExtra(i){backTo=view==='U'+unitID()?{i:unitID(),lookup:lookupMode}:null;go(i)}
function returnExtra(){if(!backTo)return home();let b=backTo;backTo=null;lookupMode=b.lookup;readUnit(b.i);jump('optional')}
function sidebarGo(v){
 pause()
 if(typeof v!=='number')backTo=null
 if(v==='index')return catalog()
 if(v==='plan')return home()
 if(v==='exam')return mock()
 originalGo(v)
 topbar(v==='bank'?2:v==='err'?3:0)
 if(v==='bank')main.querySelector('h1').insertAdjacentHTML('afterend','<p class="guide">156 道随堂题与主线同步，另有 78 道变式自检和 78 道专题加练，可按需选做。</p><button onclick="mock()">独立限时模拟卷 →</button>')
 if(typeof v==='number'){
 let old=$('complete')?.parentElement
 if(old)old.remove();main.querySelector('.crumb')?.remove()
 const row='<div class="row returnU"><button onclick="returnExtra()">'+(backTo?'← 回原单元':'← 回学习台')+'</button><small>选做加练 · 不额外计入主线进度</small></div>'
 main.insertAdjacentHTML('afterbegin',row);main.insertAdjacentHTML('beforeend',row)
 }
}
go=sidebarGo
function boot(){
 if(!state.pathVersion&&state.resume==null&&Number.isInteger(state.unit)&&units[state.unit]){state.resume=state.unit;state.visits??={};state.visits[state.unit]=true}
 state.pathVersion=4;save();home()
}

function diagram(i){
 const data={
 4:['波形变换 · 先搬断点再连线','原图在 $[-2,0)$ 高 2，在 $[0,4)$ 从 2 升至 4。画 $f(1-2t)$。','M85 172V102H195L415 32V172','M112.5 172V32L222.5 102H277.5V172','原断点 $-2,0,4$ 在新图依次落到 $1.5,0.5,-1.5$。→沿横轴从左到右读，先从高度 4 降至 2，再保持 2 到 $1.5$。→若另问原图导数，斜坡段给 $0.5[\\varepsilon(t)-\\varepsilon(t-4)]$，起终跳变还要加 $2\\delta(t+2)-4\\delta(t-4)$。'],
 16:['多支路 · 把延时副本叠起来','三支路分别直通、延迟 1 秒、串联延迟 1 秒与 2 秒。相加后通过从 0 到 2 的单位矩形。','M195 172V137H305V172','M195 172V137H250V102H305V137H470V172','串联延时相加得 3，三条支路的总延时为 0、1、3。→矩形区间依次是 $[0,2),[1,3),[3,5)$。→逐段数覆盖次数，从 0 到 5 的五个单位区间高度是 1、2、1、1、1。面积和为 6，正好等于三块原矩形面积。']
 }[i]
 if(!data)return ''
 const plot=(label,line,color)=>'<svg role="img" aria-label="'+label+'" viewBox="0 0 520 210" style="display:block;width:100%;background:#f8f8fe;margin:12px 0;border-radius:12px"><g stroke="#bfc0d6" fill="none"><path d="M18 172H500M195 12V177"/>'+[1,2,3,4].map(k=>'<path stroke-dasharray="4 4" d="M30 '+(172-k*35)+'H490"/>').join('')+'</g><g font-size="15" fill="#555670">'+[-3,-2,-1,0,1,2,3,4,5].map(k=>'<text x="'+(195+k*55)+'" y="195" text-anchor="middle">'+k+'</text>').join('')+[1,2,3,4].map(k=>'<text x="12" y="'+(177-35*k)+'">'+k+'</text>').join('')+'<text x="34" y="21">'+label+'</text><text x="498" y="164">t</text></g><path d="'+line+'" fill="'+color+'" fill-opacity=".08" stroke="'+color+'" stroke-width="3"/></svg>'
 return '<div class="derive"><h3>'+data[0]+'</h3><p>'+rich(data[1])+'</p>'+plot('原波形',data[2],'#5d50b2')+'<details><summary>自己先画，再逐段对照</summary>'+formatSteps(data[4])+plot('结果',data[3],'#107766')+'</details></div>'
}


const mockTasks=[
 [7,'设 $p(t)=t^2+2t$，求 $\\int_{-1}^4 p(t)[\\delta\\prime(t-2)+\\delta(2t-6)-\\delta(t+2)]dt$。','三根为 2、3、−2，最后一根越界。第二项尺度为 $1/2$。','冲激偶项是 $-p\\prime(2)=-(4+2)=-6$，第二项 $p(3)/2=15/2$。','合计 $-6+15/2=3/2$。'],
 [4,'$f(t)$ 在 $[-1,0)$ 为 2，在 $[0,2)$ 为 $2-t$，其余为 0。画 $f(1-2t)$，写原信号的导数。','令 $u=1-2t$，原断点 $-1,0,2$ 依次映到 $1,1/2,-1/2$。','新图在 $-1/2<t\\le1/2$ 为 $1+2t$，在 $1/2<t\\le1$ 为 2，其余为 0。','原图仅在 $-1$ 跳高 2，故 $f\\prime(t)=2\\delta(t+1)-\\varepsilon(t)+\\varepsilon(t-2)$。'],
 [16,'三路并联分别直通、延迟 1 秒放大 2 倍、延迟 2 秒取反。合并后通过 $h_0=\\varepsilon(t)-\\varepsilon(t-2)$。求总冲激响应并画图。','并联等效为 $\\delta(t)+2\\delta(t-1)-\\delta(t-2)$。','串联卷积得到 $h_0(t)+2h_0(t-1)-h_0(t-2)$。','从 0 到 4 的四个单位区间高度依次为 1、3、2、−1，其余为零。'],
 [21,'因果离散系统阶跃响应 $g(k)=[2+(1/3)^k]\\varepsilon(k)$。求单位序列响应及输入 $\\delta(k)+2\\delta(k-1)$ 时输出前三拍。','先做后向差分 $h(k)=g(k)-g(k-1)$，单独算 $h(0)=3$。','对 $k\\ge1$，$h(k)=-2(1/3)^k$；负拍为 0。','输出 $h(k)+2h(k-1)$，前三拍 $3,16/3,-14/9$。'],
 [35,'频谱 $F(j\\omega)=[\\varepsilon(\\omega-1)-\\varepsilon(\\omega-5)]e^{-j2\\omega}$。求时域信号及 $t=2$ 的值。','矩形中心 3，宽 4。令 $u=t-2$，逆变换为 $\\frac1{2\\pi}\\int_1^5e^{j\\omega u}d\\omega$。','频率变量减 3，提出 $e^{j3u}$，积分得 $e^{j3u}\\sin(2u)/(\\pi u)$。','即 $2e^{j3(t-2)}\\mathrm{Sa}(2(t-2))/\\pi$。中心取极限为 $2/\\pi$。'],
 [44,'实信号频带 $|\\omega|\\le300\\pi$ rad/s。按频带边缘无特殊抵消，求 $f(t)+f(3t)$、$f(t)f(3t)$ 和 $f(t)*f(3t)$ 的理论最低取样率，单位 Hz。','原信号最高 $300\\pi/(2\\pi)=150$ Hz，压缩后为 450 Hz。','相加取并集，上限 450；相乘做谱卷积，上限 600；时间卷积取交集，上限 150。','三者分别乘 2，依次为 900、1200、300 Hz。'],
 [53,'两级积分器依次输出 $w\\prime,w$，第一级输入 $f-4w\\prime-3w$，输出 $y=w\\prime+2w$。系统零初态，求 $H(s)$、$h(t)$ 和单位阶跃输出。','由 $w\\prime\\prime+4w\\prime+3w=f$ 得 $H=(s+2)/[(s+1)(s+3)]$。','拆成 $1/[2(s+1)]+1/[2(s+3)]$，所以 $h=(e^{-t}+e^{-3t})\\varepsilon(t)/2$。','从 0 积分到 $t$ 得 $[2/3-e^{-t}/2-e^{-3t}/6]\\varepsilon(t)$，零点值为 0。'],
 [61,'$y(k)-0.25y(k-1)=\\varepsilon(k)$，$y(-1)=4$。求因果系统函数、收敛域与非负拍全响应。','清空历史求 $H=1/(1-0.25z^{-1})$，收敛域 $|z|>0.25$。','恢复历史，$Y(1-0.25z^{-1})=1/(1-z^{-1})+1$，第 0 拍为 2。','常数特解为 $4/3$，剩余系数 $2-4/3=2/3$，故 $y(k)=4/3+2(0.25)^k/3$。'],
 [69,'连续系统流图有两条独立并联通路，增益分别为 1、2。每条中间节点各有一个自环，增益分别为 $-1/s$、$-3/s$。用梅森公式求 $H$，并判断因果实现是否稳定。','两环互不接触，$\\Delta=1+4/s+3/s^2$。','余因子分别 $1+3/s,1+1/s$，分子相加为 $3+5/s$。','同乘 $s^2$，得 $H=(3s^2+5s)/[(s+1)(s+3)]$。两极点均在左半平面，稳定。'],
 [76,'$\\dot x_1=x_2,\\ \\dot x_2=-2x_1-3x_2+f,\\ y=x_1+x_2$。初态 $(0,1)^T$，输入为零，求两状态与输出。另求系统函数。','$sX_1=X_2$，$(s+3)X_2+2X_1=1$，消去得 $X_1=1/[(s+1)(s+2)]$。','对 $t\\ge0$，$x_1=e^{-t}-e^{-2t}$，$x_2=-e^{-t}+2e^{-2t}$，所以 $y=e^{-2t}$。','系统函数另置零初态。$H=(1+s)/[(s+1)(s+2)]=1/(s+2)$。']]
books.push(...mockTasks.map((_,i)=>'Umock'+i))
const mockDone=()=>state.trial?.scores?.length===10&&state.trial.scores.every(s=>Number.isInteger(s)&&s>=0&&s<=10)
const totalScore=()=>state.trial.scores.reduce((s,n)=>s+n,0)
function mockResult(){return mockDone()?'模拟卷自评 '+totalScore()+' / 100':state.trial?.submitted?'已交卷 · 请按步骤自评':state.trial?'模拟卷进行中':'检验离 85 分还有多远'}
function mock(){
 pause();activate('mock',0)
 let t=state.trial
 if(!t){main.innerHTML='<section><span class="over">独立模拟卷　/　100 分</span><h1>120 分钟闭卷训练</h1><p>10 道自编题，覆盖八章。每题 10 分，建议用 11 分钟，留 10 分钟检查。可以用手写区或纸笔作答。计时跨刷新延续，到时开放解析。</p><p>请在第一次闭卷时记录分数。这套练习没有经过正式 A 卷难度校准，分数只用于查漏。</p><button class="go" onclick="startTrial()">开始计时</button></section>';return}
 if(t.end<=Date.now()){t.submitted=true;save()}
 main.innerHTML='<div class="row spread trialTop"><strong id="trialHead">'+mockResult()+'</strong>'+(t.submitted?'<button onclick="home()">回学习台</button>':'<b id="clock"></b><button class="go" onclick="submitTrial()">交卷</button>')+'</div>'+
 (t.submitted?'<section>逐题对照下方三步，分值依次为 3、4、3，按自己的卷面给分。空题记 0 分。<div id="reviewList"></div></section>':'<p>逐题写在草稿或纸上。未交卷前请勿查讲义。</p>')+
 mockTasks.map(([u,q,...sol],i)=>'<section id="mt'+i+'"><span class="over">第 '+(i+1)+' 题　/　10 分</span><div class="task">'+rich(q)+'</div><button onclick="openPad(\'Umock'+i+'\',mockTasks['+i+'][1])">✎ '+(t.submitted?'查看草稿':'手写作答')+'</button>'+(t.submitted?formatSteps(sol.map((x,k)=>['3 分　','4 分　','3 分　'][k]+x).join('→'))+'<div class="row"><select aria-label="第 '+(i+1)+' 题评分" onchange="grade('+i+',this.value)"><option value="">自评分</option>'+Array.from({length:11},(_,n)=>'<option value="'+n+'" '+(t.scores[i]===n?'selected':'')+'>'+n+' 分</option>').join('')+'</select><button onclick="browse('+u+')">补学 · '+units[u][6]+'</button></div>':'')+'</section>').join('')+'<button class="go" onclick="'+(t.submitted?'home()':'submitTrial()')+'">'+(t.submitted?'回学习台':'交卷看解析')+'</button>'
 if(t.submitted)feedback();else clockTrial()
}
function startTrial(){state.trial={end:Date.now()+7200000,scores:Array(10).fill(null)};save();mock()}
function submitTrial(){if(confirm('交卷后会显示答案并结束计时。确定交卷吗？')){state.trial.submitted=true;save();mock()}}
function clockTrial(){if(!state.trial||state.trial.submitted||view!=='mock'||!$('clock'))return
 let s=Math.ceil((state.trial.end-Date.now())/1000)
 if(s<=0){if(!pad.hidden)closePad();mock();return}
 $('clock').textContent=Math.floor(s/60)+' : '+heading(s%60)}
setInterval(clockTrial,1000)
function grade(i,v){state.trial.scores[i]=v===''?null:+v;save();feedback()}
function feedback(){
 $('trialHead').textContent=mockResult()
 const lost=state.trial.scores.map((n,i)=>[n,i]).filter(([n])=>n!==null&&n<10).sort((a,b)=>a[0]-b[0])
 $('reviewList').innerHTML='<p>'+(mockDone()?(totalScore()>=85?'本次自评达到目标。建议再用未做过的限时题复核。':'距本次 85 分目标还差 '+(85-totalScore())+' 分。'):'还剩 '+state.trial.scores.filter(n=>n===null).length+' 题未评。')+'</p>'+lost.map(([n,i])=>'<button class="jump" onclick="jump(\'mt'+i+'\')">第 '+(i+1)+' 题 · 失 '+(10-n)+' 分 · '+units[mockTasks[i][0]][6]+'</button>').join('')
}

books.push('Udesk')
