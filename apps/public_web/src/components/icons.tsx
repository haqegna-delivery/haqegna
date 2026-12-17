/** Line icons in one style (24×24, 1.75 stroke, round joins). All decorative: aria-hidden. */
type IconProps = { className?: string };

function Svg({ className = "h-6 w-6", children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export const SearchIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </Svg>
);
export const PhoneIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 4h3.5l1.5 4-2 1.3a10 10 0 0 0 4.7 4.7l1.3-2 4 1.5V17a2 2 0 0 1-2 2A14 14 0 0 1 3 6a2 2 0 0 1 2-2Z" />
  </Svg>
);
export const PinIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 21s7-6.1 7-11.5a7 7 0 1 0-14 0C5 14.9 12 21 12 21Z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Svg>
);
export const BoxIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5Z" />
    <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
  </Svg>
);
export const TagIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9Z" />
    <circle cx="8" cy="8" r="1.4" />
  </Svg>
);
export const RouteIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="6" cy="18" r="2.5" />
    <circle cx="18" cy="6" r="2.5" />
    <path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5" />
  </Svg>
);
export const ShieldCheckIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6Z" />
    <path d="m8.8 12 2.2 2.2 4.4-4.4" />
  </Svg>
);
export const KeyIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="8" cy="15" r="4" />
    <path d="m11 12 8.5-8.5M16.5 6.5l2.5 2.5M14 9l2 2" />
  </Svg>
);
export const ClockIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
);
export const AlertIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5v5.5M12 16.3v.2" />
  </Svg>
);
export const InfoIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5.5M12 7.7v.2" />
  </Svg>
);
export const CheckIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
);
export const XIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
  </Svg>
);
export const ReturnIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 14 4.5 9.5 9 5" />
    <path d="M4.5 9.5H15a4.5 4.5 0 0 1 0 9h-3" />
  </Svg>
);
export const ArrowRightIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
);
export const WalletIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3" />
    <path d="M4 7.5v10A2.5 2.5 0 0 0 6.5 20H20V8H6.5A2.5 2.5 0 0 1 4 5.5" />
    <circle cx="16" cy="14" r="1.2" />
  </Svg>
);
export const DocIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 3.5h8l4 4v13H6Z" />
    <path d="M14 3.5v4h4M9 12h6M9 15.5h6" />
  </Svg>
);
export const DeviceIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
    <path d="M11 18.5h2" />
  </Svg>
);

/* Vehicles, 48×32, same stroke style. */
function Vehicle({ className = "h-10 w-14", children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 48 32"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export const MotorcycleIcon = (p: IconProps) => (
  <Vehicle {...p}>
    <circle cx="10" cy="23" r="5.5" />
    <circle cx="38" cy="23" r="5.5" />
    <path d="M10 23h9l6-8h7l6 8" />
    <path d="M28 15l-3-5h-4M33 15l2-5h4" />
    <path d="M16 15h8" />
  </Vehicle>
);
export const CarIcon = (p: IconProps) => (
  <Vehicle {...p}>
    <path d="M4 22v-4.5l5-1.5 5-6h15l7 6 7 1.5V22h-3" />
    <path d="M9 22h21M14 16h21" />
    <circle cx="12.5" cy="23" r="3.5" />
    <circle cx="35" cy="23" r="3.5" />
  </Vehicle>
);
export const SuvIcon = (p: IconProps) => (
  <Vehicle {...p}>
    <path d="M4 22v-7l3-1 3-6h22l6 6h4l2 2v6h-3" />
    <path d="M9 22h21M10 14h28M21 8v6" />
    <circle cx="12.5" cy="23" r="3.5" />
    <circle cx="35" cy="23" r="3.5" />
  </Vehicle>
);
export const ThreeWheelerIcon = (p: IconProps) => (
  <Vehicle {...p}>
    <path d="M4 20V9h20v11" />
    <path d="M24 13h7l5 5v4h-3M24 22h5" />
    <path d="M4 22h4M17 22h-5" />
    <circle cx="10" cy="23" r="3.5" />
    <circle cx="33" cy="23" r="3.5" />
  </Vehicle>
);
export const PickupIcon = (p: IconProps) => (
  <Vehicle {...p}>
    <path d="M3 22v-7h20V9h10l6 6h5l1 2v5h-3" />
    <path d="M9 22h20M23 15h16" />
    <circle cx="12" cy="23" r="3.5" />
    <circle cx="35" cy="23" r="3.5" />
  </Vehicle>
);
