#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const webSrcDir = path.join(rootDir, 'apps', 'web', 'src');

// Allowed files where primitive tokens or base resets are defined
const ALLOWED_FILES = [
  path.normalize('shared/styles/tokens.css'),
  path.normalize('shared/styles/base.css'),
  path.normalize('app/globals.css'),
];

// Patterns forbidden in components and feature code
const RULES = [
  {
    name: 'Raw Palette Class',
    description: 'Raw palette color classes (e.g. bg-blue-500, text-red-600) are forbidden. Use semantic classes.',
    regex: /\b(?:bg|text|border|ring|stroke|fill)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950)\b/g,
  },
  {
    name: 'Hex Color Code',
    description: 'Raw hex color codes (e.g. #ffffff, #6366f1) are forbidden. Use semantic tokens.',
    regex: /#[0-9a-fA-F]{3,8}\b/g,
  },
  {
    name: 'RGB/HSL Color',
    description: 'Raw rgb() or hsl() color functions are forbidden. Use semantic tokens.',
    regex: /\b(?:rgb|rgba|hsl|hsla)\([^)]+\)/g,
  },
  {
    name: 'Arbitrary Color/Dimension Value',
    description: 'Arbitrary values like w-[137px] or bg-[#123] are forbidden.',
    // Flag arbitrary color values, or arbitrary pixel widths/margins like w-[137px] (exempt touch target min-h-[44px] and micro scale-[0.98])
    regex: /\b(?:w|h|bg|text|border|p|px|py|m|mx|my)-\[(?!(?:44px|0\.98)).*?\]/g,
  },
  {
    name: 'Inline Style Attribute',
    description: 'Inline styles (style={{ ... }} or style="...") are forbidden.',
    regex: /\bstyle\s*=\s*(?:\{\{|\"[^"]*\")/g,
  },
];

export function scanDirectory(targetDir) {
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
        if (['.tsx', '.ts', '.jsx', '.js', '.html', '.css'].includes(ext)) {
          // Check if file is in allowed list
          const relToSrc = path.relative(webSrcDir, fullPath);
          if (ALLOWED_FILES.some((allowed) => relToSrc.endsWith(allowed))) {
            continue;
          }

          scanFile(fullPath, violations);
        }
      }
    }
  }

  walk(targetDir);
  return violations;
}

export function scanFile(filePath, violationsList = []) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];

    for (const rule of RULES) {
      rule.regex.lastIndex = 0;
      let match;
      while ((match = rule.regex.exec(line)) !== null) {
        violationsList.push({
          file: filePath,
          line: lineIndex + 1,
          matched: match[0],
          rule: rule.name,
          description: rule.description,
          codeSnippet: line.trim(),
        });
      }
    }
  }

  return violationsList;
}

// Self-test for intentional violations
export function testIntentionalViolations() {
  const sampleViolationSnippet = `
    const BadComponent = () => {
      return (
        <div className="bg-blue-500 w-[137px]" style={{ color: '#ff0000' }}>
          <span className="text-[rgb(255,0,0)]">Halo</span>
        </div>
      );
    };
  `;

  const tmpTestFile = path.join(rootDir, 'node_modules', '.tmp_test_violations.tsx');
  fs.mkdirSync(path.dirname(tmpTestFile), { recursive: true });
  fs.writeFileSync(tmpTestFile, sampleViolationSnippet, 'utf-8');

  const violations = scanFile(tmpTestFile);
  fs.unlinkSync(tmpTestFile);

  const foundRules = new Set(violations.map((v) => v.rule));
  const expectedRules = [
    'Raw Palette Class',
    'Arbitrary Color/Dimension Value',
    'Hex Color Code',
    'Inline Style Attribute',
    'RGB/HSL Color',
  ];

  const allCaught = expectedRules.every((r) => foundRules.has(r));
  return { allCaught, violations, expectedRules };
}

// CLI Execution
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const isTestMode = process.argv.includes('--test-violations');

  if (isTestMode) {
    console.log('🧪 [check-semantic-css] Menjalankan uji pelanggaran sengaja...');
    const result = testIntentionalViolations();
    if (result.allCaught) {
      console.log('✅ [check-semantic-css] Berhasil mendeteksi SEMUA 5 jenis pelanggaran:');
      for (const r of result.expectedRules) {
        console.log(`   - ${r}`);
      }
      process.exit(0);
    } else {
      console.error('❌ [check-semantic-css] Gagal mendeteksi beberapa pelanggaran:', result);
      process.exit(1);
    }
  }

  console.log('🔍 [check-semantic-css] Memeriksa kepatuhan CSS semantik di apps/web/src...');
  const violations = scanDirectory(webSrcDir);

  if (violations.length > 0) {
    console.error(`❌ [check-semantic-css] Ditemukan ${violations.length} pelanggaran CSS semantik:\n`);
    for (const v of violations) {
      const relPath = path.relative(rootDir, v.file);
      console.error(`   ${relPath}:${v.line} [${v.rule}]`);
      console.error(`   Pelanggaran: "${v.matched}"`);
      console.error(`   Snippet:     ${v.codeSnippet}`);
      console.error(`   Pesan:       ${v.description}\n`);
    }
    process.exit(1);
  }

  console.log('✅ [check-semantic-css] Seluruh kode frontend mematuhi sistem desain semantik!');
  process.exit(0);
}
