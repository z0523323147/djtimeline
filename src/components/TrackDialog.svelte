<script lang="ts">
 import {tick} from 'svelte';
 import {genreColors} from '../lib/genre-color-store';
 import {genreColor} from '../lib/genre-colors';
 import {clockMinute,formatTime,suggestedStartDay,type newTrackTiming,type PlanEvent} from '../lib/documents';
 export let genres:string[]=[];
 /** Genres already used in the open plan; suggested first. */
 export let planGenres:string[]=[];
 export let draftKey='party-map-track-draft';
 let sourceUntimed=false;
 export let onSave:(input:{uid?:string;title:string;genre:string;start?:number;end?:number;peak:boolean;download:boolean;idea:boolean})=>void;
 let dialog:HTMLDialogElement;let nameInput:HTMLInputElement;
 let uid:string|undefined,title='',genre='',start='',end='',day=0,endDay=0,peak=false,download=false,idea=false,error='';
 type Draft = {title:string;genre:string;start:string;end:string;day:number;endDay:number;peak:boolean;download:boolean;idea:boolean;manualDay:boolean;manualEndDay:boolean};
 let draft:Draft|null=null, touched=false, manualDay=false, manualEndDay=false;
 let reference:number|undefined;
 const days = [0,1,2,3,4,5,6,7];
 let suggestions=false,index=0;
 const unique=(list:string[])=>[...new Map(list.filter(g=>g&&g!=='Unspecified').map(g=>[g.trim().toLocaleLowerCase(),g.trim()])).values()];
 const matching=(list:string[],typed:string)=>list.filter(g=>!typed||g.toLocaleLowerCase().includes(typed.toLocaleLowerCase())).sort((a,b)=>Number(!a.toLocaleLowerCase().startsWith(typed.toLocaleLowerCase()))-Number(!b.toLocaleLowerCase().startsWith(typed.toLocaleLowerCase()))||a.localeCompare(b));
 $: inPlan=matching(unique(planGenres),genre).slice(0,8);
 $: inOther=matching(unique(genres).filter(g=>!unique(planGenres).some(p=>p.toLocaleLowerCase()===g.toLocaleLowerCase())),genre).slice(0,Math.max(3,8-inPlan.length));
 $: options=[...inPlan,...inOther];
 async function show(){
  error='';suggestions=false;touched=false;
  dialog.showModal();await tick();nameInput.focus();
 }
 export function open(event:PlanEvent|undefined,context:{genre:string;peak:boolean}){
  if(event?.kind!=='song')return;
  uid=event.uid;sourceUntimed=!event.timing;reference=undefined;manualDay=true;
  title=event.title;genre=event.timing?.genre??event.genreOverride??context.genre;
  const savedEnd=event.timing?.end;
  start=event.timing?formatTime(event.timing.start):'';
  day=event.timing?Math.floor(event.timing.start/1440):0;
  end=savedEnd===undefined?'':formatTime(savedEnd);
  endDay=savedEnd===undefined?day:Math.floor(savedEnd/1440);
  manualEndDay=savedEnd!==undefined;
  peak=context.peak;download=event.isToDownload;idea=event.isMyIdea;
  return show();
 }
 export function add(defaults:ReturnType<typeof newTrackTiming>){
  uid=undefined;sourceUntimed=false;reference=defaults.reference;
  if(!draft){
   try{
    const saved=JSON.parse(localStorage.getItem(draftKey)??'null');
    const validTime=(value:unknown)=>typeof value==='string'&&(!value||/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value));
    if(saved&&typeof saved.title==='string'&&typeof saved.genre==='string'&&validTime(saved.start)&&validTime(saved.end)&&days.includes(saved.day)&&days.includes(saved.endDay))draft=saved;
   }catch{}
  }
  title=draft?.title??'';genre=draft?.genre??'';start=draft?.start??defaults.start;end=draft?.end??'';
  day=draft?.day??defaults.day;endDay=draft?.endDay??day;
  manualDay=draft?.manualDay??Boolean(draft);manualEndDay=draft?.manualEndDay??Boolean(draft);
  peak=Boolean(draft?.peak);download=Boolean(draft?.download);idea=Boolean(draft?.idea);
  return show();
 }
 function suggestEndDay(){
  if(!manualEndDay)endDay=end&&start?Math.max(day,suggestedStartDay(end,clockMinute(start,day))):day;
 }
 function changeStart(value:string){
  start=value;
  if(!manualDay&&start)day=suggestedStartDay(start,reference);
  suggestEndDay();
 }
 function choose(value:string){genre=value;suggestions=false;index=0;touched=true;}
 function keys(e:KeyboardEvent){
  if(e.key==='ArrowDown'){e.preventDefault();suggestions=true;index=Math.min(index+1,options.length-1);}
  if(e.key==='ArrowUp'){e.preventDefault();suggestions=true;index=Math.max(0,index-1);}
  if(e.key==='Enter'&&suggestions&&options.length){e.preventDefault();choose(options[index]??options[0]);}
  if(e.key==='Escape'&&suggestions){e.preventDefault();e.stopPropagation();suggestions=false;}
 }
 function cancel(){
  if(!uid&&touched){
   draft={title,genre,start,end,day,endDay,peak,download,idea,manualDay,manualEndDay};
   try{localStorage.setItem(draftKey,JSON.stringify(draft));}catch{}
  }
  dialog.close();
 }
 function submit(){try{if(end&&!start)throw new Error('Set an exact start before adding an end time.');onSave({uid,title,genre,...(start?{start:clockMinute(start,day)}:{}),...(end?{end:clockMinute(end,endDay)}:{}),peak,download,idea});if(!uid){draft=null;try{localStorage.removeItem(draftKey);}catch{}}dialog.close();}catch(e){error=(e as Error).message;}}
</script>
<dialog class="track-dialog" bind:this={dialog} aria-labelledby="track-dialog-title" oncancel={e=>{e.preventDefault();cancel();}}>
 <form oninput={()=>touched=true} onsubmit={e=>{e.preventDefault();submit();}}>
  <div class="dialog-heading"><h2 id="track-dialog-title">{uid?'Edit track':'Add track'}</h2><button type="button" aria-label="Close track editor" onclick={cancel}>×</button></div>
  <label for="track-name">Track name</label><input id="track-name" bind:this={nameInput} bind:value={title} dir="auto" required maxlength="500" autocomplete="off"/>
  <div class="genre-field"><label for="track-genre">Genre</label><input id="track-genre" bind:value={genre} required maxlength="120" dir="auto" role="combobox" aria-autocomplete="list" aria-expanded={suggestions&&options.length>0} aria-controls="genre-options" aria-activedescendant={suggestions&&options.length?'genre-option-'+index:undefined} autocomplete="off" onfocus={()=>{suggestions=true;index=0;}} oninput={()=>{suggestions=true;index=0;}} onkeydown={keys}/>
   {#if suggestions&&options.length}<ul id="genre-options" role="listbox" aria-label="Existing genres">{#each options as option,i}{#if i===0&&inPlan.length}<li class="genre-group-label" role="presentation">In this plan</li>{/if}{#if i===inPlan.length&&inOther.length}<li class="genre-group-label" role="presentation">{inPlan.length?'Your other plans':'Your plans'}</li>{/if}<li id={'genre-option-'+i} role="option" aria-selected={i===index}><button type="button" tabindex="-1" onmousedown={e=>e.preventDefault()} onclick={()=>choose(option)}><i class="dot" style={'--color:'+genreColor(option,$genreColors)} aria-hidden="true"></i><span dir="auto">{option}</span></button></li>{/each}</ul>{/if}
  </div>
  {#if sourceUntimed}<p>Leave start blank to keep the original timing from your notes.</p>{/if}
  <div class="time-fields"><div><label for="track-start">Start time</label><input id="track-start" type="time" value={start} oninput={e=>changeStart(e.currentTarget.value)} required={!sourceUntimed} dir="ltr" onfocus={()=>suggestions=false}/></div><div><label for="track-end">End time <span>(optional)</span></label><input id="track-end" type="time" value={end} oninput={e=>{end=e.currentTarget.value;suggestEndDay();}} dir="ltr" onfocus={()=>suggestions=false}/></div></div>
  <div class="time-fields"><div><label for="track-day">Start day</label><select id="track-day" dir="ltr" value={day} onchange={e=>{day=Number(e.currentTarget.value);manualDay=true;touched=true;suggestEndDay();}}>{#each days as d}<option value={d}>{d===0?'First day':'+ '+d+(d===1?' day':' days')}</option>{/each}</select></div><div><label for="track-end-day">End day</label><select id="track-end-day" dir="ltr" value={endDay} onchange={e=>{endDay=Number(e.currentTarget.value);manualEndDay=true;touched=true;}}>{#each days as d}<option value={d}>{d===0?'First day':'+ '+d+(d===1?' day':' days')}</option>{/each}</select></div></div>
  <div class="song-flags"><label><input type="checkbox" bind:checked={peak}/>Peak</label><label><input type="checkbox" bind:checked={download}/>Download</label><label><input type="checkbox" bind:checked={idea}/>Idea</label></div>
  {#if error}<p class="account-error" role="alert">{error}</p>{/if}
  <div class="dialog-actions"><button type="button" onclick={cancel}>Cancel</button><button class="primary" type="submit">{uid?'Save track':'Add track'}</button></div>
 </form>
</dialog>
