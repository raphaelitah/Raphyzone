import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { checkGarminSync } from '@/lib/garminAutoSync';

// Checks on app open, on every page change and when the app comes back to the front.
export function useGarminAutoSync() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => { checkGarminSync(user); }, [user, pathname]);
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') checkGarminSync(user); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [user]);
}
