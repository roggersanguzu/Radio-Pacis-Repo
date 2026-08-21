"use client";
import { useCallback, useEffect, useState } from "react";
type Item = {
  _id: string;
  trackingCode: string;
  organizationName: string;
  organizationType: string;
  contactPerson: string;
  professionalEmail: string;
  languages: string[];
  formats: string[];
  domain: string;
  volume: string;
  intendedPurposes: string[];
  useCase?: string;
  status: string;
  quoteAmount?: number;
  quoteCurrency?: string;
  quoteNotes?: string;
  contractUrl?: string;
  datasetPackageUrl?: string;
  deliveryNotes?: string;
  receiptEmailStatus: string;
  createdAt: string;
};
const statuses = [
  "pending_review",
  "quote_sent",
  "contract_pending",
  "approved",
  "preparing_dataset",
  "dataset_delivered",
  "rejected",
  "closed",
];
export function DataRequestManager() {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const load = useCallback(async () => {
    const response = await fetch(
      `/api/admin/data-requests${status ? `?status=${status}` : ""}`,
      { cache: "no-store" },
    );
    const data = await response.json();
    if (response.ok) setItems(data);
    else setMessage(data.error);
  }, [status]);
  useEffect(() => {
    const task = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(task);
  }, [load]);
  async function update(item: Item, changes: Record<string, unknown>) {
    setMessage("Saving…");
    const response = await fetch("/api/admin/data-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item._id, ...changes }),
    });
    const data = await response.json();
    setMessage(response.ok ? `${item.trackingCode} updated.` : data.error);
    if (response.ok) void load();
  }
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span>Indigenous language data desk</span>
          <h1>Data licensing requests</h1>
          <p>
            Scope ethical access, issue direct quotations, manage contracts and
            prepare consent-cleared delivery packages.
          </p>
        </div>
        <span className="admin-count">
          {items.filter((item) => item.status === "pending_review").length}{" "}
          pending
        </span>
      </div>
      <div className="data-admin-toolbar">
        <label>
          Workflow status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All requests</option>
            {statuses.map((value) => (
              <option value={value} key={value}>
                {value.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <p className="admin-flash" role="status">
          {message}
        </p>
      </div>
      <div className="data-admin-list">
        {items.map((item) => (
          <DataRequestCard item={item} update={update} key={item._id} />
        ))}
      </div>
    </>
  );
}
function DataRequestCard({
  item,
  update,
}: {
  item: Item;
  update: (item: Item, changes: Record<string, unknown>) => Promise<void>;
}) {
  const [workflow, setWorkflow] = useState(item.status);
  const [amount, setAmount] = useState(item.quoteAmount?.toString() || "");
  const [currency, setCurrency] = useState(item.quoteCurrency || "USD");
  const [quoteNotes, setQuoteNotes] = useState(item.quoteNotes || "");
  const [contractUrl, setContractUrl] = useState(item.contractUrl || "");
  const [packageUrl, setPackageUrl] = useState(item.datasetPackageUrl || "");
  const [deliveryNotes, setDeliveryNotes] = useState(item.deliveryNotes || "");
  return (
    <article>
      <header>
        <div>
          <span className={`classified-status status-${item.status}`}>
            {item.status.replaceAll("_", " ")}
          </span>
          <strong>{item.trackingCode}</strong>
        </div>
        <small>
          {new Date(item.createdAt).toLocaleString()} · receipt{" "}
          {item.receiptEmailStatus}
        </small>
      </header>
      <div className="data-request-summary">
        <div>
          <h2>{item.organizationName}</h2>
          <p>
            {item.organizationType.replaceAll("_", " ")} · {item.contactPerson}{" "}
            ·{" "}
            <a href={`mailto:${item.professionalEmail}`}>
              {item.professionalEmail}
            </a>
          </p>
        </div>
        <dl>
          <div>
            <dt>Languages</dt>
            <dd>{item.languages.join(", ")}</dd>
          </div>
          <div>
            <dt>Formats</dt>
            <dd>
              {item.formats
                .map((value) => value.replaceAll("_", " "))
                .join(", ")}
            </dd>
          </div>
          <div>
            <dt>Domain / volume</dt>
            <dd>
              {item.domain.replaceAll("_", " ")} · {item.volume}
            </dd>
          </div>
          <div>
            <dt>Model purpose</dt>
            <dd>
              {item.intendedPurposes
                .map((value) => value.replaceAll("_", " "))
                .join(", ")}
            </dd>
          </div>
        </dl>
        {item.useCase && <blockquote>{item.useCase}</blockquote>}
      </div>
      <div className="data-admin-editor">
        <label>
          Status
          <select
            value={workflow}
            onChange={(event) => setWorkflow(event.target.value)}
          >
            {statuses.map((value) => (
              <option value={value} key={value}>
                {value.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Fee
          <input
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <label>
          Currency
          <input
            maxLength={3}
            value={currency}
            onChange={(event) => setCurrency(event.target.value.toUpperCase())}
          />
        </label>
        <label className="wide">
          Quote notes
          <textarea
            rows={3}
            value={quoteNotes}
            onChange={(event) => setQuoteNotes(event.target.value)}
          />
        </label>
        <label className="wide">
          Licensing contract URL
          <input
            type="url"
            value={contractUrl}
            onChange={(event) => setContractUrl(event.target.value)}
            placeholder="https://…"
          />
        </label>
        <label className="wide">
          Secured dataset ZIP URL
          <input
            type="url"
            value={packageUrl}
            onChange={(event) => setPackageUrl(event.target.value)}
            placeholder="https://…"
          />
        </label>
        <label className="wide">
          Delivery / ethics review notes
          <textarea
            rows={3}
            value={deliveryNotes}
            onChange={(event) => setDeliveryNotes(event.target.value)}
          />
        </label>
        <div className="data-admin-buttons">
          <a href={`/api/admin/data-requests/export?id=${item._id}`}>
            Export sanitized ZIP manifest
          </a>
          <button
            onClick={() =>
              void update(item, {
                status: workflow,
                quoteAmount: amount,
                quoteCurrency: currency,
                quoteNotes,
                contractUrl,
                datasetPackageUrl: packageUrl,
                deliveryNotes,
              })
            }
          >
            Save workflow
          </button>
        </div>
      </div>
    </article>
  );
}
