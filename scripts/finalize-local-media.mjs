import { createHash } from "node:crypto";
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";

process.loadEnvFile(".env");
try { process.loadEnvFile(".env.local"); } catch {}
await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB_NAME || "radio_pacis", serverSelectionTimeoutMS: 15000 });
const content = mongoose.connection.db.collection("contents");
const media = mongoose.connection.db.collection("mediaassets");
const imageDirectory = path.join(process.cwd(), "public", "media", "library");
const audioDirectory = path.join(process.cwd(), "public", "media", "audio");
await mkdir(audioDirectory, { recursive: true });

let inlineUpdated = 0; let inlineMissing = 0;
const inlineDocuments = await content.find({ "metadata.rawHtml": /res\.cloudinary\.com/ }).project({ "metadata.rawHtml": 1 }).toArray();
for (const document of inlineDocuments) {
  let html = String(document.metadata?.rawHtml || ""); let changed = false;
  const urls = [...new Set([...html.matchAll(/https?:\/\/res\.cloudinary\.com\/[^\"'\s<]+/g)].map(match => match[0]))];
  for (const url of urls) {
    const extension = url.split("?")[0].split(".").pop()?.toLowerCase();
    if (!["jpg", "jpeg", "png", "webp", "gif", "avif"].includes(extension)) continue;
    const name = `${createHash("sha1").update(url).digest("hex")}.${extension === "jpeg" ? "jpg" : extension}`;
    try { await access(path.join(imageDirectory, name)); html = html.split(url).join(`/media/library/${name}`); changed = true; } catch { inlineMissing++; }
  }
  if (changed) { await content.updateOne({ _id: document._id }, { $set: { "metadata.rawHtml": html } }); inlineUpdated++; }
}

let externalImagesLocalized = 0; let externalImagesFailed = 0;
const externalDocuments = await content.find({ "metadata.rawHtml": /<img/i }).project({ "metadata.rawHtml": 1 }).toArray();
for (const document of externalDocuments) {
  let html = String(document.metadata?.rawHtml || ""); let changed = false;
  const urls = [...new Set([...html.matchAll(/<img[^>]+src=["'](https?:\/\/[^"']+)/gi)].map(match => match[1]))];
  for (const original of urls) {
    if (original.includes("res.cloudinary.com")) continue;
    try {
      const requestUrl = original.replaceAll("&amp;", "&");
      const response = await fetch(requestUrl, { headers: { "User-Agent": "RadioPacisLocalMedia/1.0" }, signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const type = response.headers.get("content-type")?.split(";")[0]; const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" })[type];
      if (!extension) throw new Error(`Unsupported ${type || "content type"}`);
      const name = `${createHash("sha1").update(original).digest("hex")}.${extension}`;
      try { await writeFile(path.join(imageDirectory, name), Buffer.from(await response.arrayBuffer()), { flag: "wx" }); } catch (error) { if (error.code !== "EEXIST") throw error; }
      html = html.split(original).join(`/media/library/${name}`); changed = true; externalImagesLocalized++;
    } catch (error) {
      externalImagesFailed++; const escaped = original.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      html = html.replace(new RegExp(`<img[^>]+src=["']${escaped}["'][^>]*>`, "gi"), ""); changed = true;
      console.error(`[external-image] removed unavailable source ${original}: ${error.message}`);
    }
  }
  if (changed) await content.updateOne({ _id: document._id }, { $set: { "metadata.rawHtml": html } });
}

let audioLocalized = 0; let audioFailed = 0;
const audioDocuments = await content.find({ image: /^https?:\/\/.*\.mp3(?:\?|$)/i }).project({ image: 1 }).toArray();
for (const document of audioDocuments) {
  const remote = document.image; const name = `${createHash("sha1").update(remote).digest("hex")}.mp3`; const local = `/media/audio/${name}`;
  try {
    const response = await fetch(remote, { headers: { "User-Agent": "RadioPacisLocalMedia/1.0" }, signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    try { await writeFile(path.join(audioDirectory, name), Buffer.from(await response.arrayBuffer()), { flag: "wx" }); } catch (error) { if (error.code !== "EEXIST") throw error; }
    await content.updateOne({ _id: document._id }, { $set: { image: "", "metadata.audioUrl": local } });
    await media.updateMany({ cloudinaryUrl: remote }, { $set: { cloudinaryUrl: local, publicId: `media/audio/${name}`, migratedAt: new Date() }, $addToSet: { contexts: `localizedFrom:${remote}` } });
    audioLocalized++;
  } catch (error) { audioFailed++; console.error(`[audio] ${remote}: ${error.message}`); }
}
console.log(JSON.stringify({ database: mongoose.connection.name, inlineUpdated, inlineMissing, externalImagesLocalized, externalImagesFailed, audioLocalized, audioFailed }, null, 2));
await mongoose.disconnect();
