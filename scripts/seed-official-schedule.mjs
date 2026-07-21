import mongoose from "mongoose";

process.loadEnvFile(".env");
try { process.loadEnvFile(".env.local"); } catch {}

const weekday = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const groups = [
  { days: weekday, frequency: "90.9 FM", slots: `Auto music|12:00 am|5:30 am
Good Morning West Nile|5:30 am|9:30 am
Kuyi Uti Ngero|9:30 am|11:30 am
Life As We Know It|11:30 am|1:00 pm
Daily Press Review|1:00 pm|2:00 pm
Ama Mu Drile|2:00 pm|5:00 pm
Sunset Flavor|5:00 pm|9:00 pm
In Da Mood|9:00 pm|12:00 am` },
  { days: ["Saturday"], frequency: "90.9 FM", slots: `Auto music|12:00 am|5:30 am
Weekend Njeema|5:30 am|9:00 am
Otita Agrikica ni|9:00 am|10:00 am
West Nile We Want|10:00 am|12:00 pm
Amazing Life|12:00 pm|1:15 pm
Catechists Hour|1:15 pm|2:00 pm
God is calling|2:00 pm|3:00 pm
Weekend Sports|3:00 pm|4:00 pm
Youth Link|4:00 pm|6:00 pm
Uganda Music Mix|6:00 pm|9:00 pm
Sunday Readings|9:00 pm|9:30 pm
Oldies But Goodies|9:30 pm|12:00 am` },
  { days: ["Sunday"], frequency: "90.9 FM", slots: `Auto music|12:00 am|5:30 am
Gospel Reflections|5:30 am|9:00 am
Country Moment|9:00 am|11:30 am
Avita Aku Eselea ri|11:30 am|12:00 pm
Weekly Press Review|12:00 pm|1:00 pm
Sunday Mass – Lögbara|1:00 pm|2:00 pm
Choirs of West Nile|2:00 pm|4:00 pm
Bible for the Kids|4:00 pm|5:00 pm
E’yo a’bii ni|5:00 pm|6:00 pm
West Nile Music Panorama|6:00 pm|9:00 pm
Sunday Mass – English|9:00 pm|10:00 pm
The Good Times|10:00 pm|12:00 am` },
  { days: weekday, frequency: "94.5 FM", slots: `Auto music|12:00 am|5:30 am
Tengo Toi|5:30 am|10:00 am
Wachid Anyim|10:00 am|1:00 pm
Daily Press Review|1:00 pm|2:00 pm
Gospel Break|2:00 pm|4:00 pm
Evening Drive|4:00 pm|9:00 pm
Kanambo|9:00 pm|12:00 am` },
  { days: ["Saturday"], frequency: "94.5 FM", slots: `Auto music|12:00 am|5:30 am
Vura Pa Megu|5:30 am|9:00 am
Amazing Life Alur|9:00 am|10:00 am
The Big Point|10:00 am|12:00 pm
Dwol Pa Juru fur|12:00 pm|1:00 pm
Saturday Sports|1:00 pm|3:00 pm
Next Genz|3:00 pm|6:00 pm
Lingala Special|6:00 pm|9:00 pm
Sunday Readings|9:00 pm|9:30 pm
Weekend Blast|9:30 pm|12:00 am` },
  { days: ["Sunday"], frequency: "94.5 FM", slots: `Auto music|12:00 am|5:30 am
Gospel Morning|5:30 am|9:00 am
Friendly Connection|9:00 am|12:00 pm
Weekly Press Review|12:00 pm|1:00 pm
Sunday Mass (Alur)|1:00 pm|2:00 pm
The Choirs|2:00 pm|4:00 pm
God is Calling|4:00 pm|5:00 pm
Kura Kwaru|5:00 pm|6:00 pm
Home Beats|6:00 pm|9:00 pm
Sunday Mass – English|9:00 pm|10:00 pm
Back In Time|9:30 pm|12:00 am` },
  { days: ["Monday", "Tuesday", "Wednesday", "Thursday"], frequency: "101.4 FM", slots: `Auto music|4:00 am|5:30 am
Lwongo Me Kudiku|5:30 am|10:00 am
Wacitu-Anyim|10:00 am|1:00 pm
Gospel Afternoon|1:00 pm|2:00 pm
Daily Press Review|2:00 pm|3:00 pm
Gen Wa|3:00 pm|5:00 pm
Captivation Zone|5:00 pm|9:00 pm
Night Cafe|9:00 pm|12:00 am` },
  { days: ["Friday"], frequency: "101.4 FM", slots: `Auto music|4:00 am|5:30 am
Lwongo Me Kudiku|5:30 am|10:00 am
Wacitu-Anyim|10:00 am|1:00 pm
Gospel Afternoon|1:00 pm|2:00 pm
Daily Press Review|2:00 pm|3:00 pm
Gen Wa|3:00 pm|5:00 pm
Captivation Zone|5:00 pm|9:00 pm
African Fiesta|9:00 pm|12:00 am` },
  { days: ["Saturday"], frequency: "101.4 FM", slots: `Auto Music (Gospel)|12:00 am|5:30 am
Mama’s Weekend|5:30 am|9:00 am
Amazing Life (Acholi)|9:00 am|10:00 am
Lawala Pa Lwak|10:00 am|12:00 pm
Community Voices (Acholi)|12:00 pm|1:00 pm
Goga|1:00 pm|2:00 pm
Lok Pa lapur|2:00 pm|3:00 pm
Sports Analysis|3:00 pm|4:00 pm
Oldies But Goodies|4:00 pm|6:00 pm
101.4 Jams (Acholi)|6:00 pm|9:00 pm
Sunday Readings|9:00 pm|9:30 pm
Reggae Night|9:30 pm|12:00 am` },
  { days: ["Sunday"], frequency: "101.4 FM", slots: `Auto Music (Gospel)|12:30 am|5:30 am
Gospel Morning|5:30 am|9:00 am
The Comfort Zone|9:00 am|12:00 pm
Weekly Press Review|12:00 pm|1:00 pm
Sunday Mass (Acholi)|1:00 pm|2:00 pm
Faith in Action|2:00 pm|3:00 pm
The Choirs (Acholi)|3:00 pm|6:00 pm
Deyo Me Tekwaro|6:00 pm|9:00 pm
Vatican Radio|9:00 pm|9:30 pm
The Groove Night|9:30 pm|12:00 am` },
  { days: weekday, frequency: "104.8 FM", slots: `Auto music|12:00 am|5:30 am
Owi Raa|5:30 am|10:00 am
Ezuta Goliba Dri|10:00 am|11:00 am
Kulu na Wahid|11:00 am|1:00 pm
Daily Press Review|1:00 pm|2:00 pm
Amatura|2:00 pm|5:00 pm
Pacis Drive|5:00 pm|9:00 pm
Lovu|9:00 pm|12:00 am` },
  { days: ["Saturday"], frequency: "104.8 FM", slots: `Auto music|12:00 am|5:30 am
Weekend Vibe|5:30 am|9:00 am
Saturday Sports|9:00 am|10:00 am
Amazing Life (Madi)|10:00 am|11:00 am
Irota|11:00 am|1:00 pm
Voice Of The Voiceless (Arabic)|1:00 pm|2:00 pm
Baseline|2:00 pm|5:00 pm
Community Voices (Madi)|5:00 pm|6:00 pm
Ava Avalaka|6:00 pm|9:00 pm
Pacis Mix|9:00 pm|12:00 am` },
  { days: ["Sunday"], frequency: "104.8 FM", slots: `Auto music|12:00 am|5:30 am
Gospel Rhythm|5:30 am|9:00 am
Sunday Special|9:00 am|12:00 pm
Weekly Press Review|12:00 pm|1:00 pm
Sunday Mass Madi|1:00 pm|2:00 pm
The Choirs|2:00 pm|5:00 pm
Sunday Sports Hour|5:00 pm|6:00 pm
Longo Abi Ebeni Dri|6:00 pm|9:00 pm
Oldies|9:00 pm|12:00 am` },
];

function minutes(value) {
  const [, rawHour, rawMinute, meridiem] = value.match(/^(\d+):(\d+)\s+(am|pm)$/i) || [];
  let hour = Number(rawHour);
  if (hour === 12) hour = 0;
  if (meridiem?.toLowerCase() === "pm") hour += 12;
  return hour * 60 + Number(rawMinute);
}

function category(title) {
  if (/mass|gospel|bible|faith|catechist|god|choir|vatican|sunday readings/i.test(title)) return "Faith";
  if (/press review|community|voice|life as|big point|lawala|west nile we want/i.test(title)) return "Talk & Community";
  if (/sport/i.test(title)) return "Sport";
  if (/music|mix|jams|cafe|fiesta|drive|flavor|oldies|beats|groove|panorama|mood|captivation|lingala|reggae/i.test(title)) return "Music & Entertainment";
  return "Programme";
}

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing.");
await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB_NAME || "radio_pacis", serverSelectionTimeoutMS: 15000 });
const collection = mongoose.connection.db.collection("scheduleentries");
const documents = groups.flatMap(group => group.days.flatMap(day => group.slots.trim().split("\n").map(line => {
  const [title, start, end] = line.split("|");
  return { day, frequency: group.frequency, title, category: category(title), start, end, startMinutes: minutes(start), endMinutes: minutes(end), active: true, source: "Radio Pacis official schedule", createdAt: new Date(), updatedAt: new Date() };
})));
await collection.deleteMany({ source: "Radio Pacis official schedule" });
await collection.insertMany(documents);
console.log(JSON.stringify({ database: mongoose.connection.name, scheduleEntries: documents.length }, null, 2));
await mongoose.disconnect();
