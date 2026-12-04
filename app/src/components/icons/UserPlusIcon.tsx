/** Person with a plus sign (add friend) */
export default function UserPlusIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="6" cy="5" r="2.75" stroke="currentColor" strokeWidth="1.5" />
      <path d="M1.5 13.5c.6-2.4 2.3-3.75 4.5-3.75s3.9 1.35 4.5 3.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M13 4.5v4M11 6.5h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
