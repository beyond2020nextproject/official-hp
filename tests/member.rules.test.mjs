import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';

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
