#!/usr/bin/env node

/**
 * GiLabs Blog & Content Humanizer Linter (Anti-AI-Slop & Google Helpful Content)
 *
 * Mendeteksi pola tulisan AI generik (Bahasa Indonesia & Inggris), klaim tanpa bukti,
 * ritme kalimat monoton, serta kelengkapan sinyal E-E-A-T sebelum artikel blog dipublikasikan.
 *
 * Mengacu pada:
 * - Google Search Central: Creating Helpful Content & Using Generative AI Content
 * - Wikipedia: Signs of AI Writing
 * - Antislop Copywriting Rules
 *
 * Penggunaan:
 *   node scripts/check-blog-humanizer.mjs [file-atau-folder ...]
 *   node scripts/check-blog-humanizer.mjs --strict
 *   node scripts/check-blog-humanizer.mjs --test-violations
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const DEFAULT_SCAN_DIRS = [
  path.join(rootDir, "apps", "web", "src", "content"),
  path.join(rootDir, "apps", "web", "src", "features", "blog"),
  path.join(rootDir, "docs", "blog"),
];

const TEXT_EXTENSIONS = new Set([".md", ".mdx", ".txt"]);

const PHRASE_RULES = [
  {
    id: "CHATBOT_ARTIFACT",
    severity: "error",
    penalty: 25,
    description: "Sisa percakapan chatbot AI terbawa ke artikel.",
    patterns: [
      /\bsemoga\s+(?:artikel\s+ini\s+)?membantu\b/gi,
      /\bjika\s+anda\s+memiliki\s+pertanyaan\s+lebih\s+lanjut\b/gi,
      /\btentu,\s*berikut\s+(?:adalah|ini)\b/gi,
      /\bi\s+hope\s+this\s+helps\b/gi,
      /\blet\s+me\s+know\s+if\s+you(?:'d| would)\s+like\b/gi,
    ],
  },
  {
    id: "AI_CLICHE_OPENER",
    severity: "error",
    penalty: 12,
    description: "Pembuka/transisi klise khas artikel AI generik (ganti dengan fakta atau masalah konkret).",
    patterns: [
      /\bdi\s+era\s+digital\s+(?:saat\s+ini|modern|sekarang)\b/gi,
      /\bdi\s+tengah\s+pesatnya\s+perkembangan\b/gi,
      /\bdalam\s+lanskap\s+(?:bisnis|teknologi|digital)\s+(?:modern|saat\s+ini)\b/gi,
      /\btidak\s+dapat\s+dipungkiri\s+bahwa\b/gi,
      /\btak\s+dapat\s+dipungkiri\b/gi,
      /\bmari\s+kita\s+(?:bahas|selami|kupas\s+tuntas|jelajahi)\b/gi,
      /\btanpa\s+basa-basi\s+lagi\b/gi,
      /\bin\s+today'?s\s+(?:fast-paced|digital|modern)\s+(?:world|landscape|era)\b/gi,
      /\blet'?s\s+dive\s+(?:in|into)\b/gi,
      /\bwithout\s+further\s+ado\b/gi,
      /\bin\s+this\s+comprehensive\s+guide\b/gi,
    ],
  },
  {
    id: "EMPTY_AI_BUZZWORD",
    severity: "error",
    penalty: 10,
    description: "Kosakata hiperbola kosong khas LLM (ganti dengan penjelasan kerja sistem yang spesifik).",
    patterns: [
      /\bgame[- ]changer\b/gi,
      /\bmengubah\s+permainan\b/gi,
      /\bmengoptimalkan\s+potensi\s+penuh\b/gi,
      /\bmembawa\s+bisnis\s+(?:anda\s+)?ke\s+level\s+berikutnya\b/gi,
      /\bholistik\s+dan\s+komprehensif\b/gi,
      /\bunlock\s+the\s+(?:full\s+)?power\b/gi,
      /\bdelve\s+into\b/gi,
      /\btapestry\b/gi,
      /\btestament\s+to\b/gi,
      /\bpivotal\s+moment\b/gi,
      /\bseamless\s+synergy\b/gi,
    ],
  },
  {
    id: "UNVERIFIED_HYPE_CLAIM",
    severity: "error",
    penalty: 15,
    description: "Klaim otoritas/statistik tanpa sumber nyata (berisiko melanggar E-E-A-T & fakta AI).",
    patterns: [
      /\bdipercaya\s+(?:oleh\s+)?ribuan\s+(?:perusahaan|bisnis|tim)\b/gi,
      /\btrusted\s+by\s+thousands\s+of\b/gi,
      /\bterbaik\s+di\s+dunia\b/gi,
      /\b#1\s+di\s+indonesia\b/gi,
      /\bpara\s+ahli\s+(?:mengatakan|sepakat|menilai)\b/gi,
      /\bexperts\s+(?:say|agree|believe)\b/gi,
      /\bindustry\s+observers\b/gi,
    ],
  },
  {
    id: "FAKE_CANDID_OPENER",
    severity: "error",
    penalty: 12,
    description: "Pembuka pura-pura jujur khas LLM (langsung nyatakan poinnya tanpa jeda teatrikal).",
    patterns: [
      /\bjujur\s+saja[,!?\s]/gi,
      /\bterus\s+terang[,!?\s]/gi,
      /(?:^|[.!?]\s+)faktanya[,:\s]/gim,
      /\bhonestly\?/gi,
      /\blet'?s\s+be\s+honest\b/gi,
      /\breal\s+talk[,:\s]/gi,
      /\bhere'?s\s+the\s+thing[,:\s]/gi,
    ],
  },
  {
    id: "GENERIC_AI_CONCLUSION",
    severity: "warn",
    penalty: 8,
    description: "Penutup klise AI tanpa informasi baru (akhiri dengan langkah konkret atau fakta terakhir).",
    patterns: [
      /^\s*(?:#{1,3}\s*)?kesimpulannya[,:\s]/gim,
      /\bmasa\s+depan\s+terlihat\s+cerah\b/gi,
      /\bthe\s+future\s+looks\s+bright\b/gi,
      /\bexciting\s+times\s+lie\s+ahead\b/gi,
    ],
  },
];

function stripCodeBlocks(text) {
  return text.replace(/```[\s\S]*?```/g, "").replace(/`[^`]+`/g, "");
}

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { frontmatter: null, body: text };
  const raw = match[1];
  const fields = {};
  for (const line of raw.split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.+)$/);
    if (kv) {
      fields[kv[1].trim()] = kv[2].trim().replace(/^["']|["']$/g, "");
    }
  }
  return { frontmatter: fields, body: text.slice(match[0].length) };
}

function getLineNumber(text, index) {
  return text.slice(0, index).split(/\r?\n/).length;
}

export function lintProseContent(rawText, filePath, options = {}) {
  const { strict = false, isBlogArticle = true } = options;
  const issues = [];
  let score = 100;

  const addIssue = (severity, rule, message, penalty = 0, line = null) => {
    const effectiveSeverity = strict && severity === "warn" ? "error" : severity;
    issues.push({ severity: effectiveSeverity, rule, file: filePath, line, message });
    score = Math.max(0, score - penalty);
  };

  const { frontmatter, body } = parseFrontmatter(rawText);
  const prose = stripCodeBlocks(body);

  // 1. Cek frasa AI / anti-slop
  for (const rule of PHRASE_RULES) {
    for (const pattern of rule.patterns) {
      pattern.lastIndex = 0;
      let m;
      while ((m = pattern.exec(prose)) !== null) {
        addIssue(
          rule.severity,
          rule.id,
          `Ditemukan "${m[0].trim()}". ${rule.description}`,
          rule.penalty,
          getLineNumber(prose, m.index)
        );
      }
    }
  }

  // 2. Cek em-dash & double-hyphen cluster (antislop R-02)
  const emDashes = prose.match(/—|\s--\s/g) || [];
  if (emDashes.length >= 2) {
    addIssue(
      "error",
      "EM_DASH_CLUSTER",
      `Ditemukan ${emDashes.length} em-dash/double-hyphen (— / --). Ganti dengan koma, titik, titik dua, atau tanda kurung agar ritme lebih natural.`,
      Math.min(20, emDashes.length * 4)
    );
  }

  // 3. Cek paralelisme negatif ("bukan X, tapi/melainkan Y", "tidak X, melainkan Y", "not just X, it's Y")
  const negParallelRegex =
    /\b(?:bukan\s+(?:sekadar\s+|hanya\s+|cuma\s+)?[^.!?\n]{2,70},\s*(?:melainkan|tetapi|tapi)\b|tidak\s+[^.!?\n]{2,60},\s*melainkan\b|it'?s\s+not\s+just\s+[^.!?\n]{2,50},?\s+it'?s\b)/gi;
  let negMatch;
  while ((negMatch = negParallelRegex.exec(prose)) !== null) {
    addIssue(
      "error",
      "NEGATIVE_PARALLELISM_CLUSTER",
      `Ditemukan pola kontras khas AI "${negMatch[0].trim()}". Tulis langsung pernyataan positifnya tanpa pola "bukan X, tapi/melainkan Y".`,
      12,
      getLineNumber(prose, negMatch.index)
    );
  }

  // 3b. Cek kata sambung klise AI berulang di awal kalimat
  const transitionMatches =
    prose.match(
      /(?:^|[.!?]\s+)(?:selain\s+itu|di\s+sisi\s+lain|sementara\s+itu|akibatnya|dengan\s+demikian|lebih\s+jauh\s+lagi|oleh\s+karena\s+itu|tidak\s+hanya\s+itu|pada\s+akhirnya|furthermore|moreover|additionally|in\s+addition|consequently),/gim
    ) || [];
  if (transitionMatches.length >= 2) {
    addIssue(
      "warn",
      "AI_TRANSITION_CRUTCH",
      `Ditemukan ${transitionMatches.length} kata sambung klise AI ("Selain itu,", "Di sisi lain,", "Akibatnya,", dsb.). Hapus sebagian dan langsung masuk ke subjek kalimat berikutnya.`,
      10
    );
  }

  // 4. Cek heading atau bullet berhias emoji dekoratif
  const emojiHeadingRegex = /^\s*(?:#{1,6}|[-*])\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gmu;
  const emojiMatches = prose.match(emojiHeadingRegex) || [];
  if (emojiMatches.length >= 2) {
    addIssue(
      "error",
      "EMOJI_DECORATION_SPAM",
      `Ditemukan ${emojiMatches.length} heading/bullet diawali emoji dekoratif. Hapus emoji hiasan agar tulisan terasa editorial, bukan output chatbot.`,
      10
    );
  }

  // 5. Cek inline-header bullet template beruntun ("- **Label:** ..." atau "1. Label: ...")
  const lines = prose.split(/\r?\n/);
  let consecutiveInlineHeaderBullets = 0;
  let maxInlineHeaderRun = 0;
  let consecutivePlainLabelList = 0;
  let maxPlainLabelRun = 0;
  for (const line of lines) {
    if (/^\s*[-*]\s+\*\*[^*]{2,40}:\*\*/.test(line)) {
      consecutiveInlineHeaderBullets++;
      maxInlineHeaderRun = Math.max(maxInlineHeaderRun, consecutiveInlineHeaderBullets);
    } else if (line.trim() !== "") {
      consecutiveInlineHeaderBullets = 0;
    }

    if (/^\s*(?:[-*]|\d+\.)\s+[^:.\n]{3,65}:\s+\S/.test(line)) {
      consecutivePlainLabelList++;
      maxPlainLabelRun = Math.max(maxPlainLabelRun, consecutivePlainLabelList);
    } else if (line.trim() !== "") {
      consecutivePlainLabelList = 0;
    }
  }
  if (maxInlineHeaderRun >= 4) {
    addIssue(
      "warn",
      "INLINE_HEADER_BULLET_TEMPLATE",
      `Ditemukan ${maxInlineHeaderRun} bullet beruntun berpola "- **Label:** ...". Ubah sebagian menjadi paragraf mengalir agar tidak terlihat seperti template LLM.`,
      10
    );
  }
  if (maxPlainLabelRun >= 3) {
    addIssue(
      "warn",
      "LABEL_COLON_LIST_TEMPLATE",
      `Ditemukan ${maxPlainLabelRun} item daftar beruntun berpola "Label: penjelasan...". Ubah menjadi kalimat langsung atau paragraf pendek agar tidak terasa seperti output template AI.`,
      10
    );
  }

  // 5b. Cek jargon developer pada konten bisnis studi-kasus
  const isBusinessCaseStudy = /studi-kasus/i.test(filePath);
  if (isBusinessCaseStudy) {
    const devJargonRegex =
      /\b(?:keputusan\s+teknis|leaflet|next\.js|postgresql|turborepo|zustand|tanstack|websocket|rbac|jwt|docker|cloudflare\s+r2|supabase|laravel|monorepo|idempotensi|row\s+locking)\b/gi;
    let jMatch;
    while ((jMatch = devJargonRegex.exec(prose)) !== null) {
      addIssue(
        "error",
        "DEV_JARGON_IN_BUSINESS_COPY",
        `Ditemukan jargon teknis "${jMatch[0].trim()}" pada artikel untuk pembaca bisnis. Ganti dengan manfaat operasional sehari-hari.`,
        8,
        getLineNumber(prose, jMatch.index)
      );
    }
  }

  // 6. Cek kepadatan boldface berlebihan
  const words = prose
    .replace(/[#*_[\]()>]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0);
  const boldSpans = prose.match(/\*\*[^*\n]+\*\*/g) || [];
  if (words.length >= 100 && boldSpans.length / (words.length / 100) > 6) {
    addIssue(
      "warn",
      "BOLDFACE_OVERUSE",
      `Terlalu banyak penebalan teks (${boldSpans.length} bold dalam ${words.length} kata). Gunakan bold selektif hanya pada poin kunci.`,
      8
    );
  }

  // 7. Cek variasi panjang kalimat (burstiness)
  const plainSentences = prose
    .replace(/^#{1,6}\s+.*$/gm, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .split(/[.!?]+/)
    .map((s) => s.trim().split(/\s+/).filter(Boolean).length)
    .filter((len) => len >= 4);

  if (plainSentences.length >= 8) {
    const mean = plainSentences.reduce((a, b) => a + b, 0) / plainSentences.length;
    const variance =
      plainSentences.reduce((sum, x) => sum + (x - mean) ** 2, 0) / plainSentences.length;
    const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;
    if (cv < 0.22) {
      addIssue(
        "warn",
        "FLAT_SENTENCE_CADENCE",
        `Ritme panjang kalimat terlalu seragam (CV=${cv.toFixed(2)}, ideal >= 0.30). Variasikan kalimat pendek (6-10 kata) dan panjang (18-28 kata) agar lebih manusiawi.`,
        10
      );
    }
  }

  // 8. Cek sinyal E-E-A-T & kedalaman konten untuk artikel blog (.md / .mdx)
  if (isBlogArticle) {
    if (frontmatter) {
      for (const reqField of ["title", "description", "author", "publishedAt"]) {
        if (!frontmatter[reqField]) {
          addIssue(
            "error",
            "EEAT_MISSING_FRONTMATTER",
            `Frontmatter artikel blog kekurangan properti wajib '${reqField}' (sinyal E-E-A-T & BlogPosting JSON-LD).`,
            8
          );
        }
      }
      if (frontmatter.author && /^(admin|ai|bot|chatgpt|gilabs bot)$/i.test(frontmatter.author)) {
        addIssue(
          "error",
          "EEAT_GENERIC_AUTHOR",
          `Nama penulis '${frontmatter.author}' terlalu generik. Gunakan nama penulis/tim engineer nyata (mis. "Tim Engineering GiLabs" atau nama penulis).`,
          10
        );
      }
    }

    if (words.length < 350) {
      addIssue(
        "warn",
        "THIN_BLOG_CONTENT",
        `Artikel terlalu tipis (${words.length} kata; disarankan >= 450 kata dengan contoh nyata, langkah teknis, atau studi kasus agar lolos Helpful Content Google).`,
        12
      );
    }
  }

  return { score, wordCount: words.length, issues };
}

function collectFiles(inputs) {
  const files = [];
  function walk(target) {
    if (!fs.existsSync(target)) return;
    const stat = fs.statSync(target);
    if (stat.isFile()) {
      if (TEXT_EXTENSIONS.has(path.extname(target))) {
        files.push(target);
      }
      return;
    }
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
        if (entry.name === "node_modules" || entry.name === ".git") continue;
        walk(path.join(target, entry.name));
      }
    }
  }

  for (const input of inputs) {
    walk(path.resolve(rootDir, input));
  }
  return files;
}

export function testIntentionalViolations() {
  const sampleSlop = `---
title: Panduan ERP
author: Admin
---

# 🚀 Panduan ERP Modern

Di era digital saat ini, tidak dapat dipungkiri bahwa ERP adalah game-changer — sistem ini — membawa bisnis Anda ke level berikutnya.
Jujur saja, mari kita bahas mengapa ini bukan sekadar software, melainkan mitra strategis. Ini bukan alat biasa, tapi fondasi masa depan.
Selain itu, perusahaan sering kesulitan. Di sisi lain, tim juga bingung.
Dipercaya oleh ribuan perusahaan, para ahli mengatakan ERP adalah terbaik di dunia.

- **Efisiensi:** Proses menjadi lebih cepat.
- **Akurasi:** Data lebih tepat.
- **Keamanan:** Data aman terjaga.
- **Skalabilitas:** Mudah diperbesar.

1. Masalah stok: gudang sering selisih.
2. Masalah nota: kasir salin ulang.
3. Masalah laporan: pemilik tunggu lama.

Kesimpulannya, masa depan terlihat cerah. Semoga membantu!
`;

  const result = lintProseContent(sampleSlop, "virtual/slop-blog.md", {
    strict: false,
    isBlogArticle: true,
  });
  const rules = new Set(result.issues.map((i) => i.rule));
  const expected = [
    "CHATBOT_ARTIFACT",
    "AI_CLICHE_OPENER",
    "EMPTY_AI_BUZZWORD",
    "UNVERIFIED_HYPE_CLAIM",
    "FAKE_CANDID_OPENER",
    "EM_DASH_CLUSTER",
    "NEGATIVE_PARALLELISM_CLUSTER",
    "AI_TRANSITION_CRUTCH",
    "INLINE_HEADER_BULLET_TEMPLATE",
    "LABEL_COLON_LIST_TEMPLATE",
    "EEAT_MISSING_FRONTMATTER",
    "EEAT_GENERIC_AUTHOR",
    "THIN_BLOG_CONTENT",
  ];

  return {
    allCaught: expected.every((r) => rules.has(r)),
    score: result.score,
    expected,
    found: [...rules],
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--test-violations")) {
    console.log("🧪 [check-blog-humanizer] Menjalankan uji deteksi AI-slop sengaja...");
    const res = testIntentionalViolations();
    if (res.allCaught) {
      console.log(
        `✅ [check-blog-humanizer] Berhasil mendeteksi seluruh ${res.expected.length} pola AI-slop (Skor artikel slop: ${res.score}/100):`
      );
      for (const r of res.expected) console.log(`   - ${r}`);
      process.exit(0);
    } else {
      console.error("❌ [check-blog-humanizer] Gagal mendeteksi sebagian pola:", res);
      process.exit(1);
    }
  }

  const strict = args.includes("--strict");
  const targetArgs = args.filter((a) => !a.startsWith("--"));
  const files =
    targetArgs.length > 0
      ? collectFiles(targetArgs)
      : collectFiles(DEFAULT_SCAN_DIRS.filter((d) => fs.existsSync(d)));

  if (files.length === 0) {
    console.log(
      "ℹ️  [check-blog-humanizer] Belum ada artikel blog (.md/.mdx) di apps/web/src/content, apps/web/src/features/blog, atau docs/blog."
    );
    console.log(
      "   Jalankan 'pnpm check:humanizer <path-file.md>' saat menulis artikel baru, atau '--test-violations' untuk uji linter."
    );
    process.exit(0);
  }

  let totalErrors = 0;
  let totalWarnings = 0;

  for (const file of files) {
    const raw = fs.readFileSync(file, "utf-8");
    const rel = path.relative(rootDir, file);
    const { score, wordCount, issues } = lintProseContent(raw, file, {
      strict,
      isBlogArticle: true,
    });
    const errs = issues.filter((i) => i.severity === "error");
    const warns = issues.filter((i) => i.severity === "warn");
    totalErrors += errs.length;
    totalWarnings += warns.length;

    const badge = errs.length === 0 ? "✅" : "❌";
    console.log(`${badge} ${rel} — Humanizer Score: ${score}/100 (${wordCount} kata)`);
    for (const issue of issues) {
      const icon = issue.severity === "error" ? "   [ERROR]" : "   [WARN] ";
      const loc = issue.line ? ` (baris ${issue.line})` : "";
      console.log(`${icon} [${issue.rule}]${loc} ${issue.message}`);
    }
  }

  if (totalErrors > 0) {
    console.error(
      `\n❌ [check-blog-humanizer] Gagal: ${totalErrors} error dan ${totalWarnings} warning ditemukan.`
    );
    process.exit(1);
  }

  console.log(
    `\n✅ [check-blog-humanizer] Semua ${files.length} artikel lulus standar Humanizer & Google Helpful Content!`
  );
  process.exit(0);
}
