/**
 * Jira-style mark: blue tile with white chevrons (inspired by Atlassian Jira product branding).
 * Colors align with Atlassian Pacific Bridge / Jira primary blues.
 */
export function JiraLogo({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      width={32}
      height={32}
      aria-hidden
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="jiraTile" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2684FF" />
          <stop offset="100%" stopColor="#0052CC" />
        </linearGradient>
      </defs>
      <path
        fill="url(#jiraTile)"
        d="M16 2 30 16 16 30 2 16 16 2Zm0 4.2L6.2 16 16 25.8 25.8 16 16 6.2Z"
      />
      <path
        fill="#fff"
        d="m11.2 16 2.9-4.5h5.8L22.8 16l-2.9 4.5h-5.8L11.2 16Zm2.2-1.2h5.2L19.6 16l-1.2 1.8h-5.2L12.4 16l1-1.2Z"
      />
    </svg>
  );
}

export function JiraWordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-semibold tracking-tight text-[#172B4D] ${className}`}>
      Jira
    </span>
  );
}
