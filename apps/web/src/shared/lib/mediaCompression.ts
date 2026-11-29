/**
 * Client-side upload security validation (magic bytes + extension blocklist)
 * and ultra-low-size HD WebP compression (max 1920px longest edge, quality 0.82).
 */

const BLOCKED_EXTENSIONS = new Set([
  ".svg",
  ".svgz",
  ".html",
  ".htm",
  ".xhtml",
  ".js",
  ".mjs",
  ".cjs",
  ".php",
  ".sh",
  ".exe",
  ".bat",
  ".cmd",
  ".dll",
  ".msi",
  ".scr",
  ".ps1",
]);

const MAX_IMAGE_INPUT_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_ARCHIVE_INPUT_BYTES = 50 * 1024 * 1024; // 50 MB
const TARGET_HD_MAX_EDGE = 1920;
const WEBP_QUALITY = 0.82;

export interface PreparedMediaUpload {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  width?: number;
  height?: number;
}

function getFileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  if (dot < 0) return "";
  return name.slice(dot).toLowerCase();
}

async function readMagicHeader(file: File): Promise<Uint8Array> {
  if (typeof file.slice !== "function") {
    return new Uint8Array(0);
  }
  const chunk = file.slice(0, 16);
  if (typeof chunk.arrayBuffer === "function") {
    const buf = await chunk.arrayBuffer();
    return new Uint8Array(buf);
  }
  if (typeof FileReader !== "undefined") {
    const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error ?? new Error("Gagal membaca berkas."));
      reader.readAsArrayBuffer(chunk);
    });
    return new Uint8Array(buf);
  }
  return new Uint8Array(0);
}

function hasImageMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  // PNG
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return true;
  }
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return true;
  }
  return false;
}

function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  );
}

function hasArchiveOrDocMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  // ZIP
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return true;
  }
  // GZIP (.tar.gz / .gz)
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
    return true;
  }
  // PDF
  if (hasPdfMagicBytes(bytes)) {
    return true;
  }
  return false;
}

export async function prepareClientReferenceFile(file: File): Promise<PreparedMediaUpload> {
  const ext = getFileExtension(file.name);
  if (BLOCKED_EXTENSIONS.has(ext)) {
    throw new Error("Format file tidak aman ditolak (SVG/HTML/Script tidak diperbolehkan).");
  }
  if (file.size > MAX_IMAGE_INPUT_BYTES) {
    throw new Error("Ukuran berkas maksimal 10 MB.");
  }

  const magic = await readMagicHeader(file);
  if (hasPdfMagicBytes(magic)) {
    return {
      file,
      originalBytes: file.size,
      compressedBytes: file.size,
    };
  }
  if (magic.length >= 4 && !hasImageMagicBytes(magic)) {
    throw new Error("Format berkas tidak valid. Gunakan file PNG, JPG, WebP, atau PDF asli.");
  }
  if (magic.length < 4 && (ext === ".pdf" || file.type === "application/pdf")) {
    return {
      file,
      originalBytes: file.size,
      compressedBytes: file.size,
    };
  }

  return compressImageToHDWebP(file);
}

export async function validateArchiveFile(file: File): Promise<void> {
  const ext = getFileExtension(file.name);
  if (BLOCKED_EXTENSIONS.has(ext)) {
    throw new Error("Jenis file berbahaya atau tidak diizinkan (SVG/HTML/Script/Executable ditolak).");
  }
  if (file.size > MAX_ARCHIVE_INPUT_BYTES) {
    throw new Error("Ukuran arsip source code maksimal 50 MB.");
  }
  const magic = await readMagicHeader(file);
  if (magic.length >= 4 && !hasArchiveOrDocMagicBytes(magic) && !hasImageMagicBytes(magic)) {
    throw new Error("Signature file tidak valid. Gunakan arsip .zip, .tar.gz, atau .pdf yang asli.");
  }
}

export async function compressImageToHDWebP(file: File): Promise<PreparedMediaUpload> {
  const ext = getFileExtension(file.name);
  if (BLOCKED_EXTENSIONS.has(ext)) {
    throw new Error("Format file tidak aman ditolak (SVG/HTML/Script tidak diperbolehkan).");
  }
  if (file.size > MAX_IMAGE_INPUT_BYTES) {
    throw new Error("Ukuran gambar mentah maksimal 10 MB.");
  }

  const magic = await readMagicHeader(file);
  if (magic.length >= 4 && !hasImageMagicBytes(magic)) {
    throw new Error("File gambar tidak valid. Gunakan file PNG, JPG, atau WebP asli.");
  }

  if (typeof document === "undefined" || typeof HTMLCanvasElement === "undefined") {
    return {
      file,
      originalBytes: file.size,
      compressedBytes: file.size,
    };
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const imageEl = new Image();
        imageEl.onload = () => resolve(imageEl);
        imageEl.onerror = () => reject(new Error("Gagal membaca dimensi gambar."));
        imageEl.src = objectUrl;
      });

      const srcW = img.naturalWidth || img.width;
      const srcH = img.naturalHeight || img.height;
      if (!srcW || !srcH) {
        return { file, originalBytes: file.size, compressedBytes: file.size };
      }

      let dstW = srcW;
      let dstH = srcH;
      if (srcW > TARGET_HD_MAX_EDGE || srcH > TARGET_HD_MAX_EDGE) {
        if (srcW >= srcH) {
          dstW = TARGET_HD_MAX_EDGE;
          dstH = Math.max(1, Math.round((srcH * TARGET_HD_MAX_EDGE) / srcW));
        } else {
          dstH = TARGET_HD_MAX_EDGE;
          dstW = Math.max(1, Math.round((srcW * TARGET_HD_MAX_EDGE) / srcH));
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = dstW;
      canvas.height = dstH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return { file, originalBytes: file.size, compressedBytes: file.size, width: srcW, height: srcH };
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, dstW, dstH);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((res) => resolve(res), "image/webp", WEBP_QUALITY);
      });

      if (!blob || (blob.size >= file.size && dstW === srcW && dstH === srcH && file.type === "image/webp")) {
        return {
          file,
          originalBytes: file.size,
          compressedBytes: file.size,
          width: dstW,
          height: dstH,
        };
      }

      const stem = file.name.replace(/\.[^.]+$/, "") || "media";
      const optimizedFile = new File([blob], `${stem}.webp`, {
        type: "image/webp",
        lastModified: Date.now(),
      });

      return {
        file: optimizedFile,
        originalBytes: file.size,
        compressedBytes: optimizedFile.size,
        width: dstW,
        height: dstH,
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return {
      file,
      originalBytes: file.size,
      compressedBytes: file.size,
    };
  }
}
