import { doc, getDocFromServer, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';

export const emptyProfile = {
  affiliation: '',
  bio: '',
  interests: [],
  strengths: [],
  currentActivity: '',
};

export const profileFields = [
  { key: 'affiliation', label: '所属', limit: 100, hint: '大学名・会社名など' },
  { key: 'bio', label: '自己紹介', limit: 500, hint: '自分について簡単に紹介してください' },
  { key: 'interests', label: '関心テーマ', kind: 'tags' },
  { key: 'strengths', label: '相談できること', kind: 'tags' },
  { key: 'currentActivity', label: '最近取り組んでいること', limit: 500, hint: '今の活動など' },
];

function profileRef(uid) {
  if (!db || !uid) throw new Error('PROFILE_UNAVAILABLE');
  return doc(db, 'memberSelfProfiles', uid);
}

export function normalizeTags(value) {
  if (typeof value === 'string') return value.trim() ? [{ tag: value.trim(), description: '' }] : [];
  if (!Array.isArray(value)) return [];
  return value.filter((item) => item && typeof item.tag === 'string' && item.tag.trim()).map((item) => ({
    tag: item.tag.trim(),
    description: typeof item.description === 'string' ? item.description.trim() : '',
  }));
}

export function sharedProfileData(uid, member, values) {
  return {
    uid,
    name: member.name,
    memberTypes: member.memberTypes,
    organizerRoles: member.organizerRoles,
    affiliation: values.affiliation,
    bio: values.bio,
    interests: normalizeTags(values.interests),
    strengths: normalizeTags(values.strengths),
    currentActivity: values.currentActivity,
    updatedAt: serverTimestamp(),
  };
}

export async function readOwnProfile(uid) {
  const snapshot = await getDocFromServer(profileRef(uid));
  if (!snapshot.exists()) return { ...emptyProfile };
  const data = snapshot.data();
  return Object.fromEntries(profileFields.map(({ key, kind }) => [key, kind === 'tags'
    ? normalizeTags(data[key])
    : typeof data[key] === 'string' ? data[key] : '']));
}

export async function saveOwnProfile(uid, values, published = false, member = null) {
  const data = Object.fromEntries(profileFields.map(({ key, kind, limit }) => {
    if (kind === 'tags') {
      if (Array.isArray(values[key]) && values[key].some((item) => !String(item?.tag || '').trim() && String(item?.description || '').trim())) throw new Error('PROFILE_TAG_REQUIRED');
      const items = normalizeTags(values[key]);
      if (items.length > 5 || items.some((item) => item.tag.length > 300 || item.description.length > 200)) throw new Error('PROFILE_TOO_LONG');
      return [key, items];
    }
    const value = String(values[key] || '').trim();
    if (value.length > limit) throw new Error('PROFILE_TOO_LONG');
    return [key, value];
  }));
  if (published) {
    if (!member) throw new Error('PROFILE_MEMBER_REQUIRED');
    const batch = writeBatch(db);
    batch.set(profileRef(uid), { ...data, updatedAt: serverTimestamp() });
    batch.set(doc(db, 'memberSharedProfiles', uid), sharedProfileData(uid, member, data));
    await batch.commit();
  } else {
    await setDoc(profileRef(uid), { ...data, updatedAt: serverTimestamp() });
  }
  return readOwnProfile(uid);
}
