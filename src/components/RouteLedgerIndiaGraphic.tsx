export function RouteLedgerIndiaGraphic() {
  return (
    <svg
      viewBox="0 0 640 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        width: '100%',
        maxWidth: 640,
        height: 'auto',
        display: 'block',
        margin: '0 auto 18px',
        borderRadius: 16,
        border: '1px solid #E2E8F0',
        background: '#0F172A',
      }}
      role="img"
      aria-label="RouteLedger Indian Market Illustration: Ledger Book with Bike, Cab, Truck, GPS Pin and Rupee Profit"
    >
      {/* Subtle Grid */}
      <path d="M0 55H640M0 110H640M0 165H640M160 0V220M320 0V220M480 0V220" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />

      {/* Open Ledger Book Base */}
      <rect x="70" y="72" width="500" height="122" rx="14" fill="#1E293B" stroke="#334155" strokeWidth="2" />
      <rect x="82" y="80" width="234" height="106" rx="8" fill="#FFFFFF" />
      <rect x="324" y="80" width="234" height="106" rx="8" fill="#FFFFFF" />
      <rect x="315" y="76" width="10" height="114" rx="4" fill="#0F172A" />

      {/* Left Page: Ledger Lines & Truck Highway Lane (Electric Blue #0066FF) */}
      <rect x="100" y="96" width="84" height="8" rx="4" fill="#E2E8F0" />
      <rect x="100" y="112" width="60" height="6" rx="3" fill="#CBD5E1" />
      <path d="M110 176C140 140 225 142 290 108" stroke="#0066FF" strokeWidth="18" strokeLinecap="round" />
      <path d="M110 176C140 140 225 142 290 108" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="8 8" strokeLinecap="round" />

      {/* Right Page: Rider/Cab Lane & Profit Chart */}
      <path d="M350 108C410 142 480 138 530 176" stroke="#F97316" strokeWidth="16" strokeLinecap="round" />
      <path d="M350 108C410 142 480 138 530 176" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="8 8" strokeLinecap="round" />
      <path d="M440 120L468 106L492 114L526 90" stroke="#0066FF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M518 90H526V98" stroke="#0066FF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

      {/* Truck Icon on Blue Lane */}
      <g transform="translate(152, 128)">
        <rect x="0" y="4" width="38" height="22" rx="4" fill="#0F172A" />
        <path d="M38 10H50L55 17V26H38V10Z" fill="#0066FF" />
        <circle cx="12" cy="27" r="5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
        <circle cx="45" cy="27" r="5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
      </g>

      {/* Bike / Rider Badge on Orange Lane */}
      <g transform="translate(410, 124)">
        <circle cx="10" cy="22" r="6" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
        <circle cx="34" cy="22" r="6" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M10 22L20 11H30L34 22M18 11L23 4" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="24" cy="4" r="3.5" fill="#F97316" />
      </g>

      {/* Center GPS Pin */}
      <path
        d="M320 20C302.3 20 288 34.3 288 52C288 73.5 320 104 320 104C320 104 352 73.5 352 52C352 34.3 337.7 20 320 20Z"
        fill="#0066FF"
        stroke="#FFFFFF"
        strokeWidth="3"
      />
      <circle cx="320" cy="51" r="11" fill="#FFFFFF" />

      {/* Indian Rupee (₹) Coins — India Market Fit */}
      <g transform="translate(108, 28)">
        <circle cx="22" cy="22" r="18" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="2.5" />
        <text x="22" y="29" textAnchor="middle" fill="#0F172A" fontSize="20" fontWeight="900" fontFamily="sans-serif">
          ₹
        </text>
      </g>
      <g transform="translate(492, 26)">
        <circle cx="24" cy="24" r="20" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="2.5" />
        <text x="24" y="32" textAnchor="middle" fill="#0F172A" fontSize="22" fontWeight="900" fontFamily="sans-serif">
          ₹
        </text>
      </g>
      <text x="320" y="210" textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="700" letterSpacing="1.2">
        BUILT FOR INDIA • ₹ INR • 14 LANGUAGES • RIDER, TAXI &amp; TRUCK LEDGER
      </text>
    </svg>
  );
}
