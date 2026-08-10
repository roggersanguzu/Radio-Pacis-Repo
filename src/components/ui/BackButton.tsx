"use client";
import { useRouter } from "next/navigation";
export function BackButton({ label = "Back" }: { label?: string }) { const router = useRouter(); return <button className="inline-back-button" type="button" onClick={() => router.back()} aria-label={label}>← <span>{label}</span></button>; }
