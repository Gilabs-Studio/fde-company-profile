#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const webSrcDir = path.join(rootDir, 'apps', 'web', 'src');

export function scanBoundaries(srcRoot) {
  const violations = [];

  function walk(currentDir) {
    if (!fs.existsSync(currentDir)) return;
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && entry.name !== '.git') {
          walk(fullPath);
        }
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name);
        if (['.ts', '.tsx', '.js', '.jsx'].includes(ext) && !entry.name.endsWith('.test.tsx') && !entry.name.endsWith('.test.ts')) {
          checkFileBoundaries(fullPath, srcRoot, violations);
        }
      }
    }
  }

  walk(srcRoot);
  return violations;
}

export function checkFileBoundaries(filePath, srcRoot, violations) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const relPath = path.relative(srcRoot, filePath).replace(/\\/g, '/');
  const pathParts = relPath.split('/');

  const importRegex = /(?:import|export)\s+(?:[\w*\s{},]*\s+from\s+)?['"]([^'"]+)['"]/g;

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    let match;
    importRegex.lastIndex = 0;

    while ((match = importRegex.exec(line)) !== null) {
      const importTarget = match[1];

      // Rule 1: shared layer must not import from features, routes, or app
      if (pathParts[0] === 'shared') {
        if (
          importTarget.startsWith('@/features') ||
          importTarget.startsWith('@/routes') ||
          importTarget.startsWith('@/app') ||
          importTarget.includes('../features') ||
          importTarget.includes('../routes')
        ) {
          violations.push({
            file: filePath,
            line: lineIndex + 1,
            rule: 'SHARED_LAYER_LEAK',
            message: `Shared layer cannot import from features/routes/app: "${importTarget}"`,
            snippet: line.trim(),
          });
        }
      }

      // Rule 2: Feature cannot import another feature
      if (pathParts[0] === 'features' && pathParts.length >= 2) {
        const currentFeature = pathParts[1];

        // Check alias import e.g. '@/features/other'
        const aliasMatch = importTarget.match(/^@\/features\/([^/]+)/);
        if (aliasMatch && aliasMatch[1] !== currentFeature) {
          violations.push({
            file: filePath,
            line: lineIndex + 1,
            rule: 'CROSS_FEATURE_IMPORT',
            message: `Feature '${currentFeature}' cannot import from feature '${aliasMatch[1]}'`,
            snippet: line.trim(),
          });
        }

        // Check relative import e.g. '../../other-feature'
        if (importTarget.startsWith('..')) {
          const resolved = path.resolve(path.dirname(filePath), importTarget).replace(/\\/g, '/');
          const relResolved = path.relative(srcRoot, resolved).replace(/\\/g, '/');
          const resolvedParts = relResolved.split('/');
          if (resolvedParts[0] === 'features' && resolvedParts[1] !== currentFeature) {
            violations.push({
              file: filePath,
              line: lineIndex + 1,
              rule: 'CROSS_FEATURE_IMPORT',
              message: `Feature '${currentFeature}' cannot import from relative feature '${resolvedParts[1]}'`,
              snippet: line.trim(),
            });
          }
        }
      }

      // Rule 3: Component inside features/<f>/components cannot import services or hooks
      if (pathParts[0] === 'features' && pathParts[2] === 'components') {
        if (
          importTarget.includes('services') ||
          importTarget.includes('hooks') ||
          importTarget.startsWith('@/features/' + pathParts[1] + '/services') ||
          importTarget.startsWith('@/features/' + pathParts[1] + '/hooks')
        ) {
          violations.push({
            file: filePath,
            line: lineIndex + 1,
            rule: 'COMPONENT_CALLS_SERVICE_OR_HOOK',
            message: `Component in '${relPath}' must be purely presentational; cannot import services or hooks directly: "${importTarget}"`,
            snippet: line.trim(),
          });
        }
      }

      // Rule 4: External layers importing feature must only import via index.ts
      if (pathParts[0] !== 'features') {
        const deepImportMatch = importTarget.match(/^@\/features\/([^/]+)\/(.+)$/);
        if (deepImportMatch && deepImportMatch[2] !== 'index') {
          violations.push({
            file: filePath,
            line: lineIndex + 1,
            rule: 'DEEP_FEATURE_IMPORT',
            message: `External layer must import feature '${deepImportMatch[1]}' via index.ts, not deep path "${deepImportMatch[2]}"`,
            snippet: line.trim(),
          });
        }
      }
    }
  }

  return violations;
}

// Self-test for intentional violations
export function testIntentionalViolations() {
  const tmpDir = path.join(rootDir, 'node_modules', '.tmp_boundaries_test');
  fs.mkdirSync(path.join(tmpDir, 'features', 'billing', 'components'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, 'features', 'requests'), { recursive: true });

  // 1. Cross-feature import violation
  const crossFile = path.join(tmpDir, 'features', 'billing', 'billing.ts');
  fs.writeFileSync(
    crossFile,
    "import { requestService } from '@/features/requests/services/request.service';",
    'utf-8'
  );

  // 2. Component calls service violation
  const compFile = path.join(tmpDir, 'features', 'billing', 'components', 'InvoiceCard.tsx');
  fs.writeFileSync(
    compFile,
    "import { billingService } from '../services/billing.service';",
    'utf-8'
  );

  const violations = scanBoundaries(tmpDir);
  fs.rmSync(tmpDir, { recursive: true, force: true });

  const foundRules = new Set(violations.map((v) => v.rule));
  const caughtCross = foundRules.has('CROSS_FEATURE_IMPORT');
  const caughtComp = foundRules.has('COMPONENT_CALLS_SERVICE_OR_HOOK');

  return {
    allCaught: caughtCross && caughtComp,
    violations,
    caughtCross,
    caughtComp,
  };
}

// CLI Execution
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const isTestMode = process.argv.includes('--test-violations');

  if (isTestMode) {
    console.log('🧪 [check-feature-boundaries] Menjalankan uji pelanggaran sengaja...');
    const result = testIntentionalViolations();
    if (result.allCaught) {
      console.log('✅ [check-feature-boundaries] Berhasil mendeteksi SEMUA pelanggaran sengaja:');
      console.log('   - CROSS_FEATURE_IMPORT');
      console.log('   - COMPONENT_CALLS_SERVICE_OR_HOOK');
      process.exit(0);
    } else {
      console.error('❌ [check-feature-boundaries] Gagal mendeteksi beberapa pelanggaran:', result);
      process.exit(1);
    }
  }

  console.log('🔍 [check-feature-boundaries] Memeriksa batas arsitektur di apps/web/src...');
  const violations = scanBoundaries(webSrcDir);

  if (violations.length > 0) {
    console.error(`❌ [check-feature-boundaries] Ditemukan ${violations.length} pelanggaran batas arsitektur:\n`);
    for (const v of violations) {
      const rel = path.relative(rootDir, v.file);
      console.error(`   ${rel}:${v.line} [${v.rule}]`);
      console.error(`   ${v.message}`);
      console.error(`   Snippet: ${v.snippet}\n`);
    }
    process.exit(1);
  }

  console.log('✅ [check-feature-boundaries] Seluruh batas arsitektur frontend (routes -> features -> shared) terpenuhi!');
  process.exit(0);
}
