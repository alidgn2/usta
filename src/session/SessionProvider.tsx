import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { SessionContext, type SessionContextValue } from '@/session/context';
import type { User } from '@/types';
import { rowToUser, type UserProfileRow } from '@/lib/mappers';

async function fetchUserProfile(userId: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return rowToUser(data as UserProfileRow);
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Get initial session
    supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      if (!mounted) return;
      if (data.session?.user) {
        fetchUserProfile(data.session.user.id).then((u) => {
          if (mounted) { setUser(u); setLoading(false); }
        });
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        const sUser: SupabaseUser | null = session?.user ?? null;
        if (sUser) {
          const u = await fetchUserProfile(sUser.id);
          if (mounted) setUser(u);
        } else {
          if (mounted) setUser(null);
        }
        if (mounted) setLoading(false);
      })();
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback((u: User) => setUser(u), []);
  const signOut = useCallback(() => {
    supabase.auth.signOut();
    setUser(null);
  }, []);

  const value: SessionContextValue = useMemo(
    () => ({ user, loading, signIn, signOut }),
    [user, loading, signIn, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
