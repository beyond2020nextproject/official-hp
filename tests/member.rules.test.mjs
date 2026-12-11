import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const rules = readFileSync(join(root, 'firestore.rules'), 'utf8');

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
    const inactiveDoc = await assertSucceeds(getDoc(doc(inactive, 'memberStatusByEmail', 'inactive@example.test')));
    assert.equal(inactiveDoc.data().active, false);
    await assertFails(getDoc(doc(unverified, 'memberStatusByEmail', 'member@example.test')));
    await assertFails(getDoc(doc(anonymous, 'memberStatusByEmail', 'member@example.test')));
    await assertFails(getDoc(doc(verified, 'memberStatusByEmail', 'inactive@example.test')));
    await assertFails(getDocs(collection(verified, 'memberStatusByEmail')));
    await assertFails(setDoc(doc(verified, 'memberStatusByEmail', 'member@example.test'), { active: false }));
    await assertFails(getDoc(doc(verified, 'memberProfiles', 'member')));
  } finally {
    await environment.cleanup();
  }
});
