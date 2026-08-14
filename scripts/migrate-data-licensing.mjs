import "dotenv/config";
import mongoose from "mongoose";
const uri=process.env.MONGODB_URI;if(!uri)throw new Error("MONGODB_URI is required");
await mongoose.connect(uri,{dbName:process.env.MONGODB_DB_NAME||"radio_pacis"});const db=mongoose.connection.db;const name="data_licensing_requests";if(!(await db.listCollections({name}).toArray()).length)await db.createCollection(name);await db.collection(name).createIndexes([{key:{trackingCode:1},name:"tracking_code_unique",unique:true},{key:{status:1,createdAt:-1},name:"workflow_queue"},{key:{professionalEmail:1},name:"requester_email"},{key:{organizationName:"text",contactPerson:"text",trackingCode:"text"},name:"admin_search"}]);console.log(`Migration complete: ${name}`);await mongoose.disconnect();
