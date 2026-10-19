import Image from "next/image";

export function RadioPacisSpinner({
  compact = false,
  label = "Loading Radio Pacis",
}: {
  compact?: boolean;
  label?: string;
}) {
  return (
    <div
      className={`radio-pacis-spinner${compact ? " is-compact" : ""}`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="radio-pacis-spinner-mark" aria-hidden="true">
        <span className="spinner-ambient" />
        <svg
          className="spinner-ring spinner-ring-primary"
          viewBox="0 0 120 120"
        >
          <defs>
            <linearGradient
              id="pacis-spinner-gradient"
              x1="10"
              y1="10"
              x2="110"
              y2="110"
            >
              <stop stopColor="#dc2626" />
              <stop offset=".48" stopColor="#f59e0b" />
              <stop offset="1" stopColor="#dc2626" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="52" />
        </svg>
        <svg
          className="spinner-ring spinner-ring-secondary"
          viewBox="0 0 120 120"
        >
          <circle cx="60" cy="60" r="44" />
        </svg>
        <span className="spinner-orbit">
          {Array.from({ length: 4 }, (_, index) => (
            <i key={index} />
          ))}
        </span>
        <span className="spinner-signal spinner-signal-left">
          <i />
          <i />
        </span>
        <span className="spinner-signal spinner-signal-right">
          <i />
          <i />
        </span>
        <span className="spinner-logo">
          <Image
            src="/brand/radio-pacis-favicon.png"
            alt=""
            width={76}
            height={76}
            priority
          />
        </span>
      </div>
      <span className="spinner-kicker">Radio Pacis</span>
      <strong>Peace of Christ for All</strong>
      <span className="spinner-loading-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="sr-only">{label}</span>
    </div>
  );
}
