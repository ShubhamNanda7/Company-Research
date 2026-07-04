export default function SealMark({
  size = 28,
  spinning = false,
  className = "",
}: {
  size?: number;
  spinning?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 40 40"
        width={size}
        height={size}
        className={spinning ? "seal-spin" : ""}
      >
        <circle
          cx="20"
          cy="20"
          r="17.5"
          fill="none"
          stroke="#E8A93B"
          strokeWidth="1.4"
          strokeDasharray="1.5 4.5"
          opacity="0.75"
        />
        <circle
          cx="20"
          cy="20"
          r="13"
          fill="none"
          stroke="#E8A93B"
          strokeWidth="1.1"
          opacity="0.9"
        />
      </svg>
      <svg
        viewBox="0 0 24 24"
        width={size * 0.46}
        height={size * 0.46}
        className="absolute"
        fill="none"
        stroke="#E8A93B"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="10.2" cy="10.2" r="6.4" />
        <line x1="15.2" y1="15.2" x2="20" y2="20" />
      </svg>
    </div>
  );
}
