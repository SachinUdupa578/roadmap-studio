import curriculum from './data/curriculum.json' with { type: 'json' };

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const STORAGE_KEY = 'roadmap-studio-v1';
const FIREBASE_VERSION = '13.4.0';
const localStore = (() => {
  try { const store=window.localStorage; store.getItem(STORAGE_KEY); return store; }
  catch {
    // Restricted/private browser contexts still get an in-memory session.
    const memory=new Map();
    return {getItem:key=>memory.has(key)?memory.get(key):null,setItem:(key,value)=>memory.set(key,String(value)),removeItem:key=>memory.delete(key),clear:()=>memory.clear()};
  }
})();
const VIEW_TITLES = {overview:'Overview',roadmap:'My roadmap',daily:'Daily completion',goals:'Goals & progress',resources:'Resource library',settings:'Settings & sync'};
const EVENT_CATALOG = [
  {id:'hackon',label:'Amazon HackOn',focus:'Customer-focused products, reliable engineering and measurable value.',tag:'Hackathon'},
  {id:'awsAiml',label:'AWS AI/ML Hackathon',focus:'Applied machine learning, cloud deployment, evaluation and responsible AI.',tag:'AI/ML Hackathon'},
  {id:'walmart',label:'Walmart Sparkathon',focus:'Retail, supply chain, customer experience, data and scalable solutions.',tag:'Hackathon'},
  {id:'flipkart',label:'Flipkart GRiD',focus:'Engineering depth, algorithms, e-commerce systems and product execution.',tag:'Technical challenge'},
  {id:'googleSolution',label:'Google Solution Challenge',focus:'A real community problem, measurable impact and a working technical solution.',tag:'Innovation challenge'},
  {id:'sih',label:'Smart India Hackathon (SIH)',focus:'Problem statement analysis, domain research, feasibility and prototype delivery.',tag:'National hackathon'},
  {id:'pesHashcode',label:'PES Hashcode',focus:'Timed coding, optimisation, teamwork and implementation quality.',tag:'Coding challenge'},
  {id:'imagineCup',label:'Microsoft Imagine Cup',focus:'A validated problem, impactful product, technical prototype and compelling pitch.',tag:'Optional · 2029'},
  {id:'rvceACM',label:'ACM RVCE Hackathon',focus:'Campus hackathon preparation: problem framing, rapid prototyping, team execution and demo quality.',tag:'Optional · Campus event'},
  {id:'rvceCoding',label:'Coding Club · 8th Mile',focus:'Campus coding challenge preparation: algorithms, implementation speed, debugging and timed teamwork.',tag:'Optional · Campus event'},
  {id:'rvceFrequency',label:'Frequency Club · 8th Mile',focus:'Campus hackathon preparation: practical problem-solving, integrated prototypes and confident presentation.',tag:'Optional · Campus event'}
];
const GOAL_LABELS = {
  python:'Python + DSA foundations', codeforces:'Codeforces rating 2000', backend:'Backend development', aiml:'AI/ML development & integration', frontend:'Frontend fundamentals', gsoc:'Google Summer of Code', hackathons:'Hackathon preparation'
};
const CONTEST_LANGUAGES = {
  Python: {
    badge: 'Python',
    references: [
      {title:'Python input and output reference',url:'https://docs.python.org/3/library/sys.html'},
      {title:'Python collections reference',url:'https://docs.python.org/3/library/collections.html'}
    ],
    starter: [
      {id:'cp-python-io',title:'Python contest setup: fast input and output',description:'Set up a clean contest template. Practise split()/map(), sys.stdin.buffer, output buffering and multiple test cases. Solve one easy problem using only this template.',minutes:40,area:'Codeforces',goalIds:['codeforces'],links:[{title:'Python sys — standard input and output',url:'https://docs.python.org/3/library/sys.html'},{title:'Input and Output in Python — GeeksforGeeks',url:'https://www.geeksforgeeks.org/python/input-and-output-in-python/'}]},
      {id:'cp-python-tools',title:'Python contest toolkit: collections, heapq and bisect',description:'Practise Counter, defaultdict, deque, set/dict operations, heapq and bisect. Build tiny examples, then apply one structure to a problem.',minutes:50,area:'Codeforces',goalIds:['codeforces'],links:[{title:'Python collections',url:'https://docs.python.org/3/library/collections.html'},{title:'Heap queue algorithm',url:'https://docs.python.org/3/library/heapq.html'},{title:'Bisect — array bisection',url:'https://docs.python.org/3/library/bisect.html'}]}
    ]
  }
};

const AREA_SETS = {
  backend:new Set(['Backend','Engineering workflow','Backend capstone']),
  aiml:new Set(['AI/ML','AI/ML engineering','AI/ML integration','AI/ML capstone']),
  integration:new Set(['Backend + AI/ML','Integrated capstone']),
  frontend:new Set(['Frontend secondary']),
  hackathons:new Set(['Hackathon readiness']),
  gsoc:new Set(['GSoC readiness','GSoC + hackathon readiness'])
};

function localISO(date=new Date()) {
  const d = new Date(date.getTime() - date.getTimezoneOffset()*60000);
  return d.toISOString().slice(0,10);
}
function isoToDate(iso) { const [y,m,d]=iso.split('-').map(Number); return new Date(Date.UTC(y,m-1,d)); }
function addDays(iso,n) { const d=isoToDate(iso);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10); }
function dateDiff(a,b) { return Math.round((isoToDate(b)-isoToDate(a))/86400000); }
function humanDate(iso, options={day:'numeric',month:'short',year:'numeric'}) { const [y,m,d]=iso.split('-').map(Number); return new Date(y,m-1,d,12).toLocaleDateString(undefined,options); }
function prettyHours(minutes) { const h=Math.floor(minutes/60),m=minutes%60; return m?`${h}h ${m}m`:`${h}h`; }
function escapeHtml(value) { return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function uid(prefix='x') { return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`; }
function toast(message) { const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2800); }
function safeJson(text) { try{return JSON.parse(text)}catch{return null} }
function stableJson(value) {
  if(Array.isArray(value))return `[${value.map(stableJson).join(',')}]`;
  if(value&&typeof value==='object')return `{${Object.keys(value).sort().map(key=>`${JSON.stringify(key)}:${stableJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}
function normalizeSavedState(saved) {
  if (!saved || saved.version !== 1) return defaultState();
  const restored = {...defaultState(), ...saved};
  if (restored.config) {
    const previousLanguage = restored.config.language || 'Python';
    // Earlier builds exposed other contest-language options. Preserve an optional
    // Python foundation only when the user explicitly opted into it there.
    if (previousLanguage !== 'Python' && restored.config.includePython
      && (!restored.config.includePythonExplicit || restored.config.pythonOptInLanguage !== previousLanguage)) {
      restored.config.includePython = false;
    }
    restored.config.includePython = !!restored.config.includePython;
    restored.config.language = 'Python';
    delete restored.config.languageSelectionFixed;
    delete restored.config.pythonOptInLanguage;
  }
  return restored;
}
function loadState() {
  const saved=safeJson(localStore.getItem(STORAGE_KEY)||'');
  return normalizeSavedState(saved);
}
function defaultState() {
  return {version:1,config:null,progress:{},extras:{},notes:{},assignments:{},theme:'dark',settings:{browserNotifications:false,notificationTime:'08:00',lastLocalReminderDate:'',vapidKey:'',emailReminders:false,pushFidId:''},firebaseConfig:null};
}
let state=loadState();
let plan=[];
let visibleDays=30;
let currentView='overview';
let selectedLogDate=localISO();
let firebaseRuntime=null;
let cloudUnsubscribe=null;
let cloudSaveTimer=null;
let applyingCloud=false;
let swRegistration=null;
let firebaseMessaging=null;
let messagingUnsubscribers=[];

function saveState({cloud=true}={}) {
  localStore.setItem(STORAGE_KEY,JSON.stringify(state));
  if(cloud && firebaseRuntime?.user) scheduleCloudSave();
}
function isEventSelected() { return !!state.config?.targetIds?.some(id=>EVENT_CATALOG.some(e=>e.id===id)); }
function hasGoal(id) { return !!state.config?.targetIds?.includes(id); }
function currentPlanDayNumber(date=localISO()) {
  if(!state.config?.startDate) return 0;
  const n=dateDiff(state.config.startDate,date)+1;
  return n>=1 && n<=plan.length ? n : 0;
}
function taskWithMeta(unit,phase,extra={}) { return {...unit,phase,...extra}; }
function getEventTasks(event) {
  const name=event.label;
  const focus=event.focus;
  return [
    {id:`event-${event.id}-brief`,title:`${name}: format and evaluation brief`,description:`Research the current cycle's eligibility, stages, submission format, judging criteria and official timeline. Focus: ${focus} Create a one-page brief and record source links and date-sensitive details.`,minutes:45,area:'Competition-specific preparation',phase:2,goalIds:[event.id],links:[]},
    {id:`event-${event.id}-problem`,title:`${name}: problem selection and solution framing`,description:`Choose a realistic problem aligned with ${name}. Define the user, pain point, measurable outcome, constraints, differentiation and a small validation plan. Deliverable: a one-page problem statement and success metric.`,minutes:60,area:'Competition-specific preparation',phase:2,goalIds:[event.id],links:[]},
    {id:`event-${event.id}-prototype`,title:`${name}: focused prototype and pitch rehearsal`,description:`Build or adapt a small demo slice for ${name}. Prepare a concise architecture diagram, test evidence, a two-minute demo script and a short pitch. Run a timed rehearsal and list the top three weaknesses.`,minutes:90,area:'Competition-specific preparation',phase:2,goalIds:[event.id],links:[]}
  ];
}
function pythonFoundationDefault(experienceLevel) {
  return experienceLevel !== 'comfortable';
}

function withContestLanguage(unit) {
  // Codeforces and algorithm-practice tasks in this project are Python-only.
  return unit.area === 'Codeforces' ? {...unit, solutionLanguage: 'Python'} : unit;
}

function selectedPhase1() {
  const includePython = !!state.config.includePython;
  const includeCF = hasGoal('codeforces');
  const units = curriculum.phase1.all.filter(unit => {
    if (unit.area === 'Python') return includePython;
    if (unit.area === 'Codeforces') return includeCF;
    return false;
  }).map(unit => taskWithMeta(unit, 1));
  if (!includeCF) return units;

  // The full Python + DSA foundation is optional. If Codeforces is selected,
  // its focused Python contest setup is always included.
  const pythonContestStarter = CONTEST_LANGUAGES.Python.starter
    .map(unit => ({...taskWithMeta(unit, 1), solutionLanguage: 'Python'}));
  const pythonUnits = units.filter(unit => unit.area === 'Python');
  const contestUnits = units.filter(unit => unit.area === 'Codeforces').map(withContestLanguage);
  return [...pythonUnits, ...pythonContestStarter, ...contestUnits];
}

function selectedPhase2() {
  const cfg=state.config;
  const events=isEventSelected();
  const selectedAreas=new Set();
  if(cfg.skills.backend) for(const a of AREA_SETS.backend) selectedAreas.add(a);
  if(cfg.skills.aiml) for(const a of AREA_SETS.aiml) selectedAreas.add(a);
  if(cfg.skills.backend && cfg.skills.aiml) for(const a of AREA_SETS.integration) selectedAreas.add(a);
  if(cfg.skills.frontend) for(const a of AREA_SETS.frontend) selectedAreas.add(a);
  if(events) for(const a of AREA_SETS.hackathons) selectedAreas.add(a);
  if(hasGoal('gsoc')) for(const a of AREA_SETS.gsoc) selectedAreas.add(a);
  const list=curriculum.phase2.all.filter(u=>{
    if(u.area==='Codeforces') return hasGoal('codeforces');
    return selectedAreas.has(u.area);
  }).map(u=>withContestLanguage(taskWithMeta(u,2)));
  for(const event of EVENT_CATALOG.filter(e=>hasGoal(e.id))) list.push(...getEventTasks(event));
  return list;
}
function selectedPhase3() {
  return curriculum.phase3.all.filter(u=>{
    if(u.area==='Codeforces') return hasGoal('codeforces');
    if(u.area==='Timed hackathon execution') return isEventSelected();
    return false;
  }).map(u=>withContestLanguage(taskWithMeta(u,3)));
}
function splitAndPack(groups,hoursPerDay) {
  const budget=Math.max(60,Math.round(hoursPerDay*60));
  const result=[];let current=null;
  const push=()=>{if(current?.items.length){current.minutes=current.items.reduce((s,x)=>s+x.minutes,0);current.summary=[...new Set(current.items.map(x=>x.sourceTopic||x.area||x.title.split(':')[0]))].slice(0,3).join(' · ');result.push(current);}current=null;};
  for(const group of groups){
    for(const original of group.tasks){
      let remaining=Math.max(1,Number(original.minutes)||30);let part=0;let first=true;
      while(remaining>0){
        if(!current || current.phase!==group.phase || current.minutes>=budget) {push();current={phase:group.phase,items:[],minutes:0};}
        const available=budget-current.minutes;
        const amount=Math.min(remaining,available);
        part++;
        const isSplit=amount<Number(original.minutes)||part>1;
        const item={...original,minutes:amount,sourceId:original.id,id:isSplit?`${original.id}__part${part}`:original.id,partLabel:isSplit?`Part ${part}`:''};
        if(isSplit){item.title=`${original.title} — part ${part}`;if(remaining>amount)item.description=`This is one part of a longer study block. Continue with the next part on the following day. ${original.description||''}`;}
        current.items.push(item);current.minutes+=amount;remaining-=amount;first=false;
        if(current.minutes>=budget)push();
      }
    }
  }
  push();
  return result.map((d,i)=>({dayNumber:i+1,phase:d.phase,date:addDays(state.config.startDate,i),minutes:d.minutes,summary:d.summary,items:d.items}));
}
function buildPlan() {
  const previousPlan=plan;
  if(!state.config) {plan=[];return plan;}
  const groups=[];
  const p1=selectedPhase1();if(p1.length)groups.push({phase:1,tasks:p1});
  const p2=selectedPhase2();if(p2.length)groups.push({phase:2,tasks:p2});
  const p3=selectedPhase3();if(p3.length)groups.push({phase:3,tasks:p3});
  const nextPlan=splitAndPack(groups,state.config.hoursPerDay||3);
  // Preserve completed study time when the user changes daily hours and a long task is split/re-packed.
  if(previousPlan.length && Object.keys(state.progress).length){
    const oldBySource=new Map(),newBySource=new Map();
    for(const day of previousPlan)for(const item of day.items){const key=item.sourceId||item.id;if(!oldBySource.has(key))oldBySource.set(key,[]);oldBySource.get(key).push(item);}
    for(const day of nextPlan)for(const item of day.items){const key=item.sourceId||item.id;if(!newBySource.has(key))newBySource.set(key,[]);newBySource.get(key).push(item);}
    for(const [sourceId,newItems] of newBySource){
      const oldItems=oldBySource.get(sourceId)||[];
      if(!oldItems.length)continue;
      const doneItems=oldItems.filter(item=>progressFor(item.id).done);
      const completedMinutes=doneItems.reduce((sum,item)=>sum+item.minutes,0);
      const completionDate=doneItems.map(item=>progressFor(item.id).completedOn).filter(Boolean).sort().at(-1)||localISO();
      let cursor=0;
      for(const item of newItems){
        const completed=cursor+item.minutes<=completedMinutes;
        if(completed)state.progress[item.id]={done:true,completedOn:completionDate};
        else delete state.progress[item.id];
        cursor+=item.minutes;
      }
    }
  }
  plan=nextPlan;
  const validTaskIds = new Set(plan.flatMap(day => day.items.map(item => item.id)));
  for (const [taskId, destination] of Object.entries(state.assignments || {})) {
    if (!validTaskIds.has(taskId) || !Number.isInteger(Number(destination)) || Number(destination) < 1 || Number(destination) > plan.length) delete state.assignments[taskId];
  }
  return plan;
}
function getAssignedDayNumber(item, baseDay) {
  const assigned = Number(state.assignments[item.id]);
  return Number.isInteger(assigned) && assigned > 0 ? assigned : baseDay.dayNumber;
}

function getDayItems(day) {
  const native = day.items
    .filter(item => getAssignedDayNumber(item, day) === day.dayNumber)
    .map(item => ({...item, originalDay: day.dayNumber}));
  const moved = [];
  for (const source of plan) {
    if (source.dayNumber === day.dayNumber) continue;
    for (const item of source.items) {
      if (Number(state.assignments[item.id]) === day.dayNumber) {
        moved.push({...item, originalDay: source.dayNumber});
      }
    }
  }
  const seen = new Set();
  return [...native, ...moved].filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}


function progressFor(id) { return state.progress[id]||{done:false,completedOn:''}; }
function completionForDay(day) { const items=getDayItems(day);const done=items.filter(x=>progressFor(x.id).done).length;return {planned:items.length,done,pending:items.length-done,minutes:items.reduce((s,x)=>s+x.minutes,0)}; }
function dayForDate(date) { const n=state.config?.startDate?dateDiff(state.config.startDate,date)+1:0;return n>=1&&n<=plan.length?plan[n-1]:null; }
function phaseName(phase) { return phase===1?'Learn · Foundations':phase===2?'Build · Focused preparation':'Compete · Timed solving'; }
function allScheduledItems() { return plan.flatMap(day=>getDayItems(day).map(item=>({...item,scheduledDay:day.dayNumber,scheduledDate:day.date}))); }
function countCompleted() { return allScheduledItems().filter(item=>progressFor(item.id).done).length; }
function logForDate(date) {
  const scheduledDay=dayForDate(date);
  const scheduledItems=scheduledDay?getDayItems(scheduledDay):[];
  const doneOnDate=allScheduledItems().filter(x=>progressFor(x.id).done && progressFor(x.id).completedOn===date);
  const extras=state.extras[date]||[];
  const extraDone=extras.filter(x=>x.done);
  const doneFromScheduled=scheduledItems.filter(x=>progressFor(x.id).done).length;
  return {scheduledDay,scheduledItems,scheduledDone:doneFromScheduled,pending:scheduledItems.length-doneFromScheduled,doneOnDate:doneOnDate.length,extras,extraDone,plannedMinutes:scheduledItems.reduce((s,x)=>s+x.minutes,0),actualMinutes:doneOnDate.reduce((s,x)=>s+x.minutes,0)+extraDone.reduce((s,x)=>s+(x.minutes||0),0)};
}
function goalTasks(goalId) {
  const items=allScheduledItems();
  if(goalId==='python') return items.filter(x=>x.area==='Python');
  if(goalId==='codeforces') return items.filter(x=>x.area==='Codeforces');
  if(goalId==='backend') return items.filter(x=>AREA_SETS.backend.has(x.area)||(state.config.skills.aiml&&AREA_SETS.integration.has(x.area)));
  if(goalId==='aiml') return items.filter(x=>AREA_SETS.aiml.has(x.area)||(state.config.skills.backend&&AREA_SETS.integration.has(x.area)));
  if(goalId==='frontend') return items.filter(x=>AREA_SETS.frontend.has(x.area));
  if(goalId==='gsoc') return items.filter(x=>AREA_SETS.gsoc.has(x.area));
  if(goalId==='hackathons') return items.filter(x=>AREA_SETS.hackathons.has(x.area)||x.area==='Timed hackathon execution');
  if(EVENT_CATALOG.some(e=>e.id===goalId)) return items.filter(x=>x.goalIds?.includes(goalId));
  return [];
}
function goalIsSelected(id) { return id==='python'?state.config.includePython:id==='codeforces'?hasGoal('codeforces'):id==='backend'?state.config.skills.backend:id==='aiml'?state.config.skills.aiml:id==='frontend'?state.config.skills.frontend:id==='gsoc'?hasGoal('gsoc'):id==='hackathons'?isEventSelected():hasGoal(id); }
function selectedGoalDefinitions() {
  const defs=[];
  for(const id of ['python','codeforces','backend','aiml','frontend','gsoc','hackathons']) if(goalIsSelected(id)) defs.push({id,name:id==='hackathons'?'Shared hackathon preparation':GOAL_LABELS[id],description:id==='hackathons'?'Common planning, prototyping and timed execution used across your selected events.':goalDescription(id)});
  for(const event of EVENT_CATALOG.filter(e=>hasGoal(e.id))) defs.push({id:event.id,name:event.label,description:event.focus});
  return defs;
}
function goalDescription(id) {
  return ({python:'Python language, data structures, algorithms and a practical capstone.',codeforces:'Progressive implementation, algorithms, contest practice and upsolving.',backend:'HTTP, APIs, databases, authentication, testing, deployment and system design.',aiml:'Data work, classical ML, deep learning, evaluation and model serving.',frontend:'Enough UI engineering to present and integrate complete products.',gsoc:'Open-source onboarding, contribution workflow, communication and proposal preparation.'})[id]||'';
}
function renderOverview() {
  if (state.config) {
    const dayNum = currentPlanDayNumber(localISO());
    const nextDay = dayNum ? plan[dayNum - 1] : plan.find(day => day.date >= localISO()) || null;
    const selectedTracks = selectedGoalDefinitions().length;
    const language = hasGoal('codeforces') ? ' · Python for Codeforces' : '';
    $('#welcomeTitle').textContent = 'Study desk.';
    $('#welcomeSub').textContent = `${plan.length}-day plan · ${state.config.hoursPerDay} hours per day · ${selectedTracks} selected tracks${language}`;
    const todayItems = nextDay ? getDayItems(nextDay) : [];
    const todaySummary = [...new Set(todayItems.map(item => item.sourceTopic || item.area || item.title.split(':')[0]))].slice(0, 2).join(' · ');
    $('#nextDayTitle').textContent = nextDay
      ? `Day ${nextDay.dayNumber} · ${todaySummary || 'Study session'}`
      : 'Your roadmap is complete';
    $('#nextDayText').textContent = nextDay
      ? `${humanDate(nextDay.date)} · ${todayItems.length} tasks · ${prettyHours(todayItems.reduce((sum, item) => sum + item.minutes, 0))}`
      : 'Review your progress or create another roadmap.';
    $('#openNextDay').disabled = !nextDay;
    $('#openNextDay').innerHTML = nextDay
      ? `Open Day ${nextDay.dayNumber} <span>→</span>`
      : 'View progress <span>→</span>';
    $('#createRoadmapButton').textContent = 'Edit roadmap';
  } else {
    $('#welcomeTitle').textContent = 'Study desk.';
    $('#welcomeSub').textContent = 'Resources, daily progress and preparation goals in one place.';
    $('#nextDayTitle').textContent = 'Your next session will appear here';
    $('#nextDayText').textContent = 'Choose your goals and study pace to generate a day-by-day plan.';
    $('#openNextDay').disabled = true;
    $('#openNextDay').innerHTML = `Open today's tasks <span>→</span>`;
    $('#createRoadmapButton').textContent = '＋ Create roadmap';
  }
}

function renderRoadmap() {
  if (!state.config) {
    $('#roadmapList').innerHTML = '<div class="empty-state">Create a roadmap to generate your daily tasks.</div>';
    $('#roadmapSummary').innerHTML = '';
    $('#loadMoreDays').hidden = true;
    return;
  }
  const query = $('#roadmapSearch').value.trim().toLowerCase();
  const phase = $('#phaseFilter').value;
  const filtered = plan.filter(day => (phase === 'all' || String(day.phase) === phase)
    && (!query || day.summary.toLowerCase().includes(query) || getDayItems(day).some(item => `${item.title} ${item.description} ${item.area}`.toLowerCase().includes(query))));
  const shown = filtered.slice(0, visibleDays);
  $('#roadmapSummary').innerHTML = `<span class="summary-chip">${plan.length} days</span><span class="summary-chip">${(plan.reduce((sum, day) => sum + day.minutes, 0) / 60).toFixed(1)} study hours</span><span class="summary-chip">${humanDate(plan[0].date)} – ${humanDate(plan.at(-1).date)}</span>`;
  $('#roadmapList').innerHTML = shown.length ? shown.map(day => {
    const items = getDayItems(day);
    const summary = completionForDay(day);
    const dynamicSummary = [...new Set(items.map(item => item.sourceTopic || item.area || item.title.split(':')[0]))].slice(0, 3).join(' · ') || 'Flexible day';
    const today = day.date === localISO();
    return `<details class="day-card" id="plan-day-${day.dayNumber}" ${day.dayNumber === currentPlanDayNumber() ? 'open' : ''}>
      <summary><div class="day-number"><small>DAY</small>${String(day.dayNumber).padStart(2, '0')}</div>
        <div class="day-title"><strong>${escapeHtml(dynamicSummary)}${today ? ' · TODAY' : ''}</strong><small>${humanDate(day.date)} · ${phaseName(day.phase)} · ${prettyHours(summary.minutes)}</small></div>
        <div class="day-summary-meta">${summary.done}/${summary.planned} done</div><span class="day-chevron">⌄</span>
      </summary><div class="day-body"><div class="day-tags"><span class="day-tag">${summary.planned} tasks</span><span class="day-tag">${prettyHours(summary.minutes)} planned</span><span class="day-tag">${summary.pending} pending</span></div>
        <div class="task-list">${items.map(item => renderTask(item, day)).join('')}</div></div></details>`;
  }).join('') : '<div class="empty-state">No days match this search or filter.</div>';
  $('#loadMoreDays').hidden = filtered.length <= visibleDays;
  $('#loadMoreDays').textContent = `Show next ${Math.min(30, filtered.length - visibleDays)} days`;
}

function renderTask(item, day) {
  const record = progressFor(item.id);
  const done = !!record.done;
  const links = (item.links || []).filter(link => link.url);
  const resourceButtons = links.map((link, index) => `<a class="resource-link" href="${escapeHtml(link.url)}" data-open-resource="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.title || `Resource ${index + 1}`)} ↗</a>`).join('');
  const noteLinks = links.map(link => link.url).join('\n');
  const prompt = `Make concise, accurate study notes for the following topic. Keep them direct and practical. Include key ideas, syntax/patterns, common mistakes, a small example, and complexity only where relevant. Do not add filler.\n\nTopic: ${item.title}\n\nResources:\n${noteLinks || '(No external links attached to this task.)'}`;
  const languageBadge = item.area === 'Codeforces' && hasGoal('codeforces')
    ? '<span class="language-chip">Solve in Python</span>' : '';
  const movedBadge = item.originalDay && item.originalDay !== day.dayNumber
    ? `<span class="moved-chip">Moved from Day ${item.originalDay}</span>` : '';
  return `<article class="task-item ${done ? 'is-done' : ''}">
    <div class="task-top"><h4 class="task-title">${escapeHtml(item.title)}</h4><span class="task-minutes">${item.minutes} min</span></div>
    <p class="task-description">${escapeHtml(item.description || 'Complete this study block and test your understanding independently.')}</p>
    <div class="task-badges">${languageBadge}${movedBadge}</div>
    ${resourceButtons ? `<div class="resource-links">${resourceButtons}</div>` : ''}
    <div class="task-actions"><label class="task-check"><input type="checkbox" data-task-done="${escapeHtml(item.id)}" data-day-number="${day.dayNumber}" ${done ? 'checked' : ''}> ${done ? 'Completed' : 'Mark complete'}</label>
      <div class="task-complete-date">${done ? `Completed on <input class="field" type="date" data-task-date="${escapeHtml(item.id)}" value="${escapeHtml(record.completedOn || day.date)}">` : ''}</div>
      <div class="task-action-buttons">${!done && plan.length > 1 ? `<button class="task-mini-button assign-task-button" data-move-task="${escapeHtml(item.id)}" data-from-day="${day.dayNumber}">Assign to day</button>` : ''}<button class="task-mini-button" data-copy-prompt="${escapeHtml(encodeURIComponent(prompt))}">Copy notes prompt</button></div>
    </div></article>`;
}

function renderDailyLog() {
  if (!state.config) {
    $('#dailySummary').innerHTML = '<div class="empty-state">Create a roadmap to start logging your progress.</div>';
    $('#plannedForDate').innerHTML = '';
    $('#extrasForDate').innerHTML = '';
    $('#historyTable').innerHTML = '';
    return;
  }
  $('#logDate').value = selectedLogDate;
  const log = logForDate(selectedLogDate);
  const day = log.scheduledDay;
  const extraMinutes = log.extraDone.reduce((sum, item) => sum + (item.minutes || 0), 0);
  $('#dailySummary').innerHTML = [
    ['Scheduled', log.scheduledItems.length, 'tasks on this date'],
    ['From plan done', log.scheduledDone, `${log.pending} still open`],
    ['Completed today', log.doneOnDate, 'including moved work'],
    ['Extra work', log.extraDone.length, `${extraMinutes} extra minutes`]
  ].map(([label, value, sub]) => `<article class="daily-stat"><small>${label}</small><strong>${value}</strong><span>${sub}</span></article>`).join('');
  $('#plannedForDate').innerHTML = log.scheduledItems.length ? log.scheduledItems.map(item => {
    const record = progressFor(item.id);
    const moveAction = !record.done && plan.length > 1 && day
      ? `<button class="task-mini-button assign-task-button" data-move-task="${escapeHtml(item.id)}" data-from-day="${day.dayNumber}">Assign to day</button>` : '';
    const movedText = item.originalDay && day && item.originalDay !== day.dayNumber ? ` · moved from Day ${item.originalDay}` : '';
    return `<div class="compact-task-row"><label class="compact-task ${record.done ? 'done' : ''}">
      <input type="checkbox" data-task-done="${escapeHtml(item.id)}" data-completion-date="${escapeHtml(selectedLogDate)}" ${record.done ? 'checked' : ''}>
      <span><strong>${escapeHtml(item.title)}</strong><small>${item.minutes} min · ${record.done ? `completed ${escapeHtml(record.completedOn || '')}` : escapeHtml(item.area || 'Scheduled task')}${movedText}</small></span></label>${moveAction}</div>`;
  }).join('') : '<div class="empty-state">No tasks are assigned to this date. Add extra work if you studied something else.</div>';
  const extras = log.extras;
  $('#extrasForDate').innerHTML = extras.length ? extras.map(item => `<div class="extra-item"><div><strong>${escapeHtml(item.title)}</strong><small>${item.minutes || 0} min · ${item.done ? 'completed' : 'not completed'}</small></div><div class="extra-actions"><input type="checkbox" data-extra-done="${escapeHtml(item.id)}" ${item.done ? 'checked' : ''} aria-label="Mark extra task complete"><button data-delete-extra="${escapeHtml(item.id)}" title="Delete extra task">×</button></div></div>`).join('') : '<div class="empty-state">No extra work recorded for this date.</div>';
  $('#dailyNote').value = state.notes[selectedLogDate] || '';
  $('#historyRange').textContent = `${plan.length} planned days · ${humanDate(selectedLogDate)}`;
  renderHistory();
}

function renderHistory() {
  const start=state.config.startDate;const end=plan.at(-1)?.date||start;const today=localISO();const upto=today<start?start:today>end?end:today;
  const rangeStart=addDays(upto,-Math.min(59,Math.max(0,dateDiff(start,upto))));
  const dates=new Set();for(let date=rangeStart;date<=upto;date=addDays(date,1))dates.add(date);
  for(const date of Object.keys(state.extras)) if(date>=start&&date<=end) dates.add(date);
  for(const date of Object.keys(state.notes)) if(date>=start&&date<=end) dates.add(date);
  for(const r of Object.values(state.progress)) if(r?.completedOn) dates.add(r.completedOn);
  const list=[...dates].sort().slice(-60).reverse();
  $('#historyTable').innerHTML=`<table><thead><tr><th>Date</th><th>Plan day</th><th>Scheduled</th><th>Done from plan</th><th>Extra done</th><th>Completed on date</th></tr></thead><tbody>${list.map(date=>{const l=logForDate(date);const extras=(state.extras[date]||[]).filter(x=>x.done).length;return `<tr><td><strong>${humanDate(date)}</strong></td><td>${l.scheduledDay?`Day ${l.scheduledDay.dayNumber}`:'—'}</td><td>${l.scheduledItems.length}</td><td>${l.scheduledDone}</td><td>${extras}</td><td>${l.doneOnDate+extras}</td></tr>`;}).join('')}</tbody></table>`;
}
function renderGoals() {
  if(!state.config){$('#goalGrid').innerHTML='<div class="empty-state">Create a roadmap to activate your selected goals.</div>';return;}
  $('#goalGrid').innerHTML=selectedGoalDefinitions().map(g=>{const items=goalTasks(g.id);const done=items.filter(x=>progressFor(x.id).done).length;const pct=items.length?Math.round(done/items.length*100):0;const minutes=items.reduce((s,x)=>s+x.minutes,0);return `<article class="goal-card"><div class="goal-card-head"><div><h3>${escapeHtml(g.name)}</h3></div><strong class="goal-percent">${pct}%</strong></div><div class="progress-track"><i style="width:${pct}%"></i></div><div class="goal-meta">${done}/${items.length} tasks · ${(minutes/60).toFixed(1)} planned hours</div></article>`}).join('')||'<div class="empty-state">No goals selected.</div>';
}
function sentenceCaseResourceCategory(category) {
  const labels = {
    'Input and Output': 'Input and output',
    'Conditional Statements': 'Conditional statements',
    'Datatypes – String': 'Data types – string',
    'Datatypes – Lists': 'Data types – lists',
    'Datatypes – Tuples': 'Data types – tuples',
    'Datatypes – Boolean': 'Data types – boolean',
    'Datatypes – Sets': 'Data types – sets',
    'Datatypes – Dictionaries': 'Data types – dictionaries',
    'Zip method': 'zip() method',
    'Datatypes – Arrays': 'Data types – arrays',
    'Time and Space Complexity': 'Time and space complexity',
    'DSA – Stacks': 'DSA – stacks',
    'DSA – Queue': 'DSA – queues',
    'Additional Topics': 'Additional topics',
    'DSA – Sorting': 'DSA – sorting',
    'DSA – Searching': 'DSA – searching',
    'DSA – Linked Lists': 'DSA – linked lists',
    'DSA – Trees': 'DSA – trees',
    'DSA – Graphs': 'DSA – graphs',
    'DSA – Dynamic Programming': 'DSA – dynamic programming',
    'Additional GFG references': 'Additional GFG references'
  };
  return labels[category] || category;
}
function resourceGroupsForSelection() {
  const groups = [];
  const seen = new Set();
  const addGroup = (category, links) => {
    const unique = [];
    for (const link of links || []) {
      if (!link?.url || seen.has(link.url)) continue;
      seen.add(link.url);
      unique.push({ title: link.title || link.url, url: link.url });
    }
    if (unique.length) groups.push({ category, links: unique });
  };

  // Before a plan is created, let visitors preview the Python syllabus. Once a
  // plan exists, only show that catalogue when the Python module was selected.
  if (!state.config || state.config.includePython) {
    for (const group of curriculum.resourceLibrary) addGroup(`Python · ${sentenceCaseResourceCategory(group.category)}`, group.links);
  }

  if (state.config && hasGoal('codeforces')) {
    addGroup('Python · contest references', CONTEST_LANGUAGES.Python.references);
  }

  if (state.config) {
    const byArea = new Map();
    for (const item of allScheduledItems()) {
      if (item.area === 'Python' && !state.config.includePython) continue;
      for (const link of item.links || []) {
        if (!link?.url || seen.has(link.url)) continue;
        const label = item.area === 'Codeforces' ? 'Competitive programming' : (item.area || 'Selected-track references');
        if (!byArea.has(label)) byArea.set(label, []);
        byArea.get(label).push(link);
      }
    }
    for (const [area, links] of byArea) addGroup(area, links);
  }
  return groups;
}
function renderResources() {
  const query = ($('#resourceSearch')?.value || '').toLowerCase().trim();
  const groups = resourceGroupsForSelection();
  const html = groups.map(group => {
    const links = group.links.filter(link => !query || `${link.title} ${link.url} ${group.category}`.toLowerCase().includes(query));
    if (!links.length) return '';
    return `<details class="resource-group" ${query ? 'open' : ''}><summary>${escapeHtml(group.category)} <span>${links.length} ${links.length === 1 ? 'link' : 'links'}</span></summary><div class="resource-group-body"><div class="resource-links">${links.map(link => `<a class="resource-link" href="${escapeHtml(link.url)}" data-open-resource="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.title)} ↗</a>`).join('')}</div></div></details>`;
  }).join('');
  $('#resourceGroups').innerHTML = html || `<div class="empty-state">${query ? 'No resources match your search.' : 'No standalone resources are attached to the selected tracks yet. Open a roadmap task to use its references.'}</div>`;
}
function renderAll() { renderOverview();renderRoadmap();renderDailyLog();renderGoals();renderResources();updateFirebaseUI();updateReminderUI(); }
function goToView(view) {
  if(!VIEW_TITLES[view])return;currentView=view;
  $$('.view').forEach(el=>el.classList.toggle('active',el.id===`view-${view}`));
  $$('.nav-item[data-view]').forEach(el=>el.classList.toggle('active',el.dataset.view===view));
  if ($('#viewTitle')) $('#viewTitle').textContent=VIEW_TITLES[view];window.scrollTo({top:0,behavior:'smooth'});
  if(view==='daily')renderDailyLog();if(view==='roadmap')renderRoadmap();
}
function showModal(html) { $('#modalContent').innerHTML=html;$('#modalBackdrop').hidden=false;document.body.style.overflow='hidden'; }
function closeModal() { $('#modalBackdrop').hidden=true;$('#modalContent').innerHTML='';document.body.style.overflow=''; }
function openWizard() {
  const config = state.config || {};
  const start = '';
  const skills = config.skills || {backend:false, aiml:false, frontend:false};
  const targets = config.targetIds || [];
  const experienceLevel = config.experienceLevel || 'beginner';
  const pythonDefault = typeof config.includePython === 'boolean'
    ? config.includePython
    : pythonFoundationDefault(experienceLevel);
  const eventChoices = EVENT_CATALOG.map(event => `<label class="choice"><input type="checkbox" name="target" value="${event.id}" ${targets.includes(event.id) ? 'checked' : ''}><span>${escapeHtml(event.label)}<small>${escapeHtml(event.focus)}</small></span></label>`).join('');
  showModal(`<div class="eyebrow">ROADMAP SETUP</div><h2 id="modalTitle">Build your learning plan</h2><p>Choose the preparation you need. The schedule ends when the selected content is complete.</p>
    <form id="wizardForm"><div class="wizard-grid">
      <div class="wizard-section"><h3>1 · Schedule</h3>
        <label class="form-label">Day 1 start date<input class="field" required type="date" name="startDate" value="${escapeHtml(start)}"></label>
        <label class="form-label">Study time per day<select class="field" name="hoursPerDay">${[1,1.5,2,2.5,3,3.5,4,5,6,7,8].map(hours => `<option value="${hours}" ${(config.hoursPerDay || 3) === hours ? 'selected' : ''}>${hours} ${hours === 1 ? 'hour' : 'hours'} / day</option>`).join('')}</select></label>
        <label class="form-label">Current coding level<select class="field" name="experienceLevel"><option value="beginner" ${experienceLevel === 'beginner' ? 'selected' : ''}>Beginner</option><option value="some" ${experienceLevel === 'some' ? 'selected' : ''}>Know the basics</option><option value="comfortable" ${experienceLevel === 'comfortable' ? 'selected' : ''}>Comfortable with fundamentals</option></select></label>
      </div>
      <div class="wizard-section"><h3>2 · Python foundation</h3>
        <label class="choice python-module-choice"><input type="checkbox" name="includePython" ${pythonDefault ? 'checked' : ''}><span><strong>Add Python + DSA foundation (optional)</strong><small>Includes the full Python learning syllabus and its GFG references. Skip it if you already know these topics.</small></span></label>
        <div class="language-hint" id="languageHint">Codeforces and all competitive-programming tasks use Python. This optional checkbox controls only the full Python + DSA foundation module.</div>
      </div>
      <div class="wizard-section"><h3>3 · Skill tracks</h3><div class="choice-list">
        <label class="choice"><input type="checkbox" name="skill" value="backend" ${skills.backend ? 'checked' : ''}><span>Backend development<small>APIs, databases, authentication, testing and deployment.</small></span></label>
        <label class="choice"><input type="checkbox" name="skill" value="aiml" ${skills.aiml ? 'checked' : ''}><span>AI/ML development & integration<small>Data, modelling, evaluation and model serving.</small></span></label>
        <label class="choice"><input type="checkbox" name="skill" value="frontend" ${skills.frontend ? 'checked' : ''}><span>Frontend fundamentals<small>UI engineering to present and integrate projects.</small></span></label>
      </div></div>
      <div class="wizard-section"><h3>4 · Goals and events</h3><div class="choice-list">
        <label class="choice"><input type="checkbox" name="target" value="codeforces" ${targets.includes('codeforces') ? 'checked' : ''}><span>Codeforces rating 2000<small>Python-based setup, algorithm practice, contests and upsolving.</small></span></label>
        <label class="choice"><input type="checkbox" name="target" value="gsoc" ${targets.includes('gsoc') ? 'checked' : ''}><span>Google Summer of Code<small>Open-source contributions and proposal readiness.</small></span></label>
        ${eventChoices}
      </div></div>
    </div><div class="wizard-footer"><button type="button" class="button secondary" id="wizardCancel">Cancel</button><button type="submit" class="button primary">Generate roadmap →</button></div></form>`);

  $('#wizardCancel').addEventListener('click', closeModal);
  const pythonCheckbox = $('#wizardForm [name="includePython"]');
  const experienceSelect = $('#wizardForm [name="experienceLevel"]');
  let pythonWasManuallyChanged = Object.prototype.hasOwnProperty.call(config, 'includePython');
  const updatePythonHint = () => {
    if (!pythonWasManuallyChanged) pythonCheckbox.checked = pythonFoundationDefault(experienceSelect.value);
    $('#languageHint').textContent = `Codeforces and all competitive-programming tasks use Python. The full Python + DSA foundation is ${pythonCheckbox.checked ? 'included' : 'skipped'} as a separate module.`;
  };
  pythonCheckbox.addEventListener('change', () => { pythonWasManuallyChanged = true; updatePythonHint(); });
  experienceSelect.addEventListener('change', updatePythonHint);
  updatePythonHint();

  $('#wizardForm').addEventListener('submit', event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const targetIds = form.getAll('target');
    const nextSkills = {backend:form.getAll('skill').includes('backend'),aiml:form.getAll('skill').includes('aiml'),frontend:form.getAll('skill').includes('frontend')};
    const includePython = form.get('includePython') === 'on';
    const nextConfig = {startDate:String(form.get('startDate')),hoursPerDay:Number(form.get('hoursPerDay')),experienceLevel:String(form.get('experienceLevel') || 'beginner'),includePython,includePythonExplicit:pythonWasManuallyChanged,language:'Python',skills:nextSkills,targetIds};
    if (!nextConfig.startDate) { toast('Choose a start date.'); return; }
    if (!includePython && !targetIds.length && !Object.values(nextSkills).some(Boolean)) { toast('Select at least one preparation track.'); return; }
    state.config = nextConfig;
    buildPlan();
    saveState();
    closeModal();
    visibleDays = 30;
    renderAll();
    goToView('overview');
    toast(`Roadmap generated · ${plan.length} days${targetIds.includes('codeforces') ? ' · Python for Codeforces' : ''}`);
  });
}

function showExtraModal(date=selectedLogDate) {
  showModal(`<div class="eyebrow">DATE-WISE LOG</div><h2 id="modalTitle">Record extra work</h2><p>Log useful work you completed beyond the scheduled list. This will appear in the selected date's actual completion record.</p><form id="extraForm"><label class="form-label">Completion date<input class="field" type="date" name="date" required value="${escapeHtml(date)}"></label><label class="form-label">What did you complete?<input class="field" name="title" required maxlength="140" placeholder="e.g. Re-solved a missed binary search problem"></label><label class="form-label">Time spent (minutes)<input class="field" type="number" name="minutes" min="1" max="1440" value="30" required></label><label class="choice"><input type="checkbox" name="done" checked><span>Mark this extra work as completed</span></label><div class="wizard-footer"><button type="button" class="button secondary" id="extraCancel">Cancel</button><button class="button primary" type="submit">Save extra work</button></div></form>`);
  $('#extraCancel').addEventListener('click',closeModal);
  $('#extraForm').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget),d=String(f.get('date'));state.extras[d]??=[];state.extras[d].push({id:uid('extra'),title:String(f.get('title')).trim(),minutes:Number(f.get('minutes')),done:f.get('done')==='on',createdAt:new Date().toISOString()});selectedLogDate=d;saveState();closeModal();renderAll();goToView('daily');toast('Extra work saved to the date-wise log.');});
}
function assignTaskToDay(taskId, destination) {
  const source = plan.find(day => day.items.some(item => item.id === taskId));
  if (!source || !Number.isInteger(destination) || destination < 1 || destination > plan.length || progressFor(taskId).done) return false;
  const task = source.items.find(item => item.id === taskId);
  const currentlyAssigned = getAssignedDayNumber(task, source);
  if (destination === currentlyAssigned) return false;
  state.assignments ||= {};
  if (destination === source.dayNumber) delete state.assignments[taskId];
  else state.assignments[taskId] = destination;
  saveState();
  return true;
}

function revealRoadmapDay(dayNumber) {
  if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > plan.length) return;
  // A user can move a task beyond the initially rendered 30 days. Expand the
  // list, clear filters that could hide the destination, and scroll to it.
  visibleDays = Math.max(visibleDays, dayNumber);
  $('#roadmapSearch').value = '';
  $('#phaseFilter').value = 'all';
  renderRoadmap();
  setTimeout(() => {
    const target = $(`#plan-day-${dayNumber}`);
    if (target) {
      target.open = true;
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, 40);
}

function showMoveModal(taskId, fromDay) {
  const source = plan.find(day => day.items.some(item => item.id === taskId));
  const task = source?.items.find(item => item.id === taskId);
  if (!task) { toast('This task is no longer in the current plan.'); return; }
  if (progressFor(taskId).done) { toast('Completed tasks cannot be moved.'); return; }
  if (plan.length < 2) { toast('There is only one day in this roadmap.'); return; }
  const originalDay = source.dayNumber;
  const currentDay = getAssignedDayNumber(task, source);
  const options = plan.filter(day => day.dayNumber !== currentDay).map(day => `<option value="${day.dayNumber}">Day ${day.dayNumber} · ${humanDate(day.date)}${day.dayNumber === originalDay ? ' · original day' : ''}</option>`).join('');
  showModal(`<div class="eyebrow">TASK SCHEDULING</div><h2 id="modalTitle">Assign this task to another day</h2><p class="move-task-name">${escapeHtml(task.title)}</p><p class="help-text">Currently assigned to Day ${currentDay}. Choose its new day. The task will move, not duplicate.</p><form id="moveForm"><label class="form-label">New day<select class="field" name="day" required><option value="" disabled selected>Select a destination day</option>${options}</select></label><div class="wizard-footer"><button type="button" class="button secondary" id="moveCancel">Cancel</button><button type="submit" class="button primary">Save new day</button></div></form>`);
  $('#moveCancel').addEventListener('click', closeModal);
  $('#moveForm').addEventListener('submit', event => {
    event.preventDefault();
    const rawDestination = new FormData(event.currentTarget).get('day');
    const destination = Number(rawDestination);
    if (!rawDestination || !Number.isInteger(destination) || !plan[destination - 1] || destination === currentDay) {
      toast('Choose a different day before saving.');
      return;
    }
    if (!assignTaskToDay(taskId, destination)) { toast('Could not assign this task. It may already be completed.'); return; }
    closeModal();
    if (currentView === 'daily') selectedLogDate = plan[destination - 1].date;
    renderAll();
    if (currentView === 'roadmap') revealRoadmapDay(destination);
    if (currentView === 'daily') renderDailyLog();
    toast(destination === originalDay ? `Task restored to Day ${destination}.` : `Task moved to Day ${destination} and shown below.`);
  });
}

function exportBackup() {
  const payload={app:'Roadmap Studio',version:1,exportedAt:new Date().toISOString(),config:state.config,progress:state.progress,extras:state.extras,notes:state.notes,assignments:state.assignments,theme:state.theme,settings:state.settings};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='roadmap-studio-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Backup downloaded.');
}
async function importBackup(file) {
  const x=safeJson(await file.text());if(!x||x.version!==1||!('progress'in x))throw new Error('This is not a Roadmap Studio backup.');
  state={...defaultState(),...state,config:x.config||null,progress:x.progress||{},extras:x.extras||{},notes:x.notes||{},assignments:x.assignments||{},theme:x.theme==='light'?'light':'dark',settings:{...state.settings,...(x.settings||{})}};if(state.config)state.config.language='Python';
  document.documentElement.dataset.theme=state.theme;buildPlan();saveState();renderAll();toast('Backup restored.');
}
function getTaskPromptFromDay(day) { return `I am studying ${day.summary}. Make concise and accurate notes for the following resources. Explain the core ideas, common pitfalls, syntax/patterns, and one small example. Skip filler.\n\n${day.items.flatMap(x=>(x.links||[]).map(l=>l.url)).join('\n')}`; }
async function copyText(text) {
  try{await navigator.clipboard.writeText(text);toast('Copied to clipboard.');}
  catch{const ta=document.createElement('textarea');ta.value=text;document.body.append(ta);ta.select();document.execCommand('copy');ta.remove();toast('Copied to clipboard.');}
}
function openResource(url) {
  // Calculate a compact window centred in the available screen area.
  const display = window.screen || {};

  const areaLeft = Number.isFinite(display.availLeft) ? display.availLeft : 0;
  const areaTop = Number.isFinite(display.availTop) ? display.availTop : 0;
  const areaWidth = display.availWidth || window.innerWidth || 1366;
  const areaHeight = display.availHeight || window.innerHeight || 768;

  const width = Math.min(1040, Math.floor(areaWidth * 0.78));
  const height = Math.min(760, Math.floor(areaHeight * 0.78));

  const left = Math.round(areaLeft + (areaWidth - width) / 2);
  const top = Math.round(areaTop + (areaHeight - height) / 2);

  const features = `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`;

  const popup = window.open(url, 'roadmapLearningResource', features);

  if (popup) {
    try { popup.opener = null; } catch {}
    return;
  }

  // Fall back directly to a new tab if the popup is blocked.
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';

  document.body.append(anchor);
  anchor.click();
  anchor.remove();
}
function applyStartDate() {
  if(!state.config){toast('Create a roadmap first.');return;}
  const date=$('#newStartDate').value;if(!date){toast('Choose a new start date.');return;}
  if(!confirm('Change Day 1 to '+humanDate(date)+'? Day numbers and task progress will be preserved; only calendar dates will change.'))return;
  state.config.startDate=date;selectedLogDate=date;buildPlan();saveState();renderAll();toast('Start date updated. Existing progress was kept.');
}
function resetProgress() {
  if(!confirm('Clear completed task marks, extra work and daily notes? Your selected roadmap and start date will remain. Download a backup first if needed.'))return;
  state.progress={};state.extras={};state.notes={};state.assignments={};saveState();renderAll();toast('Progress reset. Your roadmap is unchanged.');
}
function resetRoadmap() {
  if(!confirm('Remove this roadmap and all its progress from this browser? Download a backup first if you want to keep it.'))return;
  state.config=null;state.progress={};state.extras={};state.notes={};state.assignments={};buildPlan();saveState();renderAll();openWizard();toast('Roadmap reset.');
}
function loadDemoData() {
  if(!state.config){toast('Create a roadmap before loading demo progress.');return;}
  const sample=plan.slice(0,Math.min(4,plan.length)).flatMap(d=>d.items).slice(0,7);
  for(const item of sample)state.progress[item.id]={done:true,completedOn:localISO()};
  const date=localISO();state.extras[date]??=[];state.extras[date].push({id:uid('demo'),title:'Demo: extra revision session',minutes:25,done:true,createdAt:new Date().toISOString()});state.notes[date]='Demo note: sample local progress was added for testing.';saveState();renderAll();toast('Sample progress loaded. Use Reset progress to clear it.');
}

// Firebase: optional, user-owned project. The app never ships with a project config.
async function connectFirebase(configText) {
  const config=safeJson(configText);if(!config||!config.apiKey||!config.projectId||!config.appId){toast('Paste a valid Firebase Web App configuration JSON.');return;}
  try{
    const [appMod,authMod,fsMod]=await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-auth.js`),
      import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore.js`)
    ]);
    const appName=`roadmap-studio-${config.projectId}`;let app=appMod.getApps().find(a=>a.name===appName);if(!app)app=appMod.initializeApp(config,appName);
    const auth=authMod.getAuth(app),db=fsMod.getFirestore(app);
    firebaseRuntime={app,auth,db,appMod,authMod,fsMod,config,user:auth.currentUser};
    state.firebaseConfig=config;saveState({cloud:false});
    authMod.onAuthStateChanged(auth,async user=>{firebaseRuntime.user=user;if(user){$('#authHelp').textContent=`Signed in as ${user.email||user.uid}${user.emailVerified?' · email verified':' · email not verified'}.`;await loadCloudWorkspace();}else{if(cloudUnsubscribe){cloudUnsubscribe();cloudUnsubscribe=null;}$('#authHelp').textContent='Create an account or sign in to sync your roadmap.';}updateFirebaseUI();updateReminderUI();});
    updateFirebaseUI();toast('Firebase connected. Sign in or create an account to sync.');
  }catch(error){console.error(error);toast(`Firebase connection failed: ${error.message}`);}
}
function updateFirebaseUI() {
  const status=$('#firebaseStatus'),authPanel=$('#authPanel');
  if(firebaseRuntime){status.innerHTML=`<span class="status-dot"></span> Connected to ${escapeHtml(firebaseRuntime.config.projectId)} · ${firebaseRuntime.user?'signed in':'not signed in'}`;authPanel.hidden=false;$('#signOutButton').hidden=!firebaseRuntime.user;$('#signInButton').disabled=!!firebaseRuntime.user;$('#signUpButton').disabled=!!firebaseRuntime.user;}
  else{status.innerHTML='<span class="status-dot"></span> Not connected · local mode remains available';authPanel.hidden=true;}
  const storageLabel = $('#storageLabel'); if (storageLabel) storageLabel.textContent = firebaseRuntime?.user ? 'Cloud sync' : 'Local mode';
}
function cloudRef() { const {fsMod,db,user}=firebaseRuntime;return fsMod.doc(db,'users',user.uid,'workspace','main'); }
function cloudPayload() {
  // Store the full date-indexed task digest so scheduled reminders can include
  // the correct day's tasks even when the user has not opened the site recently.
  const dailyDigests=plan.map(day=>({date:day.date,dayNumber:day.dayNumber,summary:day.summary,tasks:getDayItems(day).map(x=>x.title).slice(0,10)}));
  return {config:state.config,progress:state.progress,extras:state.extras,notes:state.notes,assignments:state.assignments,dailyDigests,theme:state.theme,settings:{browserNotifications:state.settings.browserNotifications,notificationTime:state.settings.notificationTime,emailReminders:state.settings.emailReminders},updatedAt:firebaseRuntime.fsMod.serverTimestamp()};
}
async function loadCloudWorkspace() {
  if(!firebaseRuntime?.user)return;
  try{
    const ref=cloudRef();const snap=await firebaseRuntime.fsMod.getDoc(ref);
    if(snap.exists()){
      const remote=snap.data();
      const localWorkspace={config:state.config,progress:state.progress,extras:state.extras,notes:state.notes,assignments:state.assignments};
      const remoteWorkspace={config:remote.config??null,progress:remote.progress||{},extras:remote.extras||{},notes:remote.notes||{},assignments:remote.assignments||{}};
      const localHas=!!state.config||countCompleted()>0||Object.keys(state.extras).length>0||Object.keys(state.notes).length>0||Object.keys(state.assignments).length>0;
      const remoteHas=!!remote.config||Object.keys(remote.progress||{}).length>0||Object.keys(remote.extras||{}).length>0||Object.keys(remote.notes||{}).length>0||Object.keys(remote.assignments||{}).length>0;
      const differs=stableJson(localWorkspace)!==stableJson(remoteWorkspace);
      if(localHas&&!remoteHas){await firebaseRuntime.fsMod.setDoc(ref,cloudPayload());}
      else if(localHas&&remoteHas&&differs){
        const merge=confirm('Both this browser and your Firebase account contain different roadmap data. Choose OK to keep the Firebase roadmap and merge matching local progress/logs into it; choose Cancel to load the Firebase copy only.');
        if(merge){
          state.config=Object.prototype.hasOwnProperty.call(remote,'config')?remote.config:state.config;if(state.config)state.config.language='Python';
          state.progress={...(remote.progress||{}),...state.progress};
          state.extras={...(remote.extras||{}),...state.extras};
          state.notes={...(remote.notes||{}),...state.notes};
          state.assignments={...(remote.assignments||{}),...state.assignments};
          state.theme=remote.theme||state.theme;state.settings={...state.settings,...(remote.settings||{})};
          buildPlan();
          const validIds=new Set(plan.flatMap(day=>day.items.map(item=>item.id)));
          state.progress=Object.fromEntries(Object.entries(state.progress).filter(([id])=>validIds.has(id)));
          state.assignments=Object.fromEntries(Object.entries(state.assignments).filter(([id])=>validIds.has(id)));
          await firebaseRuntime.fsMod.setDoc(ref,cloudPayload());
        }else applyCloudData(remote);
      }else applyCloudData(remote);
    }else await firebaseRuntime.fsMod.setDoc(ref,cloudPayload());
    if(cloudUnsubscribe)cloudUnsubscribe();cloudUnsubscribe=firebaseRuntime.fsMod.onSnapshot(ref,s=>{if(!s.exists()||applyingCloud)return;const data=s.data();const remoteProgress=data.progress||{};const localSerialized=stableJson({progress:state.progress,extras:state.extras,notes:state.notes,assignments:state.assignments,config:state.config,theme:state.theme});const remoteSerialized=stableJson({progress:remoteProgress,extras:data.extras||{},notes:data.notes||{},assignments:data.assignments||{},config:data.config??null,theme:data.theme||'dark'});if(localSerialized!==remoteSerialized){applyCloudData(data);}});
    saveState({cloud:false});renderAll();toast('Cloud roadmap loaded.');
  }catch(error){console.error(error);toast(`Cloud sync could not load: ${error.message}`);}
}
function applyCloudData(data) {
  applyingCloud=true;
  state.config=Object.prototype.hasOwnProperty.call(data,'config')?data.config:state.config;if(state.config)state.config.language='Python';
  state.progress=data.progress||{};state.extras=data.extras||{};state.notes=data.notes||{};state.assignments=data.assignments||{};
  state.theme=data.theme||state.theme;state.settings={...state.settings,...(data.settings||{})};
  document.documentElement.dataset.theme=state.theme;buildPlan();saveState({cloud:false});renderAll();applyingCloud=false;
}
function scheduleCloudSave() { if(!firebaseRuntime?.user||applyingCloud)return;clearTimeout(cloudSaveTimer);cloudSaveTimer=setTimeout(async()=>{try{await firebaseRuntime.fsMod.setDoc(cloudRef(),cloudPayload());await firebaseRuntime.fsMod.setDoc(firebaseRuntime.fsMod.doc(firebaseRuntime.db,'users',firebaseRuntime.user.uid),{startDate:state.config?.startDate||'',timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,reminderTime:state.settings.notificationTime||'08:00'},{merge:true});$('#storageLabel').textContent='Firebase · synced';}catch(error){console.error(error);$('#storageLabel').textContent='Firebase · sync error';toast('Cloud save failed. Your local copy is still saved.');}},700); }
async function signIn() {
  if(!firebaseRuntime){toast('Connect Firebase first.');return;}
  const email=$('#authEmail').value.trim(),password=$('#authPassword').value;if(!email||!password){toast('Enter your email and password.');return;}
  try{await firebaseRuntime.authMod.signInWithEmailAndPassword(firebaseRuntime.auth,email,password);toast('Signed in.');}catch(e){toast(e.message);}
}
async function signUp() {
  if(!firebaseRuntime){toast('Connect Firebase first.');return;}
  const email=$('#authEmail').value.trim(),password=$('#authPassword').value;if(!email||password.length<6){toast('Enter an email and a password with at least 6 characters.');return;}
  try{const cred=await firebaseRuntime.authMod.createUserWithEmailAndPassword(firebaseRuntime.auth,email,password);await firebaseRuntime.authMod.sendEmailVerification(cred.user);toast('Account created. Check your inbox to verify your email.');}catch(e){toast(e.message);}
}
async function signOut() { if(firebaseRuntime?.auth)await firebaseRuntime.authMod.signOut(firebaseRuntime.auth);toast('Signed out. Local progress remains on this device.'); }
async function refreshVerification() {
  if(!firebaseRuntime?.user){toast('Sign in first.');return;}
  try{await firebaseRuntime.authMod.reload(firebaseRuntime.user);firebaseRuntime.user=firebaseRuntime.auth.currentUser;if(!firebaseRuntime.user.emailVerified){await firebaseRuntime.authMod.sendEmailVerification(firebaseRuntime.user);toast('Verification email sent again. Check your inbox.');}else{toast('Email verified.');}updateFirebaseUI();updateReminderUI();}catch(e){toast(e.message);}
}
async function enableBrowserNotifications() {
  if(!('Notification'in window)){toast('This browser does not support notifications.');return;}
  const permission=await Notification.requestPermission();if(permission!=='granted'){toast('Notification permission was not granted.');return;}
  state.settings.browserNotifications=true;state.settings.notificationTime=$('#notificationTime').value||'08:00';saveState();
  try{if('serviceWorker'in navigator)swRegistration=await navigator.serviceWorker.register('./sw.js',{scope:'./'});}catch(e){console.warn('Service worker registration failed',e);}
  updateReminderUI();toast('Browser reminders enabled while this site is open.');
}
function updateReminderUI() {
  $('#notificationTime').value=state.settings.notificationTime||'08:00';$('#vapidKey').value=state.settings.vapidKey||'';
  $('#notificationStatus').textContent=state.settings.browserNotifications?`Browser reminders enabled · ${state.settings.notificationTime}`:'Notifications are off.';
  $('#disableBrowserNotifications').disabled=!state.settings.browserNotifications;
  const user=firebaseRuntime?.user;
  const verified=!!user?.emailVerified;
  $('#emailReminderToggle').checked=!!state.settings.emailReminders;
  $('#emailReminderToggle').disabled=!verified;
  $('#disablePushButton').disabled=!user||!state.settings.pushFidId;
  $('#disablePushButton').hidden=!state.settings.pushFidId;
  $('#emailStatus').textContent=!user?'Connect Firebase and sign in to configure email reminders.':!verified?'Verify your Firebase Auth email before enabling email reminders.':state.settings.emailReminders?'Email reminders enabled (Cloud Function deployment required).':'Email reminders are optional and currently off.';
}
function disableBrowserNotifications() {
  state.settings.browserNotifications=false;state.settings.lastLocalReminderDate='';saveState();updateReminderUI();toast('Browser reminders disabled on this device.');
}

function deviceIdFromFid(fid) {
  // Firebase Installation IDs are URL-safe. Use the raw FID as the Firestore document ID.
  return String(fid).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 120);
}
async function persistRegisteredFid(fid) {
  if(!firebaseRuntime?.user||!fid)return;
  const fidId=deviceIdFromFid(fid);
  if(!fidId)throw new Error('Firebase returned an invalid installation ID.');
  await firebaseRuntime.fsMod.setDoc(
    firebaseRuntime.fsMod.doc(firebaseRuntime.db,'users',firebaseRuntime.user.uid,'deviceTokens',fidId),
    {fid,createdAt:firebaseRuntime.fsMod.serverTimestamp()},{merge:true}
  );
  await firebaseRuntime.fsMod.setDoc(
    firebaseRuntime.fsMod.doc(firebaseRuntime.db,'users',firebaseRuntime.user.uid),
    {pushEnabled:true,remindersActive:true,reminderTime:$('#notificationTime').value||'08:00',timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,startDate:state.config?.startDate||''},
    {merge:true}
  );
  state.settings.pushFidId=fidId;
  saveState();updateReminderUI();
}
async function enablePushNotifications() {
  if(!firebaseRuntime?.user){toast('Connect Firebase and sign in first.');return;}
  const vapid=$('#vapidKey').value.trim();if(!vapid){toast('Paste the Web Push VAPID public key from Firebase Console.');return;}
  if(!('Notification'in window)||await Notification.requestPermission()!=='granted'){toast('Notification permission is required.');return;}
  if(!('serviceWorker'in navigator)){toast('This browser does not support service workers.');return;}
  try{
    swRegistration=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
    const msgMod=await import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-messaging.js`);
    if(!await msgMod.isSupported())throw new Error('Firebase web push is not supported in this browser.');
    firebaseMessaging=msgMod.getMessaging(firebaseRuntime.app);
    // Listen before calling register(): FCM delivers the Firebase Installation ID (FID)
    // asynchronously through onRegistered(). FID targeting is the current supported API.
    messagingUnsubscribers.forEach(fn=>{try{fn();}catch{}});messagingUnsubscribers=[];
    let resolveFirst,rejectFirst,settled=false;
    const firstFid=new Promise((resolve,reject)=>{resolveFirst=resolve;rejectFirst=reject;});
    const timeout=setTimeout(()=>{if(!settled){settled=true;rejectFirst(new Error('FCM registration did not return an installation ID. Check the VAPID key and Firebase Cloud Messaging setup.'));}},25000);
    messagingUnsubscribers.push(msgMod.onRegistered(firebaseMessaging,async fid=>{
      try{await persistRegisteredFid(fid);if(!settled){settled=true;clearTimeout(timeout);resolveFirst(fid);}}
      catch(error){console.error('Could not save FCM installation ID',error);if(!settled){settled=true;clearTimeout(timeout);rejectFirst(error);}}
    }));
    messagingUnsubscribers.push(msgMod.onUnregistered(firebaseMessaging,async fid=>{
      if(!firebaseRuntime?.user)return;
      const id=deviceIdFromFid(fid);
      try{await firebaseRuntime.fsMod.deleteDoc(firebaseRuntime.fsMod.doc(firebaseRuntime.db,'users',firebaseRuntime.user.uid,'deviceTokens',id));}catch(error){console.warn('Could not remove an expired FCM installation',error);}
      if(state.settings.pushFidId===id){state.settings.pushFidId='';saveState();updateReminderUI();}
    }));
    await msgMod.register(firebaseMessaging,{vapidKey:vapid,serviceWorkerRegistration:swRegistration});
    await firstFid;
    state.settings.vapidKey=vapid;state.settings.browserNotifications=true;saveState();updateReminderUI();
    toast('Background push enabled. Deploy the included Cloud Function to send reminders while the site is closed.');
  }catch(error){console.error(error);toast(`Push setup failed: ${error.message}`);}
}
async function disablePushNotifications() {
  if(!firebaseRuntime?.user||!state.settings.pushFidId){toast('No push subscription is saved for this device.');return;}
  if(!confirm('Disable background push reminders for this device?'))return;
  try{
    const fidId=state.settings.pushFidId;
    if(!firebaseMessaging){
      const msgMod=await import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-messaging.js`);
      firebaseMessaging=msgMod.getMessaging(firebaseRuntime.app);
    }
    const msgMod=await import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-messaging.js`);
    await msgMod.unregister(firebaseMessaging);
    await firebaseRuntime.fsMod.deleteDoc(firebaseRuntime.fsMod.doc(firebaseRuntime.db,'users',firebaseRuntime.user.uid,'deviceTokens',fidId));
    const tokensRef=firebaseRuntime.fsMod.collection(firebaseRuntime.db,'users',firebaseRuntime.user.uid,'deviceTokens');
    const remaining=await firebaseRuntime.fsMod.getDocs(tokensRef);
    await firebaseRuntime.fsMod.setDoc(firebaseRuntime.fsMod.doc(firebaseRuntime.db,'users',firebaseRuntime.user.uid),{pushEnabled:remaining.size>0,remindersActive:remaining.size>0||state.settings.emailReminders},{merge:true});
    state.settings.pushFidId='';saveState();updateReminderUI();toast('Push reminders disabled for this device.');
  }catch(error){console.error(error);toast(`Could not disable push: ${error.message}`);}
}
async function saveEmailPreference() {
  if(!firebaseRuntime?.user){toast('Connect Firebase and sign in first.');return;}
  await firebaseRuntime.authMod.reload(firebaseRuntime.user);
  if(!firebaseRuntime.auth.currentUser.emailVerified){toast('Verify your email address before opting in.');updateReminderUI();return;}
  const enabled=$('#emailReminderToggle').checked;
  try{
    await firebaseRuntime.fsMod.setDoc(firebaseRuntime.fsMod.doc(firebaseRuntime.db,'users',firebaseRuntime.user.uid),{email:firebaseRuntime.user.email,emailReminders:enabled,remindersActive:enabled||state.settings.browserNotifications,reminderTime:$('#notificationTime').value||'08:00',timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,startDate:state.config?.startDate||''},{merge:true});
    state.settings.emailReminders=enabled;state.settings.notificationTime=$('#notificationTime').value||'08:00';saveState();updateReminderUI();toast(enabled?'Email reminders enabled.':'Email reminders disabled.');
  }catch(e){toast(`Could not save email preference: ${e.message}`);}
}
function checkLocalReminder() {
  if(!state.settings.browserNotifications||!('Notification'in window)||Notification.permission!=='granted')return;
  const now=new Date(),today=localISO(),currentMinutes=now.getHours()*60+now.getMinutes();
  const [targetHour,targetMinute]=String(state.settings.notificationTime||'08:00').split(':').map(Number);
  const minutesLate=currentMinutes-(targetHour*60+targetMinute);
  // The timer runs every 15 seconds. Allow the full selected minute plus a short grace window
  // so the reminder is not missed if the page was opened a few seconds after the chosen time.
  if(minutesLate<0||minutesLate>15||state.settings.lastLocalReminderDate===today)return;
  state.settings.lastLocalReminderDate=today;saveState();const day=currentPlanDayNumber(today);const text=day?`Day ${day}: ${getDayItems(plan[day-1]).length} tasks are on your roadmap today.`:'Open your roadmap and review the next planned day.';
  if(swRegistration)swRegistration.showNotification('Your daily roadmap reminder',{body:text,icon:'./assets/icon.svg',data:{url:'./'}}).catch(()=>new Notification('Your daily roadmap reminder',{body:text}));
  else new Notification('Your daily roadmap reminder',{body:text});
}
function updateTaskCompletion(id,done,completedOn=localISO()) {
  const old=progressFor(id);state.progress[id]={done,completedOn:done?(old.completedOn||completedOn||localISO()):''};saveState();renderAll();
}
function bindEvents() {
  $$('.nav-item[data-view]').forEach(b=>b.addEventListener('click',()=>goToView(b.dataset.view)));
  $$('[data-goto]').forEach(b=>b.addEventListener('click',()=>goToView(b.dataset.goto)));
  $('#themeToggle').addEventListener('click',()=>{state.theme=state.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=state.theme;saveState();});
  $('#createRoadmapButton').addEventListener('click',openWizard);$('#editRoadmapButton').addEventListener('click',openWizard);
  $('#openNextDay').addEventListener('click',()=>{const dayNumber=currentPlanDayNumber() || (plan.find(day=>day.date>=localISO())?.dayNumber||0);goToView('roadmap');if(dayNumber)revealRoadmapDay(dayNumber);});
  $('#modalClose').addEventListener('click',closeModal);$('#modalBackdrop').addEventListener('click',e=>{if(e.target===$('#modalBackdrop'))closeModal();});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();});
  $('#roadmapSearch').addEventListener('input',()=>{visibleDays=30;renderRoadmap();});$('#phaseFilter').addEventListener('change',()=>{visibleDays=30;renderRoadmap();});
  $('#loadMoreDays').addEventListener('click',()=>{visibleDays+=30;renderRoadmap();});
  $('#roadmapDateJump').addEventListener('change',e=>{const d=e.target.value,day=dayForDate(d);if(!day){toast('That date is outside this roadmap.');return;}$('#roadmapSearch').value='';$('#phaseFilter').value='all';visibleDays=Math.max(30,day.dayNumber);renderRoadmap();setTimeout(()=>{const el=$(`#plan-day-${day.dayNumber}`);if(el){el.open=true;el.scrollIntoView({behavior:'smooth',block:'center'});}},30);});
  $('#logDate').addEventListener('change',e=>{selectedLogDate=e.target.value||localISO();renderDailyLog();});$('#previousDate').addEventListener('click',()=>{selectedLogDate=addDays(selectedLogDate,-1);renderDailyLog();});$('#nextDate').addEventListener('click',()=>{selectedLogDate=addDays(selectedLogDate,1);renderDailyLog();});$('#goToday').addEventListener('click',()=>{selectedLogDate=localISO();renderDailyLog();});
  $('#addExtraTop').addEventListener('click',()=>showExtraModal(selectedLogDate));
  $('#dailyNote').addEventListener('input',e=>{state.notes[selectedLogDate]=e.target.value;saveState();$('#noteSaveHint').textContent='Saved';});
  document.addEventListener('change',e=>{
    const done=e.target.closest('[data-task-done]');if(done){updateTaskCompletion(done.dataset.taskDone,done.checked,done.dataset.completionDate||localISO());return;}
    const completionDate=e.target.closest('[data-task-date]');if(completionDate){const id=completionDate.dataset.taskDate;state.progress[id]={...progressFor(id),completedOn:completionDate.value};saveState();renderDailyLog();return;}
    const extra=e.target.closest('[data-extra-done]');if(extra){const list=state.extras[selectedLogDate]||[];const item=list.find(x=>x.id===extra.dataset.extraDone);if(item)item.done=extra.checked;saveState();renderAll();return;}
  });
  document.addEventListener('click',e=>{
    const resource=e.target.closest('[data-open-resource]');if(resource){e.preventDefault();openResource(resource.dataset.openResource);return;}
    const move=e.target.closest('[data-move-task]');if(move){showMoveModal(move.dataset.moveTask,Number(move.dataset.fromDay));return;}
    const del=e.target.closest('[data-delete-extra]');if(del){state.extras[selectedLogDate]=(state.extras[selectedLogDate]||[]).filter(x=>x.id!==del.dataset.deleteExtra);saveState();renderDailyLog();toast('Extra work entry removed.');return;}
    const prompt=e.target.closest('[data-copy-prompt]');if(prompt){copyText(decodeURIComponent(prompt.dataset.copyPrompt));return;}
  });
  $('#applyStartDate').addEventListener('click',applyStartDate);$('#resetProgress').addEventListener('click',resetProgress);$('#resetRoadmap').addEventListener('click',resetRoadmap);$('#loadDemoData').addEventListener('click',loadDemoData);
  $('#settingsBackup').addEventListener('click',exportBackup);
  $('#backupImport').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{await importBackup(file);}catch(err){toast(err.message);}e.target.value='';});
  $('#connectFirebase').addEventListener('click',()=>connectFirebase($('#firebaseConfigInput').value));$('#signInButton').addEventListener('click',signIn);$('#signUpButton').addEventListener('click',signUp);$('#signOutButton').addEventListener('click',signOut);$('#verifyEmailButton').addEventListener('click',refreshVerification);
  $('#enableBrowserNotifications').addEventListener('click',enableBrowserNotifications);$('#disableBrowserNotifications').addEventListener('click',disableBrowserNotifications);$('#enablePushButton').addEventListener('click',enablePushNotifications);$('#disablePushButton').addEventListener('click',disablePushNotifications);$('#saveEmailReminder').addEventListener('click',saveEmailPreference);
  $('#notificationTime').addEventListener('change',()=>{state.settings.notificationTime=$('#notificationTime').value;saveState();updateReminderUI();});
  $('#vapidKey').addEventListener('change',()=>{state.settings.vapidKey=$('#vapidKey').value.trim();saveState();});
  $('#resourceSearch').addEventListener('input',renderResources);
  $('#globalImport').addEventListener('change',async e=>{const f=e.target.files?.[0];if(f){try{await importBackup(f);}catch(err){toast(err.message);}e.target.value='';}});
}

async function init() {
  document.documentElement.dataset.theme=state.theme||'dark';
  if(state.config)buildPlan();
  if(state.firebaseConfig){$('#firebaseConfigInput').value=JSON.stringify(state.firebaseConfig,null,2);await connectFirebase(JSON.stringify(state.firebaseConfig));}
  bindEvents();renderAll();
  $('#newStartDate').value=state.config?.startDate||'';
  try{if('serviceWorker'in navigator)swRegistration=await navigator.serviceWorker.register('./sw.js',{scope:'./'});}catch(e){console.warn('Service worker unavailable in this context.',e);}
  setInterval(checkLocalReminder,15000);
  if(!state.config){setTimeout(openWizard,250);}
}
init();
