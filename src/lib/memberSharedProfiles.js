import {
  collection, doc, getDocFromServer, getDocsFromServer, limit, query,
  serverTimestamp, startAfter, writeBatch,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { normalizeTags } from './selfProfile';
import { clearSharedAvatarCache, defaultAvatar, validateAvatar } from './memberAvatar';

function requireIdentity() {
  const user = auth?.currentUser;
  if (!db || !user?.uid || !user.email) throw new Error('SHARE_UNAVAILABLE');
  return { uid: user.uid, email: user.email.trim().toLowerCase() };
}

function sharedRef(uid) {
  return doc(db, 'memberSharedProfiles', uid);
}

export async function readOwnSharedProfile() {
  const { uid } = requireIdentity();
  const snapshot = await getDocFromServer(sharedRef(uid));
  return snapshot.exists() ? snapshot.data() : null;
}

export async function publishOwnProfile(member, values, avatar = defaultAvatar) {
  const { uid, email } = requireIdentity();
  const publishedAvatar = validateAvatar(avatar);
  const alreadyPublished = (await getDocFromServer(sharedRef(uid))).exists();
  const data = {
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
  const batch = writeBatch(db);
  batch.set(doc(db, 'memberSharedProfileMeta', uid), { email, memberId: member.memberId });
  batch.set(sharedRef(uid), data);
  if (!alreadyPublished) batch.set(doc(db, 'memberSharedProfileIndex', uid), { uid });
  if (publishedAvatar.kind === 'initial') batch.delete(doc(db, 'memberSharedAvatars', uid));
  else batch.set(doc(db, 'memberSharedAvatars', uid), { ...publishedAvatar, updatedAt: serverTimestamp() });
  await batch.commit();
  clearSharedAvatarCache(uid);
  return readOwnSharedProfile();
}

export async function withdrawOwnProfile() {
  const { uid } = requireIdentity();
  const batch = writeBatch(db);
  batch.delete(doc(db, 'memberSharedProfileIndex', uid));
  batch.delete(sharedRef(uid));
  batch.delete(doc(db, 'memberSharedProfileMeta', uid));
  batch.delete(doc(db, 'memberSharedAvatars', uid));
  await batch.commit();
  clearSharedAvatarCache(uid);
  return readOwnSharedProfile();
}

export async function readSharedProfiles() {
  requireIdentity();
  const profiles = [];
  let cursor = null;
  while (true) {
    const index = collection(db, 'memberSharedProfileIndex');
    const page = await getDocsFromServer(query(index, ...(cursor ? [startAfter(cursor)] : []), limit(50)));
    const results = await Promise.all(page.docs.map(async (entry) => {
      try {
        const snapshot = await getDocFromServer(sharedRef(entry.id));
        return snapshot.exists() ? snapshot.data() : null;
      } catch (error) {
        // 資格停止・公開取り下げ済みの索引だけが残っていても、内容は表示しない。
        if (error.code === 'permission-denied' || error.code === 'not-found') return null;
        throw error;
      }
    }));
    profiles.push(...results.filter(Boolean));
    if (page.size < 50) break;
    cursor = page.docs.at(-1);
  }
  return profiles.sort((a, b) => a.name.localeCompare(b.name, 'ja'));
}

export async function readSharedProfile(uid) {
  requireIdentity();
  if (!uid || uid.includes('/')) return null;
  const snapshot = await getDocFromServer(sharedRef(uid));
  return snapshot.exists() ? snapshot.data() : null;
}
