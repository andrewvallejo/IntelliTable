/** Drawn, because phones can swap the ↗ character for an emoji. */
export default function OutArrow({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 10 10" fill="none" stroke="currentColor"
      strokeWidth="1.4" aria-hidden="true">
      <path d="M1.5 8.5 8 2M3 2h5v5" />
    </svg>
  );
}
