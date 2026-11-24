#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const patterns = [
  { name: 'Private Key', regex: /-----BEGIN (RSA|EC|DSA|OPENSSH|PGP)? PRIVATE KEY-----/ },
  { name: 'AWS Access Key ID', regex: /(?:A3T[A-Z0-9]|AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}/ },
  { name: 'AWS Secret Key', regex: /aws_secret_access_key\s*=\s*[A-Za-z0-9/+=]{40}/i },
  { name: 'GitHub Personal Access Token', regex: /gh[pousr]_[A-Za-z0-9_]{36,255}/ },
  { name: 'Slack Token', regex: /xox[baprs]-[0-9a-zA-Z]{10,48}/ },
  { name: 'Generic Hardcoded Secret/Token', regex: /(api[_-]?key|secret[_-]?key|auth[_-]?token)\s*[:=]\s*["'][A-Za-z0-9-_]{32,}["']/i },
];

const ignoredDirs = new Set(['.git', 'node_modules', 'dist', 'bin', 'pgdata', '.temp', 'tmp', 'coverage']);
const ignoredFiles = new Set(['pnpm-lock.yaml']);

let violations = 0;

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  for (const { name, regex } of patterns) {
    const match = content.match(regex);
    if (match) {
      console.error(`❌ [scan-secrets] Terdeteksi potensi rahasia (${name}) di: ${path.relative(rootDir, filePath)}`);
      violations++;
    }
  }
}

function walkDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) {
        walkDir(path.join(dir, entry.name));
      }
    } else if (entry.isFile()) {
      if (!ignoredFiles.has(entry.name)) {
        scanFile(path.join(dir, entry.name));
      }
    }
  }
}

console.log('🔍 [scan-secrets] Memulai pemindaian secret di repositori...');
walkDir(rootDir);

if (violations > 0) {
  console.error(`\n🚨 Ditemukan ${violations} potensi secret di codebase!`);
  process.exit(1);
} else {
  console.log('✅ [scan-secrets] Repositori bersih dari kunci privat dan secret kredensial.');
  process.exit(0);
}
