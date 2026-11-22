import { validatePublicAuthConfig } from './auth-config';
import { createAuthStorage } from './auth-storage';
import { createClient, type User } from '@supabase/supabase-js';
import { validateDocument } from './documents';
import type { AccountService, AccountUser, PrivatePlan } from './account';
import { minimumPasswordLength } from './account';

export function createAccountService(url: string, key: string): AccountService {
  validatePublicAuthConfig(url, key);
  const storage = createAuthStorage(() => window.localStorage);
  const client = createClient(url, key, {
    auth: {
      detectSessionInUrl: false,
      storageKey: `party-map-auth-${new URL(url).hostname}`,
      storage,
    },
  });
  const user = (u: User | null): AccountUser | null => u ? { id: u.id, email: u.email ?? '' } : null;
  return {
    cacheNamespace:new URL(url).hostname,
    async listGenres(){const {data,error}=await client.rpc('list_club_plan_genres');if(error)throw error;return data as string[];},
    get persistentSession() { return storage.persistentSession; },
    async getUser() {
      // Offline identity only unlocks this browser's cache; writes always revalidate online.
      if(!navigator.onLine){const raw=storage.getItem('party-map-auth-'+new URL(url).hostname);if(!raw)return null;const session=JSON.parse(raw);return session?.user?.id&&typeof session.user.email==='string'?user(session.user):null;}
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      if (!data.session) return null;
      if(!navigator.onLine)return user(data.session.user);
      const result = await client.auth.getUser();
      if (result.error) throw result.error;
      return user(result.data.user);
    },
    subscribe(listener) {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        // SDK callbacks hold its auth lock; schedule UI/database work outside it.
        if (_event !== 'INITIAL_SESSION') setTimeout(() => listener(user(session?.user ?? null)), 0);
      });
      return () => data.subscription.unsubscribe();
    },
    async signIn(email, password) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    async signUp(email, password) {
      if (password.length < minimumPasswordLength) throw new Error(`Choose a password of at least ${minimumPasswordLength} characters for a new account.`);
      const { data, error } = await client.auth.signUp({ email, password });
      if (error) throw error;
      return Boolean(data.session);
    },
    async signOut() {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
    },
    recovery: {
      async requestCode(email) {
        const {error} = await client.auth.resetPasswordForEmail(email);
        // Use the same response for address-specific outcomes, including delivery restrictions.
        if (error && !error.status) throw error;
      },
      async verifyCode(email, code) {
        // Verification creates a session. Keep it out of the normal client, browser storage and other tabs.
        const recovery = createClient(url, key, {
          auth: { storageKey: `party-map-recovery-${crypto.randomUUID()}`, persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        }).auth;
        let closed = false;
        const close = () => { closed = true; void recovery.dispose(); };
        try {
          const {data, error} = await recovery.verifyOtp({email, token:code, type:'recovery'});
          if (error) throw error;
          const verified = data.session?.user;
          if (!verified?.id || verified.email?.toLowerCase() !== email.toLowerCase()) throw new Error('Recovery account could not be verified.');
          return {
            close,
            async updatePassword(password) {
              if (password.length < minimumPasswordLength) throw new Error(`Use at least ${minimumPasswordLength} characters.`);
              if (closed) throw new Error('Recovery was closed.');
              const {error} = await recovery.updateUser({password});
              if (error) throw error;
              close();
            },
          };
        } catch (error) {
          close();
          throw error;
        }
      },
    },
    async listPlans(userId, page) {
      const { data, error } = await client.from('club_plans').select('id,name,created_at,updated_at,song_count').eq('owner_id', userId).order('updated_at', { ascending: false }).order('id').range(page * 50, page * 50 + 49);
      if (error) throw error;
      return data as PrivatePlan[];
    },
    async createPlanDocument(id,name,owner,document) {
      validateDocument(document);
      const {data,error}=await client.rpc('create_club_plan_with_document',{p_id:id,p_name:name,p_owner_id:owner,p_document:document});
      if(error)throw error;
      return (Array.isArray(data)?data[0]:data) as PrivatePlan;
    },
    async loadDocument(planId) {
      const {data,error} = await client.from('club_plan_documents').select('plan_id,revision,document').eq('plan_id',planId).single();
      if (error) throw error;
      validateDocument(data.document);
      return data;
    },
    async saveDocument(planId, owner, revision, operationId, document) {
      validateDocument(document);
      const {data,error} = await client.rpc('save_club_plan_document',{p_plan_id:planId,p_owner_id:owner,p_expected_revision:revision,p_operation_id:operationId,p_document:document});
      if (error) throw error;
      validateDocument(data.document);
      return data;
    },
    async renamePlan(planId, name) {
      const {error} = await client.rpc('rename_club_plan',{p_id:planId,p_name:name});
      if (error) throw error;
    },
    async createPlan(id, name, owner) {
      const { data, error } = await client.rpc('create_club_plan', { p_id: id, p_name: name, p_owner_id: owner });
      if (error) throw error;
      return (Array.isArray(data) ? data[0] : data) as PrivatePlan;
    },
  };
}
