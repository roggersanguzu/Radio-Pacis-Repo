import "server-only";
import { randomUUID } from "node:crypto";
import type { ExecuteValues, RowDataPacket } from "mysql2/promise";
import { getMysqlPool, mysqlQuery } from "@/lib/mysql";

const camelToSnake = (value: string) => value.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
function decode(value: unknown): unknown {
  if (typeof value === "string" && /^[\[{]/.test(value)) { try { return JSON.parse(value); } catch { return value; } }
  return value;
}
function dto(row: RowDataPacket) {
  const result: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(row)) {
    if (["id", "legacy_id"].includes(key)) continue;
    const camel = key.replace(/_([a-z])/g, (_m, letter: string) => letter.toUpperCase());
    result[camel] = decode(raw);
  }
  result._id = String(row.legacy_id || row.id);
  return result;
}

export async function mysqlCreateDataRequest(input: Record<string, unknown>) {
  input = { useCase: "", ethicsVersion: "2026-01", quoteCurrency: "USD", quoteNotes: "", contractUrl: "", datasetPackageUrl: "", deliveryNotes: "", receiptEmailStatus: "pending", receiptEmailId: "", receiptEmailError: "", ...input };
  const allowed = ["trackingCode", "organizationName", "organizationType", "contactPerson", "professionalEmail", "languages", "formats", "domain", "volume", "intendedPurposes", "useCase", "ethicsAgreed", "ethicsVersion", "status", "quoteCurrency", "receiptEmailStatus", "receiptEmailId", "receiptEmailError"];
  const columns: string[] = []; const values: ExecuteValues[] = [];
  for (const key of allowed) if (input[key] !== undefined) { columns.push(camelToSnake(key)); values.push(["languages", "formats", "intendedPurposes"].includes(key) ? JSON.stringify(input[key]) : input[key] as ExecuteValues); }
  columns.push("legacy_id"); values.push(`mysql-${randomUUID()}`);
  const [res] = await getMysqlPool().execute(`INSERT INTO data_licensing_requests (${columns.map((c) => `\`${c}\``).join(",")}) VALUES (${columns.map(() => "?").join(",")})`, values);
  return mysqlDataRequestById(String((res as { insertId: number }).insertId));
}
export async function mysqlDataRequestById(id: string) {
  const rows = await mysqlQuery<RowDataPacket[]>("SELECT * FROM data_licensing_requests WHERE legacy_id = ? OR CAST(id AS CHAR) = ? LIMIT 1", [id, id]);
  return rows[0] ? dto(rows[0]) : null;
}
export async function mysqlDataRequestByCode(code: string) {
  const rows = await mysqlQuery<RowDataPacket[]>("SELECT tracking_code, organization_name, languages, formats, volume, status, quote_amount, quote_currency, created_at, updated_at FROM data_licensing_requests WHERE tracking_code = ? LIMIT 1", [code]);
  if (!rows[0]) return null;
  return { trackingCode: rows[0].tracking_code, organizationName: rows[0].organization_name, languages: decode(rows[0].languages), formats: decode(rows[0].formats), volume: rows[0].volume, status: rows[0].status, quoteAmount: rows[0].quote_amount, quoteCurrency: rows[0].quote_currency, createdAt: rows[0].created_at, updatedAt: rows[0].updated_at };
}
export async function mysqlListDataRequests(status?: string) {
  const rows = await mysqlQuery<RowDataPacket[]>(`SELECT * FROM data_licensing_requests ${status ? "WHERE status = ?" : ""} ORDER BY created_at DESC LIMIT 250`, status ? [status] : []);
  return rows.map(dto);
}
export async function mysqlTrackingCodeExists(table: "data_licensing_requests" | "announcements" | "classified_submissions" | "reconnection_requests" | "corporate_campaign_requests" | "diaspora_sponsorships" | "syndication_licenses", code: string) {
  const column = ["corporate_campaign_requests","diaspora_sponsorships","syndication_licenses"].includes(table) ? "reference_code" : "tracking_code";
  const rows = await mysqlQuery<RowDataPacket[]>(`SELECT id FROM \`${table}\` WHERE \`${column}\` = ? LIMIT 1`, [code]);
  return rows.length > 0;
}
export async function mysqlUpdateDataRequestReceipt(id: string, receipt: { status: string; id: string; error: string }) {
  await getMysqlPool().execute("UPDATE data_licensing_requests SET receipt_email_status = ?, receipt_email_id = ?, receipt_email_error = ? WHERE legacy_id = ? OR CAST(id AS CHAR) = ?", [receipt.status, receipt.id, receipt.error, id, id]);
}
export async function mysqlCreateAnnouncement(input: Record<string, unknown>) {
  const code = String(input.trackingCode);
  await getMysqlPool().execute("INSERT INTO announcements (legacy_id, tracking_code, submitter_name, phone, email, category, stations, delivery_mode, script_text, audio_url, preferred_date, preferred_slot, estimated_price_ugx, status, editorial_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '')", [`mysql-${randomUUID()}`, code, input.submitterName as string, input.phone as string, (input.email as string) || null, input.category as string, JSON.stringify(input.stations), input.deliveryMode as string, String(input.scriptText || ""), String(input.audioUrl || ""), input.preferredDate as Date, input.preferredSlot as string, Number(input.estimatedPriceUgx), String(input.status || "pending_review")]);
  return mysqlFindWorkflowByCode("announcements", code);
}
export async function mysqlCreateClassified(input: Record<string, unknown>) {
  const code = String(input.trackingCode);
  await getMysqlPool().execute("INSERT INTO classified_submissions (legacy_id, tracking_code, advertiser_name, phone, stations, category, script_text, audio_url, requested_dates, status, editorial_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '')", [`mysql-${randomUUID()}`, code, input.advertiserName as string, input.phone as string, JSON.stringify(input.stations), input.category as string, String(input.scriptText || ""), String(input.audioUrl || ""), JSON.stringify(input.requestedDates), String(input.status || "pending_approval")]);
  return mysqlFindWorkflowByCode("classified_submissions", code);
}
export async function mysqlInsertWorkflow(table: "corporate_campaign_requests" | "diaspora_sponsorships" | "reconnection_requests" | "syndication_licenses", input: Record<string, unknown>) {
  const allowed: Record<typeof table, string[]> = {
    corporate_campaign_requests: ["referenceCode","companyName","contactName","email","phone","industry","channels","districts","estimatedReach","budgetRange","startDate","campaignBrief","status","proposalCurrency","proposalUrl","adminNotes"],
    diaspora_sponsorships: ["referenceCode","supporterName","email","country","tier","target","amountUsd","frequency","anonymous","publicMessage","status","verifiedForImpactWall","paymentReference","adminNotes"],
    reconnection_requests: ["trackingCode","requesterName","requesterPhone","email","station","recipientName","recipientPhone","relationshipType","storySummary","hostMessage","consentMode","paymentProvider","paymentPhone","paymentReference","paymentStatus","status","producerNotes"],
    syndication_licenses: ["referenceCode","organizationName","organizationType","contactName","email","assetIds","rightsType","territory","licenseTerm","intendedUse","status","quoteCurrency","contractUrl","masterDeliveryUrl","adminNotes"],
  };
  const defaults: Partial<Record<typeof table, Record<string, unknown>>> = {
    corporate_campaign_requests: { proposalCurrency:"UGX", proposalUrl:"", adminNotes:"" },
    diaspora_sponsorships: { anonymous:false, publicMessage:"", status:"pending_payment", verifiedForImpactWall:false, paymentReference:"", adminNotes:"" },
    reconnection_requests: { paymentReference:"", paymentStatus:"pending_verification", status:"pending_producer_review", producerNotes:"" },
    syndication_licenses: { organizationType:"Other", status:"pending_review", quoteCurrency:"USD", contractUrl:"", masterDeliveryUrl:"", adminNotes:"" },
  };
  const data = { ...(defaults[table] || {}), ...input };
  const columns: string[]=[];const values:ExecuteValues[]=[];
  for(const key of allowed[table]) if(data[key]!==undefined){columns.push(camelToSnake(key));values.push(["channels","districts","assetIds"].includes(key)?JSON.stringify(data[key]):data[key] as ExecuteValues);}
  columns.push("legacy_id");values.push(`mysql-${randomUUID()}`);
  await getMysqlPool().execute(`INSERT INTO \`${table}\` (${columns.map(c=>`\`${c}\``).join(",")}) VALUES (${columns.map(()=>"?").join(",")})`,values);
  const code=String(data.trackingCode||data.referenceCode);
  const codeColumn=table==="reconnection_requests"?"tracking_code":"reference_code";
  const rows=await mysqlQuery<RowDataPacket[]>(`SELECT * FROM \`${table}\` WHERE \`${codeColumn}\` = ? LIMIT 1`,[code]);
  return rows[0]?dto(rows[0]):null;
}
export async function mysqlListInquiries() {
  const rows = await mysqlQuery<RowDataPacket[]>("SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 500");
  return rows.map(dto);
}
export async function mysqlUpdateInquiry(id: string, fields: { status: string; notes?: string; assignedTo?: string }) {
  await getMysqlPool().execute("UPDATE inquiries SET status = ?, notes = ?, assigned_to_legacy_id = ? WHERE legacy_id = ? OR CAST(id AS CHAR) = ?", [fields.status, fields.notes ?? null, fields.assignedTo ?? null, id, id]);
  const rows = await mysqlQuery<RowDataPacket[]>("SELECT * FROM inquiries WHERE legacy_id = ? OR CAST(id AS CHAR) = ? LIMIT 1", [id, id]);
  return rows[0] ? dto(rows[0]) : null;
}
export async function mysqlFindWorkflowByCode(table: "announcements" | "classified_submissions" | "reconnection_requests", code: string) {
  const rows = await mysqlQuery<RowDataPacket[]>(`SELECT * FROM \`${table}\` WHERE tracking_code = ? LIMIT 1`, [code]);
  return rows[0] ? dto(rows[0]) : null;
}
export async function mysqlArchiveCatalog(filters: { language?: string; topic?: string; q?: string; from?: string; to?: string }) {
  const where=["licensable=1"];const values:ExecuteValues[]=[];
  if(filters.language){where.push("language=?");values.push(filters.language);}
  if(filters.topic){where.push("topic=?");values.push(filters.topic);}
  if(filters.q){const like=`%${filters.q.replace(/[\\%_]/g,"\\$&")}%`;where.push("(title LIKE ? OR description LIKE ?)");values.push(like,like);}
  if(filters.from){where.push("broadcast_date>=?");values.push(filters.from);}
  if(filters.to){where.push("broadcast_date<DATE_ADD(?, INTERVAL 1 DAY)");values.push(filters.to);}
  const rows=await mysqlQuery<RowDataPacket[]>(`SELECT id,legacy_id,title,description,language,topic,broadcast_date,duration_seconds,preview_url,preview_duration_seconds FROM audio_archive_assets WHERE ${where.join(" AND ")} ORDER BY broadcast_date DESC LIMIT 100`,values);
  return rows.map(row=>({ _id:String(row.legacy_id||row.id),title:row.title,description:row.description,language:row.language,topic:row.topic,broadcastDate:row.broadcast_date,durationSeconds:row.duration_seconds,previewUrl:row.preview_url,previewDurationSeconds:row.preview_duration_seconds }));
}
export async function mysqlLicensedArchiveIds(ids: string[]) {
  if(!ids.length)return [];
  const placeholders=ids.map(()=>"?").join(",");
  return mysqlQuery<RowDataPacket[]>(`SELECT legacy_id,id FROM audio_archive_assets WHERE licensable=1 AND (legacy_id IN (${placeholders}) OR CAST(id AS CHAR) IN (${placeholders}))`,[...ids,...ids]);
}
export async function mysqlCreateMediaAsset(input: { url: string; publicId: string; resourceType: string; format: string; bytes: number; width?: number; height?: number; contexts: string[] }) {
  await getMysqlPool().execute("INSERT INTO media_assets (legacy_id, source_url, source_url_hash, media_url, public_id, resource_type, format, width, height, bytes, contexts, migrated_at) VALUES (?, ?, UNHEX(SHA2(?, 256)), ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE media_url=VALUES(media_url), public_id=VALUES(public_id), contexts=JSON_MERGE_PRESERVE(contexts, VALUES(contexts)), updated_at=UTC_TIMESTAMP(3)", [`mysql-${randomUUID()}`,input.url,input.url,input.url,input.publicId,input.resourceType,input.format,input.width??null,input.height??null,input.bytes,JSON.stringify(input.contexts)]);
}
export async function mysqlIncrementHeroAdvert(slideId:string,field:"clicks"|"impressions") {
  await getMysqlPool().execute(`UPDATE hero_adverts SET \`${field}\`=\`${field}\`+1 WHERE slide_id=?`,[slideId]);
}
export async function mysqlListHeroAdverts() {
  const rows=await mysqlQuery<RowDataPacket[]>("SELECT * FROM hero_adverts ORDER BY created_at DESC LIMIT 250");return rows.map(dto);
}
export async function mysqlSyncHeroAdverts(slides:Array<Record<string,unknown>>,uploadedBy:string){
  const ads=slides.filter(slide=>slide.kind==="image_ad"||slide.kind==="text_ad");
  const connection=await getMysqlPool().getConnection();
  try{await connection.beginTransaction();for(const slide of ads){await connection.execute("INSERT INTO hero_adverts (slide_id,kind,label,headline,image,link,status,uploaded_by_legacy_id,first_published_at,last_published_at) VALUES (?,?,?,?,?,?,?,?,UTC_TIMESTAMP(3),UTC_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE kind=VALUES(kind),label=VALUES(label),headline=VALUES(headline),image=VALUES(image),link=VALUES(link),status=VALUES(status),uploaded_by_legacy_id=VALUES(uploaded_by_legacy_id),last_published_at=UTC_TIMESTAMP(3)",[String(slide.id),String(slide.kind),String(slide.label||""),String(slide.headline||""),String(slide.image||""),String(slide.link||""),slide.enabled===false?"inactive":"active",uploadedBy]);}const active=ads.filter(slide=>slide.enabled!==false).map(slide=>String(slide.id));if(active.length){const marks=active.map(()=>"?").join(",");await connection.execute(`UPDATE hero_adverts SET status='inactive' WHERE status='active' AND slide_id NOT IN (${marks})`,active);}else await connection.execute("UPDATE hero_adverts SET status='inactive' WHERE status='active'");await connection.commit();}catch(error){await connection.rollback();throw error;}finally{connection.release();}
}
export async function mysqlActivePushSubscriptions(){
  return mysqlQuery<RowDataPacket[]>("SELECT id,endpoint,p256dh,auth FROM push_subscriptions WHERE active=1");
}
export async function mysqlDeactivatePushId(id:string){await getMysqlPool().execute("UPDATE push_subscriptions SET active=0 WHERE CAST(id AS CHAR)=? OR legacy_id=?",[id,id]);}
export async function mysqlCreateNotificationCampaign(input:{title:string;body:string;url:string;icon:string;sponsored:boolean;sentBy:{id:string;name:string};sent:number;failed:number}){
  const [result]=await getMysqlPool().execute("INSERT INTO notification_campaigns (title,body,url,icon,sponsored,sent_by,sent,failed,legacy_id) VALUES (?,?,?,?,?,?,?,?,?)",[input.title,input.body,input.url,input.icon,input.sponsored?1:0,JSON.stringify(input.sentBy),input.sent,input.failed,`mysql-${randomUUID()}`]);return String((result as {insertId:number}).insertId);
}
export async function mysqlUpsertNewsArticle(input:{sourceUrl:string;sourceGuid:string;sourceId:string;sourceModifiedAt:Date;title:string;slug:string;excerpt:string;body:string;category:string;publishedAt:Date;sourceImage:string;cloudinaryImage:string;localizations:unknown;ingestionMethod:string}){
  await getMysqlPool().execute("INSERT INTO news_articles (legacy_id,source_url,source_url_hash,source_guid,source_id,source_modified_at,title,slug,excerpt,body,category,published_at,source_image,cloudinary_image,localizations,ingestion_method) VALUES (?, ?, UNHEX(SHA2(?,256)), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE source_guid=VALUES(source_guid),source_id=VALUES(source_id),source_modified_at=VALUES(source_modified_at),title=VALUES(title),slug=VALUES(slug),excerpt=VALUES(excerpt),body=VALUES(body),category=VALUES(category),published_at=VALUES(published_at),source_image=VALUES(source_image),cloudinary_image=VALUES(cloudinary_image),localizations=VALUES(localizations),ingestion_method=VALUES(ingestion_method),updated_at=UTC_TIMESTAMP(3)",[ `mysql-${randomUUID()}`,input.sourceUrl,input.sourceUrl,input.sourceGuid,input.sourceId,input.sourceModifiedAt,input.title,input.slug,input.excerpt,input.body,input.category,input.publishedAt,input.sourceImage,input.cloudinaryImage,JSON.stringify(input.localizations),input.ingestionMethod]);
}
export async function mysqlListWorkflow(table: "announcements" | "classified_submissions" | "diaspora_sponsorships" | "corporate_campaign_requests" | "reconnection_requests" | "syndication_licenses", status?: string) {
  const rows = await mysqlQuery<RowDataPacket[]>(`SELECT * FROM \`${table}\` ${status ? "WHERE status = ?" : ""} ORDER BY created_at DESC LIMIT 250`, status ? [status] : []);
  return rows.map(dto);
}
export async function mysqlMonetizationOverview() {
  const channels = [
    {key:"data",label:"Language data requests",table:"data_licensing_requests",pending:["pending_review"],href:"/admin/data-requests"},
    {key:"announcements",label:"Announcements & greetings",table:"announcements",pending:["pending_review","payment_pending"],href:"/admin/announcements"},
    {key:"diaspora",label:"Diaspora sponsorships",table:"diaspora_sponsorships",pending:["pending_payment"],href:"/admin/diaspora"},
    {key:"syndication",label:"Archive syndication",table:"syndication_licenses",pending:["pending_review","contract_pending"],href:"/admin/monetization-overview#syndication"},
    {key:"corporate",label:"Corporate campaigns",table:"corporate_campaign_requests",pending:["pending_review","contract_pending"],href:"/admin/monetization-overview#corporate"},
  ] as const;
  return Promise.all(channels.map(async channel=>{
    const placeholders=channel.pending.map(()=>"?").join(",");
    const [counts]=await mysqlQuery<RowDataPacket[]>(`SELECT COUNT(*) AS total, SUM(status IN (${placeholders})) AS pending FROM \`${channel.table}\``,channel.pending as unknown as ExecuteValues[]);
    const recent=await mysqlQuery<RowDataPacket[]>(`SELECT * FROM \`${channel.table}\` ORDER BY created_at DESC LIMIT 5`);
    return {key:channel.key,label:channel.label,href:channel.href,total:Number(counts?.total||0),pending:Number(counts?.pending||0),recent:recent.map(dto)};
  }));
}
export async function mysqlUpdateWorkflow(table: "data_licensing_requests" | "announcements" | "classified_submissions" | "corporate_campaign_requests" | "diaspora_sponsorships" | "reconnection_requests" | "syndication_licenses", id: string, fields: Record<string, unknown>) {
  const allowed = new Set(["status", "quoteAmount", "quoteCurrency", "quoteNotes", "contractUrl", "datasetPackageUrl", "deliveryNotes", "reviewedBy", "editorialNotes", "scheduledAt", "airedAt", "verifiedForImpactWall", "paymentReference", "adminNotes", "producerNotes", "paymentStatus", "proposalAmount", "proposalCurrency", "proposalUrl", "masterDeliveryUrl", "notes"]);
  const entries = Object.entries(fields).filter(([key, value]) => allowed.has(key) && value !== undefined);
  if (!entries.length) return null;
  const params: ExecuteValues[] = entries.map(([key, value]) => ["reviewedBy"].includes(key) ? JSON.stringify(value) : value as ExecuteValues);
  await getMysqlPool().execute(`UPDATE \`${table}\` SET ${entries.map(([key]) => `\`${camelToSnake(key)}\` = ?`).join(", ")} WHERE legacy_id = ? OR CAST(id AS CHAR) = ?`, [...params, id, id]);
  const rows = await mysqlQuery<RowDataPacket[]>(`SELECT * FROM \`${table}\` WHERE legacy_id = ? OR CAST(id AS CHAR) = ? LIMIT 1`, [id, id]);
  return rows[0] ? dto(rows[0]) : null;
}
