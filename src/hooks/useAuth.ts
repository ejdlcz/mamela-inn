import { useCallback, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../config/defaults';
import { roleOf, signIn } from '../lib/auth';
import { safeRemove } from '../lib/storage';
import { supabase } from '../lib/supabaseClient';
import type { Role } from '../types';

/** Who is signed in. With Supabase the session lasts for this browser tab only. */
export function useAuth() {
  const [role, setRole] = useState<Role | null>(null);
  const [restoring, setRestoring] = useState(supabase !== null);

  useEffect(() => {
    safeRemove(STORAGE_KEYS.role);
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      setRole(roleOf(data.session?.user));
      setRestoring(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setRole(null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const next = await signIn(username, password);
    setRole(next);
    return next !== null;
  }, []);

  const logout = useCallback(() => {
    setRole(null);
    void supabase?.auth.signOut({ scope: 'local' });
  }, []);

  return { role, restoring, login, logout };
}
