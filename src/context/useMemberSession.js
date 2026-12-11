import { useContext } from 'react';
import { MemberSessionContext } from './memberSessionContext';

export function useMemberSession() {
  const context = useContext(MemberSessionContext);
  if (!context) throw new Error('MemberSessionProvider is missing');
  return context;
}
