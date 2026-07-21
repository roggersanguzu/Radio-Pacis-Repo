import { createHash } from "node:crypto";
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import mongoose from "mongoose";

process.loadEnvFile(".env");
try { process.loadEnvFile(".env.local"); } catch {}
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing.");
await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB_NAME || "radio_pacis", serverSelectionTimeoutMS: 15000 });
const media = mongoose.connection.db.collection("mediaassets");
const content = mongoose.connection.db.collection("contents");
const targetDirectory = path.join(process.cwd(), "public", "media", "library");
await mkdir(targetDirectory, { recursive: true });
const assets = await media.find({ resourceType: "image", cloudinaryUrl: /^https?:\/\// }).toArray();
const limitArg = process.argv.find(argument => argument.startsWith("--limit="));
const queue = limitArg ? assets.slice(0, Number(limitArg.split("=")[1])) : assets;
const replacements = new Map(); let cursor = 0; let completed = 0; let failed = 0;
const extensionFor = type => ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" })[type?.split(";")[0]] || "jpg";
function optimized(url) { return url.includes("res.cloudinary.com") && url.includes("/upload/") ? url.replace("/upload/", "/upload/q_auto:eco,f_auto,w_1800,c_limit/") : url; }
async function worker() {
  while (cursor < queue.length) {
    const asset = queue[cursor++]; const remote = asset.cloudinaryUrl;
    try {
      const response = await fetch(optimized(remote), { headers: { "User-Agent": "RadioPacisLocalMedia/1.0" }, signal: AbortSignal.timeout(25000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer()); const extension = extensionFor(response.headers.get("content-type"));
      const name = `${createHash("sha1").update(remote).digest("hex")}.${extension}`; const absolute = path.join(targetDirectory, name);
      try { await stat(absolute); } catch { try { await writeFile(absolute, buffer, { flag: "wx" }); } catch (error) { if (error.code !== "EEXIST") throw error; } }
      const local = `/media/library/${name}`; replacements.set(remote, local);
      await media.updateOne({ _id: asset._id }, { $set: { cloudinaryUrl: local, publicId: `media/library/${name}`, format: extension, bytes: buffer.length, migratedAt: new Date() }, $addToSet: { contexts: `localizedFrom:${remote}` } }); completed++;
    } catch (error) { failed++; console.error(`[media] ${remote}: ${error.message}`); }
    if ((completed + failed) % 25 === 0) console.log(`[media] ${completed + failed}/${queue.length} (${failed} failed)`);
  }
}
await Promise.all(Array.from({ length: 12 }, worker));
const localizedAssets = await media.find({ resourceType: "image", cloudinaryUrl: /^\// }).toArray();
for (const asset of localizedAssets) for (const context of asset.contexts || []) if (String(context).startsWith("localizedFrom:")) replacements.set(String(context).slice(14), asset.cloudinaryUrl);
const sourceToLocal = new Map(localizedAssets.map(asset => [asset.sourceUrl, asset.cloudinaryUrl]));
const documents = await content.find({ $or: [{ image: /^https?:\/\// }, { "metadata.rawHtml": /https?:\/\// }] }).project({ image: 1, "metadata.rawHtml": 1 }).toArray();
const operations = [];
for (const document of documents) {
  const update = {}; if (replacements.has(document.image)) update.image = replacements.get(document.image); else if (sourceToLocal.has(document.metadata?.sourceImageUrl)) update.image = sourceToLocal.get(document.metadata.sourceImageUrl);
  let html = document.metadata?.rawHtml || ""; let changed = false;
  for (const [remote, local] of replacements) if (html.includes(remote)) { html = html.split(remote).join(local); changed = true; }
  if (changed) update["metadata.rawHtml"] = html;
  if (Object.keys(update).length) operations.push({ updateOne: { filter: { _id: document._id }, update: { $set: update } } });
}
for (let index = 0; index < operations.length; index += 250) await content.bulkWrite(operations.slice(index, index + 250), { ordered: false });
console.log(JSON.stringify({ database: mongoose.connection.name, downloaded: completed, failed, contentUpdated: operations.length, remainingRemoteImages: await media.countDocuments({ resourceType: "image", cloudinaryUrl: /^https?:\/\// }) }, null, 2));
await mongoose.disconnect();
