#!/usr/bin/env node
/**
 * Upload the approved Bike City visual concept assets to Supabase Storage.
 *
 * Required environment:
 *   SUPABASE_URL=https://<project>.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY=<server-only key>
 *
 * Usage:
 *   node scripts/upload-bike-city-assets.mjs ./bike-city-assets
 *
 * The source directory must contain hero.webp, stage.webp, bar.webp, crowd.webp.
 * The script re-encodes with Sharp, strips metadata, uploads to public bucket
 * carpix/bike-city/*, then HEAD-verifies every public URL.
 * Never commit the service-role key or put it in NEXT_PUBLIC_*.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SB_SERVICE_ROLE_KEY;
const SOURCE = path.resolve(process.argv[2] || "bike-city-assets");
const BUCKET = "carpix";
const ASSETS = [
  { file: "hero.webp", width: 1920, quality: 84 },
  { file: "stage.webp", width: 1600, quality: 82 },
  { file: "bar.webp", width: 1440, quality: 82 },
  { file: "crowd.webp", width: 1440, quality: 82 },
];

if (!SUPABASE_URL || !KEY) {
  throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the local environment.");
}

const headers = (extra = {}) => ({
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  ...extra,
});

for (const asset of ASSETS) {
  const input = await readFile(path.join(SOURCE, asset.file));
  const buffer = await sharp(input)
    .rotate()
    .resize({ width: asset.width, withoutEnlargement: true })
    .webp({ quality: asset.quality, effort: 6 })
    .toBuffer();

  const storagePath = `bike-city/${asset.file}`;
  const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${storagePath}`;
  const response = await fetch(uploadUrl, {
    method: "POST",
    headers: headers({
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "x-upsert": "true",
    }),
    body: buffer,
  });
  if (!response.ok) {
    throw new Error(`Upload failed for ${storagePath}: HTTP ${response.status} ${(await response.text()).slice(0, 240)}`);
  }

  const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${storagePath}`;
  const check = await fetch(publicUrl, { method: "HEAD" });
  if (!check.ok) throw new Error(`Public URL verification failed for ${storagePath}: HTTP ${check.status}`);
  console.log(`OK ${storagePath} · ${Math.round(buffer.length / 1024)} KB · ${publicUrl}`);
}
