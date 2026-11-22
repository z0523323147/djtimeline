<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { minimumPasswordLength, type AccountService, type VerifiedRecovery } from '../lib/account';

  export let recovery: NonNullable<AccountService['recovery']>;
  export let email: string;
  export let onExit: (email: string, changed: boolean) => void;

  let stage: 'request' | 'code' | 'password' = 'request';
  let address = '', code = '', password = '', confirmation = '', error = '', status = '';
  let busy = false, alive = true;
  let firstField: HTMLInputElement;
  let verified: VerifiedRecovery | undefined;
  const requestStatus = 'If the address can receive a recovery email, enter the code from that email. Allow a few minutes before requesting another code.';
  onDestroy(() => { alive = false; verified?.close(); code = password = confirmation = ''; });

  async function focusField() { await tick(); firstField?.focus(); }

  function requestStage() {
    verified?.close(); verified = undefined;
    stage = 'request'; code = password = confirmation = error = status = '';
    void focusField();
  }

  async function submit() {
    if (busy) return;
    error = '';
    if (!navigator.onLine) { error = 'Connect to the internet to continue password recovery.'; return; }
    if (stage === 'password' && password !== confirmation) { error = 'The passwords must match.'; return; }
    busy = true;
    try {
      if (stage === 'request') {
        const requestedEmail = email.trim();
        await recovery.requestCode(requestedEmail);
        if (!alive) return;
        address = requestedEmail; stage = 'code'; status = requestStatus;
      } else if (stage === 'code') {
        const result = await recovery.verifyCode(address, code.trim());
        if (!alive) { result.close(); return; }
        verified = result; code = status = ''; stage = 'password';
      } else if (verified) {
        await verified.updatePassword(password);
        if (alive) onExit(address, true);
      }
    } catch (failure) {
      if (!alive) return;
      const result = failure as {code?:string;status?:number;name?:string};
      if (result.name === 'AuthRetryableFetchError') error = 'Could not connect. Check your internet connection and try again.';
      else if (result.status === 429) error = 'Too many attempts. Wait a few minutes and try again.';
      else if (stage === 'code') error = 'That code could not be verified. Check it or request a new code.';
      else if (stage === 'request') error = 'Could not request a code. Try again in a few minutes.';
      else if (result.code === 'weak_password') error = 'Choose a stronger password that meets the project password requirements.';
      else if (result.code === 'same_password') error = 'Choose a password different from the old one.';
      else if (result.status === 401 || result.status === 403 || result.name === 'AuthSessionMissingError') {
        requestStage();
        error = 'Your recovery session ended. Request a new code to continue.';
      } else error = 'Could not change your password. Try again or request a new code.';
    } finally {
      if (alive) { busy = false; void focusField(); }
    }
  }
</script>

<h2 id="account-title" tabindex="-1">Reset your password</h2>
<form class="account-form" onsubmit={event=>{event.preventDefault();void submit();}}>
  {#if stage === 'request'}
    <label for="recovery-email">Email address</label>
    <input id="recovery-email" bind:this={firstField} type="email" autocomplete="email" bind:value={email} required maxlength="254" disabled={busy} />
  {:else if stage === 'code'}
    <label for="recovery-code">Recovery code</label>
    <input id="recovery-code" bind:this={firstField} type="text" inputmode="numeric" autocomplete="one-time-code" bind:value={code} required pattern={'[0-9]{6,10}'} maxlength="10" disabled={busy} />
  {:else}
    <label for="recovery-password">New password</label>
    <input id="recovery-password" bind:this={firstField} type="password" autocomplete="new-password" bind:value={password} required minlength={minimumPasswordLength} aria-describedby="recovery-password-hint" disabled={busy} />
    <p id="recovery-password-hint" class="account-subtitle">Use at least {minimumPasswordLength} characters.</p>
    <label for="recovery-confirm">Confirm new password</label>
    <input id="recovery-confirm" type="password" autocomplete="new-password" bind:value={confirmation} required minlength={minimumPasswordLength} disabled={busy} />
  {/if}
  <button type="submit" disabled={busy}>{busy?'Please wait…':stage==='request'?'Send recovery code':stage==='code'?'Verify code':'Change password'}</button>
</form>
{#if status}<p class="account-status" role="status">{status}</p>{/if}
{#if error}<p class="account-error" role="alert">{error}</p>{/if}
<div class="account-secondary">
  {#if stage !== 'request'}<button disabled={busy} onclick={requestStage}>Request a new code</button>{/if}
  <button disabled={stage==='password'&&busy} onclick={()=>onExit(stage==='request'?email:address,false)}>Back to sign in</button>
</div>
