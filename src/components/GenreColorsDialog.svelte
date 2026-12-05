<script lang="ts">
  import { get } from 'svelte/store';
  import { genreColors, saveGenreColors } from '../lib/genre-color-store';
  import { assignGenre, defaultGenreColors, genreColorIds, genreColorNames, genreColorVar, genreKey, otherColor, removeGenre, type GenreColorId, type GenreColors } from '../lib/genre-colors';
  /** Genres from this plan and the other plans, used for suggestions. */
  export let genres: string[] = [];
  let dialog: HTMLDialogElement;
  let draft: GenreColors = defaultGenreColors();
  let adding: GenreColorId | null = null;
  let addText = '';
  let message = '';
  $: known = [...new Map(genres.filter(g => g && g !== 'Unspecified').map(g => [genreKey(g), g.trim()])).values()].sort((a, b) => a.localeCompare(b));

  export function open() {
    draft = structuredClone(get(genreColors));
    adding = null; addText = ''; message = '';
    dialog.showModal();
  }
  const focusOnShow = (node: HTMLInputElement) => { node.focus(); };
  function startAdd(id: GenreColorId) { adding = id; addText = ''; }
  function add(id: GenreColorId) {
    const value = addText.trim();
    if (!value) { adding = null; return; }
    draft = assignGenre(draft, value, id);
    adding = null; addText = '';
  }
  function save() {
    message = saveGenreColors(draft) ? '' : 'This browser blocked saving. The colors apply until you close this page.';
    if (!message) dialog.close();
  }
</script>
<dialog bind:this={dialog} class="genre-colors-dialog" aria-labelledby="genre-colors-title">
  <h2 id="genre-colors-title">Genre colors</h2>
  <p>Saved on this browser for all your plans. A genre can be in one color. The red group also shows In and Out arrows on the timeline.</p>
  <ul class="color-groups">
    {#each genreColorIds as id}
      <li class="color-group" data-color={id}>
        <span class="color-swatch" style={'--color:'+genreColorVar[id]} aria-hidden="true"></span>
        <div class="color-body">
          <h3>{genreColorNames[id]}{#if id==='hip'}<span class="color-note">&nbsp;· In/Out arrows</span>{/if}{#if id===otherColor}<span class="color-note">&nbsp;· all other genres</span>{/if}</h3>
          <div class="color-chips">
            {#each draft[id] as genre}
              <span class="genre-chip" dir="auto">{genre}<button type="button" aria-label={'Remove '+genre+' from '+genreColorNames[id]} onclick={() => draft = removeGenre(draft, genre)}>×</button></span>
            {/each}
            {#if adding===id}
              <form class="add-genre" onsubmit={e => { e.preventDefault(); add(id); }}>
                <input aria-label={'Genre to add to '+genreColorNames[id]} list="genre-color-options" bind:value={addText} maxlength="120" dir="auto" use:focusOnShow onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); adding = null; } }}/>
                <button type="submit">Add</button>
              </form>
            {:else}
              <button type="button" class="add-chip" aria-label={'Add a genre to '+genreColorNames[id]} onclick={() => startAdd(id)}>+ Add</button>
            {/if}
          </div>
        </div>
      </li>
    {/each}
  </ul>
  <datalist id="genre-color-options">{#each known as genre}<option value={genre}></option>{/each}</datalist>
  {#if message}<p role="alert" class="import-error">{message}</p>{/if}
  <div class="dialog-actions">
    <button type="button" onclick={() => draft = defaultGenreColors()}>Reset to default</button>
    <button type="button" onclick={() => dialog.close()}>Cancel</button>
    <button type="button" class="primary" onclick={save}>Save</button>
  </div>
</dialog>
