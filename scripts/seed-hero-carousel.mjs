import mongoose from "mongoose";

process.loadEnvFile(".env");
try { process.loadEnvFile(".env.local"); } catch {}
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing.");

const heroSlides = [
  { id: "studio-wide", image: "/media/home/pacis-studio-wide.jpg", label: "Live from Arua", headline: "Inside the home of Radio Pacis", link: "#listen-live", enabled: true },
  { id: "studio-team", image: "/media/home/pacis-studio.jpg", label: "Community broadcasting", headline: "Local voices. Trusted conversations.", link: "/programmes", enabled: true },
  { id: "station-cover", image: "/media/home/station-cover.jpg", label: "Peace of Christ for all", headline: "Broadcasting across Northern Uganda", link: "/about", enabled: true },
];

await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB_NAME || "radio_pacis", serverSelectionTimeoutMS: 15000 });
const settings = mongoose.connection.db.collection("sitesettings");
const existing = await settings.findOne({ key: "primary" }, { projection: { heroSlides: 1 } });
const preserved = Array.isArray(existing?.heroSlides) && existing.heroSlides.length > 0;
if (!preserved) await settings.updateOne({ key: "primary" }, { $set: { heroSlides, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } }, { upsert: true });
const saved = await settings.findOne({ key: "primary" }, { projection: { _id: 0, heroSlides: 1 } });
console.log(JSON.stringify({ database: mongoose.connection.name, preservedExistingSlides: preserved, slideCount: saved?.heroSlides?.length || 0, slides: (saved?.heroSlides || []).map(slide => ({ image: slide.image, enabled: slide.enabled })) }, null, 2));
await mongoose.disconnect();
