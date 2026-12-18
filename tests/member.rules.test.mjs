import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const rules = readFileSync(process.env.FIRESTORE_RULES_FILE || join(root, 'firestore.rules'), 'utf8');

test('会員資格の読取境界', async () => {
  const environment = await initializeTestEnvironment({
    projectId: 'demo-beyond-login',
    firestore: { rules },
  });

  try {
    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'member@example.test'), { active: true });
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'inactive@example.test'), { active: false });
    });

    const verified = environment.authenticatedContext('member', {
      email: 'member@example.test',
      email_verified: true,
    }).firestore();
    const mixedCase = environment.authenticatedContext('member', {
      email: 'Member@Example.Test',
      email_verified: true,
    }).firestore();
    const unverified = environment.authenticatedContext('unverified', {
      email: 'member@example.test',
      email_verified: false,
    }).firestore();
    const inactive = environment.authenticatedContext('inactive', {
      email: 'inactive@example.test',
      email_verified: true,
    }).firestore();
    const anonymous = environment.unauthenticatedContext().firestore();

    const own = await assertSucceeds(getDoc(doc(verified, 'memberStatusByEmail', 'member@example.test')));
    assert.equal(own.data().active, true);
    await assertFails(getDoc(doc(inactive, 'memberStatusByEmail', 'inactive@example.test')));
    await assertFails(getDoc(doc(mixedCase, 'memberStatusByEmail', 'member@example.test')));
    await assertFails(getDoc(doc(unverified, 'memberStatusByEmail', 'member@example.test')));
    await assertFails(getDoc(doc(anonymous, 'memberStatusByEmail', 'member@example.test')));
    await assertFails(getDoc(doc(verified, 'memberStatusByEmail', 'inactive@example.test')));
    await assertFails(getDocs(collection(verified, 'memberStatusByEmail')));
    await assertFails(setDoc(doc(verified, 'memberStatusByEmail', 'member@example.test'), { active: false }));
    assert.equal((await assertSucceeds(getDoc(doc(verified, 'memberProfiles', 'member')))).exists(), false);
  } finally {
    await environment.cleanup();
  }
});

test('本人入力プロフィールは有効な本人だけが保存・取得できる', async () => {
  const environment = await initializeTestEnvironment({ projectId: 'demo-beyond-login', firestore: { rules } });
  const values = { affiliation: '大学', bio: '自己紹介', interests: [{ tag: '教育', description: '学習支援' }], strengths: [{ tag: '企画', description: '' }], currentActivity: '活動中' };
  try {
    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'member@example.test'), { active: true });
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'inactive@example.test'), { active: false });
    });
    const owner = environment.authenticatedContext('member', { email: 'Member@Example.Test', email_verified: true }).firestore();
    const other = environment.authenticatedContext('other', { email: 'other@example.test', email_verified: true }).firestore();
    const unverified = environment.authenticatedContext('member', { email: 'member@example.test', email_verified: false }).firestore();
    const inactive = environment.authenticatedContext('inactive', { email: 'inactive@example.test', email_verified: true }).firestore();
    const own = doc(owner, 'memberSelfProfiles', 'member');
    await assertSucceeds(setDoc(own, { ...values, updatedAt: serverTimestamp() }));
    assert.equal((await assertSucceeds(getDoc(own))).data().bio, '自己紹介');
    await assertSucceeds(setDoc(own, { ...values, bio: '更新後', updatedAt: serverTimestamp() }));
    assert.equal((await assertSucceeds(getDoc(own))).data().bio, '更新後');
    await assertSucceeds(setDoc(own, { ...values, interests: '旧形式の関心テーマ', strengths: '旧形式の相談できること', updatedAt: serverTimestamp() }));
    await assertSucceeds(setDoc(own, { ...values, interests: Array.from({ length: 5 }, (_, i) => ({ tag: `タグ${i}`, description: '' })), updatedAt: serverTimestamp() }));
    await assertFails(getDoc(doc(other, 'memberSelfProfiles', 'member')));
    await assertFails(getDoc(doc(unverified, 'memberSelfProfiles', 'member')));
    await assertFails(getDoc(doc(inactive, 'memberSelfProfiles', 'member')));
    await assertFails(getDocs(collection(owner, 'memberSelfProfiles')));
    await assertFails(setDoc(doc(other, 'memberSelfProfiles', 'member'), { ...values, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(inactive, 'memberSelfProfiles', 'inactive'), { ...values, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(own, { ...values, memberId: '999999', updatedAt: serverTimestamp() }));
    await assertFails(setDoc(own, { ...values, bio: 'x'.repeat(501), updatedAt: serverTimestamp() }));
    await assertFails(setDoc(own, { ...values, interests: [{ tag: '', description: '説明だけ' }], updatedAt: serverTimestamp() }));
    await assertFails(setDoc(own, { ...values, interests: Array.from({ length: 6 }, () => ({ tag: 'タグ', description: '' })), updatedAt: serverTimestamp() }));
    await assertFails(deleteDoc(own));
  } finally {
    await environment.cleanup();
  }
});

test('会員向けプロフィールは本人の公開操作後だけ閲覧でき、資格停止後は隠れる', async () => {
  const environment = await initializeTestEnvironment({ projectId: 'demo-beyond-login', firestore: { rules } });
  const values = {
    uid: 'owner', name: '公開会員', memberTypes: ['current'], organizerRoles: [],
    affiliation: '大学', bio: '紹介文', interests: [{ tag: '盆栽', description: '声をかけてください' }],
    strengths: [], currentActivity: '活動中', updatedAt: serverTimestamp(),
  };
  try {
    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'owner@example.test'), {
        active: true, memberId: '100001', name: '公開会員', memberTypes: ['current'], organizerRoles: [],
      });
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'viewer@example.test'), { active: true });
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'inactive@example.test'), { active: false });
      await setDoc(doc(context.firestore(), 'memberSelfProfiles', 'owner'), {
        affiliation: '非公開', bio: '非公開本文', interests: [], strengths: [], currentActivity: '', updatedAt: serverTimestamp(),
      });
    });
    const owner = environment.authenticatedContext('owner', { email: 'owner@example.test', email_verified: true }).firestore();
    const viewer = environment.authenticatedContext('viewer', { email: 'viewer@example.test', email_verified: true }).firestore();
    const inactive = environment.authenticatedContext('inactive', { email: 'inactive@example.test', email_verified: true }).firestore();
    const unverified = environment.authenticatedContext('unverified', { email: 'viewer@example.test', email_verified: false }).firestore();
    const anonymous = environment.unauthenticatedContext().firestore();
    const profile = doc(owner, 'memberSharedProfiles', 'owner');
    const index = doc(owner, 'memberSharedProfileIndex', 'owner');
    const meta = doc(owner, 'memberSharedProfileMeta', 'owner');

    assert.equal((await assertSucceeds(getDocs(query(collection(viewer, 'memberSharedProfileIndex'), limit(50))))).size, 0);
    await assertFails(getDoc(doc(viewer, 'memberSelfProfiles', 'owner')));
    await assertFails(getDoc(doc(viewer, 'memberSharedProfiles', 'owner')));
    await assertFails(getDocs(collection(viewer, 'memberSharedProfiles')));
    await assertFails(getDocs(collection(viewer, 'memberSharedProfileIndex')));

    const publish = writeBatch(owner);
    publish.set(meta, { email: 'owner@example.test', memberId: '100001' });
    publish.set(profile, values);
    publish.set(index, { uid: 'owner' });
    await assertSucceeds(publish.commit());
    const shared = (await assertSucceeds(getDoc(doc(viewer, 'memberSharedProfiles', 'owner')))).data();
    assert.equal(shared.name, '公開会員');
    assert.equal(shared.interests[0].tag, '盆栽');
    assert.equal('email' in shared, false);
    assert.equal('memberId' in shared, false);
    assert.equal((await assertSucceeds(getDocs(query(collection(viewer, 'memberSharedProfileIndex'), limit(50))))).size, 1);
    const savePublishedField = writeBatch(owner);
    savePublishedField.set(doc(owner, 'memberSelfProfiles', 'owner'), {
      affiliation: '更新後の所属', bio: '非公開本文', interests: [], strengths: [], currentActivity: '', updatedAt: serverTimestamp(),
    });
    savePublishedField.set(profile, { ...values, affiliation: '更新後の所属', updatedAt: serverTimestamp() });
    await assertSucceeds(savePublishedField.commit());
    assert.equal((await getDoc(doc(viewer, 'memberSharedProfiles', 'owner'))).data().affiliation, '更新後の所属');
    const invalidSave = writeBatch(owner);
    invalidSave.set(doc(owner, 'memberSelfProfiles', 'owner'), {
      affiliation: '反映されない', bio: '非公開本文', interests: [], strengths: [], currentActivity: '', updatedAt: serverTimestamp(),
    });
    invalidSave.set(profile, { ...values, affiliation: '反映されない', email: '漏えい', updatedAt: serverTimestamp() });
    await assertFails(invalidSave.commit());
    assert.equal((await getDoc(doc(owner, 'memberSelfProfiles', 'owner'))).data().affiliation, '更新後の所属');
    await assertSucceeds(setDoc(profile, {
      ...values,
      interests: Array.from({ length: 5 }, (_, i) => ({ tag: `関心${i}`, description: '一言' })),
      strengths: Array.from({ length: 5 }, (_, i) => ({ tag: `相談${i}`, description: '一言' })),
      updatedAt: serverTimestamp(),
    }));
    await assertFails(getDoc(doc(viewer, 'memberSharedProfileMeta', 'owner')));
    await assertFails(getDoc(doc(inactive, 'memberSharedProfiles', 'owner')));
    await assertFails(getDoc(doc(unverified, 'memberSharedProfiles', 'owner')));
    await assertFails(getDoc(doc(anonymous, 'memberSharedProfiles', 'owner')));
    await assertFails(setDoc(doc(viewer, 'memberSharedProfiles', 'owner'), values));
    await assertFails(setDoc(profile, { ...values, name: '偽名' }));
    await assertFails(setDoc(profile, { ...values, email: '公開しないメール' }));

    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'owner@example.test'), {
        active: false, memberId: '100001', name: '公開会員', memberTypes: ['current'], organizerRoles: [],
      });
    });
    await assertFails(getDoc(doc(viewer, 'memberSharedProfiles', 'owner')));
    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'owner@example.test'), {
        active: true, memberId: '999999', name: '別人', memberTypes: ['current'], organizerRoles: [],
      });
    });
    await assertFails(getDoc(doc(viewer, 'memberSharedProfiles', 'owner')));
    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'owner@example.test'), {
        active: true, memberId: '100001', name: '公開会員', memberTypes: ['current'], organizerRoles: ['幹事'],
      });
    });
    await assertFails(getDoc(doc(viewer, 'memberSharedProfiles', 'owner')));
    const withdraw = writeBatch(owner);
    withdraw.delete(index);
    withdraw.delete(profile);
    withdraw.delete(meta);
    await assertSucceeds(withdraw.commit());
    assert.equal((await assertSucceeds(getDocs(query(collection(viewer, 'memberSharedProfileIndex'), limit(50))))).size, 0);
  } finally {
    await environment.cleanup();
  }
});

test('アイコン画像は公開前には本人のみ、公開後の保存は会員向けにも反映できる', async () => {
  const environment = await initializeTestEnvironment({ projectId: 'demo-beyond-login', firestore: { rules } });
  const imageData = 'data:image/webp;base64,UklGRg==';
  const avatar = { kind: 'image', text: '', color: '#eef1f8', imageData, updatedAt: serverTimestamp() };
  try {
    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'owner@example.test'), { active: true, memberId: '100001', name: '公開会員', memberTypes: ['current'], organizerRoles: [] });
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'viewer@example.test'), { active: true });
    });
    const owner = environment.authenticatedContext('owner', { email: 'owner@example.test', email_verified: true }).firestore();
    const viewer = environment.authenticatedContext('viewer', { email: 'viewer@example.test', email_verified: true }).firestore();
    const anonymous = environment.unauthenticatedContext().firestore();
    const privateAvatar = doc(owner, 'memberSelfAvatars', 'owner');
    const sharedAvatar = doc(owner, 'memberSharedAvatars', 'owner');
    await assertSucceeds(setDoc(privateAvatar, avatar));
    assert.equal((await assertSucceeds(getDoc(sharedAvatar))).exists(), false);
    await assertFails(getDoc(doc(viewer, 'memberSelfAvatars', 'owner')));
    await assertFails(getDoc(doc(viewer, 'memberSharedAvatars', 'owner')));
    await assertFails(setDoc(sharedAvatar, avatar));
    await assertFails(setDoc(privateAvatar, { ...avatar, imageData: 'data:image/svg+xml;base64,PHN2Zz4=' }));
    await assertFails(setDoc(privateAvatar, { ...avatar, imageData: 'data:image/webp;base64,' + 'A'.repeat(55_000) }));
    await assertSucceeds(setDoc(privateAvatar, { ...avatar, imageData: 'data:image/jpeg;base64,/9j/' }));

    const publish = writeBatch(owner);
    publish.set(doc(owner, 'memberSharedProfileMeta', 'owner'), { email: 'owner@example.test', memberId: '100001' });
    publish.set(doc(owner, 'memberSharedProfiles', 'owner'), {
      uid: 'owner', name: '公開会員', memberTypes: ['current'], organizerRoles: [], affiliation: '', bio: '', interests: [], strengths: [], currentActivity: '', updatedAt: serverTimestamp(),
    });
    publish.set(doc(owner, 'memberSharedProfileIndex', 'owner'), { uid: 'owner' });
    publish.set(sharedAvatar, avatar);
    await assertSucceeds(publish.commit());
    assert.equal((await assertSucceeds(getDoc(doc(viewer, 'memberSharedAvatars', 'owner')))).data().imageData, imageData);
    await assertSucceeds(setDoc(sharedAvatar, { ...avatar, imageData: 'data:image/jpeg;base64,/9j/' }));
    assert.equal((await getDoc(doc(viewer, 'memberSharedAvatars', 'owner'))).data().imageData, 'data:image/jpeg;base64,/9j/');
    const savePublishedAvatar = writeBatch(owner);
    savePublishedAvatar.set(privateAvatar, { kind: 'text', text: '森', color: '#e0f2ef', imageData: '', updatedAt: serverTimestamp() });
    savePublishedAvatar.set(doc(owner, 'memberSharedProfiles', 'owner'), {
      uid: 'owner', name: '公開会員', memberTypes: ['current'], organizerRoles: [], affiliation: '', bio: '', interests: [], strengths: [], currentActivity: '', updatedAt: serverTimestamp(),
    });
    savePublishedAvatar.set(sharedAvatar, { kind: 'text', text: '森', color: '#e0f2ef', imageData: '', updatedAt: serverTimestamp() });
    await assertSucceeds(savePublishedAvatar.commit());
    assert.equal((await getDoc(doc(viewer, 'memberSharedAvatars', 'owner'))).data().text, '森');
    await assertFails(getDoc(doc(anonymous, 'memberSharedAvatars', 'owner')));
    await assertFails(getDocs(collection(viewer, 'memberSharedAvatars')));

    const update = writeBatch(owner);
    update.set(doc(owner, 'memberSharedProfileMeta', 'owner'), { email: 'owner@example.test', memberId: '100001' });
    update.set(doc(owner, 'memberSharedProfiles', 'owner'), {
      uid: 'owner', name: '公開会員', memberTypes: ['current'], organizerRoles: [], affiliation: '', bio: '更新後', interests: [], strengths: [], currentActivity: '', updatedAt: serverTimestamp(),
    });
    update.set(sharedAvatar, { kind: 'text', text: '森', color: '#e0f2ef', imageData: '', updatedAt: serverTimestamp() });
    await assertSucceeds(update.commit());
    assert.equal((await assertSucceeds(getDoc(doc(viewer, 'memberSharedAvatars', 'owner')))).data().text, '森');

    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'memberStatusByEmail', 'owner@example.test'), { active: false, memberId: '100001', name: '公開会員', memberTypes: ['current'], organizerRoles: [] });
    });
    await assertFails(getDoc(doc(viewer, 'memberSharedAvatars', 'owner')));
    const withdraw = writeBatch(owner);
    withdraw.delete(doc(owner, 'memberSharedProfileIndex', 'owner'));
    withdraw.delete(doc(owner, 'memberSharedProfiles', 'owner'));
    withdraw.delete(doc(owner, 'memberSharedProfileMeta', 'owner'));
    withdraw.delete(sharedAvatar);
    await assertSucceeds(withdraw.commit());
    await assertFails(getDoc(doc(viewer, 'memberSharedAvatars', 'owner')));
  } finally {
    await environment.cleanup();
  }
});
