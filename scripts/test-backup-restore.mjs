#!/usr/bin/env node

/**
 * Automated Backup and Restore Verification Script
 * Validates:
 * 1. Execution of scripts/backup.sh and SHA256 generation.
 * 2. Execution of scripts/restore.sh into an isolated test database.
 * 3. Exact table-by-table row count equivalence between source and restored database.
 * 4. User data queryability on the restored database.
 * 5. Clean teardown of test artifacts.
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const SOURCE_DB_URL = process.env.SOURCE_DB_URL || 'postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable';
const ADMIN_DB_URL = process.env.ADMIN_DB_URL || 'postgres://postgres:postgres@localhost:5434/postgres?sslmode=disable';
const RESTORE_DB_NAME = 'gilabs_restore_test';
const RESTORE_DB_URL = `postgres://postgres:postgres@localhost:5434/${RESTORE_DB_NAME}?sslmode=disable`;

const tempDir = path.join('/tmp', `gilabs-backup-test-${Date.now()}`);
fs.mkdirSync(tempDir, { recursive: true });

console.log('🧪 [test-backup-restore] Starting automated backup and restore validation...');
console.log(`📂 [test-backup-restore] Backup directory: ${tempDir}`);
console.log(`🗄️ [test-backup-restore] Source database: ${SOURCE_DB_URL}`);
console.log(`🗄️ [test-backup-restore] Target test database: ${RESTORE_DB_URL}`);

function runPsql(dbUrl, query) {
  const cmd = `psql "${dbUrl}" -t -A -c "${query}"`;
  return execSync(cmd, { encoding: 'utf-8' }).trim();
}

try {
  // 1. Run backup
  console.log('\n📦 Step 1: Generating database backup using scripts/backup.sh...');
  execSync(`BACKUP_DIR="${tempDir}" "${path.join(rootDir, 'scripts', 'backup.sh')}" "${SOURCE_DB_URL}"`, {
    stdio: 'inherit',
    cwd: rootDir,
  });

  const files = fs.readdirSync(tempDir);
  const dumpFile = files.find((f) => f.endsWith('.dump'));
  const shaFile = files.find((f) => f.endsWith('.sha256'));

  if (!dumpFile || !shaFile) {
    throw new Error('Backup failed: .dump or .sha256 file was not created.');
  }

  const dumpPath = path.join(tempDir, dumpFile);
  console.log(`✅ Backup file created: ${dumpFile} (${fs.statSync(dumpPath).size} bytes)`);

  // 2. Prepare target database
  console.log('\n🗄️ Step 2: Preparing isolated target database...');
  runPsql(ADMIN_DB_URL, `DROP DATABASE IF EXISTS ${RESTORE_DB_NAME};`);
  runPsql(ADMIN_DB_URL, `CREATE DATABASE ${RESTORE_DB_NAME};`);
  console.log(`✅ Database ${RESTORE_DB_NAME} freshly created.`);

  // 3. Run restore
  console.log('\n♻️ Step 3: Restoring into target database using scripts/restore.sh...');
  execSync(`"${path.join(rootDir, 'scripts', 'restore.sh')}" "${dumpPath}" "${RESTORE_DB_URL}"`, {
    stdio: 'inherit',
    cwd: rootDir,
  });
  console.log('✅ Restore command completed.');

  // 4. Verify table row counts
  console.log('\n🔍 Step 4: Comparing row counts between source and restored databases...');
  const tableListQuery = `
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name;
  `;

  const sourceTables = runPsql(SOURCE_DB_URL, tableListQuery)
    .split('\n')
    .filter(Boolean);
  const restoreTables = runPsql(RESTORE_DB_URL, tableListQuery)
    .split('\n')
    .filter(Boolean);

  console.log(`📋 Discovered ${sourceTables.length} tables in source database.`);

  if (sourceTables.length === 0) {
    throw new Error('Source database has 0 tables! Is the database initialized?');
  }

  if (sourceTables.length !== restoreTables.length) {
    throw new Error(
      `Table count mismatch: Source has ${sourceTables.length} tables, restored has ${restoreTables.length} tables.`
    );
  }

  let totalSourceRows = 0;
  let totalRestoredRows = 0;

  for (const table of sourceTables) {
    const srcCount = parseInt(runPsql(SOURCE_DB_URL, `SELECT count(*) FROM "${table}";`), 10);
    const dstCount = parseInt(runPsql(RESTORE_DB_URL, `SELECT count(*) FROM "${table}";`), 10);

    totalSourceRows += srcCount;
    totalRestoredRows += dstCount;

    if (srcCount !== dstCount) {
      throw new Error(
        `Row count mismatch on table "${table}": source=${srcCount}, restored=${dstCount}`
      );
    }
    console.log(`   ✓ Table "${table}": ${srcCount} rows (match)`);
  }

  console.log(
    `✅ Total rows matched: ${totalSourceRows} in source == ${totalRestoredRows} in restored across ${sourceTables.length} tables.`
  );

  // 5. Functional query check (users query)
  console.log('\n👤 Step 5: Querying active user accounts from restored database...');
  const usersOutput = runPsql(
    RESTORE_DB_URL,
    'SELECT email, staff_role, created_at FROM core_users LIMIT 5;'
  );
  console.log('   Restored users snippet:');
  console.log('   ----------------------------------------');
  for (const line of usersOutput.split('\n')) {
    console.log(`   | ${line}`);
  }
  console.log('   ----------------------------------------');

  console.log('\n🎉 ALL BACKUP & RESTORE CHECKS PASSED SUCCESSFULLY!');
} catch (err) {
  console.error('\n❌ Backup & restore test failed:', err.message);
  process.exit(1);
} finally {
  console.log('\n🧹 Cleaning up test artifacts...');
  try {
    runPsql(ADMIN_DB_URL, `DROP DATABASE IF EXISTS ${RESTORE_DB_NAME};`);
    fs.rmSync(tempDir, { recursive: true, force: true });
    console.log('✅ Cleanup completed.');
  } catch (cleanErr) {
    console.warn('⚠️ Cleanup warning:', cleanErr.message);
  }
}
