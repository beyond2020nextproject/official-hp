import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const required = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
];

function fail(message) {
  console.error(`Release check failed: ${message}`);
  process.exitCode = 1;
}

const phase = process.argv[2];
if (phase === 'config') {
  const missing = required.filter((key) => !process.env[key]?.trim());
  if (missing.length) {
    fail(`Firebase config is missing: ${missing.join(', ')}`);
  } else {
    if (process.env.VITE_FIREBASE_PROJECT_ID !== 'beyond-official-hp01') {
      fail('Firebase project ID does not match the intended project.');
    }
    if (process.env.VITE_FIREBASE_AUTH_DOMAIN !== 'beyond-official-hp01.firebaseapp.com') {
      fail('Firebase auth domain does not match the intended Web app.');
    }
    if (process.env.VITE_FIREBASE_APP_ID !== '1:813540256573:web:ddf05c39621cca5345b354') {
      fail('Firebase app ID does not match the intended Web app.');
    }
  }
  if (process.env.VITE_FIREBASE_USE_EMULATORS === 'true') {
    fail('Firebase emulator mode cannot be used for release.');
  }
  if (process.env.VITE_OBOG_WEBSITE_USER_KEY || process.env.VITE_OBOG_WEBSITE_PASSWORD_KEY) {
    fail('Legacy shared credentials must not be included in a release.');
  }
} else if (phase === 'output') {
  const dist = join(process.cwd(), 'dist');
  if (!existsSync(join(dist, 'index.html'))) fail('Build output is missing.');
  for (const path of ['members.json', 'images/members']) {
    if (existsSync(join(dist, path))) fail(`Legacy member data is in build output: ${path}`);
  }
  const assets = join(dist, 'assets');
  if (existsSync(assets)) {
    for (const file of readdirSync(assets).filter((name) => name.endsWith('.js'))) {
      const source = readFileSync(join(assets, file), 'utf8');
      if (source.includes('VITE_OBOG_WEBSITE_') || source.includes('members.json')) {
        fail(`Legacy member page code is in build output: ${file}`);
      }
    }
  }
} else {
  fail('Use "config" or "output".');
}
