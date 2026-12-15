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
  const status = snapshot.data();
  if (status.active !== true) return { kind: 'inactive' };

  return {
    kind: 'active',
    member: {
      memberId: typeof status.memberId === 'string' ? status.memberId : '',
      name: typeof status.name === 'string' ? status.name : '',
      furigana: typeof status.furigana === 'string' ? status.furigana : '',
      memberTypes: Array.isArray(status.memberTypes) ? status.memberTypes : [],
      organizerRoles: Array.isArray(status.organizerRoles)
        ? status.organizerRoles.filter((role) => typeof role === 'string' && role.trim())
        : [],
    },
  };
}
