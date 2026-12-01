export function MegaphoneIllustration({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="40" cy="40" r="36" fill="#E0F2FE" />
      <path
        d="M52 21L27 33V46L52 58V21Z"
        fill="#7DD3FC"
        stroke="#0F172A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M19 33H27V46H19C16.7909 46 15 44.2091 15 42V37C15 34.7909 16.7909 33 19 33Z"
        fill="#0891B2"
        stroke="#0F172A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M27 46L31 58H24L20 46"
        fill="#BAE6FD"
        stroke="#0F172A"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse
        cx="52"
        cy="39.5"
        rx="4"
        ry="18.5"
        fill="#0284C7"
        stroke="#0F172A"
        strokeWidth="2.5"
      />
      <path d="M61 29L66 25" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M63 39.5H69" stroke="#14B8A6" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M61 50L66 54" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
