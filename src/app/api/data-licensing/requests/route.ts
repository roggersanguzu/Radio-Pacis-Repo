import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { sendDataLicensingReceipt } from "@/lib/data-licensing-email";
import { DataLicensingRequest, datasetDomains, datasetFormats, datasetLanguages, modelPurposes, organizationTypes } from "@/models/DataLicensingRequest";
import { mysqlCreateDataRequest, mysqlDataRequestByCode, mysqlTrackingCodeExists, mysqlUpdateDataRequestReceipt } from "@/lib/mysql-workflows";

export const runtime = "nodejs";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const allowedLocales = new Set(["en", "sw", "ar", "fr"]);
const validValues = <T extends readonly string[]>(values: unknown, allowed: T) => Array.isArray(values) ? [...new Set(values.map(String).filter(value => allowed.includes(value as T[number])))] : [];

async function generateTrackingCode() {
  const year = new Date().getUTCFullYear();
  for (let attempt = 0; attempt < 30; attempt++) {
    const code = `RP-DATA-${year}-${randomInt(0, 1000).toString().padStart(3, "0")}`;
    const exists = process.env.CONTENT_STORAGE === "mysql" ? await mysqlTrackingCodeExists("data_licensing_requests", code) : await DataLicensingRequest.exists({ trackingCode: code });
    if (!exists) return code;
  }
  throw new Error("Unable to allocate a tracking code. Please retry.");
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const organizationName = String(body.organizationName || "").trim();
    const organizationType = String(body.organizationType || "");
    const contactPerson = String(body.contactPerson || "").trim();
    const professionalEmail = String(body.professionalEmail || "").trim().toLowerCase();
    const languages = validValues(body.languages, datasetLanguages);
    const formats = validValues(body.formats, datasetFormats);
    const domain = String(body.domain || "");
    const volume = String(body.volume || "").trim();
    const intendedPurposes = validValues(body.intendedPurposes, modelPurposes);
    const useCase = String(body.useCase || "").trim();
    if (!organizationName || !organizationTypes.includes(organizationType as typeof organizationTypes[number]) || !contactPerson || !emailPattern.test(professionalEmail) || !languages.length || !formats.length || !datasetDomains.includes(domain as typeof datasetDomains[number]) || !volume || !intendedPurposes.length || body.ethicsAgreed !== true) {
      return NextResponse.json({ error: "Complete every required field and accept the community data rights agreement." }, { status: 400 });
    }
    if (process.env.CONTENT_STORAGE !== "mysql") await connectDatabase();
    const trackingCode = await generateTrackingCode();
    const requestData = { trackingCode, organizationName, organizationType, contactPerson, professionalEmail, languages, formats, domain, volume, intendedPurposes, useCase, ethicsAgreed: true, status: "pending_review" };
    const item = process.env.CONTENT_STORAGE === "mysql" ? await mysqlCreateDataRequest(requestData) : await DataLicensingRequest.create(requestData);
    let emailResult;
    try {
      emailResult = await sendDataLicensingReceipt({ to: professionalEmail, contactPerson, organizationName, trackingCode, languages, formats, volume, locale: allowedLocales.has(String(body.locale)) ? String(body.locale) : "en" });
    } catch (error) {
      emailResult = { status: "failed" as const, error: error instanceof Error ? error.message : "Receipt delivery failed" };
    }
    if (process.env.CONTENT_STORAGE === "mysql") await mysqlUpdateDataRequestReceipt(String((item as { _id?: string } | null)?._id || ""), { status: emailResult.status, id: emailResult.id || "", error: (emailResult.error || "").slice(0, 500) });
    else { item.receiptEmailStatus = emailResult.status; item.receiptEmailId = emailResult.id || ""; item.receiptEmailError = (emailResult.error || "").slice(0, 500); await item.save(); }
    return NextResponse.json({ trackingCode, status: item.status, createdAt: item.createdAt, receiptEmailStatus: emailResult.status }, { status: 201 });
  } catch (error) {
    console.error("Data licensing request failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Request could not be submitted." }, { status: 503 });
  }
}

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code")?.trim().toUpperCase() || "";
  if (!/^RP-DATA-\d{4}-\d{3}$/.test(code)) return NextResponse.json({ error: "Enter a valid RP-DATA tracking code." }, { status: 400 });
  const item = process.env.CONTENT_STORAGE === "mysql" ? await mysqlDataRequestByCode(code) : (await connectDatabase(), await DataLicensingRequest.findOne({ trackingCode: code }).select("trackingCode organizationName languages formats volume status quoteAmount quoteCurrency createdAt updatedAt").lean());
  return item ? NextResponse.json(item) : NextResponse.json({ error: "No data request matches that tracking code." }, { status: 404 });
}
