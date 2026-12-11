#!/usr/bin/env node

/**
 * GiLabs SEO Linter (Google Search Central Compliance)
 *
 * Memeriksa seluruh halaman publik Next.js App Router, robots.ts, sitemap.ts,
 * metadata, JSON-LD, dan kepatuhan gambar/lazy-loading.
 *
 * Penggunaan:
 *   node scripts/check-seo.mjs
 *   node scripts/check-seo.mjs --test-violations
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const webSrcDir = path.join(rootDir, "apps", "web", "src");
const appDir = path.join(webSrcDir, "app");

// Rute privat / utilitas yang sengaja tidak diindeks sebagai halaman SEO publik
const PRIVATE_ROUTE_PREFIXES = [
  "/api",
  "/dashboard",
  "/requests",
  "/billing",
  "/assets",
  "/workspace",
  "/team",
  "/clients",
  "/account",
  "/schedule",
  "/admin",
  "/apps",
  "/consultations",
  "/feedback",
  "/notifications",
  "/forgot-password",
  "/auth",
];

// Rute yang boleh di-crawl untuk membaca meta noindex atau auth publik, bukan halaman konten utama sitemap
const UTILITY_PUBLIC_ROUTES = new Set(["/checkout", "/login", "/signup"]);

// Rute legal yang tidak wajib JSON-LD
const LEGAL_ROUTES = new Set(["/privacy", "/terms"]);

function toRoutePath(pageFilePath, baseAppDir) {
  const relDir = path.relative(baseAppDir, path.dirname(pageFilePath)).replace(/\\/g, "/");
  if (!relDir || relDir === ".") return "/";
  return "/" + relDir;
}

function isPrivateRoute(routePath) {
  return PRIVATE_ROUTE_PREFIXES.some(
    (prefix) => routePath === prefix || routePath.startsWith(prefix + "/")
  );
}

function findPageFiles(dir, result = []) {
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules" && entry.name !== ".next") {
        findPageFiles(full, result);
      }
    } else if (entry.isFile() && entry.name === "page.tsx") {
      result.push(full);
    }
  }
  return result;
}

function stripNestedBlocks(content, blockNames) {
  let out = content;
  for (const name of blockNames) {
    const startRegex = new RegExp(`\\b${name}\\s*:\\s*\\{`, "g");
    let m;
    while ((m = startRegex.exec(out)) !== null) {
      let depth = 1;
      let i = m.index + m[0].length;
      while (i < out.length && depth > 0) {
        if (out[i] === "{") depth++;
        else if (out[i] === "}") depth--;
        i++;
      }
      out = out.slice(0, m.index) + out.slice(i);
      startRegex.lastIndex = m.index;
    }
  }
  return out;
}

function extractMetadataBlock(content) {
  const m = content.match(/export\s+const\s+metadata\b[^=]*=\s*\{/);
  if (!m) return null;
  let depth = 1;
  let i = m.index + m[0].length;
  while (i < content.length && depth > 0) {
    if (content[i] === "{") depth++;
    else if (content[i] === "}") depth--;
    i++;
  }
  return content.slice(m.index + m[0].length, i - 1);
}

function extractStringLiteralProp(content, propName) {
  const metaBlock = extractMetadataBlock(content);
  if (!metaBlock) return null;
  const topLevel = stripNestedBlocks(metaBlock, ["openGraph", "twitter", "alternates", "robots", "icons"]);
  const regex = new RegExp(`\\b${propName}\\s*:\\s*(["'\`])([\\s\\S]*?)\\1`);
  const m = topLevel.match(regex);
  return m ? m[2] : null;
}

export function lintPublicPageContent(routePath, content, filePath, issues = []) {
  const push = (severity, rule, message) => {
    issues.push({ severity, rule, route: routePath, file: filePath, message });
  };

  // 1. Halaman publik SEO wajib Server Component agar metadata & JSON-LD ter-SSR
  if (/^\s*["']use client["']/.test(content)) {
    push(
      "error",
      "SEO_NO_USE_CLIENT_PAGE",
      `Halaman publik '${routePath}' tidak boleh memakai "use client" di page.tsx agar metadata dan JSON-LD dirender di server (SSR).`
    );
  }

  // 2. Wajib export metadata atau generateMetadata
  const hasMetadata = /export\s+(?:const\s+metadata\b|async\s+function\s+generateMetadata\b|function\s+generateMetadata\b)/.test(
    content
  );
  if (!hasMetadata) {
    push(
      "error",
      "SEO_MISSING_METADATA",
      `Halaman publik '${routePath}' wajib mengekspor 'metadata' atau 'generateMetadata'.`
    );
    return issues;
  }

  const isNoIndex = /robots\s*:\s*\{[\s\S]*?index\s*:\s*false/.test(content);
  const isUtility = UTILITY_PUBLIC_ROUTES.has(routePath);
  const isLegal = LEGAL_ROUTES.has(routePath);

  // 3. Wajib punya title & description
  if (!/\btitle\s*:/.test(content)) {
    push("error", "SEO_MISSING_TITLE", `Halaman '${routePath}' belum mendefinisikan metadata 'title'.`);
  } else if (routePath !== "/") {
    const staticTitle = extractStringLiteralProp(content, "title");
    if (staticTitle && /\|\s*GiLabs\b/i.test(staticTitle)) {
      push(
        "error",
        "SEO_DUPLICATE_TITLE_SUFFIX",
        `Title '${staticTitle}' mengandung '| GiLabs' yang akan diduplikasi oleh title.template di layout.tsx.`
      );
    }
    if (staticTitle && staticTitle.length > 65) {
      push(
        "warn",
        "SEO_TITLE_TOO_LONG",
        `Title '${staticTitle}' terlalu panjang (${staticTitle.length} karakter; ideal <= 60 karakter agar tidak terpotong di SERP).`
      );
    }
  }

  if (!/\bdescription\s*:/.test(content)) {
    push(
      "error",
      "SEO_MISSING_DESCRIPTION",
      `Halaman '${routePath}' belum mendefinisikan metadata 'description'.`
    );
  } else {
    const staticDesc = extractStringLiteralProp(content, "description");
    if (staticDesc && staticDesc.length < 70) {
      push(
        "warn",
        "SEO_DESCRIPTION_TOO_SHORT",
        `Meta description terlalu pendek (${staticDesc.length} karakter; ideal 110-160 karakter).`
      );
    } else if (staticDesc && staticDesc.length > 175) {
      push(
        "warn",
        "SEO_DESCRIPTION_TOO_LONG",
        `Meta description terlalu panjang (${staticDesc.length} karakter; ideal 110-160 karakter).`
      );
    }
  }

  // Untuk halaman noindex (seperti /checkout), cukup metadata dasar
  if (isNoIndex || isUtility) {
    return issues;
  }

  // 4. Wajib alternates.canonical
  if (!/alternates\s*:\s*\{[\s\S]*?canonical\s*:/.test(content)) {
    push(
      "error",
      "SEO_MISSING_CANONICAL",
      `Halaman indeks publik '${routePath}' wajib mendefinisikan 'alternates.canonical'.`
    );
  }

  // 5. Wajib openGraph & twitter pada halaman konten/marketing (kecuali root yang pakai layout default)
  if (routePath !== "/") {
    if (!/\bopenGraph\s*:/.test(content)) {
      push(
        "error",
        "SEO_MISSING_OPENGRAPH",
        `Halaman publik '${routePath}' wajib meng-override 'openGraph' agar tidak mewarisi OG homepage.`
      );
    }
    if (!isLegal && !/\btwitter\s*:/.test(content)) {
      push(
        "warn",
        "SEO_MISSING_TWITTER_META",
        `Halaman publik '${routePath}' disarankan mendefinisikan metadata 'twitter'.`
      );
    }
  }

  // 6. Halaman marketing & blog wajib punya JSON-LD structured data
  if (!isLegal) {
    const hasJsonLd = /application\/ld\+json/.test(content);
    if (!hasJsonLd) {
      push(
        "error",
        "SEO_MISSING_JSONLD",
        `Halaman publik '${routePath}' wajib menyertakan structured data JSON-LD (BreadcrumbList / Service / BlogPosting / AboutPage).`
      );
    } else {
      // Validasi khusus halaman blog
      if (routePath.startsWith("/blog/") && !/BlogPosting|Article/.test(content)) {
        push(
          "error",
          "SEO_BLOG_MISSING_SCHEMA",
          `Halaman artikel blog '${routePath}' wajib memakai schema '@type: "BlogPosting"' atau '"Article"' lengkap dengan headline, datePublished, author, dan image.`
        );
      }
      if (/["']@type["']\s*:\s*["']BlogPosting["']/.test(content)) {
        for (const field of ["headline", "datePublished", "author", "image"]) {
          if (!new RegExp(`["']?${field}["']?\\s*:`).test(content)) {
            push(
              "error",
              "SEO_BLOG_SCHEMA_INCOMPLETE",
              `Schema BlogPosting di '${routePath}' kekurangan properti wajib '${field}'.`
            );
          }
        }
      }
    }
  }

  return issues;
}

export function lintRobotsAndSitemap(baseAppDir, publicRoutes, issues = []) {
  const robotsPath = path.join(baseAppDir, "robots.ts");
  const sitemapPath = path.join(baseAppDir, "sitemap.ts");

  if (!fs.existsSync(robotsPath)) {
    issues.push({
      severity: "error",
      rule: "SEO_MISSING_ROBOTS",
      route: "/robots.txt",
      file: robotsPath,
      message: "File apps/web/src/app/robots.ts tidak ditemukan.",
    });
  } else {
    const robotsContent = fs.readFileSync(robotsPath, "utf-8");
    if (!/sitemap\s*:/.test(robotsContent)) {
      issues.push({
        severity: "error",
        rule: "SEO_ROBOTS_MISSING_SITEMAP",
        route: "/robots.txt",
        file: robotsPath,
        message: "robots.ts wajib mencantumkan directive 'sitemap'.",
      });
    }
    // Cek kontradiksi Google block-indexing: halaman dengan meta noindex tidak boleh di-disallow di robots.ts
    for (const r of publicRoutes) {
      if (r.isNoIndex) {
        const disallowRegex = new RegExp(`disallow\\s*:\\s*\\[[\\s\\S]*?["']${r.route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][\\s\\S]*?\\]`);
        if (disallowRegex.test(robotsContent)) {
          issues.push({
            severity: "error",
            rule: "SEO_ROBOTS_BLOCKS_NOINDEX",
            route: r.route,
            file: robotsPath,
            message: `Rute '${r.route}' memakai meta noindex sekaligus di-disallow di robots.ts. Googlebot tidak bisa membaca noindex jika diblokir robots.txt.`,
          });
        }
      }
    }
  }

  if (!fs.existsSync(sitemapPath)) {
    issues.push({
      severity: "error",
      rule: "SEO_MISSING_SITEMAP",
      route: "/sitemap.xml",
      file: sitemapPath,
      message: "File apps/web/src/app/sitemap.ts tidak ditemukan.",
    });
  } else {
    const sitemapContent = fs.readFileSync(sitemapPath, "utf-8");
    // Pastikan setiap rute publik statis yang diindeks terdaftar di sitemap.ts
    for (const r of publicRoutes) {
      if (r.isNoIndex || UTILITY_PUBLIC_ROUTES.has(r.route)) continue;
      if (r.route === "/") continue;
      const staticPrefix = r.route.replace(/\/\[[^\]]+\]/g, "");
      if (!sitemapContent.includes(staticPrefix)) {
        issues.push({
          severity: "error",
          rule: "SEO_ROUTE_MISSING_FROM_SITEMAP",
          route: r.route,
          file: sitemapPath,
          message: `Halaman publik '${r.route}' belum terdaftar di apps/web/src/app/sitemap.ts.`,
        });
      }
    }
  }

  return issues;
}

export function lintComponentImages(targetDirs, issues = []) {
  const imgTagRegex = /<img\b([^>]*)>/g;

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== "__tests__" && entry.name !== "node_modules") {
          walk(full);
        }
      } else if (entry.isFile() && entry.name.endsWith(".tsx")) {
        const content = fs.readFileSync(full, "utf-8");
        let m;
        imgTagRegex.lastIndex = 0;
        while ((m = imgTagRegex.exec(content)) !== null) {
          const attrs = m[1];
          if (!/\balt\s*=/.test(attrs)) {
            issues.push({
              severity: "error",
              rule: "SEO_IMG_MISSING_ALT",
              route: path.relative(rootDir, full),
              file: full,
              message: "Elemen <img> wajib memiliki atribut 'alt' (gunakan alt=\"\" untuk gambar dekoratif).",
            });
          }
          if (/loading\s*=\s*["']lazy["']/.test(attrs) && /fetchPriority\s*=\s*["']high["']/i.test(attrs)) {
            issues.push({
              severity: "error",
              rule: "SEO_LCP_LAZY_CONFLICT",
              route: path.relative(rootDir, full),
              file: full,
              message: "Jangan gabungkan loading=\"lazy\" dengan fetchPriority=\"high\" pada elemen <img> yang sama (merusak LCP).",
            });
          }
        }
      }
    }
  }

  for (const dir of targetDirs) {
    walk(dir);
  }
  return issues;
}

export function runSeoAudit(baseAppDir = appDir) {
  const issues = [];
  const pageFiles = findPageFiles(baseAppDir);
  const publicRoutes = [];

  for (const file of pageFiles) {
    const routePath = toRoutePath(file, baseAppDir);
    if (isPrivateRoute(routePath)) continue;

    const content = fs.readFileSync(file, "utf-8");
    const isNoIndex = /robots\s*:\s*\{[\s\S]*?index\s*:\s*false/.test(content);
    publicRoutes.push({ route: routePath, file, isNoIndex });

    lintPublicPageContent(routePath, content, file, issues);
  }

  lintRobotsAndSitemap(baseAppDir, publicRoutes, issues);
  lintComponentImages(
    [
      path.join(webSrcDir, "features", "landing", "components"),
      path.join(webSrcDir, "features", "blog", "components"),
    ],
    issues
  );

  return { issues, publicRoutesCount: publicRoutes.length };
}

export function testIntentionalViolations() {
  const issues = [];
  const badBlogPage = `
"use client";
export const metadata = {
  title: "Panduan ERP | GiLabs",
  description: "Pendek.",
};
export default function Page() { return <div />; }
`;
  lintPublicPageContent("/blog/panduan-erp", badBlogPage, "virtual/page.tsx", issues);
  const rules = new Set(issues.map((i) => i.rule));
  const expected = [
    "SEO_NO_USE_CLIENT_PAGE",
    "SEO_DUPLICATE_TITLE_SUFFIX",
    "SEO_DESCRIPTION_TOO_SHORT",
    "SEO_MISSING_CANONICAL",
    "SEO_MISSING_OPENGRAPH",
    "SEO_MISSING_JSONLD",
  ];
  return {
    allCaught: expected.every((r) => rules.has(r)),
    expected,
    found: [...rules],
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--test-violations")) {
    console.log("🧪 [check-seo] Menjalankan uji pelanggaran sengaja...");
    const res = testIntentionalViolations();
    if (res.allCaught) {
      console.log("✅ [check-seo] Berhasil mendeteksi seluruh pelanggaran SEO:");
      for (const r of res.expected) console.log(`   - ${r}`);
      process.exit(0);
    } else {
      console.error("❌ [check-seo] Gagal mendeteksi sebagian pelanggaran:", res);
      process.exit(1);
    }
  }

  console.log("🔍 [check-seo] Memeriksa kepatuhan SEO Google Search Central di apps/web/src/app...");
  const { issues, publicRoutesCount } = runSeoAudit();
  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warn");

  if (warnings.length > 0) {
    console.warn(`⚠️  [check-seo] Ditemukan ${warnings.length} peringatan SEO:\n`);
    for (const w of warnings) {
      console.warn(`   [${w.rule}] ${w.route} (${path.relative(rootDir, w.file)})`);
      console.warn(`   ${w.message}\n`);
    }
  }

  if (errors.length > 0) {
    console.error(`❌ [check-seo] Ditemukan ${errors.length} pelanggaran SEO:\n`);
    for (const e of errors) {
      console.error(`   [${e.rule}] ${e.route} (${path.relative(rootDir, e.file)})`);
      console.error(`   ${e.message}\n`);
    }
    process.exit(1);
  }

  console.log(
    `✅ [check-seo] ${publicRoutesCount} rute publik, robots.ts, sitemap.ts, dan komponen gambar lulus standar SEO!`
  );
  process.exit(0);
}
