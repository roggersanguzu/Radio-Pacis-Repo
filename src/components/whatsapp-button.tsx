import { WhatsAppIcon } from "./icons";

export function WhatsAppButton({ number }: { number: string }) {
  const normalized = number.replace(/\D/g, "");
  const message = encodeURIComponent(
    "Hello Radio Pacis studio, I am listening to the broadcast and would like to join the conversation.",
  );
  return (
    <a
      className="whatsapp-float whatsapp-glass"
      href={`https://wa.me/${normalized}?text=${message}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Open WhatsApp chat with the Radio Pacis broadcast studio"
    >
      <i className="whatsapp-status" aria-hidden="true" />
      <WhatsAppIcon />
      <span>
        Message the studio<small>Active during live shows</small>
      </span>
    </a>
  );
}
