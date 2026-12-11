import { doc, getDocFromServer } from 'firebase/firestore';
import { db } from './firebase';

export function normalizeMemberEmail(value) {
  return value.trim().toLowerCase();
}

export async function getMemberStatus(user) {
  const email = normalizeMemberEmail(user.email || '');
  if (!email || !db) throw new Error('MEMBER_EMAIL_UNAVAILABLE');

  const snapshot = await getDocFromServer(doc(db, 'memberStatusByEmail', email));
  if (!snapshot.exists()) return { kind: 'missing' };
  return snapshot.data().active === true ? { kind: 'active' } : { kind: 'inactive' };
}
