#!/usr/bin/env node
const { cpSync, copyFileSync, mkdirSync, existsSync } = require("fs");
const { join, dirname } = require("path");

const vadDist = join(
  dirname(require.resolve("@ricky0123/vad-web/package.json")),
  "dist"
);

const dest = join(__dirname, "..", "public", "vad");
try {
  mkdirSync(dest, { recursive: true });
} catch (err) {
  // Ignore folder creation error if it exists
}

try {
  cpSync(vadDist, dest, {
    recursive: true,
    filter: (src) => !src.endsWith(".map"),
  });
  console.log("✓ VAD assets copied to public/vad/");
} catch (err) {
  console.warn("⚠ Warning: Could not copy VAD assets (they may already be in use):", err.message);
}

let ortDist;
try {
  ortDist = join(dirname(require.resolve("onnxruntime-web/package.json")), "dist");
} catch (err) {
  ortDist = join(__dirname, "..", "node_modules", "onnxruntime-web", "dist");
}

const ortWasmFiles = [
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
  "ort-wasm-simd-threaded.asyncify.mjs",
  "ort-wasm-simd-threaded.asyncify.wasm",
  "ort-wasm-simd-threaded.jsep.mjs",
  "ort-wasm-simd-threaded.jsep.wasm",
];

let copied = 0;
for (const file of ortWasmFiles) {
  const src = join(ortDist, file);
  if (existsSync(src)) {
    try {
      copyFileSync(src, join(dest, file));
      copied++;
    } catch (err) {
      console.warn(`⚠ Warning: Could not copy ORT WASM file ${file} (it may already be in use):`, err.message);
    }
  }
}
console.log(`✓ ORT WASM binaries copy attempt completed (${copied}/${ortWasmFiles.length}) to public/vad/`);

let pdfWorkerSrc;
try {
  pdfWorkerSrc = join(
    dirname(require.resolve("pdfjs-dist/package.json")),
    "build",
    "pdf.worker.min.mjs"
  );
} catch (err) {
  pdfWorkerSrc = join(__dirname, "..", "node_modules", "pdfjs-dist", "build", "pdf.worker.min.mjs");
}

const pdfWorkerDest = join(__dirname, "..", "public", "pdf.worker.min.mjs");

if (existsSync(pdfWorkerSrc)) {
  try {
    copyFileSync(pdfWorkerSrc, pdfWorkerDest);
    console.log("✓ pdfjs-dist worker copied to public/pdf.worker.min.mjs");
  } catch (err) {
    console.warn("⚠ Warning: Could not copy pdfjs-dist worker (it may already be in use):", err.message);
  }
} else {
  console.warn("⚠ pdfjs-dist worker not found at:", pdfWorkerSrc);
}