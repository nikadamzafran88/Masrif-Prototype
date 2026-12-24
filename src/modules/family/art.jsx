/* Two small drawings in the Family violet. They only decorate, so screen readers skip them. */
const ink = {stroke: 'var(--fm-ink)', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round'}
const card = {...ink, fill: 'var(--fm-card)'}
const accent = {...ink, fill: 'var(--fm-accent)'}
const soft = {...ink, fill: 'var(--fm-soft)'}
const line = {...ink, fill: 'none'}

const Art = ({children}) => (
  <svg className="fm-art" viewBox="0 0 240 120" aria-hidden="true" focusable="false">
    {children}
  </svg>
)

/* A parent and a child with one wallet between them. */
export const FamilyWalletArt = () => (
  <Art>
    <circle cx="46" cy="34" r="17" {...card} />
    <path d="M18 108V90a28 28 0 0 1 56 0v18Z" {...card} />
    <circle cx="196" cy="56" r="13" {...accent} />
    <path d="M175 108V99a21 21 0 0 1 42 0v9Z" {...accent} />
    <rect x="96" y="58" width="52" height="38" rx="8" {...soft} />
    <path d="M148 69h-14a8 8 0 0 0 0 16h14" {...card} />
    <path d="M122 42l-8-8a5.5 5.5 0 0 1 8-7 5.5 5.5 0 0 1 8 7Z" {...accent} />
    <path d="M10 109h220" {...line} />
  </Art>
)

/* One phone scanning the code on another. */
export const ScanArt = () => (
  <Art>
    <rect x="34" y="14" width="54" height="94" rx="10" {...card} />
    <path d="M47 42h12v12H47zM65 42h10v10H65zM47 62h10v10H47zM66 62h4m5 8h0m-9 3h0" {...line} />
    <path d="M104 50q9 11 0 22M118 42q16 19 0 38" {...line} stroke="var(--fm-accent)" />
    <rect x="150" y="14" width="54" height="94" rx="10" {...accent} />
    <path d="M163 46v-6h8M183 40h8v6M191 72v6h-8M171 78h-8v-6M164 59h26" {...line} stroke="var(--fm-card)" />
    <path d="M10 109h220" {...line} />
  </Art>
)
