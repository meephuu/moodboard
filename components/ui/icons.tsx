import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 18, children, ...rest }: P) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...rest}
    >
      {children}
    </svg>
  );
}

export const PlusIcon = (p: P) => (
  <Icon {...p}>
    <path d="M10 4v12M4 10h12" />
  </Icon>
);
export const ImageIcon = (p: P) => (
  <Icon {...p}>
    <rect x="3" y="4" width="14" height="12" rx="1.5" />
    <circle cx="7.5" cy="8.5" r="1.3" />
    <path d="m3.5 14.5 4-4 3 3 2-2 4 3.5" />
  </Icon>
);
export const TextIcon = (p: P) => (
  <Icon {...p}>
    <path d="M5 5.5V4h10v1.5M10 4v12M7.5 16h5" />
  </Icon>
);
export const SwatchIcon = (p: P) => (
  <Icon {...p}>
    <rect x="4" y="4" width="12" height="12" rx="1" fill="currentColor" fillOpacity="0.18" />
  </Icon>
);
export const PaletteIcon = (p: P) => (
  <Icon {...p}>
    <rect x="2.5" y="7" width="4" height="6" fill="currentColor" fillOpacity="0.55" stroke="none" />
    <rect x="8" y="7" width="4" height="6" fill="currentColor" fillOpacity="0.3" stroke="none" />
    <rect x="13.5" y="7" width="4" height="6" fill="currentColor" fillOpacity="0.12" stroke="none" />
  </Icon>
);
export const BucketIcon = (p: P) => (
  <Icon {...p}>
    <path d="M4 10.5 9.5 5l5.5 5.5-5.5 5.5z" />
    <path d="M16.5 13.5c.8 1 1.2 1.7 1.2 2.2a1.2 1.2 0 0 1-2.4 0c0-.5.4-1.2 1.2-2.2z" fill="currentColor" stroke="none" />
    <path d="M4 10.5h11" />
  </Icon>
);
export const TrashIcon = (p: P) => (
  <Icon {...p}>
    <path d="M4.5 6h11M8 6V4.5h4V6M6 6l.7 9.5h6.6L14 6" />
  </Icon>
);
export const DuplicateIcon = (p: P) => (
  <Icon {...p}>
    <rect x="7" y="7" width="9" height="9" rx="1.2" />
    <path d="M13 4.5H5.2a.7.7 0 0 0-.7.7V13" />
  </Icon>
);
export const LockIcon = (p: P) => (
  <Icon {...p}>
    <rect x="5" y="9" width="10" height="7.5" rx="1.2" />
    <path d="M7 9V6.8a3 3 0 0 1 6 0V9" />
  </Icon>
);
export const UnlockIcon = (p: P) => (
  <Icon {...p}>
    <rect x="5" y="9" width="10" height="7.5" rx="1.2" />
    <path d="M7 9V6.8a3 3 0 0 1 5.8-1" />
  </Icon>
);
export const LayersIcon = (p: P) => (
  <Icon {...p}>
    <path d="m10 3.5 7 3.5-7 3.5L3 7z" />
    <path d="m3 10.5 7 3.5 7-3.5M3 13.8l7 3.5 7-3.5" />
  </Icon>
);
export const OpacityIcon = (p: P) => (
  <Icon {...p}>
    <circle cx="10" cy="10" r="6.5" />
    <path d="M10 3.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" stroke="none" />
  </Icon>
);
export const ItalicIcon = (p: P) => (
  <Icon {...p}>
    <path d="M8.5 4.5h6M5.5 15.5h6M11.5 4.5l-3 11" />
  </Icon>
);
export const AlignIcon = ({ align, ...p }: P & { align: "left" | "center" | "right" }) => (
  <Icon {...p}>
    {align === "left" && <path d="M4 5.5h12M4 9h8M4 12.5h12M4 16h7" />}
    {align === "center" && <path d="M4 5.5h12M6 9h8M4 12.5h12M6.5 16h7" />}
    {align === "right" && <path d="M4 5.5h12M8 9h8M4 12.5h12M9 16h7" />}
  </Icon>
);
export const CapsIcon = (p: P) => (
  <Icon {...p}>
    <path d="M2.5 15 6 5.5 9.5 15M3.7 12h4.6M11 15l3-9.5 3.5 9.5M12 12h4.6" />
  </Icon>
);
export const SpacingIcon = (p: P) => (
  <Icon {...p}>
    <path d="M3 4v12M17 4v12M6.5 10h7M8 8l-1.5 2L8 12M12 8l1.5 2-1.5 2" />
  </Icon>
);
export const CornerIcon = (p: P) => (
  <Icon {...p}>
    <path d="M4 16V9a5 5 0 0 1 5-5h7" />
  </Icon>
);
export const GrayscaleIcon = (p: P) => (
  <Icon {...p}>
    <circle cx="10" cy="10" r="6.5" />
    <path d="M10 3.5v13" />
    <path d="M10 3.5a6.5 6.5 0 0 0 0 13z" fill="currentColor" fillOpacity="0.35" stroke="none" />
  </Icon>
);
export const BlurIcon = (p: P) => (
  <Icon {...p}>
    <circle cx="10" cy="10" r="2" fill="currentColor" stroke="none" />
    <circle cx="10" cy="10" r="4.5" strokeOpacity="0.55" />
    <circle cx="10" cy="10" r="7" strokeOpacity="0.25" />
  </Icon>
);
export const DropletIcon = (p: P) => (
  <Icon {...p}>
    <path d="M10 3.5c2.8 3.3 4.5 5.8 4.5 7.8a4.5 4.5 0 0 1-9 0c0-2 1.7-4.5 4.5-7.8z" />
  </Icon>
);
export const LabelIcon = (p: P) => (
  <Icon {...p}>
    <path d="M4 5h12M4 9h8" />
    <path d="M4 13.5h5M4 16.5h3" strokeOpacity="0.5" />
  </Icon>
);
export const LayoutIcon = (p: P) => (
  <Icon {...p}>
    <rect x="3.5" y="4" width="5" height="12" rx="1" />
    <rect x="11.5" y="4" width="5" height="5" rx="1" />
    <rect x="11.5" y="11" width="5" height="5" rx="1" />
  </Icon>
);
export const StyleIcon = (p: P) => (
  <Icon {...p}>
    <circle cx="6" cy="10" r="2.6" />
    <rect x="11" y="7.4" width="5.5" height="5.2" rx="0.6" />
  </Icon>
);
export const MenuIcon = (p: P) => (
  <Icon {...p}>
    <path d="M6 8h8M6 12h8" />
  </Icon>
);
export const UploadIcon = (p: P) => (
  <Icon {...p}>
    <path d="M10 13V4M6.5 7.5 10 4l3.5 3.5M4 13.5V16h12v-2.5" />
  </Icon>
);
export const LinkIcon = (p: P) => (
  <Icon {...p}>
    <path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.9.9" />
    <path d="M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.9-.9" />
  </Icon>
);
export const GripIcon = (p: P) => (
  <Icon {...p} strokeWidth={0}>
    {[6, 10, 14].flatMap((y) => [7.5, 12.5].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" fill="currentColor" />))}
  </Icon>
);
export const CropIcon = (p: P) => (
  <Icon {...p}>
    <path d="M6 2.5V14h11.5M2.5 6H14v11.5" />
  </Icon>
);
export const PenIcon = (p: P) => (
  <Icon {...p}>
    <path d="M13.5 3.5 16.5 6.5 7 16H4v-3z" />
    <path d="m11.5 5.5 3 3" />
  </Icon>
);
export const MarkerIcon = (p: P) => (
  <Icon {...p}>
    <path d="m12 3.5 4.5 4.5-7 7-4.5-4.5z" />
    <path d="M5 10.5 3.5 16.5 9.5 15" />
    <path d="M3 18h7" strokeOpacity="0.5" />
  </Icon>
);
export const EraserIcon = (p: P) => (
  <Icon {...p}>
    <path d="M8 16.5h8.5M3.8 12.2 11.5 4.5a1.4 1.4 0 0 1 2 0l2.5 2.5a1.4 1.4 0 0 1 0 2L9 16H6.5l-2.7-2.7a.8.8 0 0 1 0-1.1z" />
    <path d="m7.5 8.5 4.5 4.5" />
  </Icon>
);
export const CloseIcon = (p: P) => (
  <Icon {...p}>
    <path d="m5.5 5.5 9 9M14.5 5.5l-9 9" />
  </Icon>
);
export const EyedropperIcon = (p: P) => (
  <Icon {...p}>
    <path d="M12.2 4.3a2.1 2.1 0 0 1 3 3l-1.4 1.4.7.7-1.1 1.1-3.6-3.6 1.1-1.1.7.7 1.4-1.4Z" />
    <path d="M10.3 7.6 4.6 13.3a1.4 1.4 0 0 0-.4 1l-.2 1.7 1.7-.2a1.4 1.4 0 0 0 1-.4l5.7-5.7" />
  </Icon>
);
