/**
 * store/authStore.ts
 * Dual-mode auth:
 *  - SUPABASE MODE (env vars set): email+password via Supabase Auth.
 *    Session cookies are managed by @supabase/ssr; proxy.ts verifies them.
 *  - DEMO MODE (no env vars): localStorage users + simple cookie (dev only).
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { generateId } from '@/lib/generateId';
import { safeLocalStorage } from '@/lib/safeStorage';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase/client';

export interface User {
  id: string;
  name: string;
  email: string;
  initials: string;
  createdAt: string;
}

interface StoredUser extends User {
  password: string;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AuthState {
  currentUser: User | null;
  users: StoredUser[];          // demo mode only
}

interface AuthActions {
  login:    (email: string, password: string) => Promise<AuthResult>;
  register: (name: string, email: string, password: string) => Promise<AuthResult>;
  logout:   () => void;
  initFromSupabase: () => void;
}

const DEMO_USERS: StoredUser[] = [
  {
    id: 'demo-1',
    name: 'Demo User',
    email: 'demo@luminadoc.app',
    initials: 'DU',
    password: 'demo123',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

function makeInitials(name: string): string {
  return name.split(' ').map((w) => w[0] ?? '').join('').toUpperCase().slice(0, 2) || 'U';
}

function mapSupabaseUser(u: SupabaseUser): User {
  const name = (u.user_metadata?.name as string) || u.email?.split('@')[0] || 'User';
  return {
    id: u.id,
    name,
    email: u.email ?? '',
    initials: makeInitials(name),
    createdAt: u.created_at ?? new Date().toISOString(),
  };
}

/** Translate common Supabase auth errors to Indonesian. */
function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email atau password salah.';
  if (m.includes('already registered'))        return 'Email sudah terdaftar.';
  if (m.includes('at least 6 characters'))     return 'Password minimal 6 karakter.';
  if (m.includes('rate limit'))                return 'Terlalu banyak percobaan. Coba lagi nanti.';
  if (m.includes('email not confirmed'))       return 'Email belum dikonfirmasi. Cek kotak masuk Anda.';
  return message;
}

// Demo-mode cookie (read by proxy.ts when Supabase is not configured)
function setAuthCookie(id: string) {
  if (typeof document === 'undefined') return;
  document.cookie = `luminadoc-auth=${id}; path=/; max-age=604800; SameSite=Lax`;
}

function clearAuthCookie() {
  if (typeof document === 'undefined') return;
  document.cookie = 'luminadoc-auth=; path=/; max-age=0';
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set, get) => ({
      currentUser: null,
      users: DEMO_USERS,

      login: async (email, password) => {
        // ── Supabase mode ────────────────────────────────────────────────
        const supabase = getSupabase();
        if (supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) return { ok: false, error: translateAuthError(error.message) };
          if (!data.user) return { ok: false, error: 'Gagal masuk. Coba lagi.' };
          set({ currentUser: mapSupabaseUser(data.user) });
          return { ok: true };
        }

        // ── Demo mode ────────────────────────────────────────────────────
        const user = get().users.find(
          (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password,
        );
        if (!user) return { ok: false, error: 'Email atau password salah.' };
        const { password: _, ...safe } = user;
        set({ currentUser: safe });
        setAuthCookie(safe.id);
        return { ok: true };
      },

      register: async (name, email, password) => {
        // ── Supabase mode ────────────────────────────────────────────────
        const supabase = getSupabase();
        if (supabase) {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { name } },
          });
          if (error) return { ok: false, error: translateAuthError(error.message) };
          // Email confirmation aktif di project Supabase → belum ada sesi
          if (!data.session) {
            return {
              ok: false,
              error: 'Pendaftaran berhasil! Cek email Anda untuk konfirmasi, lalu masuk.',
            };
          }
          if (data.user) set({ currentUser: mapSupabaseUser(data.user) });
          return { ok: true };
        }

        // ── Demo mode ────────────────────────────────────────────────────
        const exists = get().users.some((u) => u.email.toLowerCase() === email.toLowerCase());
        if (exists) return { ok: false, error: 'Email sudah terdaftar.' };
        if (password.length < 6) return { ok: false, error: 'Password minimal 6 karakter.' };
        const newUser: StoredUser = {
          id: generateId(),
          name,
          email,
          initials: makeInitials(name),
          password,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ users: [...s.users, newUser] }));
        const { password: _, ...safe } = newUser;
        set({ currentUser: safe });
        setAuthCookie(safe.id);
        return { ok: true };
      },

      logout: () => {
        const supabase = getSupabase();
        if (supabase) void supabase.auth.signOut();
        set({ currentUser: null });
        clearAuthCookie();
      },

      /** Restore session from Supabase cookies + subscribe to auth changes. */
      initFromSupabase: () => {
        const supabase = getSupabase();
        if (!supabase) return;
        void supabase.auth.getUser().then(({ data }) => {
          if (data.user) set({ currentUser: mapSupabaseUser(data.user) });
          else set({ currentUser: null });
        });
        supabase.auth.onAuthStateChange((_event, session) => {
          set({ currentUser: session?.user ? mapSupabaseUser(session.user) : null });
        });
      },
    }),
    {
      name: 'luminadoc-auth',
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (s) => ({ currentUser: s.currentUser, users: s.users }),
    },
  ),
);

// Restore Supabase session on first client load
if (typeof window !== 'undefined' && isSupabaseConfigured) {
  useAuthStore.getState().initFromSupabase();
}
