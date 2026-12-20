#!/usr/bin/env node
/**
 * Upload SLY13 landing concept imagery to Supabase Storage.
 * Usage: node scripts/upload-salavey13-assets.mjs ./salavey13-assets
 * Requires local SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SB_SERVICE_ROLE_KEY;
const source = path.resolve(process.argv[2] || "salavey13-assets");
const assets = [
  { file: "studio.webp", width: 1920, quality: 84 },
  { file: "design.webp", width: 1600, quality: 82 },
  { file: "platform.webp", width: 1600, quality: 82 },
  { file: "workbench.webp", width: 1600, quality: 82 },
];
if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY locally.");
const headers = (extra = {}) => ({ apikey: key, Authorization: `Bearer ${key}`, ...extra });
for (const asset of assets) {
  const buffer = await sharp(await readFile(path.join(source, asset.file)))
    .rotate().resize({ width: asset.width, withoutEnlargement: true })
    .webp({ quality: asset.quality, effort: 6 }).toBuffer();
  const objectPath = `salavey13/${asset.file}`;
  const response = await fetch(`${url}/storage/v1/object/carpix/${objectPath}`, {
    method: "POST",
    headers: headers({ "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "x-upsert": "true" }),
    body: buffer,
  });
  if (!response.ok) throw new Error(`Upload failed for ${objectPath}: HTTP ${response.status} ${(await response.text()).slice(0, 240)}`);
  const publicUrl = `${url}/storage/v1/object/public/carpix/${objectPath}`;
  const check = await fetch(publicUrl, { method: "HEAD" });
  if (!check.ok) throw new Error(`Public URL verification failed for ${objectPath}: HTTP ${check.status}`);
  console.log(`OK ${objectPath} · ${Math.round(buffer.length / 1024)} KB · ${publicUrl}`);
}
