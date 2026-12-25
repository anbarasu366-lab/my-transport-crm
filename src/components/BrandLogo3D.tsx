interface BrandLogo3DProps {
  size?: number;
}

export function BrandLogo3D({ size = 38 }: BrandLogo3DProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        flexShrink: 0,
        filter: 'drop-shadow(0 4px 10px rgba(0, 102, 255, 0.25))',
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rl-logo-bg" x1="8" y1="4" x2="72" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="rl-logo-route" x1="20" y1="62" x2="64" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0066FF" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <rect width="80" height="80" rx="18" fill="url(#rl-logo-bg)" />
      <rect x="2" y="2" width="76" height="76" rx="16" stroke="rgba(56, 189, 248, 0.32)" strokeWidth="2" />
      <path
        d="M21 60V20H43.5C52 20 57.5 25 57.5 32.5C57.5 38.4 53.8 42.8 48 44.5L58.5 60H46.8L37.5 46H31.5V60H21ZM31.5 37.5H42.2C46 37.5 48 35.6 48 32.8C48 30 46 28.2 42.2 28.2H31.5V37.5Z"
        fill="#FFFFFF"
      />
      <path d="M18 62C28 53 41 44 61 23" stroke="#0F172A" strokeWidth="10" strokeLinecap="round" />
      <path d="M18 62C28 53 41 44 61 23" stroke="url(#rl-logo-route)" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M51 22H62V33" stroke="url(#rl-logo-route)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M26 55.5C32 50.5 38 45.5 45 39" stroke="#FFFFFF" strokeWidth="1.8" strokeDasharray="4 4" strokeLinecap="round" />
      <circle cx="62" cy="22" r="3.5" fill="#FFFFFF" />
    </svg>
  );
}
