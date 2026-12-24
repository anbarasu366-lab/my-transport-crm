interface BrandLogo3DProps {
  size?: number;
}

export function BrandLogo3D({ size = 38 }: BrandLogo3DProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        filter: 'drop-shadow(0 6px 12px rgba(2, 132, 199, 0.35))',
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mt3d-bg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="55%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient id="mt3d-top" x1="16" y1="14" x2="48" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#7dd3fc" />
        </linearGradient>
        <linearGradient id="mt3d-side" x1="14" y1="26" x2="36" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id="mt3d-front" x1="32" y1="24" x2="52" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
      </defs>

      {/* 3D Extruded Rounded Hex-Shield Base */}
      <rect x="4" y="6" width="56" height="54" rx="16" fill="#0f172a" opacity="0.45" />
      <rect x="4" y="3" width="56" height="54" rx="16" fill="url(#mt3d-bg)" />
      <rect x="5" y="4" width="54" height="52" rx="15" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />

      {/* 3D Isometric Cargo Cube / Truck Body */}
      <polygon points="32,14 48,22 32,30 16,22" fill="url(#mt3d-top)" />
      <polygon points="16,22 32,30 32,46 16,38" fill="url(#mt3d-side)" />
      <polygon points="32,30 48,22 48,38 32,46" fill="url(#mt3d-front)" />

      {/* 3D AI Route / Speed Accent */}
      <path d="M21 31L27 34M21 35L25 37" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
      <circle cx="48" cy="14" r="5" fill="#fbbf24" />
      <path d="M48 11V17M45 14H51" stroke="#0f172a" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
