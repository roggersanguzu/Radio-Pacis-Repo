import mongoose from "mongoose";
import { hash } from "bcryptjs";

process.loadEnvFile(".env");
try {
  process.loadEnvFile(".env.local");
} catch {}

const {
  MONGODB_URI,
  MONGODB_DB_NAME = "radio_pacis",
  SUPER_ADMIN_NAME,
  SUPER_ADMIN_EMAIL,
  SUPER_ADMIN_PASSWORD,
} = process.env;
if (!MONGODB_URI || !SUPER_ADMIN_EMAIL || !SUPER_ADMIN_PASSWORD)
  throw new Error(
    "MongoDB and super-admin bootstrap values must be configured.",
  );

await mongoose.connect(MONGODB_URI, {
  dbName: MONGODB_DB_NAME,
  serverSelectionTimeoutMS: 15000,
});
const schema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true },
    passwordHash: { type: String, select: false },
    role: String,
    status: String,
    lastLogin: Date,
    protectedAccount: { type: Boolean, default: false },
  },
  { timestamps: true },
);
const User = mongoose.models.User || mongoose.model("User", schema);
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true },
    heroEyebrow: String,
    heroLineOne: String,
    heroLineTwo: String,
    heroDescription: String,
    announcement: String,
    primaryColor: String,
    accentColor: String,
    adminPrimaryColor: String,
    adminAccentColor: String,
    adminSidebarColor: String,
    adminBackgroundColor: String,
    adminCardColor: String,
    contactPhone: String,
    contactEmail: String,
    whatsappNumber: String,
  },
  { timestamps: true },
);
const SiteSettings =
  mongoose.models.SiteSettings ||
  mongoose.model("SiteSettings", settingsSchema);
const stationSchema = new mongoose.Schema(
  {
    frequency: { type: String, unique: true },
    location: String,
    show: String,
    tagline: String,
    accent: String,
    stream: String,
    active: Boolean,
    sortOrder: Number,
  },
  { timestamps: true },
);
const RadioStation =
  mongoose.models.RadioStation || mongoose.model("RadioStation", stationSchema);
let user = await User.findOne({ email: SUPER_ADMIN_EMAIL.toLowerCase() });
let created = false;
if (!user) {
  user = await User.create({
    name: SUPER_ADMIN_NAME || "Super Administrator",
    email: SUPER_ADMIN_EMAIL.toLowerCase(),
    passwordHash: await hash(SUPER_ADMIN_PASSWORD, 12),
    role: "super_admin",
    status: "active",
    protectedAccount: true,
  });
  created = true;
}
if (!user.protectedAccount || user.role !== "super_admin" || user.status !== "active") {
  user.protectedAccount = true;
  user.role = "super_admin";
  user.status = "active";
  await user.save();
}
const settings = await SiteSettings.findOneAndUpdate(
  { key: "primary" },
  {
    $setOnInsert: {
      key: "primary",
      heroEyebrow: "Live from the heart of Northern Uganda",
      heroLineOne: "A voice for peace.",
      heroLineTwo: "A home for everyone.",
      heroDescription:
        "News that matters. Conversations that connect. Music that moves us. Broadcasting from Arua to millions across West Nile and beyond.",
      announcement: "Broadcasting peace, 24 hours a day",
      primaryColor: "#b5182b",
      accentColor: "#f2a33a",
      adminPrimaryColor: "#b5182b",
      adminAccentColor: "#f0ad54",
      adminSidebarColor: "#0d1728",
      adminBackgroundColor: "#f1f3f7",
      adminCardColor: "#ffffff",
      contactPhone: "+256 393 273 491",
      contactEmail: "info@radiopacis.org",
      whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "256777582951",
    },
  },
  { upsert: true, returnDocument: "after" },
);
const stationRecords = [
  {
    frequency: "90.9 FM",
    location: "Arua",
    show: "Radio Pacis Live",
    tagline: "The pulse of West Nile",
    accent: "#e03a4e",
    stream: "https://radiopacisuganda.radioca.st/stream",
    active: true,
    sortOrder: 1,
  },
  {
    frequency: "94.5 FM",
    location: "Nebbi",
    show: "Radio Pacis Live",
    tagline: "Alur & English from Nebbi",
    accent: "#ef8e2f",
    stream: "https://radiopacisuganda2-radiopacisugand2.radioca.st/stream",
    active: true,
    sortOrder: 2,
  },
  {
    frequency: "101.4 FM",
    location: "Gulu",
    show: "Radio Pacis Live",
    tagline: "Across Acholi sub-region",
    accent: "#45a477",
    stream: "https://radiopacisuganda3-radiopacisugand2.radioca.st/stream",
    active: true,
    sortOrder: 3,
  },
  {
    frequency: "104.8 FM",
    location: "Moyo",
    show: "Radio Pacis Live",
    tagline: "Connecting the borderlands",
    accent: "#5087d8",
    stream: "https://radiopacisuganda4-radiopacisugand2.radioca.st/stream",
    active: true,
    sortOrder: 4,
  },
];
await RadioStation.bulkWrite(
  stationRecords.map((station) => ({
    updateOne: {
      filter: { frequency: station.frequency },
      update: { $set: station },
      upsert: true,
    },
  })),
);
console.log(
  JSON.stringify(
    {
      database: mongoose.connection.name,
      administrator: user.email,
      role: user.role,
      created,
      settingsCreated: Boolean(settings),
      stationsConfigured: stationRecords.length,
    },
    null,
    2,
  ),
);
await mongoose.disconnect();
