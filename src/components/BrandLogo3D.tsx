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
      style={{ flexShrink: 0 }}
      aria-hidden="true"
    >
      <rect width="80" height="80" rx="18" fill="#5B21B6" />
      <rect x="2" y="2" width="76" height="76" rx="16" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
      <path
        d="M22 60V20H43C51.5 20 57 25.2 57 33C57 39.2 53 43.8 46.8 45.2L58 60H46.5L36.5 46H32V60H22ZM32 37.5H42C45.8 37.5 48 35.8 48 33C48 30.2 45.8 28.5 42 28.5H32V37.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M44 58L58 44M58 44H48M58 44V54"
        stroke="#38BDF8"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
