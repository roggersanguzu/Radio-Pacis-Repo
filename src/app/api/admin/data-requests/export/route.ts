import JSZip from "jszip";
import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { DataLicensingRequest } from "@/models/DataLicensingRequest";
import { mysqlDataRequestById } from "@/lib/mysql-workflows";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;
  if (auth.session!.role === "editor") return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id") || "";
  const item = process.env.CONTENT_STORAGE === "mysql" ? await mysqlDataRequestById(id) : (await connectDatabase(), await DataLicensingRequest.findById(id).lean());
  if (!item) return NextResponse.json({ error: "Data request not found." }, { status: 404 });
  const manifest = {
    packageVersion: 1, trackingCode: item.trackingCode, organization: item.organizationName,
    languages: item.languages, formats: item.formats, domain: item.domain, requestedVolume: item.volume,
    intendedPurposes: item.intendedPurposes, status: item.status, ethicsVersion: item.ethicsVersion,
    quote: item.quoteAmount == null ? null : { amount: item.quoteAmount, currency: item.quoteCurrency },
    licensedDatasetLocation: item.datasetPackageUrl || null, generatedAt: new Date().toISOString(),
  };
  const zip = new JSZip();
  zip.file("manifest.json", JSON.stringify(manifest, null, 2));
  zip.file("README.txt", `Radio Pacis sanitized dataset delivery manifest\nRequest: ${item.trackingCode}\n\nThis administrative package intentionally excludes requester contact details and unapproved community recordings. Add only consent-cleared media through the secured dataset location recorded in the manifest.\n`);
  zip.file("COMMUNITY-DATA-RIGHTS.txt", "Use of Radio Pacis indigenous-language datasets is subject to the executed licensing contract, informed-consent controls, attribution requirements and community data rights. This manifest is not itself a license.\n");
  const content = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 } });
  return new NextResponse(Buffer.from(content), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${item.trackingCode}-sanitized-package.zip"`, "Cache-Control": "private, no-store" } });
}
