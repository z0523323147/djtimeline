<script lang="ts">
  import { onMount, tick } from 'svelte';
  import type { AccountService, AccountUser, PrivatePlan } from '../lib/account';
  import { accountError } from '../lib/account';
  import { blankDocument, documentModel, songEvent, validateDocument, type PlanDocument, type PlanEvent } from '../lib/documents';
  import { emptyFilters } from '../lib/search';
  import { copyTitle } from '../lib/clipboard';
  import BackToTimeline from '../components/BackToTimeline.svelte';
  import TrackDialog from '../components/TrackDialog.svelte';
  import GenreColorsDialog from '../components/GenreColorsDialog.svelte';
  import {planSync} from '../lib/plan-sync';
  import {downloadBackup,type BackupPlan} from '../lib/backups';
  import {readPlanImport} from '../lib/plan-import';
  import {notesText,textFileName} from '../lib/export-text';
  import {putTrack,eventForTrack,alignNoteClock,formatTime,newTrackTiming} from '../lib/documents';
  import type { Track } from '../lib/parser';
  import PartyPage from './PartyPage.svelte';
  import TracksPage from './TracksPage.svelte';
  export let service: AccountService;
  export let user: AccountUser;
  export let plan: PrivatePlan;
  export let onOpen: (plan:PrivatePlan)=>void;
  export let onBack: () => void;
  export let knownGenres:string[]=[];
  export let onChanged:()=>void=()=>{};
  export let onDirty: (dirty: boolean) => void;
  let document = blankDocument(), revision = 0, loading = true, saving = false, dirty = false, conflict = false;
  let error = '', status = '', storageAvailable = true, alive = true;
  let pending: {id:string;revision:number;document:PlanDocument} | null = null;
  let selected = 0, allTracks = false, filters = emptyFilters();
  let rulerFocused = false;
  let rulerSelection = false, fullScalePinned = false;
  let navigationToken = 0;
  let heading: HTMLHeadingElement | undefined;
  let importDialog:HTMLDialogElement | undefined;
  let importText='', importName='', importNew=true, importError='';
  let importDoc:PlanDocument|null=null, importId:string|null=null;
  let importPlans:BackupPlan[]|null=null, importPick=0;
  let exportDialog:HTMLDialogElement|undefined, exportFormat:'json'|'txt'='json';
  let copyOperation:{id:string;document:PlanDocument}|null=null;
  let undoImport:PlanDocument|null=null;
  let undo:{event:PlanEvent;previous:string|null;next:string|null}|null=null;
  let menuOpen=false, renaming=false, renameName=plan.name;
  let trackDialog:TrackDialog;let colorsDialog:GenreColorsDialog;let clockDialog:HTMLDialogElement;
  const sync=planSync(service,user,plan.id);
  let genre = '', time = '', title = '', destination = '', peak = false, download = false, idea = false;
  const draftKey = `party-map-draft-${user.id}-${plan.id}`;
  $: model = documentModel(document);
  $: genres = document.events.filter(e=>e.kind==='genre');
  function refreshSync(){if(!alive)return;if(sync.state){const anchor=model.sections[selected]?.tracks[0]?.uid;document=sync.state.document;if(anchor){const updated=documentModel(document).tracks.find(t=>t.uid===anchor);if(updated)selected=updated.sectionId;}revision=sync.state.revision;dirty=sync.state.dirty;}saving=sync.saving;conflict=sync.conflict;error=sync.error;status=sync.status;storageAvailable=sync.storageAvailable;onDirty(dirty&&!storageAvailable);if(!dirty)onChanged();}
  function commit(next:PlanDocument){sync.commit(next);refreshSync();}
  async function load(restore=true){loading=true;error='';try{if(restore)await sync.load();else await sync.discardAndReload();refreshSync();}catch(e){error=accountError(e);}finally{loading=false;}}
  onMount(()=>{alive=true;const stop=sync.subscribe(refreshSync);void load();const refresh=()=>void sync.refresh();const poll=setInterval(refresh,15000);window.addEventListener('focus',refresh);const guard=(e:BeforeUnloadEvent)=>{if(dirty&&!storageAvailable){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',guard);return()=>{clearInterval(poll);window.removeEventListener('focus',refresh);alive=false;stop();window.removeEventListener('beforeunload',guard);onDirty(false);};});
  async function saveDocument(){await sync.flush();refreshSync();}
  function saveTrack(input:Parameters<typeof putTrack>[1]){const next=putTrack(document,input);commit(next);const track=documentModel(next).tracks.find(t=>t.uid===(input.uid??next.events.at(-1)?.uid));selected=track?.sectionId??0;allTracks=false;filters=emptyFilters();}
  function addTrack(current = model) { void trackDialog.add(newTrackTiming(current, new Date())); }
  function chooseNoteClock(afternoon:boolean) {
    const aligned = alignNoteClock(document, afternoon);
    commit(aligned);
    clockDialog.close();
    addTrack(documentModel(aligned));
  }
  function findEvent(id:number){const track=model.tracks.find(t=>t.id===id);return track?eventForTrack(document,track):undefined;}
  function correct(id:number,value:string) {
    const event=findEvent(id);if(!event)return;
    commit({...document,events:document.events.map(e=>e.uid===event.uid && e.kind==='song'?{...e,title:value}:e)});
  }
  function updateFlags(id:number,flags:{isBanger:boolean;isToDownload:boolean;isMyIdea:boolean}) { const e=findEvent(id);if(e)commit({...document,events:document.events.map(record=>record.uid===e.uid && record.kind==='song'?{...record,...flags,peakOverride:flags.isBanger}:record)}); }
  function removeSong(id:number) {const e=findEvent(id);if(e){const index=document.events.findIndex(record=>record.uid===e.uid);undo={event:structuredClone(e),previous:document.events[index-1]?.uid??null,next:document.events[index+1]?.uid??null};commit({...document,events:document.events.filter(record=>record.uid!==e.uid)});}}
  function undoRemoval(){if(!undo)return;const events=[...document.events];let index=events.findIndex(e=>e.uid===undo!.next);if(index<0){const previous=events.findIndex(e=>e.uid===undo!.previous);index=previous<0?events.length:previous+1;}events.splice(index,0,undo.event);commit({...document,events});undo=null;}
  async function rename() {if(!renameName.trim() || saving)return;saving=true;try{await service.renamePlan(plan.id,renameName.trim());if(alive){plan={...plan,name:renameName.trim()};renaming=false;status='Plan renamed';onChanged();}}catch(e){if(alive)error=accountError(e);}finally{if(alive)saving=false;}}
  async function select(id:number){
    selected=id;navigationToken++;rulerFocused=true;rulerSelection=true;fullScalePinned=false;allTracks=false;filters=emptyFilters();await tick();
    const parent=heading?.closest<HTMLElement>('.cloud-plan');
    const dock=parent?.querySelector('.timeline-dock');
    if(dock)parent?.style.setProperty('--timeline-offset',(dock.getBoundingClientRect().height+16)+'px');
    const chapter=parent?.querySelector<HTMLElement>(`[data-chapter-id="${id}"]`);
    const target=chapter??heading;
    target?.scrollIntoView({block:'start',behavior:'instant'});target?.focus({preventScroll:true});
  }
  function followSection(id:number){selected=id;rulerSelection=true;if(!fullScalePinned)rulerFocused=true;}
  function toggleScale(){rulerFocused=!rulerFocused;fullScalePinned=!rulerFocused;}
  async function copy(track:Track){try{await copyTitle(track.title);status='Track name copied.';}catch{error='Copy unavailable. Select the track name and copy it manually.';}}
  async function copyAsPlan() {
    if(saving)return;
    copyOperation ??= {id:crypto.randomUUID(),document:structuredClone(document)};
    saving=true;error='';
    try {const created=await service.createPlanDocument(copyOperation.id,(plan.name+' copy').slice(0,120),user.id,copyOperation.document);if(alive){onDirty(false);onOpen(created);}}
    catch(e){if(alive)error=accountError(e);}finally{if(alive)saving=false;}
  }
  function resetImportPreview(){importDoc=null;importId=null;importPlans=null;importPick=0;}
  /** JSON plan files always become a new plan; notes may replace this plan or become a new one. */
  function previewImport(){
    resetImportPreview();
    try{
      const parsed=readPlanImport(importText);
      if(parsed.kind==='json'){importPlans=parsed.plans;pickImportPlan(parsed.plans.findIndex(p=>documentModel(p.document).tracks.length));}
      else importDoc=parsed.document;
      importError='';importId=crypto.randomUUID();
    }catch(e){importError=accountError(e);resetImportPreview();}
  }
  function pickImportPlan(index:number){if(!importPlans)return;importPick=index;importDoc=importPlans[index].document;importName=importPlans[index].name;importNew=true;importId=crypto.randomUUID();}
  async function readImport(e:Event){const file=(e.currentTarget as HTMLInputElement).files?.[0];if(!file)return;if(file.size>20000000){importError='Choose a file smaller than 20 MB.';return;}try{importText=await file.text();importError='';previewImport();}catch{importError='Could not read file.';}}
  async function applyImport(){
    if(!importDoc || saving)return;
    if(importNew||importPlans){saving=true;importError='';try{const created=await service.createPlanDocument(importId!,importName.trim(),user.id,importDoc);if(alive){importDialog?.close();onOpen(created);}}catch(e){if(alive)importError=accountError(e);}finally{if(alive)saving=false;}}
    else{undo=null;undoImport=structuredClone(document);try{localStorage.setItem('party-map-before-import-'+user.id+'-'+plan.id,JSON.stringify({name:plan.name,document}));}catch{downloadBackup([{name:plan.name,document}],'party-map-before-import.json');}commit({...importDoc,version:document.version===2?2:importDoc.version});importDialog?.close();selected=0;filters=emptyFilters();}
  }
  function openExport(){menuOpen=false;exportFormat='json';exportDialog?.showModal();}
  /** JSON keeps everything and imports back; .txt is the notes format. */
  function exportPlan(){
    const base=textFileName(plan.name,[]).replace(/[.]txt$/,'');
    if(exportFormat==='json')downloadBackup([{name:plan.name,document,pending:dirty}],base+'.json');
    else{const url=URL.createObjectURL(new Blob([notesText(model.tracks)],{type:'text/plain;charset=utf-8'}));const a=window.document.createElement('a');a.href=url;a.download=base+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
    exportDialog?.close();
  }

</script>
<section class="cloud-plan" aria-labelledby="cloud-plan-title">
  <div class="plan-toolbar"><div><h2 id="cloud-plan-title" dir="auto">{plan.name}</h2><p role="status">{status}</p></div><div class="header-actions"><button onclick={onBack}>My plans</button>{#if dirty && error}<button disabled={saving || conflict || loading} onclick={saveDocument}>{saving?'Saving…':'Retry save'}</button>{/if}<button class="add-track-button" disabled={loading||!sync.state} onclick={()=>{if(document.events.some(e=>e.kind==='time')&&!model.clock24)clockDialog.showModal();else addTrack();}}>+ Add track</button><details class="plan-actions" bind:open={menuOpen}><summary aria-label="More plan actions">More</summary><div><button onclick={()=>{menuOpen=false;renaming=!renaming;}} disabled={loading || saving}>Rename plan</button><button disabled={loading || dirty || saving} onclick={()=>{menuOpen=false;importText='';resetImportPreview();importError='';importNew=true;importName=plan.name+' imported';importDialog?.showModal();}}>Import plan</button><button onclick={openExport} disabled={loading}>Export plan…</button><button onclick={()=>{menuOpen=false;colorsDialog.open();}}>Genre colors</button></div></details></div></div>
  {#if renaming}<form class="new-plan-form" onsubmit={e=>{e.preventDefault();void rename();}}><div><label for="rename-name">Plan name</label><input id="rename-name" bind:value={renameName} maxlength="120" required dir="auto"/></div><button type="submit" disabled={saving}>Save name</button><button type="button" onclick={()=>renaming=false}>Cancel</button></form>{/if}
  {#if undoImport}<button onclick={()=>{if(undoImport){commit({...undoImport,version:document.version===2?2:undoImport.version});undoImport=null;}}}>Undo import replacement</button>{/if}
  {#if undo}<button onclick={undoRemoval}>Undo track removal</button>{/if}

  {#if error}<p class="account-error" role="alert">{error}</p>{/if}
  {#if conflict}<button disabled={saving} onclick={copyAsPlan}>Save draft as a new plan</button><button disabled={saving} onclick={()=>{if(confirm('Discard this draft and load the version saved in your account? Export the draft first if you want to keep it.'))void load(false);}}>Discard draft and load account version</button>{/if}
  {#if !storageAvailable}<p role="status">Browser storage is unavailable. Offline recovery lasts only for this session. Export pending changes before closing.</p>{/if}
  {#if loading}<p role="status">Loading plan…</p>
  {:else if !error || document.events.length}
    {#if model.tracks.length}<PartyPage {model} {selected} focused={rulerFocused} highlighted={rulerSelection} resetScale={toggleScale} {select}/>{/if}
    <TracksPage planName={plan.name} {navigationToken} onSectionVisible={followSection} {model} {selected} {allTracks} showAll={()=>{allTracks=true;filters=emptyFilters();}} bind:filters {storageAvailable} emptyHint="Add your first track or import notes" {select} save={correct} {updateFlags} {removeSong} {copy} editTrack={t=>trackDialog.open(findEvent(t.id),{genre:t.genre,peak:t.isBanger})} bind:heading/>
  {:else}<button onclick={()=>load()}>Retry opening plan</button>{/if}
  <dialog bind:this={clockDialog} aria-labelledby="clock-choice-title"><h2 id="clock-choice-title">Match your note times</h2><p>Choose when the first recorded time means. This aligns your notes with new track times.</p><div class="dialog-actions"><button onclick={()=>clockDialog.close()}>Cancel</button><button onclick={()=>chooseNoteClock(false)}>{formatTime((model.blocks.find(b=>b.time!=='Unscheduled')?.start??0)%720)} · night / morning</button><button onclick={()=>chooseNoteClock(true)}>{formatTime((model.blocks.find(b=>b.time!=='Unscheduled')?.start??0)%720+720)} · afternoon / evening</button></div></dialog>
  <BackToTimeline/>
  <TrackDialog draftKey={'party-map-track-draft-'+(service.cacheNamespace??'default')+'-'+user.id+'-'+plan.id} bind:this={trackDialog} planGenres={model.tracks.map(t=>t.genre)} genres={knownGenres} onSave={saveTrack}/>
  <GenreColorsDialog bind:this={colorsDialog} genres={[...model.tracks.map(t=>t.genre),...knownGenres]}/>
  <dialog bind:this={importDialog} class="plan-import-dialog" aria-labelledby="cloud-import-title">
    <h2 id="cloud-import-title">Import plan</h2>
    <p>A plan JSON file, or your notes.</p>
    <label for="cloud-import-file">Plan file (.json, or .txt notes)</label><input id="cloud-import-file" type="file" accept=".json,application/json,.txt,text/plain" onchange={readImport}/>
    <label for="cloud-import-text">Or paste plan JSON or notes</label><textarea id="cloud-import-text" dir="auto" placeholder={'{"format":"party-map", …}'} bind:value={importText} oninput={resetImportPreview}></textarea>
    <button onclick={previewImport} disabled={saving}>Preview import</button>
    {#if importDoc}
      <div class="import-summary"><p>{documentModel(importDoc).tracks.length} tracks · {documentModel(importDoc).sections.length} genre sections</p>
      {#if importPlans}<p>JSON always creates a new plan. This plan stays as it is.</p>{/if}</div>
      {#if importPlans && importPlans.length>1}<label for="cloud-import-pick">This file has {importPlans.length} plans. Choose one</label><select id="cloud-import-pick" value={importPick} onchange={e=>pickImportPlan(Number((e.currentTarget as HTMLSelectElement).value))}>{#each importPlans as p,i}<option value={i}>{p.name} · {documentModel(p.document).tracks.length} tracks</option>{/each}</select>{/if}
      <ul>{#each documentModel(importDoc).tracks.slice(0,3) as track}<li dir="auto">{track.title}</li>{/each}</ul>
      {#if !importPlans}<label class="song-flags"><input type="checkbox" bind:checked={importNew}/>Create a new plan</label>{/if}
      {#if importNew||importPlans}<label for="cloud-import-name">New plan name</label><input id="cloud-import-name" dir="auto" bind:value={importName} maxlength="120"/>
      {:else}<p>Replace all content in <strong dir="auto">{plan.name}</strong>. This replaces the plan content and saves automatically. A recovery copy is kept on this browser.</p>{/if}
    {/if}
    {#if importError}<p role="alert" class="account-error">{importError}</p>{/if}
    <div class="dialog-actions"><button disabled={saving} onclick={()=>importDialog?.close()}>Cancel</button><button class="primary" disabled={saving || !importDoc || ((importNew||importPlans) && !importName.trim())} onclick={applyImport}>{saving?'Importing…':(importNew||importPlans)?'Create imported plan':'Replace this plan content'}</button></div>
  </dialog>
  <dialog bind:this={exportDialog} class="plan-export-dialog" aria-labelledby="plan-export-title">
    <h2 id="plan-export-title">Export plan</h2>
    <p><span dir="auto">{plan.name}</span> · {model.tracks.length} tracks</p>
    <fieldset class="export-formats"><legend>File format</legend>
      <label class="export-format" class:selected={exportFormat==='json'}><input type="radio" name="plan-export-format" value="json" bind:group={exportFormat}/><span><strong>JSON</strong><span class="format-tag">Default</span><span class="format-note">Full plan: times, genres, peaks, downloads, ideas. Import it back any time.</span></span></label>
      <label class="export-format" class:selected={exportFormat==='txt'}><input type="radio" name="plan-export-format" value="txt" bind:group={exportFormat}/><span><strong>Text notes (.txt)</strong><span class="format-note">Your notes format: times, (genre) lines, -- and /// markers.</span></span></label>
    </fieldset>
    <div class="dialog-actions"><button onclick={()=>exportDialog?.close()}>Cancel</button><button class="primary" onclick={exportPlan}>Download</button></div>
  </dialog>
</section>
