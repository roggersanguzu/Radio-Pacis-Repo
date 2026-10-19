import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { DataLicensingRequest, dataRequestStatuses } from "@/models/DataLicensingRequest";
import { mysqlListDataRequests, mysqlUpdateWorkflow } from "@/lib/mysql-workflows";

function isSafeDocumentUrl(value: string) {
  if (!value) return true;
  try { const url = new URL(value); return url.protocol === "https:"; } catch { return value.startsWith("/") && !value.startsWith("//"); }
}

async function authorize() {
  const auth = await requireApiSession();
  if (auth.response) return auth;
  if (auth.session!.role === "editor") return { ...auth, response: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };
  return auth;
}

export async function GET(request: Request) {
  const auth = await authorize(); if (auth.response) return auth.response;
  const requestedStatus = new URL(request.url).searchParams.get("status");
  const filter = requestedStatus && dataRequestStatuses.includes(requestedStatus as typeof dataRequestStatuses[number]) ? { status: requestedStatus } : {};
  if (process.env.CONTENT_STORAGE === "mysql") return NextResponse.json(await mysqlListDataRequests(filter.status));
  await connectDatabase();
  const items = await DataLicensingRequest.find(filter).sort({ createdAt: -1 }).limit(250).lean();
  return NextResponse.json(items);
}

export async function PATCH(request: Request) {
  const auth = await authorize(); if (auth.response) return auth.response;
  try {
    const body = await request.json() as Record<string, unknown>;
    const id = String(body.id || ""); const status = String(body.status || "");
    const quoteAmount = body.quoteAmount === "" || body.quoteAmount == null ? undefined : Number(body.quoteAmount);
    const quoteCurrency = String(body.quoteCurrency || "USD").toUpperCase();
    const contractUrl = String(body.contractUrl || "").trim();
    const datasetPackageUrl = String(body.datasetPackageUrl || "").trim();
    if (!id || !dataRequestStatuses.includes(status as typeof dataRequestStatuses[number])) return NextResponse.json({ error: "Invalid workflow update." }, { status: 400 });
    if ((quoteAmount !== undefined && (!Number.isFinite(quoteAmount) || quoteAmount < 0)) || !/^[A-Z]{3}$/.test(quoteCurrency)) return NextResponse.json({ error: "Enter a valid non-negative quote and ISO currency code." }, { status: 400 });
    if (!isSafeDocumentUrl(contractUrl) || !isSafeDocumentUrl(datasetPackageUrl)) return NextResponse.json({ error: "Contract and package locations must use HTTPS or an internal path." }, { status: 400 });
    if (status === "quote_sent" && !(quoteAmount !== undefined && quoteAmount > 0)) return NextResponse.json({ error: "A positive licensing fee is required before marking a quote as sent." }, { status: 400 });
    if (status === "dataset_delivered" && !datasetPackageUrl) return NextResponse.json({ error: "Add the secured dataset package URL before marking this request delivered." }, { status: 400 });
    const update = {
      status, quoteAmount, quoteCurrency,
      quoteNotes: String(body.quoteNotes || "").slice(0, 3000),
      contractUrl, datasetPackageUrl,
      deliveryNotes: String(body.deliveryNotes || "").slice(0, 3000),
      reviewedBy: { id: auth.session!.id, name: auth.session!.name },
    };
    const item = process.env.CONTENT_STORAGE === "mysql" ? await mysqlUpdateWorkflow("data_licensing_requests", id, update) : (await connectDatabase(), await DataLicensingRequest.findByIdAndUpdate(id, update, { returnDocument: "after", runValidators: true }));
    return item ? NextResponse.json(item) : NextResponse.json({ error: "Data request not found." }, { status: 404 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Update failed." }, { status: 400 }); }
}
