import { doc, getDocFromServer, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export const emptyProfile = {
  affiliation: '',
  bio: '',
  interests: '',
  strengths: '',
  currentActivity: '',
};

export const profileFields = [
  { key: 'affiliation', label: '所属', limit: 100, hint: '大学名・会社名など' },
  { key: 'bio', label: '自己紹介', limit: 500, hint: '自分について簡単に紹介してください' },
  { key: 'interests', label: '関心テーマ', limit: 300, hint: '興味のある分野や活動' },
  { key: 'strengths', label: '相談できること', limit: 300, hint: '経験や得意なこと' },
  { key: 'currentActivity', label: '最近取り組んでいること', limit: 500, hint: '今の活動など' },
];

function profileRef(uid) {
  if (!db || !uid) throw new Error('PROFILE_UNAVAILABLE');
  return doc(db, 'memberSelfProfiles', uid);
}

export async function readOwnProfile(uid) {
  const snapshot = await getDocFromServer(profileRef(uid));
  if (!snapshot.exists()) return { ...emptyProfile };
  const data = snapshot.data();
  return Object.fromEntries(profileFields.map(({ key }) => [key, typeof data[key] === 'string' ? data[key] : '']));
}

export async function saveOwnProfile(uid, values) {
  const data = Object.fromEntries(profileFields.map(({ key, limit }) => {
    const value = String(values[key] || '').trim();
    if (value.length > limit) throw new Error('PROFILE_TOO_LONG');
    return [key, value];
  }));
  await setDoc(profileRef(uid), { ...data, updatedAt: serverTimestamp() });
  return readOwnProfile(uid);
}
