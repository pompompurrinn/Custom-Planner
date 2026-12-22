const DB_NAME="my-planner-db", DB_VERSION=1, STORE="records";
let db, state={tasks:[],events:[],trackers:[],entries:[],templates:[],notes:{},settings:{theme:"warm",accent:"#887768"}};
let currentDate=localDate(), calendarMonth=new Date(), selectedDate=localDate(), weekStart=null, trackWeek=null, pickMonth=new Date(), activeTracker=null, draggedTask=null;
const $=id=>document.getElementById(id);
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
function localDate(d=new Date()){const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,"0"),day=String(d.getDate()).padStart(2,"0");return `${y}-${m}-${day}`}
function parseDate(s){const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)}
function prettyDate(s){return parseDate(s).toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE,{keyPath:"key"})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function readAll(){return new Promise((resolve,reject)=>{const req=db.transaction(STORE).objectStore(STORE).getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function write(key,value){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put({key,value});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
async function load(){db=await openDB();const rows=await readAll();for(const r of rows)state[r.key]=r.value;["tasks","events","trackers","entries","templates"].forEach(k=>state[k] ||= []);state.settings ||= {theme:"warm",accent:"#887768"};state.notes ||= {};await migrateWeeks();applyTheme();renderAll()}
async function save(key){await write(key,state[key])}
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),2400)}
const THEMES={warm:["#f4efe8","#fffdf9","#887768"],cool:["#eef1f4","#ffffff","#71869b"],sage:["#edf0e8","#fbfcf8","#788b70"],rose:["#f5eeee","#fffafa","#a77c83"],lavender:["#f0eef5","#fdfcff","#887da3"],pudding:["#fff0bd","#fffaea","#9a5b2e"],night:["#1d1b22","#2a2731","#8f7fb8"]};
const isDark=c=>{const n=parseInt(c.slice(1),16);return((n>>16)*299+(n>>8&255)*587+(n&255)*114)/1000<140};
const rgba=(c,a)=>{const n=parseInt(c.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`};
async function migrateWeeks(){const fix=k=>{if(!/^W/.test(k))return k;const d=parseDate(k.slice(1));if(d.getDay()!==1)return k;d.setDate(d.getDate()-1);return "W"+localDate(d)};let a=false,b=false;
state.tasks.forEach(t=>{const k=fix(t.date);if(k!==t.date){t.date=k;a=true}});for(const k of Object.keys(state.notes)){const n=fix(k);if(n!==k){state.notes[n]=state.notes[k];delete state.notes[k];b=true}}if(a)await save("tasks");if(b)await save("notes")}
function applyTheme(){const level=+(state.settings.warm??25)||25,on=state.settings.warmOn??+state.settings.warm>0;document.documentElement.style.setProperty("--warm",on?level/100:0);$("warm").value=on?level:0;$("warm-toggle").setAttribute("aria-pressed",on);const s=state.settings,t=THEMES[s.theme]||THEMES.warm,bg=s.bg||t[0],card=s.card||t[1],accent=s.accent||t[2],root=document.documentElement.style,ink=c=>isDark(c)?"#f5f1ea":"#302d29";
const vars={bg,surface:card,"surface-2":`color-mix(in srgb,${card},${ink(card)} 8%)`,text:ink(card),muted:`color-mix(in srgb,${ink(card)} 65%,${card})`,line:`color-mix(in srgb,${card},${ink(card)} 14%)`,"on-bg":ink(bg),accent,"accent-contrast":isDark(accent)?"#fff":"#222"};
const extra={hint:["hint-colour","#9a928a"],important:["important-colour","#e0a526"],outline:["outline-colour",isDark(card)?"#77716a":"#b9ada0"],event:["event-colour","#b17d60"],task:["task-colour","#778b9a"],tracker:["tracker-colour","#82947a"]};
for(const k in extra){const [id,def]=extra[k];vars[k]=$(id).value=s[k]||def}vars.line=vars.outline;
for(const k in vars)root.setProperty("--"+k,vars[k]);
const l=rgba(ink(bg),.09),patterns={dots:[`radial-gradient(${l} 2px,transparent 2.5px)`,"18px 18px"],grid:[`linear-gradient(${l} 1px,transparent 1px),linear-gradient(90deg,${l} 1px,transparent 1px)`,"24px 24px"],stripes:[`repeating-linear-gradient(45deg,${l} 0 8px,transparent 8px 20px)`,"auto"],gingham:[`linear-gradient(${l} 50%,transparent 50%),linear-gradient(90deg,${l} 50%,transparent 50%)`,"32px 32px"]};
const p=patterns[s.pattern],layer=$("backdrop")||document.body.appendChild(Object.assign(document.createElement("div"),{id:"backdrop"}));
const fade=rgba(bg,(s.fade||60)/100);
layer.style.background=s.photo?`linear-gradient(${fade},${fade}),url(${s.photo}) center/cover`:bg;
if(p&&!s.photo){layer.style.backgroundImage=p[0];layer.style.backgroundSize=p[1]}
$("logo").src=s.logo||"pudding-192.png";$("theme-select").value=s.theme;$("accent-colour").value=accent;$("bg-colour").value=bg;$("card-colour").value=card;$("pattern").value=s.pattern||"none";$("bg-fade").value=s.fade||60}
function switchTab(tab){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+tab));if(tab==="calendar")renderCalendar();if(tab==="trackers")renderTrackers()}
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const btn=(text,fn,cls="text-button")=>{const b=el("button",cls,text);b.type="button";b.onclick=fn;return b};
const tick=(on,label,fn)=>{const c=el("input");c.type="checkbox";c.checked=on;c.setAttribute("aria-label",label);c.onchange=()=>fn(c.checked);return c};
const shortDate=(d,o={day:"numeric",month:"short"})=>d.toLocaleDateString(undefined,o);
const monday=d=>{const x=new Date(d);x.setDate(x.getDate()-x.getDay());return x};
const weekKey=()=>"W"+localDate(weekStart), monthKey=()=>"M"+localDate(calendarMonth).slice(0,7);
function tasksFor(date){return state.tasks.filter(t=>t.date===date).sort((a,b)=>a.order-b.order)}
function renderAll(){currentDate=$("task-date").value||localDate();$("task-date").value=currentDate;weekStart||=monday(new Date());
$("today-heading").textContent=currentDate===localDate()?"Today":shortDate(parseDate(currentDate),{weekday:"long",day:"numeric",month:"long"});$("today-label").textContent=shortDate(new Date(),{weekday:"long",day:"numeric",month:"long"});
renderTasks();renderTodaySummary();renderWeek();renderCalendar();renderTrackers();renderNotes("day",currentDate);if($("day-dialog").open)renderDay()}
function taskRow(t,drag){const row=el("div","task-item"+(t.done?" done":""));const main=el("div","task-main");main.append(el("div","task-name",t.title));if(t.time)main.append(el("div","task-time",fmtTime(t.time)));
if(drag){row.draggable=true;row.append(el("span","drag-handle","⠿"));row.ondragstart=()=>draggedTask=t.id;row.ondragover=e=>e.preventDefault();row.ondrop=e=>{e.preventDefault();reorderTask(draggedTask,t.id)}}
row.append(tick(t.done,"Mark complete",v=>{t.done=v;persist("tasks")}),main,btn("⋯",()=>taskMenu(t),"small-action"));return row}
function fill(box,nodes,empty){box.innerHTML="";if(nodes.length)box.append(...nodes);else box.append(el("p","muted",empty))}
function renderTasks(){const items=tasksFor(currentDate);$("task-count").textContent=`${items.filter(x=>!x.done).length} remaining · ${items.length} total`;$("task-list").className="task-list";fill($("task-list"),items.map(t=>taskRow(t,true)),"Nothing on your list yet. Add a task to get started.")}
const fmtTime=v=>{if(!v)return "";const [h,m]=v.split(":").map(Number);return `${h%12||12}:${String(m).padStart(2,"0")} ${h<12?"AM":"PM"}`};
function setTime(id,v){const [t,ap]=v?fmtTime(v).split(" "):["","AM"];$(id).value=t;$(id+"-ap").textContent=ap;$(id).setCustomValidity("")}
function getTime(id){const s=$(id).value.trim();if(!s)return "";const x=s.match(/^(\d{1,2})[:.]?(\d{2})?$/);let h=x?+x[1]:99;const m=x?+(x[2]||0):0;if(h>23||m>59){$(id).setCustomValidity("Type a time like 9:30");$(id).reportValidity();return null}if(h<=12)h=h%12+($(id+"-ap").textContent==="PM"?12:0);return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`}
for(const id of ["edit-time","event-time","event-end"]){$(id+"-ap").onclick=e=>e.target.textContent=e.target.textContent==="AM"?"PM":"AM";$(id).oninput=()=>$(id).setCustomValidity("")}
function taskMenu(t){openTask(t,t.date)}
function openTask(t,key){const dated=/^\d/.test(key);$("task-dialog-title").textContent=t?"Edit to-do":"Add to-do";$("edit-title").value=t?.title||"";$("edit-when").classList.toggle("hidden",!dated);$("edit-date").parentElement.classList.toggle("hidden",!t);$("edit-date").value=dated?key:"";setTime("edit-time",t?.time);$("edit-delete").classList.toggle("hidden",!t);
$("task-edit").onsubmit=e=>{if(e.submitter?.value==="cancel")return;e.preventDefault();const title=$("edit-title").value.trim(),time=dated?getTime("edit-time"):"";if(!title||time===null)return;$("task-dialog").close();if(!t)return addTask(title,time,key);t.title=title;if(dated){t.date=$("edit-date").value||t.date;t.time=time}persist("tasks")};
$("edit-delete").onclick=()=>{if(!confirm("Delete this to-do?"))return;state.tasks=state.tasks.filter(x=>x.id!==t.id);$("task-dialog").close();persist("tasks")};$("task-dialog").showModal()}
function reorderTask(from,to){const arr=tasksFor(currentDate),a=arr.findIndex(x=>x.id===from),b=arr.findIndex(x=>x.id===to);if(a<0||b<0||a===b)return;arr.splice(b,0,...arr.splice(a,1));arr.forEach((x,i)=>x.order=i);persist("tasks")}
async function persist(key){await save(key);renderAll();toast("Saved on this device")}
function renderNotes(p,key){$(p+"-notes").querySelectorAll("textarea").forEach(a=>{a.value=state.notes[key]?.[a.dataset.k]||"";a.oninput=()=>{(state.notes[key]||={})[a.dataset.k]=a.value;save("notes")}})}
const eventsFor=d=>state.events.filter(e=>e.date===d).sort((a,b)=>(a.time||"").localeCompare(b.time||""));
const eventRow=e=>{const r=el("div","line");r.append(el("span","",(e.time?fmtTime(e.time)+" ":"")+e.title),btn("Edit",()=>editEvent(e.id)));return r};
function renderWeek(){const end=new Date(weekStart);end.setDate(end.getDate()+6);$("week-label").textContent=`${shortDate(weekStart)} – ${shortDate(end)}`;
fill($("week-list"),tasksFor(weekKey()).map(t=>taskRow(t)),"No weekly to-dos yet.");renderNotes("week",weekKey());const strip=$("week-strip");strip.innerHTML="";
const days=[...Array(7)].map((_,i)=>{const d=new Date(weekStart);d.setDate(d.getDate()+i);return d});
days.forEach(d=>strip.append(el("span","weekday",shortDate(d,{weekday:"narrow"}))));
days.forEach(d=>{const ds=localDate(d),cell=btn("",()=>openDay(ds),"day-cell"+(ds===localDate()?" today":""));cell.append(el("span","day-number",d.getDate()));const s=el("span","dots");[[eventsFor(ds).length,"event"],[tasksFor(ds).length,"task"],[state.entries.some(e=>e.date===ds),"tracker"]].forEach(([on,n])=>on&&s.append(el("i",`dot ${n}-dot`)));cell.append(s);strip.append(cell)})}
const isDone=e=>e.done??!!e.values?.Completed;
function entrySummary(e){const v=Object.entries(e.values||{}).filter(([k,v])=>k!=="Completed"&&v!==""&&v!=null).map(([k,v])=>`${k}: ${v}`);return v.join(" · ")||(isDone(e)?"Done":"Recorded")}
function setDone(t,e,v){e.done=v;if(t.kind==="checklist")(e.values||={}).Completed=v}
function entryRow(t,e,label){const r=el("div","line"+(t.tick&&isDone(e)?" done":""));if(t.tick)r.append(tick(isDone(e),"Mark as done",v=>{setDone(t,e,v);persist("entries")}));
const text=el("div","task-main");text.append(el("strong","",label),el("div","muted",entrySummary(e)+(e.notes?" · "+e.notes:"")));
r.append(text,btn("Edit",()=>openEntry(t,e)),btn("Delete",()=>{if(!confirm("Delete this entry?"))return;state.entries=state.entries.filter(x=>x.id!==e.id);persist("entries")}));return r}
function renderTodaySummary(){fill($("today-events"),eventsFor(currentDate).map(eventRow),"No events.");
$("today-tracker-summary").innerHTML="";state.trackers.forEach(t=>{const es=state.entries.filter(e=>e.trackerId===t.id&&e.date===currentDate);if(es.length&&t.showOverall)$("today-tracker-summary").append(...es.map(e=>entryRow(t,e,t.name)));
else if(!es.length&&t.tick)$("today-tracker-summary").append(blankTick(t,currentDate))})}
function blankTick(t,date){const r=el("div","line");r.append(tick(false,"Mark as done",()=>{const e={id:uid(),trackerId:t.id,date,values:{},notes:""};setDone(t,e,true);state.entries.push(e);persist("entries")}),el("span","task-main",t.name),btn("+ Details",()=>openEntry(t,null,date)));return r}
function monthGrid(box,month,selected,pick,dots){const y=month.getFullYear(),m=month.getMonth(),offset=new Date(y,m,1).getDay();box.innerHTML="";
"SMTWTFS".split("").forEach(x=>box.append(el("span","weekday",x)));
for(let i=0;i<42;i++){const d=new Date(y,m,1-offset+i),ds=localDate(d),cell=btn("",()=>pick(ds),"day-cell"+(d.getMonth()!==m?" muted-day":"")+(ds===selected?" selected":"")+(ds===localDate()?" today":""));cell.append(el("span","day-number",d.getDate()));
if(dots){const s=el("span","dots");[[state.events.some(e=>e.date===ds),"event"],[state.tasks.some(t=>t.date===ds),"task"],[state.entries.some(e=>e.date===ds&&state.trackers.some(t=>t.id===e.trackerId&&t.showOverall)),"tracker"]].forEach(([on,n])=>on&&s.append(el("i",`dot ${n}-dot`)));cell.append(s)}box.append(cell)}}
function renderCalendar(){document.querySelector(".weekday-row")?.remove();$("month-label").textContent=shortDate(calendarMonth,{month:"long",year:"numeric"});monthGrid($("calendar-days"),calendarMonth,selectedDate,openDay,true);
fill($("month-list"),tasksFor(monthKey()).map(t=>taskRow(t)),"No monthly to-dos yet.");renderNotes("month",monthKey())}
function openDay(ds){selectedDate=ds;renderCalendar();renderDay();$("day-dialog").showModal()}
function renderDay(){const ds=selectedDate,out=$("day-body"),on=[...document.querySelectorAll(".calendar-filter:checked")].map(x=>x.value);$("day-title").textContent=prettyDate(ds);out.innerHTML="";
const n=state.notes[ds]||{};if(n.important)out.append(el("div","flag","★ "+n.important));if(n.notes)out.append(el("div","flag plain",n.notes));
if(on.includes("event")){out.append(el("h4","","Events"),...eventsFor(ds).map(eventRow),btn("+ Add event",()=>openEvent()))}
if(on.includes("task")){out.append(el("h4","","To-dos"),...tasksFor(ds).map(t=>taskRow(t)),btn("+ Add to-do",()=>openTask(null,ds)),btn("Open this day’s list",()=>{$("day-dialog").close();$("task-date").value=ds;renderAll();switchTab("today")}))}
if(on.includes("tracker")){out.append(el("h4","","Trackers"));if(!state.trackers.length)out.append(el("p","muted","No trackers yet."));state.trackers.forEach(t=>{const es=state.entries.filter(e=>e.trackerId===t.id&&e.date===ds);out.append(...es.map(e=>entryRow(t,e,t.name)));
if(!es.length){if(t.tick)out.append(blankTick(t,ds));else out.append(btn(`+ ${t.name} entry`,()=>openEntry(t,null,ds)))}})}}
function renderGrid(){trackWeek||=monday(new Date());const days=[...Array(7)].map((_,i)=>{const d=new Date(trackWeek);d.setDate(d.getDate()+i);return d});$("trk-label").textContent=`${shortDate(days[0])} – ${shortDate(days[6])}`;const g=$("trk-grid");g.innerHTML="";
if(!state.trackers.length){g.append(el("p","muted","Add a tracker to see your week here."));return}
g.append(el("span"),...days.map(d=>{const h=el("span","trk-head",shortDate(d,{weekday:"narrow"}));h.append(el("small","",d.getDate()));return h}));
state.trackers.forEach(t=>{g.append(el("span","trk-name",t.name));days.forEach(d=>{const ds=localDate(d),es=state.entries.filter(e=>e.trackerId===t.id&&e.date===ds),e=es[0];
const word=e?Object.entries(e.values||{}).filter(([k,v])=>k!=="Completed"&&v!=="").map(x=>x[1])[0]||e.notes:"";
const text=es.length>1?es.length+"×":!e?"":word||(isDone(e)?"✓":t.tick||t.kind==="checklist"?"":"•");
const c=btn(text,()=>{if(es.length>1)return openDay(ds);if(t.tick&&!e){const n={id:uid(),trackerId:t.id,date:ds,values:{},notes:""};setDone(t,n,true);state.entries.push(n);return persist("entries")}
if(t.tick&&!word&&isDone(e)){state.entries=state.entries.filter(x=>x!==e);return persist("entries")}openEntry(t,e,ds)},"trk-cell");c.setAttribute("aria-label",`${t.name}, ${prettyDate(ds)}: ${text||"empty"}`);g.append(c)})})}
const shiftTrack=n=>{trackWeek.setDate(trackWeek.getDate()+n);renderGrid()};$("trk-prev").onclick=()=>shiftTrack(-7);$("trk-next").onclick=()=>shiftTrack(7);
function renderTrackers(){renderGrid();const wrap=$("tracker-list");wrap.innerHTML="";$("tracker-detail").classList.add("hidden");if(!state.trackers.length){wrap.append(el("div","card muted","You haven’t created any trackers yet."));return}
state.trackers.forEach(t=>{const b=btn("",()=>openTracker(t.id),"tracker-card");b.append(el("strong","",t.name),el("span","",`${t.kind} · ${state.entries.filter(e=>e.trackerId===t.id).length} entries`));wrap.append(b)});if(activeTracker)openTracker(activeTracker)}
function openTracker(id){activeTracker=id;const t=state.trackers.find(x=>x.id===id),box=$("tracker-detail");if(!t)return;box.classList.remove("hidden");box.innerHTML="";const head=el("div","card-title-row");head.append(el("h3","",t.name),btn("Settings",()=>openTrackerForm(t)),btn("+ Add entry",()=>openEntry(t),"primary-button"));box.append(head);
const es=state.entries.filter(e=>e.trackerId===id).sort((a,b)=>b.date.localeCompare(a.date));if(!es.length)box.append(el("p","muted","No entries yet."));box.append(...es.map(e=>entryRow(t,e,prettyDate(e.date))))}
function openTrackerForm(t){$("tracker-form").reset();$("tracker-form").dataset.id=t?.id||"";$("tracker-dialog-title").textContent=t?"Tracker settings":"Create a tracker";if(t){$("tracker-name").value=t.name;$("tracker-kind").value=t.kind;$("tracker-fields").value=(t.fields||[]).join(", ");$("tracker-show-overall").checked=t.showOverall;$("tracker-tick").checked=!!t.tick}$("tracker-dialog").showModal()}
function pickDate(ds){$("entry-date").value=ds;pickMonth=parseDate(ds);pickMonth.setDate(1);drawPicker()}
function drawPicker(){const ds=$("entry-date").value;$("entry-date-text").textContent=prettyDate(ds);$("pick-label").textContent=shortDate(pickMonth,{month:"long",year:"numeric"});monthGrid($("pick-days"),pickMonth,ds,pickDate)}
function openEntry(t,e,date){$("entry-tracker-id").value=t.id;$("entry-id").value=e?.id||"";$("entry-dialog-title").textContent=(e?"Edit ":"Add ")+t.name+" entry";$("entry-notes").value=e?.notes||"";pickDate(e?.date||date||localDate());
$("entry-done-row").classList.toggle("hidden",!t.tick);$("entry-done").checked=!!e&&isDone(e);$("entry-fields").innerHTML="";
const names=t.kind==="checklist"?(t.tick?[]:["Completed"]):t.kind==="rating"?["Rating (1–10)"]:t.kind==="custom"?t.fields:["Description"];
names.forEach(name=>{const label=el("label","",name),i=el("input");i.dataset.field=name;i.type=name==="Completed"?"checkbox":t.kind==="rating"?"number":"text";if(i.type==="number"){i.min=1;i.max=10}if(i.type==="checkbox")i.checked=!!e?.values?.[name];else i.value=e?.values?.[name]||"";label.append(i);$("entry-fields").append(label)});$("entry-dialog").showModal()}
function addTask(title,time,date){state.tasks.push({id:uid(),title,time:time||"",date,done:false,order:tasksFor(date).length});persist("tasks")}
$("day-add").onclick=()=>openTask(null,currentDate);$("week-add").onclick=()=>openTask(null,weekKey());$("month-add").onclick=()=>openTask(null,monthKey());
$("task-date").addEventListener("change",()=>{currentDate=$("task-date").value||localDate();renderAll()});
$("save-template").onclick=async()=>{const name=prompt("Name this task template", "My routine");if(!name?.trim())return;state.templates.push({id:uid(),name:name.trim(),tasks:tasksFor(currentDate).map(t=>({title:t.title,time:t.time}))});await persist("templates");toast("Template saved")};
function renderTemplates(){$("template-hint").textContent="Adds the to-dos to "+prettyDate(currentDate)+". What’s already there stays.";
fill($("template-list"),state.templates.map(tp=>{const r=el("div","line"),text=el("div","task-main");text.append(el("strong","",tp.name),el("div","muted",tp.tasks.map(t=>t.title).join(", ")||"Empty"));
r.append(text,btn("Add",()=>{tp.tasks.forEach(t=>state.tasks.push({id:uid(),title:t.title,time:t.time||"",date:currentDate,done:false,order:tasksFor(currentDate).length}));$("template-dialog").close();persist("tasks")}),btn("Delete",async()=>{if(!confirm("Delete this template?"))return;state.templates=state.templates.filter(x=>x.id!==tp.id);await save("templates");renderTemplates()}));return r}),"No templates yet. Make a list, then tap “Save this list as a template”.")}
$("use-template").onclick=()=>{renderTemplates();$("template-dialog").showModal()};
$("copy-day").onclick=()=>{$("copy-source-date").value=localDate();$("copy-dialog").showModal()};
$("copy-confirm").onclick=async e=>{e.preventDefault();const source=$("copy-source-date").value;if(!source)return;tasksFor(source).forEach(t=>addTask(t.title,t.time,currentDate));$("copy-dialog").close();toast("Tasks copied")};
$("add-event-open").onclick=()=>openEvent();function openEvent(ev){$("event-id").value=ev?.id||"";$("event-title").value=ev?.title||"";$("event-date").value=ev?.date||selectedDate||localDate();setTime("event-time",ev?.time);setTime("event-end",ev?.end);$("event-notes").value=ev?.notes||"";$("event-show-overall").checked=ev?.showOverall!==false;$("event-dialog-title").textContent=ev?"Edit event":"Add event";$("event-dialog").showModal()}
function editEvent(id){openEvent(state.events.find(e=>e.id===id))}
$("event-save").onclick=async e=>{e.preventDefault();const id=$("event-id").value;const time=getTime("event-time"),end=getTime("event-end");if(time===null||end===null)return;const obj={id:id||uid(),title:$("event-title").value.trim(),date:$("event-date").value,time,end,notes:$("event-notes").value,showOverall:$("event-show-overall").checked};if(!obj.title||!obj.date)return;const i=state.events.findIndex(x=>x.id===id);if(i>=0)state.events[i]=obj;else state.events.push(obj);await save("events");$("event-dialog").close();renderAll();toast("Event saved")};
$("new-tracker").onclick=()=>openTrackerForm();
$("tracker-create").onclick=async e=>{e.preventDefault();const name=$("tracker-name").value.trim();if(!name)return;const id=$("tracker-form").dataset.id;const obj={id:id||uid(),name,kind:$("tracker-kind").value,fields:$("tracker-fields").value.split(",").map(x=>x.trim()).filter(Boolean),showOverall:$("tracker-show-overall").checked,tick:$("tracker-tick").checked};const i=state.trackers.findIndex(x=>x.id===id);if(i>=0)state.trackers[i]=obj;else state.trackers.push(obj);$("tracker-dialog").close();await persist("trackers")};
$("entry-save").onclick=async e=>{e.preventDefault();if(!$("entry-form").reportValidity())return;const t=state.trackers.find(x=>x.id===$("entry-tracker-id").value);if(!t)return;const old=state.entries.find(x=>x.id===$("entry-id").value);const values={...old?.values};$("entry-fields").querySelectorAll("[data-field]").forEach(i=>values[i.dataset.field]=i.type==="checkbox"?i.checked:i.value);const obj={...old,id:old?.id||uid(),trackerId:t.id,date:$("entry-date").value,values,notes:$("entry-notes").value};if(t.tick)setDone(t,obj,$("entry-done").checked);if(old)state.entries[state.entries.indexOf(old)]=obj;else state.entries.push(obj);$("entry-dialog").close();await persist("entries")};
$("entry-today").onclick=()=>pickDate(localDate());
$("pick-prev").onclick=()=>{pickMonth.setMonth(pickMonth.getMonth()-1);drawPicker()};$("pick-next").onclick=()=>{pickMonth.setMonth(pickMonth.getMonth()+1);drawPicker()};
const shiftWeek=n=>{weekStart.setDate(weekStart.getDate()+n);renderWeek()};$("prev-week").onclick=()=>shiftWeek(-7);$("next-week").onclick=()=>shiftWeek(7);

$("prev-month").onclick=()=>{calendarMonth.setMonth(calendarMonth.getMonth()-1,1);renderCalendar()};$("next-month").onclick=()=>{calendarMonth.setMonth(calendarMonth.getMonth()+1,1);renderCalendar()};document.querySelectorAll(".calendar-filter").forEach(x=>x.addEventListener("change",renderDay));
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.tab)));document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.go)));
$("settings-open").onclick=()=>$("settings-dialog").showModal();$("settings-save").onclick=async e=>{e.preventDefault();$("settings-dialog").close();await save("settings");toast("Appearance saved")};
const look=async(k,v)=>{state.settings[k]=v;applyTheme();await save("settings")};
$("warm").oninput=e=>{const v=+e.target.value;state.settings.warmOn=v>0;if(v)state.settings.warm=v;applyTheme();save("settings")};
$("warm-toggle").onclick=()=>look("warmOn",$("warm-toggle").getAttribute("aria-pressed")!=="true");
$("theme-select").onchange=e=>{delete state.settings.bg;delete state.settings.card;delete state.settings.accent;look("theme",e.target.value)};
for(const [id,k] of [["bg-colour","bg"],["card-colour","card"],["accent-colour","accent"],["pattern","pattern"],["bg-fade","fade"], ["hint-colour","hint"],["important-colour","important"],["outline-colour","outline"],["event-colour","event"],["task-colour","task"],["tracker-colour","tracker"]])$(id).oninput=e=>look(k,e.target.value);
async function shrink(file,max,type){const img=await createImageBitmap(file),r=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=img.width*r;c.height=img.height*r;c.getContext("2d").drawImage(img,0,0,c.width,c.height);return c.toDataURL(type,.85)}
for(const [id,k,max,type] of [["bg-photo","photo",1600,"image/jpeg"],["logo-file","logo",512,"image/png"]])$(id).onchange=async e=>{const f=e.target.files[0];if(f)try{await look(k,await shrink(f,max,type))}catch{toast("Couldn’t read that picture")}e.target.value=""};
$("reset-look").onclick=async()=>{for(const k of ["photo","logo","bg","card","accent","pattern","fade","warm","warmOn","hint","important","outline","event","task","tracker"])delete state.settings[k];applyTheme();await save("settings")};
$("export-data").onclick=()=>{const blob=new Blob([JSON.stringify({format:"my-planner-backup",version:1,exportedAt:new Date().toISOString(),data:state},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`my-planner-backup-${localDate()}.json`;a.click();URL.revokeObjectURL(url);$("backup-status").textContent="Backup exported. Save it somewhere safe, such as your Mac or Files."};
$("import-file").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(data.format!=="my-planner-backup"||!data.data)throw Error("This doesn't look like a My Planner backup.");if(!confirm("Import this backup? It will replace the planner data currently stored on this device."))return;state={...state,notes:{},...data.data};for(const k of ["tasks","events","trackers","entries","templates","notes","settings"])await save(k);await migrateWeeks();applyTheme();renderAll();$("backup-status").textContent="Backup restored successfully."}catch(err){$("backup-status").textContent=err.message}e.target.value=""};
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
load().catch(err=>{console.error(err);alert("Could not open local planner storage. Try opening the app in Safari or reinstalling the app files.")});
