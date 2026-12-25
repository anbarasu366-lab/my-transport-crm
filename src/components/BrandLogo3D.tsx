interface BrandLogo3DProps {
  size?: number;
}

export function BrandLogo3D({ size = 38 }: BrandLogo3DProps) {
  return (
    <img
      src="/routeledger-logo.png"
      alt="RouteLedger"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        objectFit: 'contain',
        flexShrink: 0,
        filter: 'drop-shadow(0 3px 8px rgba(0, 102, 255, 0.22))',
      }}
    />
  );
}
