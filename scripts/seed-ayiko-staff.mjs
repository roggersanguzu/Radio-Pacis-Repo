import mongoose from "mongoose";

process.loadEnvFile(".env");
try { process.loadEnvFile(".env.local"); } catch {}
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing.");
await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB_NAME || "radio_pacis", serverSelectionTimeoutMS: 15000 });
const content = mongoose.connection.db.collection("contents");
const staff = {
  type: "staff", title: "Ayiko Nelson Jr", slug: "staff-ayiko-nelson-jr", category: "Programmes Department",
  excerpt: "A Lugbara broadcaster from Ayivu who joined Radio Pacis through the Candidate-Mentor Programme in 2016, beginning as a volunteer drama member and helping pioneer children’s programming.",
  body: "Ayiko Nelson Jr is a member of the Programmes Department. He is Lugbara by tribe and indigenous to Ayivu, where Radio Pacis is located. He joined Radio Pacis through the Candidate-Mentor Programme in 2016, beginning as a volunteer drama member and becoming one of the pioneers of children’s programmes.",
  image: "/media/staff/ayiko.jpg", status: "published", featured: true, publishedAt: new Date(),
  metadata: { department: "Programmes", tribe: "Lugbara", indigenousArea: "Ayivu", joinedYear: 2016, pathway: "Candidate-Mentor Programme", previousRole: "Volunteer drama member", contribution: "Pioneer of children’s programmes", suppliedByUser: true, photoStatus: "Stored locally in the app" }, updatedAt: new Date(),
};
const result = await content.updateOne({ slug: staff.slug }, { $set: staff, $setOnInsert: { createdAt: new Date() } }, { upsert: true });
console.log(JSON.stringify({ database: mongoose.connection.name, staff: staff.title, inserted: Boolean(result.upsertedCount), stored: Boolean(await content.findOne({ slug: staff.slug, image: staff.image })) }, null, 2));
await mongoose.disconnect();
