#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { initializeApp } from 'firebase/app';
import {
  doc,
  getFirestore,
  writeBatch,
  getCountFromServer,
  collection,
} from 'firebase/firestore';
import { loadEnv } from './supabase-admin.mjs';

const BATCH_LIMIT = 400; // Firestore allows up to 500 writes per batch

function parseArgs(argv) {
  let filePath = null;
  let yes = false;
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--yes' || arg === '-y') {
      yes = true;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--file' || arg === '-f') {
      filePath = argv[i + 1] || null;
      i++;
    } else if (arg.startsWith('--file=')) {
      filePath = arg.slice('--file='.length);
    } else if (!arg.startsWith('-') && !filePath) {
      filePath = arg;
    }
  }

  return { filePath, yes, dryRun };
}

function findLatestBackup() {
  const backupDir = path.resolve(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) return null;
  const files = fs
    .readdirSync(backupDir)
    .filter((f) => f.startsWith('snooker-backup-') && f.endsWith('.json'))
    .sort()
    .reverse();
  return files.length > 0 ? path.join(backupDir, files[0]) : null;
}

function askConfirmation(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase() === 'yes');
    });
  });
}

// Firestore rejects `undefined` values inside documents/arrays
function sanitizeForFirestore(value) {
  if (value === undefined) return null;
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(sanitizeForFirestore);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (v !== undefined) {
      out[k] = sanitizeForFirestore(v);
    }
  }
  return out;
}

async function commitCollection(db, collectionName, rows) {
  for (let i = 0; i < rows.length; i += BATCH_LIMIT) {
    const slice = rows.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const row of slice) {
      if (!row || !row.id) {
        throw new Error(`Row in "${collectionName}" is missing an id field.`);
      }
      const ref = doc(db, collectionName, String(row.id));
      batch.set(ref, sanitizeForFirestore(row), { merge: true });
    }
    await batch.commit();
  }
}

async function main() {
  const { filePath, yes, dryRun } = parseArgs(process.argv.slice(2));
  const resolvedFile = filePath
    ? path.resolve(process.cwd(), filePath)
    : findLatestBackup();

  if (!resolvedFile || !fs.existsSync(resolvedFile)) {
    throw new Error(
      'Backup file not found. Pass --file backups/<snapshot>.json or run npm run db:backup first.'
    );
  }

  const env = loadEnv();
  const firebaseConfig = {
    apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
    authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
    projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
    storageBucket: env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
  };

  if (!firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.appId) {
    throw new Error(
      'Missing NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_PROJECT_ID, or NEXT_PUBLIC_FIREBASE_APP_ID in .env/.env.local.'
    );
  }

  const backup = JSON.parse(fs.readFileSync(resolvedFile, 'utf8'));
  if (!backup || typeof backup !== 'object' || !backup.tables) {
    throw new Error('Invalid backup format: missing "tables" object.');
  }

  const tables = ['players', 'matches', 'frames', 'breaks'];

  console.log('--- Snooker Tracker: Import Backup to Firestore ---');
  console.log(`Target project: ${firebaseConfig.projectId}`);
  console.log(`Backup file:    ${path.relative(process.cwd(), resolvedFile)}`);
  console.log(`Exported at:    ${backup.exportedAt || 'unknown'}`);

  for (const name of tables) {
    const rows = Array.isArray(backup.tables[name]) ? backup.tables[name] : [];
    console.log(`  • ${name}: ${rows.length} docs to upsert`);
  }

  if (dryRun) {
    console.log('Dry run complete. No Firestore changes were made.');
    return;
  }

  if (!yes) {
    if (!process.stdin.isTTY) {
      throw new Error('Non-interactive shell: pass --yes to confirm writing to Firestore.');
    }
    const confirmed = await askConfirmation(
      '\nThis will upsert backup docs into Firestore (existing matching IDs will be merged). Type "yes" to continue: '
    );
    if (!confirmed) {
      console.log('Import cancelled.');
      return;
    }
  }

  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  for (const name of tables) {
    const rows = Array.isArray(backup.tables[name]) ? backup.tables[name] : [];
    if (rows.length === 0) continue;
    await commitCollection(db, name, rows);
    console.log(`  ✓ Imported ${rows.length} docs into ${name}`);
  }

  console.log('\nVerifying Firestore collection counts:');
  for (const name of tables) {
    const snap = await getCountFromServer(collection(db, name));
    console.log(`  • ${name}: ${snap.data().count} docs`);
  }

  console.log('✓ Import complete.');
  process.exit(0);
}

main().catch((err) => {
  console.error(`Import failed: ${err.message}`);
  if (String(err.message).includes('NOT_FOUND') || String(err.code) === 'not-found') {
    console.error(
      '\nHint: Create the (default) Firestore database first in Firebase Console -> Databases and storage -> Firestore Database.'
    );
  }
  if (String(err.message).includes('PERMISSION_DENIED') || String(err.code) === 'permission-denied') {
    console.error(
      '\nHint: Publish the rules from firestore.rules in Firebase Console -> Firestore Database -> Rules.'
    );
  }
  process.exit(1);
});
