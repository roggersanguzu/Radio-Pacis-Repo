import { MessageCircleIcon } from "./icons";

export function WhatsAppButton({ number }: { number: string }) {
  const normalized = number.replace(/\D/g, "");
  const message = encodeURIComponent("Hello Radio Pacis, I would like to get in touch.");
  return <a className="whatsapp-float" href={`https://wa.me/${normalized}?text=${message}`} target="_blank" rel="noreferrer" aria-label="Chat with Radio Pacis on WhatsApp"><MessageCircleIcon /><span>Chat with us</span></a>;
}
