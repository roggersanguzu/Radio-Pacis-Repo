import mongoose from "mongoose";
import { hash } from "bcryptjs";

process.loadEnvFile(".env");
try { process.loadEnvFile(".env.local"); } catch {}

const { MONGODB_URI, MONGODB_DB_NAME = "radio_pacis", SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } = process.env;
if (!MONGODB_URI || !SUPER_ADMIN_EMAIL || !SUPER_ADMIN_PASSWORD) throw new Error("MongoDB and super-admin bootstrap values must be configured.");

await mongoose.connect(MONGODB_URI, { dbName: MONGODB_DB_NAME, serverSelectionTimeoutMS: 15000 });
const schema = new mongoose.Schema({ name: String, email: { type: String, unique: true }, passwordHash: { type: String, select: false }, role: String, status: String, lastLogin: Date }, { timestamps: true });
const User = mongoose.models.User || mongoose.model("User", schema);
let user = await User.findOne({ email: SUPER_ADMIN_EMAIL.toLowerCase() });
let created = false;
if (!user) {
  user = await User.create({ name: SUPER_ADMIN_NAME || "Super Administrator", email: SUPER_ADMIN_EMAIL.toLowerCase(), passwordHash: await hash(SUPER_ADMIN_PASSWORD, 12), role: "super_admin", status: "active" });
  created = true;
}
console.log(JSON.stringify({ database: mongoose.connection.name, administrator: user.email, role: user.role, created }, null, 2));
await mongoose.disconnect();
