const icons={home:'<path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',dumbbell:'<path d="M6 7v10M3 9v6m15-8v10m3-8v6M6 12h12M2 12h1m18 0h1"/>',chart:'<path d="M4 19V9m6 10V5m6 14v-7m5 7H2"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',bolt:'<path d="m13 2-8 12h7l-1 8 8-12h-7z"/>',arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',flame:'<path d="M12 22c4 0 7-3 7-7 0-3-2-6-5-9 0 3-2 4-3 4 1-4-1-7-3-8 0 5-3 7-3 12 0 4 3 8 7 8z"/>',chevron:'<path d="m9 5 7 7-7 7"/>',trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 1v5m-4 2h8"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',back:'<path d="m15 18-6-6 6-6"/>'};
icons.search='<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>';icons.edit='<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/>';
document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[el.dataset.icon]}</svg>`});

let exercises=[
  {name:'Panca piana bilanciere',muscle:'PETTO',sets:4,reps:8,weight:70},
  {name:'Lat machine presa larga',muscle:'SCHIENA',sets:4,reps:10,weight:60},
  {name:'Shoulder press manubri',muscle:'SPALLE',sets:3,reps:10,weight:22},
  {name:'Rematore al cavo',muscle:'SCHIENA',sets:3,reps:12,weight:50},
  {name:'Croci ai cavi',muscle:'PETTO',sets:3,reps:12,weight:15},
  {name:'Alzate laterali',muscle:'SPALLE',sets:3,reps:15,weight:10}
];
const defaultExercises=exercises.map(x=>({...x}));let currentWorkoutName='Upper Body Strength';
const baseHistory=[
  {name:'Lower Body Power',date:'Ieri, 18:30',time:'62 min'},
  {name:'Push Â· Ipertrofia',date:'18 ago, 17:45',time:'54 min'},
  {name:'Pull Â· Forza',date:'16 ago, 10:15',time:'58 min'}
];
let currentExercise=0,sessionSeconds=0,sessionInterval,restInterval,restSeconds=90;
const $=selector=>document.querySelector(selector);
const pad=n=>String(n).padStart(2,'0');
const saved=JSON.parse(localStorage.getItem('formaData')||'{}');

function renderWeek(){
  const labels=['L','M','M','G','V','S','D'], today=(new Date().getDay()+6)%7;
  $('#weekDays').innerHTML=labels.map((label,i)=>`<div class="day ${i<today?'done':''} ${i===today?'today':''} ${i>today?'rest':''}">${label}<span>${i<today?'âœ“':i+18}</span></div>`).join('');
}
function renderHistory(){
  const plans=(saved.plans||[]).map(p=>({name:p.name,date:'Scheda personalizzata',time:'Avvia â†’',exercises:p.exercises.length,planId:p.id}));const history=[...plans,...(saved.history||[]),...baseHistory];
  $('#workoutHistory').innerHTML=history.slice(0,5).map(item=>`<article class="history-item ${item.planId?'launch-plan':''}" ${item.planId?`data-plan-id="${item.planId}"`:''}><div class="history-icon"><svg viewBox="0 0 24 24">${icons.dumbbell}</svg></div><div><strong>${item.name}</strong><small>${item.date} Â· ${item.exercises||6} esercizi</small></div><span>${item.time}</span></article>`).join('');
  document.querySelectorAll('[data-plan-id]').forEach(el=>el.onclick=()=>{const plan=(saved.plans||[]).find(p=>p.id===Number(el.dataset.planId));if(plan){exercises=plan.exercises;currentWorkoutName=plan.name;$('#workoutOverlay h2').textContent=plan.name;currentExercise=0;sessionSeconds=0;openWorkout()}});
  $('#workoutCount').textContent=12+(saved.history?.length||0);
}
function renderExercise(){
  const ex=exercises[currentExercise];
  $('#exercisePosition').textContent=`ESERCIZIO ${currentExercise+1} DI ${exercises.length}`;
  $('#exerciseNumber').textContent=pad(currentExercise+1);
  $('#exerciseMuscle').textContent=ex.muscle;$('#exerciseName').textContent=ex.name;
  $('#exerciseGoal').textContent=`${ex.sets} serie Ã— ${ex.reps} ripetizioni`;
  $('#sessionProgress').style.width=`${((currentExercise+1)/exercises.length)*100}%`;
  $('#setsContainer').innerHTML=Array.from({length:ex.sets},(_,i)=>`<div class="set-row"><span class="set-index">${pad(i+1)}</span><input type="number" value="${ex.weight}" aria-label="Peso serie ${i+1}"><input type="number" value="${ex.reps}" aria-label="Ripetizioni serie ${i+1}"><button class="check-set" aria-label="Completa serie">âœ“</button></div>`).join('');
  $('#previousExercise').disabled=currentExercise===0;
  $('#nextExercise span').textContent=currentExercise===exercises.length-1?'Termina allenamento':'Prossimo esercizio';
  document.querySelectorAll('.check-set').forEach(btn=>btn.addEventListener('click',()=>{btn.classList.toggle('done');if(btn.classList.contains('done'))startRest();}));
}
function startRest(){clearInterval(restInterval);restSeconds=90;$('#restBox').classList.add('show');updateRest();restInterval=setInterval(()=>{restSeconds--;updateRest();if(restSeconds<=0){clearInterval(restInterval);$('#restBox').classList.remove('show');showToast('Recupero terminato â€” si riparte!');}},1000)}
function updateRest(){$('#restTimer').textContent=`${pad(Math.floor(restSeconds/60))}:${pad(restSeconds%60)}`}
function showToast(message){const toast=$('#toast');toast.textContent=message;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2600)}
function openWorkout(){$('#workoutOverlay').classList.add('open');$('#workoutOverlay').setAttribute('aria-hidden','false');document.body.style.overflow='hidden';renderExercise();sessionInterval=setInterval(()=>{sessionSeconds++;$('#sessionTimer').textContent=`${pad(Math.floor(sessionSeconds/60))}:${pad(sessionSeconds%60)}`},1000)}
function closeWorkout(){clearInterval(sessionInterval);clearInterval(restInterval);$('#workoutOverlay').classList.remove('open');$('#workoutOverlay').setAttribute('aria-hidden','true');document.body.style.overflow=''}
function finishWorkout(){
  clearInterval(sessionInterval);const mins=Math.max(1,Math.floor(sessionSeconds/60));
  saved.history=saved.history||[];saved.history.unshift({name:currentWorkoutName,date:'Oggi',time:`${mins} min`,exercises:exercises.length});
  localStorage.setItem('formaData',JSON.stringify(saved));closeWorkout();renderHistory();showToast('Allenamento completato. Ottimo lavoro!');currentExercise=0;sessionSeconds=0;
}

const exerciseLibrary=[
  {id:1,name:'Panca piana bilanciere',muscle:'Petto',equipment:'Bilanciere',weight:70},{id:2,name:'Panca inclinata manubri',muscle:'Petto',equipment:'Manubri',weight:24},{id:3,name:'Croci ai cavi',muscle:'Petto',equipment:'Cavi',weight:15},{id:4,name:'Push-up',muscle:'Petto',equipment:'Corpo libero',weight:0},
  {id:5,name:'Lat machine presa larga',muscle:'Schiena',equipment:'Macchinario',weight:60},{id:6,name:'Rematore bilanciere',muscle:'Schiena',equipment:'Bilanciere',weight:50},{id:7,name:'Pulley basso',muscle:'Schiena',equipment:'Cavi',weight:55},{id:8,name:'Trazioni alla sbarra',muscle:'Schiena',equipment:'Corpo libero',weight:0},
  {id:9,name:'Military press',muscle:'Spalle',equipment:'Bilanciere',weight:35},{id:10,name:'Shoulder press manubri',muscle:'Spalle',equipment:'Manubri',weight:22},{id:11,name:'Alzate laterali',muscle:'Spalle',equipment:'Manubri',weight:10},{id:12,name:'Face pull',muscle:'Spalle',equipment:'Cavi',weight:20},
  {id:13,name:'Squat con bilanciere',muscle:'Gambe',equipment:'Bilanciere',weight:80},{id:14,name:'Leg press',muscle:'Gambe',equipment:'Macchinario',weight:140},{id:15,name:'Affondi camminati',muscle:'Gambe',equipment:'Manubri',weight:18},{id:16,name:'Leg curl',muscle:'Gambe',equipment:'Macchinario',weight:45},{id:17,name:'Calf raise',muscle:'Gambe',equipment:'Macchinario',weight:60},
  {id:18,name:'Curl bilanciere EZ',muscle:'Braccia',equipment:'Bilanciere',weight:25},{id:19,name:'Curl a martello',muscle:'Braccia',equipment:'Manubri',weight:12},{id:20,name:'Pushdown tricipiti',muscle:'Braccia',equipment:'Cavi',weight:25},{id:21,name:'French press',muscle:'Braccia',equipment:'Manubrio',weight:18},
  {id:22,name:'Plank',muscle:'Core',equipment:'Corpo libero',weight:0},{id:23,name:'Crunch al cavo',muscle:'Core',equipment:'Cavi',weight:25},{id:24,name:'Ab wheel',muscle:'Core',equipment:'Ruota',weight:0}
];
let draft=[],activeFilter='Tutti';
function openBuilder(){renderFilters();renderCatalog();renderDraft();$('#builderOverlay').classList.add('open');document.body.style.overflow='hidden'}
function closeBuilder(){ $('#builderOverlay').classList.remove('open');document.body.style.overflow='' }
function renderFilters(){const groups=['Tutti',...new Set(exerciseLibrary.map(x=>x.muscle))];$('#muscleFilters').innerHTML=groups.map(x=>`<button class="filter-chip ${x===activeFilter?'active':''}" data-muscle="${x}">${x}</button>`).join('');document.querySelectorAll('[data-muscle]').forEach(b=>b.onclick=()=>{activeFilter=b.dataset.muscle;renderFilters();renderCatalog()})}
function renderCatalog(){const q=$('#exerciseSearch').value.toLowerCase();const list=exerciseLibrary.filter(x=>(activeFilter==='Tutti'||x.muscle===activeFilter)&&x.name.toLowerCase().includes(q));$('#exerciseCatalog').innerHTML=list.map(x=>`<article class="exercise-card ${draft.some(d=>d.id===x.id)?'selected':''}"><span class="muscle-icon">${x.muscle.slice(0,2).toUpperCase()}</span><div><strong>${x.name}</strong><small>${x.muscle} Â· ${x.equipment}</small></div><button class="add-exercise" data-add="${x.id}" aria-label="Aggiungi">${draft.some(d=>d.id===x.id)?'âœ“':'+'}</button></article>`).join('')||'<p>Nessun esercizio trovato.</p>';document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>toggleExercise(Number(b.dataset.add)))}
function toggleExercise(id){const i=draft.findIndex(x=>x.id===id);if(i>=0)draft.splice(i,1);else{const x=exerciseLibrary.find(x=>x.id===id);draft.push({...x,sets:3,reps:10})}renderCatalog();renderDraft()}
function renderDraft(){
  $('#selectedCount').textContent=`${draft.length} ${draft.length===1?'esercizio':'esercizi'}`;$('#emptyDraft').style.display=draft.length?'none':'';$('#savePlan').disabled=!draft.length;$('#estimatedTime').textContent=`${draft.reduce((n,x)=>n+x.sets*3,0)} min`;
  $('#selectedExercises').innerHTML=draft.map((x,i)=>`<article class="selected-item"><div class="selected-top"><span>${pad(i+1)}</span><strong>${x.name}</strong><button class="remove-exercise" data-remove="${x.id}" aria-label="Rimuovi">Ã—</button></div><div class="selected-settings"><label>SERIE<input data-field="sets" data-id="${x.id}" type="number" min="1" max="10" value="${x.sets}"></label><label>REPS<input data-field="reps" data-id="${x.id}" type="number" min="1" max="50" value="${x.reps}"></label><label>KG<input data-field="weight" data-id="${x.id}" type="number" min="0" value="${x.weight}"></label></div></article>`).join('');
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>toggleExercise(Number(b.dataset.remove)));document.querySelectorAll('[data-field]').forEach(input=>input.onchange=()=>{const x=draft.find(x=>x.id===Number(input.dataset.id));x[input.dataset.field]=Math.max(0,Number(input.value));renderDraft()});
}
function saveCustomPlan(name){saved.plans=saved.plans||[];saved.plans.unshift({id:Date.now(),name,exercises:draft.map(x=>({...x,muscle:x.muscle.toUpperCase()})),created:new Date().toISOString()});localStorage.setItem('formaData',JSON.stringify(saved));draft=[];$('#nameOverlay').classList.remove('open');closeBuilder();renderHistory();showToast(`Scheda â€œ${name}â€ creata`)}

$('#todayLabel').textContent=new Intl.DateTimeFormat('it-IT',{weekday:'long',day:'numeric',month:'long'}).format(new Date()).toUpperCase();
$('#createPlan').onclick=openBuilder;$('#closeBuilder').onclick=closeBuilder;$('#exerciseSearch').oninput=renderCatalog;$('#savePlan').onclick=()=>{$('#nameOverlay').classList.add('open');setTimeout(()=>$('#planName').focus(),100)};$('#cancelName').onclick=()=>$('#nameOverlay').classList.remove('open');$('#nameForm').onsubmit=e=>{e.preventDefault();saveCustomPlan($('#planName').value.trim());$('#planName').value=''};
$('#startWorkout').addEventListener('click',()=>{exercises=defaultExercises.map(x=>({...x}));currentWorkoutName='Upper Body Strength';$('#workoutOverlay h2').textContent=currentWorkoutName;currentExercise=0;sessionSeconds=0;openWorkout()});$('#closeWorkout').addEventListener('click',closeWorkout);
$('#skipRest').addEventListener('click',()=>{clearInterval(restInterval);$('#restBox').classList.remove('show')});
$('#previousExercise').addEventListener('click',()=>{if(currentExercise>0){currentExercise--;renderExercise()}});
$('#nextExercise').addEventListener('click',()=>{if(currentExercise<exercises.length-1){currentExercise++;renderExercise()}else finishWorkout()});
document.querySelectorAll('.nav-item,[data-view-link]').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));const target=btn.dataset.view||btn.dataset.viewLink;document.querySelector(`.nav-item[data-view="${target}"]`)?.classList.add('active');if(target==='workouts')openBuilder();else showToast(target==='home'?'Dashboard':target==='progress'?'Statistiche e progressi':'Profilo atleta')}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#workoutOverlay').classList.contains('open'))closeWorkout()});
renderWeek();renderHistory();

