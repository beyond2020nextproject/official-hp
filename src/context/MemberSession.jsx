import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { getMemberStatus } from '../lib/memberStatus';
import { MemberSessionContext } from './memberSessionContext';

export function MemberSessionProvider({ children }) {
  const [session, setSession] = useState({ kind: isFirebaseConfigured ? 'loading' : 'unconfigured' });
  const requestId = useRef(0);

  const refresh = useCallback(async (user = auth?.currentUser) => {
    const currentRequest = ++requestId.current;
    if (!user) {
      setSession({ kind: 'signedOut' });
      return;
    }

    setSession({ kind: 'loading', email: user.email });
    try {
      await user.reload();
      await user.getIdToken(true);
      if (currentRequest !== requestId.current) return;

      if (!user.emailVerified) {
        setSession({ kind: 'unverified', email: user.email });
        return;
      }

      const status = await getMemberStatus(user);
      if (currentRequest !== requestId.current) return;
      setSession({
        kind: status.kind === 'active' ? 'eligible' : 'ineligible',
        email: user.email,
        reason: status.kind,
        member: status.member,
      });
    } catch (error) {
      if (currentRequest !== requestId.current) return;
      setSession({ kind: 'error', email: user.email, code: error.code || 'unknown' });
    }
  }, []);

  useEffect(() => {
    if (!auth) return undefined;
    return onAuthStateChanged(auth, (user) => {
      void refresh(user);
    }, (error) => {
      setSession({ kind: 'error', code: error.code || 'unknown' });
    });
  }, [refresh]);

  return (
    <MemberSessionContext.Provider value={{ session, refresh }}>
      {children}
    </MemberSessionContext.Provider>
  );
}
