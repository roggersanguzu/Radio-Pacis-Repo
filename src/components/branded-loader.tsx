export function BrandedLoader({ compact = false }: { compact?: boolean }) {
  return <div className={`branded-loader${compact ? " compact" : ""}`} role="status" aria-live="polite">
    <div className="loader-flight-stage" aria-hidden="true">
      <div className="loader-halo"><i /><i /><i /></div>
      <div className="loader-flight-path">
        <div className="flying-dove">
          <svg className="dove-svg" viewBox="0 0 104 72" fill="none">
            <g className="dove-tail">
              <path d="M33 43 8 52l20 3 14-10Z" />
              <path d="m34 46-18 17 24-9 8-10Z" />
            </g>
            <g className="dove-wing-svg dove-wing-back">
              <path d="M55 39C41 34 27 21 24 8c13 3 30 11 39 27Z" />
              <path d="m29 14 20 21M38 18l16 19" />
            </g>
            <path className="dove-body-svg" d="M29 42c9-12 26-15 42-8 5 2 10 3 15 1-2 8-9 13-18 13-11 8-30 8-42 1Z" />
            <g className="dove-wing-svg dove-wing-front">
              <path d="M50 39C39 27 37 12 44 2c9 13 19 19 24 34-5 7-11 8-18 3Z" />
              <path d="M46 8c3 12 8 21 16 29M52 13c3 8 7 15 12 21" />
            </g>
            <circle className="dove-head" cx="79" cy="31" r="11" />
            <path className="dove-neck" d="M68 36c5 1 10 4 13 9" />
            <path className="dove-beak" d="m89 29 12 4-12 4Z" />
            <circle className="dove-eye" cx="82" cy="28" r="1.8" />
            <g className="dove-olive">
              <path d="M88 39 70 51" />
              <path d="M80 44c-1-5 2-7 6-7 0 4-2 6-6 7ZM76 47c0 5-3 7-7 7 0-4 2-6 7-7Z" />
            </g>
          </svg>
        </div>
      </div>
      <div className="loader-feathers">{Array.from({ length: 10 }, (_, index) => <b key={index} />)}</div>
      <div className="loader-broadcast-core">
        <svg viewBox="0 0 100 100">
          <path className="broadcast-arc outer" d="M32 22C12 39 12 61 32 78" />
          <path className="broadcast-arc inner" d="M39 33c-11 10-11 24 0 34" />
          <path className="broadcast-arc inner" d="M61 33c11 10 11 24 0 34" />
          <path className="broadcast-arc outer" d="M68 22c20 17 20 39 0 56" />
          <circle className="broadcast-source" cx="50" cy="50" r="6" />
          <path className="broadcast-mast" d="M50 57v25M41 83h18" />
        </svg>
      </div>
    </div>
    <span>Radio Pacis</span>
    <h1>Carrying peace to you…</h1>
    <p>Peace of Christ for All</p>
    <div className="loader-wave" aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <b key={index} />)}</div>
  </div>;
}
