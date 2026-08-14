import type { SVGProps } from "react";
import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  "01": <><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M3 14h4v6H5a2 2 0 0 1-2-2Zm14 0h4v4a2 2 0 0 1-2 2h-2Z"/><path className="icon-motion" d="M9 12h1l1-3 2 6 1-3h1"/></>,
  "02": <><path d="M12 20V9m-3 11h6M9 9l3-6 3 6Z"/><path className="icon-motion" d="M7 7a7 7 0 0 0 0 10m10-10a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16m16-16a11 11 0 0 1 0 16"/></>,
  "03": <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/><circle className="icon-motion" cx="15.5" cy="15.5" r="3"/><path d="M15.5 14v2l1.3.8"/></>,
  "04": <><path d="M3 7h7l2 2h9v11H3Z"/><path className="icon-motion" d="M14 12v5m0-4 4-1v4m-4 1c-2 0-2 2 0 2m4-3c-2 0-2 2 0 2"/></>,
  "05": <><path d="M9 4a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Z"/><path d="M6 10a6 6 0 0 0 12 0m-6 6v5m-4 0h8"/><circle className="icon-motion" cx="18" cy="17" r="4"/><path d="m17 15 3 2-3 2Z"/></>,
  "06": <><circle cx="12" cy="12" r="9"/><path className="icon-motion" d="m10 8 6 4-6 4Z"/><path d="M6 5 4 3m14 2 2-2"/></>,
  "07": <><circle cx="12" cy="9" r="4"/><path d="M5 21a7 7 0 0 1 14 0M5 10a7 7 0 0 1 14 0"/><path className="icon-motion" d="M4 10v5h3m13-5v5h-3"/></>,
  "08": <><rect x="7" y="2" width="10" height="20" rx="2"/><circle cx="12" cy="17" r="2"/><path className="icon-motion" d="M3 8a9 9 0 0 0 0 8m18-8a9 9 0 0 1 0 8"/></>,
  "09": <><rect x="7" y="2" width="10" height="20" rx="2"/><path className="icon-motion" d="M9 12h1l1-3 2 6 1-3h1"/><circle cx="12" cy="19" r=".5"/></>,
  "10": <><path className="icon-motion" d="M6 3h4l2 5-3 2a14 14 0 0 0 5 5l2-3 5 2v4c0 2-2 3-4 3A17 17 0 0 1 3 7c0-2 1-4 3-4Z"/><circle cx="19" cy="5" r="3"/></>,
  "11": <><path className="icon-motion" d="M7 17h10l-1-2V9a4 4 0 0 0-8 0v6ZM5 20h14"/><path d="M4 8 2 7m18 1 2-1M7 3 5 1m12 2 2-2"/></>,
  "12": <><path d="M5 3h11l3 3v15H5Z"/><path d="M16 3v4h4M8 11h7m-7 4h5"/><path className="icon-motion" d="m14 18 3-6 2 2-5 4Z"/></>,
  "13": <><path className="icon-motion" d="m4 10 12-5v14L4 14Zm0 0v4m3 1 2 6h3l-2-7"/><path d="m19 7 2-2m-2 7h3m-3 5 2 2"/></>,
  "14": <><rect x="3" y="4" width="18" height="16" rx="2"/><path className="icon-motion" d="M7 16v-3m4 3V9m4 7v-5m4 5V7"/><path d="M6 7h5"/></>,
  "15": <><path className="icon-motion" d="m3 12 5-5 4 3 4-3 5 5-7 7-2-2-2 2Z"/><circle cx="12" cy="12" r="10"/></>,
  "16": <><path d="M3 7h7l2 2h9v11H3Z"/><path className="icon-motion" d="M7 5h10m-8-2h6M9 13h2v3H9Zm5 0 4 2-4 2Z"/></>,
  "17": <><rect x="6" y="2" width="12" height="20" rx="2"/><path className="icon-motion" d="M12 6v8m-3-3 3 3 3-3M9 18h6"/></>,
  "18": <><path className="icon-motion" d="M4 5h16v12H9l-5 4Z"/><path d="M8 9h8m-8 4h5"/></>,
  "19": <><path d="M4 20V9h4v11m4 0V4h4v16m4 0V12h3"/><path className="icon-motion" d="m4 7 6-4 5 3 6-4"/></>,
  "20": <><path d="M12 2 4 5v6c0 5 3 9 8 11 5-2 8-6 8-11V5Z"/><circle className="icon-motion" cx="12" cy="11" r="3"/><path d="M12 8V6m0 10v-2m3-3h2m-10 0H5"/></>,
};

export function PlatformIcon({ number, ...props }: SVGProps<SVGSVGElement> & { number: string }) {
  return <span className={`platform-icon platform-icon-${number}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[number]}</svg><small>{number}</small></span>;
}
