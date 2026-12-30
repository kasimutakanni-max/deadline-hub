'use strict';
const KEY='pdh-v2';
const THEMES={Emerald:['#059669','#065F46'],Blue:['#2563EB','#1E40AF'],Orange:['#C2410C','#9A3412'],Teal:['#0F766E','#134E4A'],Maroon:['#9F1239','#881337']};
const PRI={High:'#DC2626',Medium:'#D97706',Low:'#16A34A'};
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const parse=s=>new Date(s+'T00:00:00');
const diff=s=>Math.round((parse(s)-parse(day(0)))/864e5);
const nice=s=>parse(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const svg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I={
 tasks:svg('<path d="M3 7l2 2 3-3M3 17l2 2 3-3M12 7h9M12 17h9"/>'),
 cal:svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
 logo:svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>'),
 done:svg('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'),
 user:svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>'),
 plus:svg('<path d="M12 5v14M5 12h14"/>'),
 edit:svg('<path d="M4 20h4L20 8l-4-4L4 16z"/>'),
 del:svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
 Assignment:svg('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 9h6M9 13h6M9 17h3"/>'),
 Exam:svg('<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5"/>'),
 mail:svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
 lock:svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'),
 eye:svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
 search:svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
 back:svg('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
 Activity:svg('<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20c0-7 12-7 12 0M16 14c4 0 5 3 5 6"/>')
};
function sample(){const t=(title,cat,due,pri,doneOn)=>({id:uid()+title.length,title,cat,due,pri,notes:'',subs:[],doneOn:doneOn||null});
 const list=[t('DBMS Assignment','Assignment',day(1),'High'),t('Maths Internal Exam','Exam',day(6),'High'),t('Coding Club Meet','Activity',day(9),'Low'),t('OS Lab Record','Assignment',day(-1),'Medium',day(-1))];const sub=(i,...x)=>list[i].subs=x.map(([text,done])=>({text,done}));sub(0,['Review requirements',true],['Design ER diagram',false],['Write SQL queries',false]);sub(1,['Revise unit 1',true],['Practice problems',false]);return list}
let S;
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
S=S||{user:null,in:false,theme:'Emerald',tasks:sample()};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Could not save on this device')}};
let view='splash',filter='All',query='',editing=null,draft=null,month=null,picked=day(0),timer;
function theme(){const[p,p2]=THEMES[S.theme]||THEMES.Emerald;const r=document.documentElement.style;r.setProperty('--p',p);r.setProperty('--p2',p2);$('meta[name=theme-color]').content=p2}
function toast(msg,undo){clearTimeout(timer);const t=$('#toast');t.innerHTML=`<div>${esc(msg)}${undo?'<button>Undo</button>':''}</div>`;
 if(undo)t.querySelector('button').onclick=()=>{undo();save();t.innerHTML='';render()};timer=setTimeout(()=>t.innerHTML='',4000)}
function go(v){view=v;render();scrollTo(0,0)}
const active=()=>S.tasks.filter(t=>!t.doneOn).sort((a,b)=>a.due.localeCompare(b.due));
const finished=()=>S.tasks.filter(t=>t.doneOn).sort((a,b)=>b.doneOn.localeCompare(a.doneOn));
const left=t=>{const n=diff(t.due);return n<0?`${-n} day${n<-1?'s':''} overdue`:n===0?'Due today':n===1?'1 day left':`${n} days left`};
function card(t){const d=!!t.doneOn,n=t.subs.filter(x=>x.done).length;
 const side=d?`<div class="row" style="gap:2px"><button class="chip" data-act="toggle" data-id="${t.id}" aria-label="Restore ${esc(t.title)}">↺ Restore</button><button class="icon" data-act="del" data-id="${t.id}" aria-label="Delete">${I.del}</button></div>`
 :`<div class="row" style="gap:0"><button class="icon sm" data-act="edit" data-id="${t.id}" aria-label="Edit">${I.edit}</button><button class="icon sm" data-act="del" data-id="${t.id}" aria-label="Delete">${I.del}</button></div>`;
 return `<div class="card task ${d?'done':''}" style="--c:${d?'#E5E7EB':PRI[t.pri]}">
 <div class="row top">${d?`<span class="tick">✓</span>`:`<input type="checkbox" data-act="toggle" data-id="${t.id}" aria-label="Complete ${esc(t.title)}"><div class="icon soft">${I[t.cat]}</div>`}
 <div class="grow"><div class="title">${esc(t.title)}</div><div class="small">${t.cat} · ${d?'Completed '+nice(t.doneOn):nice(t.due)}</div>
 ${d?'':`<span class="badge" style="color:${PRI[t.pri]}">● ${t.pri}</span><span class="badge">⚡ ${score(t)}/100</span><span class="badge">${left(t)}</span>${t.subs.length?`<span class="badge">${n}/${t.subs.length} subtasks · ${Math.round(100*n/t.subs.length)}%</span>`:''}`}</div>${side}</div>
 ${d?'':`<div class="actions"><a class="chip" href="${esc(calLink(t))}" target="_blank" rel="noopener">🔔 Remind me</a><button class="chip on" data-act="focus" data-id="${t.id}">⏱ Focus</button></div>`}</div>`}
const calLink=t=>{const d=t.due.replace(/-/g,'');return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:'Deadline: '+t.title,dates:`${d}T090000/${d}T093000`,details:`${t.cat}, ${t.pri} priority. ${t.notes}`})};
const canNotify=()=>'Notification' in window&&'serviceWorker' in navigator;
const notifyOn=()=>canNotify()&&Notification.permission==='granted'&&S.notify;
async function notify(title,body,tag){try{const r=await navigator.serviceWorker.ready;await r.showNotification(title,{body,tag,icon:'icon-192.png',badge:'icon-192.png',vibrate:[200,100,200]});return true}catch(e){return false}}
async function remind(){if(!notifyOn()||!S.in)return;for(const t of active()){const n=diff(t.due),k=t.id+t.due+day(0);S.sent=S.sent||{};if(n>1||S.sent[k])continue;
 if(await notify(t.title,n<0?'Overdue! Finish it now.':n===0?'Due today':'Due tomorrow',t.id)){S.sent[k]=1;save()}}}
async function enableNotify(){if(!canNotify())return toast('Notifications are not supported here. Use the installed app in Chrome.');
 const r=await Notification.requestPermission();if(r!=='granted')return toast('Notifications are blocked. Allow them in Chrome site settings.');
 S.notify=true;S.sent={};save();render();toast('Reminders are on');remind()}
function testNotify(){if(!notifyOn())return toast('Turn on reminders first');toast('Test reminder comes in 5 seconds');
 setTimeout(async()=>{if(!await notify('DBMS Assignment','Due tomorrow. Do not forget!','test'))toast('Could not show the notification')},5000)}
const score=t=>{const n=diff(t.due);return n<0?100:Math.min(99,({High:40,Medium:25,Low:10})[t.pri]+Math.max(0,60-n*6))};
const first=()=>active().sort((a,b)=>score(b)-score(a)||a.due.localeCompare(b.due))[0];
const remain=()=>{const f=S.focus;return !f?0:f.end?Math.max(0,Math.ceil((f.end-Date.now())/1000)):f.left};
const clock=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
let mins=25;
function startFocus(){const t=S.tasks.find(x=>x.id===focusId)||first();S.focus={title:t?t.title:'Study session',mins,end:Date.now()+mins*60000,left:mins*60};save();render()}
let focusId=null;
function tick(){const f=S.focus;if(!f||!f.end)return;const n=remain();if(n>0){const c=$('#clock');if(c){c.textContent=clock(n);$('#dial').style.setProperty('--pc',100*n/(f.mins*60)+'%')}return}
 S.focusLog=S.focusLog||{};S.focusLog[day(0)]=(S.focusLog[day(0)]||0)+f.mins;S.focus=null;save();toast('Focus session complete! Take a 5 minute break');if(notifyOn())notify('Focus session complete',f.title+': take a 5 minute break','focus');if(view==='focus')render()}
const empty=m=>`<div class="card center small">${m}</div>`;
const head=(title,sub,back)=>`<div class="top-title row">${back?`<button class="round" data-go="home" aria-label="Back">${I.back}</button>`:''}<div><h1>${title}</h1>${sub?`<div class="small">${sub}</div>`:''}</div></div>`;
const field=(label,name,type,icon,ph,val='')=>`<label>${label}<span class="field">${I[icon]}<input name="${name}" type="${type}" placeholder="${ph}" value="${esc(val)}" autocomplete="${name==='email'?'email':name==='name'?'name':'off'}">${type==='password'?`<button type="button" data-eye aria-label="Show password">${I.eye}</button>`:''}</span></label>`;
function listHTML(){const l=active().filter(t=>(filter==='All'||t.cat===filter)&&t.title.toLowerCase().includes(query.toLowerCase()));
 return l.map(card).join('')||empty(query?'No task matches your search.':'Nothing pending here. Tap + to add a task.')}
const V={
splash:()=>`<div class="screen center splash"><div class="grow mid"><div class="logo">${I.logo}</div><h1>Personal Deadline Hub</h1><p class="small">Never miss a deadline</p></div><button class="btn" data-go="${S.in?'home':S.user?'login':'signup'}">Get Started →</button><p class="small" style="margin-top:12px">Built for college assignments, exams &amp; activities</p></div>`,
login:()=>`<form class="screen" id="login" novalidate><div class="logo">${I.logo}</div><h1 class="center">Welcome back</h1><p class="small center">Sign in to Personal Deadline Hub</p>
 <div class="card">${field('Email','email','email','mail','you@college.edu',S.user?.email||'')}${field('Password','pw','password','lock','Enter your password')}<p class="right"><button type="button" class="link" data-act="forgot">Forgot password?</button></p><p class="error"></p><button class="btn">Login</button></div>
 <p class="center small" style="margin-top:16px">Don't have an account? <button type="button" class="link" data-go="signup">Sign up</button></p></form>`,
signup:()=>`<form class="screen" id="signup" novalidate>${head('Create Account','Join Personal Deadline Hub')}
 <div class="card">${field('Full name','name','text','user','Your name')}${field('Email','email','email','mail','you@college.edu')}${field('Password','pw','password','lock','Create a password')}${field('Confirm password','pw2','password','lock','Re-enter your password')}<p class="error"></p><button class="btn">Create Account</button></div>
 <p class="center small" style="margin-top:16px">Already have an account? <button type="button" class="link" data-go="login">Login</button></p></form>`,
home(){const a=active(),f=finished(),n=S.tasks.length,pc=n?Math.round(100*f.length/n):0,next=first();
 const over=a.filter(t=>diff(t.due)<0).length,td=a.filter(t=>diff(t.due)===0).length,tm=a.filter(t=>diff(t.due)===1).length;
 const al=[over&&`${over} overdue`,td&&`${td} due today`,tm&&`${tm} due tomorrow`].filter(Boolean).join(' · ');
 const name=(S.user?.name||'Student').split(' ')[0];
 return `<header><div class="row between"><div><div class="date">${new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</div><h1>Hi, ${esc(name)}</h1></div><button class="avatar" data-go="profile" aria-label="Profile">${esc(name[0])}</button></div>
 <div class="card row"><div class="ring" style="background:conic-gradient(var(--p) ${pc}%,#E5E7EB 0)"><b>${pc}%</b></div><div><b>Daily Progress</b><div class="small">${f.length} of ${n} tasks completed</div></div></div></header><div class="pad">
 ${al?`<div class="card alert">⚠ ${al}</div>`:''}
 ${next?`<div class="card"><div class="small" style="color:var(--p);font-weight:700">🎯 DO THIS FIRST</div><div class="row"><b class="grow">${esc(next.title)}</b><span class="badge">⚡ ${score(next)}/100</span></div><div class="small">${next.pri} priority · ${left(next)}</div><button class="btn" data-act="focus" data-id="${next.id}" style="margin-top:10px">⏱ Start Focus</button></div>`:''}
 ${a[0]?`<div class="card row"><div class="icon fill">${I[a[0].cat]}</div><div class="grow"><div class="kicker">NEXT DEADLINE</div><b>${esc(a[0].title)}</b></div><span class="badge" style="color:#DC2626">${left(a[0])}</span></div>`:''}
 <div class="stats"><div class="card"><strong>${td}</strong><span class="small">Due Today</span></div><div class="card"><strong>${a.length}</strong><span class="small">Upcoming</span></div><div class="card"><strong>${f.length}</strong><span class="small">Completed</span></div></div>
 <span class="field" style="margin-top:12px">${I.search}<input id="search" type="search" placeholder="Search tasks" aria-label="Search tasks" value="${esc(query)}"></span>
 <div class="chips">${[['All','All'],['Assignment','Assignments'],['Exam','Exams'],['Activity','Activities']].map(([k,l])=>`<button class="chip ${filter===k?'on':''}" data-filter="${k}">${l}</button>`).join('')}</div>
 <h2>Upcoming</h2><div id="list">${listHTML()}</div></div>`},
edit(){const t=draft;const seg=(name,list,v,label)=>`<div class="seg">${list.map(o=>`<label class="opt" style="--c:${PRI[o]||'var(--p)'}"><input type="radio" name="${name}" value="${o}" ${o===v?'checked':''}><span>${label(o)}</span></label>`).join('')}</div>`;
 return `<div class="pad">${head(editing?'Edit Task':'Add Task','',true)}<form class="card" id="task" novalidate>
 <label>Task title<input name="title" value="${esc(t.title)}" placeholder="e.g., DBMS Assignment" maxlength="80"></label>
 <label>Category</label>${seg('cat',['Assignment','Exam','Activity'],t.cat,o=>I[o]+'<br>'+o)}
 <label>Due date<input name="due" type="date" value="${t.due}"></label>
 <label>Priority</label>${seg('pri',Object.keys(PRI),t.pri,o=>`<i style="color:${PRI[o]}">●</i> ${o}`)}
 <label>Notes (optional)<textarea name="notes" rows="3" placeholder="Add syllabus chapters, submission portal, or room number...">${esc(t.notes)}</textarea></label>
 <label>Subtasks</label>${t.subs.map((x,i)=>`<div class="row sub"><input type="checkbox" data-sub="${i}" ${x.done?'checked':''} aria-label="Done"><span class="grow">${esc(x.text)}</span><button type="button" data-rmsub="${i}" aria-label="Remove step">✕</button></div>`).join('')}
 <div class="row"><input id="newsub" placeholder="Add step..." aria-label="New subtask"><button type="button" class="chip on" id="addsub" style="margin-top:6px">Add</button></div>
 <p class="error"></p><button class="btn">Save Task</button><button type="button" class="btn alt" data-go="home">Cancel</button></form></div>`},
focus(){const f=S.focus,t=S.tasks.find(x=>x.id===focusId)||first(),total=(S.focusLog||{})[day(0)]||0,all=f?f.mins*60:mins*60,now=f?remain():all;
 return `<div class="pad">${head('Focus Timer','',true)}<div class="card row"><div class="icon soft">${I[t?t.cat:'Assignment']}</div><div><div class="small">FOCUSING ON</div><b>${esc(f?f.title:t?t.title:'Study session')}</b></div></div>
 <div class="card center"><div class="dial" id="dial" style="--pc:${100*now/all}%"><div><div id="clock">${clock(now)}</div><div class="kicker">${f?(f.end?'Stay focused':'Paused'):'Ready to focus'}</div></div></div>
 <div class="chips" style="justify-content:center">${[1,15,25].map(m=>`<button class="chip ${(f?f.mins:mins)===m?'on':''}" data-mins="${m}">${m} min</button>`).join('')}</div>
 <div class="row" style="gap:8px"><button class="btn" data-act="start">▷ Start</button><button class="btn alt" data-act="pause">${f&&!f.end?'Resume':'❚❚ Pause'}</button><button class="btn alt" data-act="stop" style="color:#DC2626">□ Stop</button></div></div>
 <div class="card center">🔥 Focused today: <b>${total} min</b></div></div>`},
calendar(){const m=month||(month=new Date(new Date().getFullYear(),new Date().getMonth(),1)),y=m.getFullYear(),mo=m.getMonth();
 let c=['S','M','T','W','T','F','S'].map(d=>`<span class="small">${d}</span>`).join('')+'<span></span>'.repeat(m.getDay());
 for(let d=1;d<=new Date(y,mo+1,0).getDate();d++){const k=iso(new Date(y,mo,d));c+=`<button data-day="${k}" class="${k===picked?'sel':k===day(0)?'today':''}">${d}${active().some(t=>t.due===k)?'<i></i>':''}</button>`}
 const l=S.tasks.filter(t=>t.due===picked);
 return `<div class="pad">${head('Calendar','Track due dates across the month')}<div class="card"><div class="row between" style="margin-bottom:10px"><button class="chip" data-month="-1" aria-label="Previous month">‹</button><b>${m.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</b><button class="chip" data-month="1" aria-label="Next month">›</button></div><div class="cal">${c}</div></div><h2>Tasks on ${nice(picked)}</h2>${l.map(card).join('')||empty('No deadlines on this day.')}</div>`},
completed(){const f=finished();return `<div class="pad">${head('Completed Tasks',`${f.length} task${f.length===1?'':'s'} finished`)}${f.length?`<div class="card row"><div class="icon soft">🏆</div><div><b>Great job! ${f.length} task${f.length===1?'':'s'} finished</b><div class="small">Keep up the steady momentum.</div></div></div>`+f.map(card).join(''):empty('No completed tasks yet. Tick a task to see it here.')}</div>`},
profile(){const w=[...Array(7)].map((_,i)=>{const k=day(i-6);return[parse(k).toLocaleDateString('en-GB',{weekday:'short'}),S.tasks.filter(t=>t.doneOn===k).length]}),max=Math.max(1,...w.map(x=>x[1]));
 const name=S.user?.name||'Student';return `<div class="pad">${head('Profile','',true)}<div class="card center"><div class="avatar big">${esc(name[0])}</div><b>${esc(name)}</b><div class="small">${esc(S.user?.email)}</div><span class="badge">🎓 College Student</span></div><h2>Task Stats</h2><div class="stats"><div class="card"><strong>${active().length}</strong><span class="small">Upcoming</span></div><div class="card"><strong>${finished().length}</strong><span class="small">Completed</span></div><div class="card"><strong>${active().filter(t=>diff(t.due)===0).length}</strong><span class="small">Due Today</span></div></div>
 <div class="card"><b>Last 7 days</b><div class="bars">${w.map(([d,n])=>`<div>${n}<span style="height:${n/max*75+2}px"></span>${d}</div>`).join('')}</div></div>
 <div class="card"><b>Accent Colour</b><div class="row between" style="margin-top:12px">${Object.entries(THEMES).map(([n,[p]])=>`<button class="swatch ${S.theme===n?'on':''}" style="background:${p}" data-theme="${n}" aria-label="${n}"></button>`).map((b,i)=>`<div class="center small">${b}<br>${Object.keys(THEMES)[i]}</div>`).join('')}</div></div>
 <div class="card"><b>🔔 Reminders</b><p class="small">Alerts for tasks due today, tomorrow or overdue, while the app is running. For alerts when it is closed, tap "Remind me" on a task.</p>
 <button class="btn" data-act="notify">${notifyOn()?'Reminders are on ✓':'Turn on reminders'}</button><button class="btn alt" data-act="testnotify">Send test reminder</button></div>
 <button class="card row" data-go="completed" style="width:100%"><span class="grow" style="text-align:left">✓ Completed Tasks</span>›</button><button class="btn alt" data-act="logout" style="color:#DC2626">Logout</button></div>`}
};
function render(){theme();if(!S.in&&!['splash','login','signup'].includes(view))view='login';
 $('#app').innerHTML=V[view]();
 const nav=$('#nav');nav.hidden=!S.in||['splash','login','signup','edit','focus'].includes(view);
 const b=(v,l,i)=>`<button data-go="${v}" class="${view===v?'on':''}">${i}${l}</button>`;
 nav.innerHTML=b('home','Tasks',I.tasks)+b('calendar','Calendar',I.cal)+`<button class="fab" data-act="new" aria-label="Add task">${I.plus}</button>`+b('completed','Completed',I.done)+b('profile','Profile',I.user)}
function confirmDel(t){const m=$('#modal');m.hidden=false;m.innerHTML=`<div class="card" role="dialog" aria-modal="true"><h2 style="margin-top:0">Delete task?</h2><p class="small">"${esc(t.title)}" will be removed.</p><button class="btn" id="yes" style="background:#DC2626">Delete</button><button class="btn alt" id="no">Cancel</button></div>`;
 $('#no').onclick=()=>m.hidden=true;$('#yes').onclick=()=>{S.tasks=S.tasks.filter(x=>x!==t);save();m.hidden=true;render();toast('Task deleted',()=>S.tasks.push(t))}}
function open(t){editing=t?t.id:null;draft=t?JSON.parse(JSON.stringify(t)):{title:'',cat:'Assignment',due:view==='calendar'?picked:day(1),pri:'Medium',notes:'',subs:[],doneOn:null};go('edit')}
function keep(){const f=$('#task');for(const k of['title','cat','due','pri','notes'])draft[k]=f.elements[k].value}
function addSub(){const v=$('#newsub').value.trim();if(!v)return;keep();draft.subs.push({text:v,done:false});render();$('#newsub').focus()}
document.addEventListener('click',e=>{const el=e.target.closest('button,input[type=checkbox]');if(!el)return;const d=el.dataset,t=S.tasks.find(x=>x.id===d.id);
 if(d.go)go(d.go);
 else if(d.filter){filter=d.filter;render()}
 else if(d.day){picked=d.day;render()}
 else if(d.month){month=new Date(month.getFullYear(),month.getMonth()+Number(d.month),1);render()}
 else if(d.theme){S.theme=d.theme;save();render()}
 else if(d.sub!==undefined){keep();draft.subs[d.sub].done=el.checked;render()}
 else if(d.rmsub!==undefined){keep();draft.subs.splice(d.rmsub,1);render()}
 else if(el.id==='addsub')addSub();
 else if(d.eye!==undefined){const i=el.parentNode.querySelector('input');i.type=i.type==='password'?'text':'password'}
 else if(d.act==='forgot')toast('Demo app: sign up again to set up a new login');
 else if(d.act==='notify')enableNotify();
 else if(d.act==='testnotify')testNotify();
 else if(d.act==='focus'){if(!S.focus)focusId=d.id;go('focus')}
 else if(d.mins){if(S.focus)return toast('Stop the timer to change the time');mins=Number(d.mins);render()}
 else if(d.act==='start'){if(!S.focus)startFocus();else if(!S.focus.end){S.focus.end=Date.now()+S.focus.left*1000;save();render()}}
 else if(d.act==='pause'){const f=S.focus;if(!f)return;if(f.end){f.left=remain();f.end=0}else f.end=Date.now()+f.left*1000;save();render()}
 else if(d.act==='stop'){S.focus=null;save();render()}
 else if(d.act==='new')open();
 else if(d.act==='edit')open(t);
 else if(d.act==='del')confirmDel(t);
 else if(d.act==='logout'){S.in=false;save();go('login')}
 else if(d.act==='toggle'){const old=t.doneOn;t.doneOn=old?null:day(0);save();render();toast(old?'Task restored':'Task marked as completed',()=>t.doneOn=old)}});
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;$('#list').innerHTML=listHTML()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='newsub'){e.preventDefault();addSub()}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,v=n=>f.elements[n].value.trim(),err=m=>f.querySelector('.error').textContent=m;
 if(f.id==='task'){keep();draft.title=draft.title.trim();if(!draft.title)return err('Enter a task title');if(!draft.due)return err('Choose a due date');
  const p=$('#newsub').value.trim();if(p)draft.subs.push({text:p,done:false});
  if(editing)Object.assign(S.tasks.find(x=>x.id===editing),draft);else S.tasks.push({...draft,id:uid()});save();go('home');return toast('Task saved')}
 if(!/^\S+@\S+\.\S+$/.test(v('email')))return err('Enter a valid email');
 if(v('pw').length<6)return err('Password needs at least 6 characters');
 if(f.id==='signup'){if(!v('name'))return err('Enter your name');if(v('pw')!==v('pw2'))return err('Passwords do not match');S.user={name:v('name'),email:v('email')}}
 else if(!S.user||S.user.email.toLowerCase()!==v('email').toLowerCase())return err('No account for this email. Please sign up.');
 S.in=true;save();go('home');remind()});
render();
setInterval(remind,60000);setInterval(tick,1000);tick();document.addEventListener('visibilitychange',()=>{if(!document.hidden)remind()});remind();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('service-worker.js').catch(()=>{});
