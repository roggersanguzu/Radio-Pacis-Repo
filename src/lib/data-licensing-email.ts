type ReceiptInput = {
  to: string;
  contactPerson: string;
  organizationName: string;
  trackingCode: string;
  languages: string[];
  formats: string[];
  volume: string;
  locale?: string;
};

export type EmailResult = {
  status: "sent" | "failed" | "not_configured";
  id?: string;
  error?: string;
};

function escapeHtml(value: string) {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[
        character
      ]!,
  );
}

export async function sendDataLicensingReceipt(
  input: ReceiptInput,
): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.DATA_LICENSING_EMAIL_FROM || process.env.EMAIL_FROM;
  if (!apiKey || !from) return { status: "not_configured" };
  const origin = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://radiopacis.org"
  ).replace(/\/$/, "");
  const trackingUrl = `${origin}/${input.locale || "en"}/monetization/data-licensing?code=${encodeURIComponent(input.trackingCode)}`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: `Radio Pacis dataset request ${input.trackingCode}`,
      text: `Hello ${input.contactPerson},\n\nWe received ${input.organizationName}'s data licensing request.\nTracking code: ${input.trackingCode}\nStatus: Pending review\nLanguages: ${input.languages.join(", ")}\nFormats: ${input.formats.join(", ")}\nVolume: ${input.volume}\n\nTrack your request: ${trackingUrl}\n\nOur data team will send a scoped quotation after ethical and availability review.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#172033"><h1 style="color:#a71930">Request received</h1><p>Hello ${escapeHtml(input.contactPerson)},</p><p>We received <strong>${escapeHtml(input.organizationName)}</strong>'s dataset licensing request.</p><div style="padding:20px;border-radius:12px;background:#f4f1eb"><small>TRACKING &amp; INVOICE CODE</small><h2 style="letter-spacing:.06em">${escapeHtml(input.trackingCode)}</h2><p>Status: <strong>Pending review</strong></p></div><h3>Catalog preview</h3><p><strong>Languages:</strong> ${input.languages.map(escapeHtml).join(", ")}<br><strong>Formats:</strong> ${input.formats.map(escapeHtml).join(", ")}<br><strong>Requested volume:</strong> ${escapeHtml(input.volume)}</p><p>Our data team will send a scoped quotation after ethical, consent and availability review.</p><p><a href="${trackingUrl}" style="display:inline-block;padding:12px 18px;border-radius:8px;background:#a71930;color:#fff;text-decoration:none">Track request</a></p></div>`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const result = (await response.json().catch(() => ({}))) as {
    id?: string;
    message?: string;
  };
  if (!response.ok)
    return {
      status: "failed",
      error: result.message || `Email provider returned ${response.status}`,
    };
  return { status: "sent", id: result.id };
}
