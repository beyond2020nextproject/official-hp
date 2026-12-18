import { doc, getDocFromServer, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { auth, db } from './firebase';
import { sharedProfileData } from './selfProfile';

export const avatarColors = ['#eef1f8', '#fce7db', '#e0f2ef', '#f4e8f3', '#fff1c7'];
export const defaultAvatar = { kind: 'initial', text: '', color: avatarColors[0], imageData: '' };
const MAX_IMAGE_BYTES = 40 * 1024;
const MAX_SOURCE_BYTES = 10 * 1024 * 1024;
const imagePattern = /^data:image\/(?:webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;

function privateRef(uid) {
  if (!db || !uid) throw new Error('AVATAR_UNAVAILABLE');
  return doc(db, 'memberSelfAvatars', uid);
}

function sharedRef(uid) {
  if (!db || !uid) throw new Error('AVATAR_UNAVAILABLE');
  return doc(db, 'memberSharedAvatars', uid);
}

export function normalizeAvatar(value) {
  if (!value || !['initial', 'text', 'emoji', 'image'].includes(value.kind)) return { ...defaultAvatar };
  return {
    kind: value.kind,
    text: typeof value.text === 'string' ? value.text : '',
    color: avatarColors.includes(value.color) ? value.color : avatarColors[0],
    imageData: typeof value.imageData === 'string' ? value.imageData : '',
  };
}

export function validateAvatar(value) {
  const avatar = normalizeAvatar(value);
  const graphemes = [...new Intl.Segmenter('ja', { granularity: 'grapheme' }).segment(avatar.text.trim())];
  if (avatar.kind === 'text' && (graphemes.length < 1 || graphemes.length > 2 || avatar.text.length > 8)) throw new Error('AVATAR_TEXT_INVALID');
  if (avatar.kind === 'emoji' && (graphemes.length !== 1 || avatar.text.length > 16)) throw new Error('AVATAR_TEXT_INVALID');
  if (avatar.kind === 'image' && (!imagePattern.test(avatar.imageData) || avatar.imageData.length > 55_000)) throw new Error('AVATAR_IMAGE_INVALID');
  return {
    kind: avatar.kind,
    text: ['text', 'emoji'].includes(avatar.kind) ? avatar.text.trim() : '',
    color: avatar.color,
    imageData: avatar.kind === 'image' ? avatar.imageData : '',
  };
}

export async function readOwnAvatar(uid) {
  const snapshot = await getDocFromServer(privateRef(uid));
  return snapshot.exists() ? normalizeAvatar(snapshot.data()) : { ...defaultAvatar };
}

export async function saveOwnAvatar(uid, value, published = false, member = null, values = null) {
  const avatar = validateAvatar(value);
  if (published) {
    if (!member || !values) throw new Error('AVATAR_MEMBER_REQUIRED');
    const batch = writeBatch(db);
    batch.set(privateRef(uid), { ...avatar, updatedAt: serverTimestamp() });
    batch.set(doc(db, 'memberSharedProfiles', uid), sharedProfileData(uid, member, values));
    if (avatar.kind === 'initial') batch.delete(sharedRef(uid));
    else batch.set(sharedRef(uid), { ...avatar, updatedAt: serverTimestamp() });
    await batch.commit();
    clearSharedAvatarCache(uid);
  } else {
    await setDoc(privateRef(uid), { ...avatar, updatedAt: serverTimestamp() });
  }
  return readOwnAvatar(uid);
}

export async function readOwnSharedAvatar() {
  const uid = auth?.currentUser?.uid;
  if (!uid) throw new Error('AVATAR_UNAVAILABLE');
  const snapshot = await getDocFromServer(sharedRef(uid));
  return snapshot.exists() ? normalizeAvatar(snapshot.data()) : { ...defaultAvatar };
}

const sharedCache = new Map();

export async function readSharedAvatar(uid, version = '') {
  if (!uid || uid.includes('/')) return { ...defaultAvatar };
  const key = `${uid}:${version}`;
  if (!sharedCache.has(key)) {
    sharedCache.set(key, getDocFromServer(sharedRef(uid)).then((snapshot) => snapshot.exists()
      ? normalizeAvatar(snapshot.data()) : { ...defaultAvatar }).catch((error) => {
      sharedCache.delete(key);
      throw error;
    }));
  }
  return sharedCache.get(key);
}

export function clearSharedAvatarCache(uid) {
  for (const key of sharedCache.keys()) if (key.startsWith(`${uid}:`)) sharedCache.delete(key);
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('AVATAR_IMAGE_DECODE_FAILED')); };
    image.src = url;
  });
}

function imageToBlob(image, size, quality, crop, type) {
  return new Promise((resolve, reject) => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context) { reject(new Error('AVATAR_IMAGE_CONVERT_FAILED')); return; }
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const source = crop || { x: (image.naturalWidth - side) / 2, y: (image.naturalHeight - side) / 2, size: side };
      if (type === 'image/jpeg') {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, size, size);
      }
      context.drawImage(image, source.x, source.y, source.size, source.size, 0, 0, size, size);
      canvas.toBlob(resolve, type, quality);
    } catch {
      reject(new Error('AVATAR_IMAGE_CONVERT_FAILED'));
    }
  });
}

export function validateAvatarSource(file) {
  if (!file || file.size === 0) throw new Error('AVATAR_IMAGE_EMPTY');
  if (file.size > MAX_SOURCE_BYTES) throw new Error('AVATAR_IMAGE_SOURCE_TOO_LARGE');
  if (!file.type.startsWith('image/') && !/\.(heic|heif|jpe?g|png|webp)$/i.test(file.name)) throw new Error('AVATAR_IMAGE_TYPE_UNSUPPORTED');
}

export async function prepareAvatarImage(file, crop) {
  validateAvatarSource(file);
  const image = await loadImage(file);
  let format = 'image/webp';
  for (const size of [256, 192, 160]) {
    for (const quality of [0.8, 0.65, 0.5]) {
      let blob = await imageToBlob(image, size, quality, crop, format);
      if (format === 'image/webp' && blob?.type !== 'image/webp') {
        format = 'image/jpeg';
        blob = await imageToBlob(image, size, quality, crop, format);
      }
      if (blob?.type !== format) throw new Error('AVATAR_IMAGE_FORMAT_UNSUPPORTED');
      if (blob.size > MAX_IMAGE_BYTES) continue;
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('AVATAR_IMAGE_CONVERT_FAILED'));
        reader.readAsDataURL(blob);
      });
    }
  }
  throw new Error('AVATAR_IMAGE_TOO_LARGE');
}
