import type { ReactNode } from 'react';

export interface IconProps {
  size?: number;
  className?: string;
}

function SvgIcon({
  size = 18,
  className,
  children,
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={{ flexShrink: 0 }}
    >
      {children}
    </svg>
  );
}

export function BluetoothIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="m7 7 10 10-5 5V2l5 5L7 17" />
    </SvgIcon>
  );
}

export function SlidersIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <line x1="4" x2="4" y1="21" y2="14" />
      <line x1="4" x2="4" y1="10" y2="3" />
      <line x1="12" x2="12" y1="21" y2="12" />
      <line x1="12" x2="12" y1="8" y2="3" />
      <line x1="20" x2="20" y1="21" y2="16" />
      <line x1="20" x2="20" y1="12" y2="3" />
      <line x1="2" x2="6" y1="14" y2="14" />
      <line x1="10" x2="14" y1="8" y2="8" />
      <line x1="18" x2="22" y1="16" y2="16" />
    </SvgIcon>
  );
}

export function GaugeIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="m12 14 4-4" />
      <path d="M3.34 19a10 10 0 1 1 17.32 0" />
    </SvgIcon>
  );
}

export function BarChartIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <line x1="18" x2="18" y1="20" y2="10" />
      <line x1="12" x2="12" y1="20" y2="4" />
      <line x1="6" x2="6" y1="20" y2="14" />
    </SvgIcon>
  );
}

export function ZapIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </SvgIcon>
  );
}

export function AlertTriangleIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <line x1="12" x2="12" y1="9" y2="13" />
      <line x1="12" x2="12.01" y1="17" y2="17" />
    </SvgIcon>
  );
}

export function CheckCircleIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 12 2 2 4-4" />
    </SvgIcon>
  );
}

export function ActivityIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </SvgIcon>
  );
}

export function TrophyIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </SvgIcon>
  );
}

export function FlameIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    </SvgIcon>
  );
}

export function FileTextIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" x2="8" y1="13" y2="13" />
      <line x1="16" x2="8" y1="17" y2="17" />
    </SvgIcon>
  );
}

export function PlayIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <polygon points="6 3 20 12 6 21 6 3" />
    </SvgIcon>
  );
}

export function PauseIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </SvgIcon>
  );
}

export function SquareIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <rect x="5" y="5" width="14" height="14" rx="2" />
    </SvgIcon>
  );
}

export function RefreshCwIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </SvgIcon>
  );
}

export function BatteryIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <rect width="16" height="10" x="2" y="7" rx="2" ry="2" />
      <line x1="22" x2="22" y1="11" y2="13" />
    </SvgIcon>
  );
}

export function LayersIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </SvgIcon>
  );
}

export function CopyIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </SvgIcon>
  );
}

export function ExternalLinkIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" x2="21" y1="14" y2="3" />
    </SvgIcon>
  );
}

export function ArrowRightIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <line x1="5" x2="19" y1="12" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </SvgIcon>
  );
}

export function CableIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M4 9a2 2 0 0 1-2-2V5h6v2a2 2 0 0 1-2 2Z" />
      <path d="M5 9v6a4 4 0 0 0 8 0V9a4 4 0 0 1 8 0v6" />
      <path d="M17 15h4v2a2 2 0 0 1-2 2h0a2 2 0 0 1-2-2v-2Z" />
    </SvgIcon>
  );
}

export function DumbbellIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="m6.5 6.5 11 11" />
      <path d="m21 21-1-1" />
      <path d="m3 3 1 1" />
      <path d="m18 22 4-4" />
      <path d="m2 6 4-4" />
      <path d="m3 10 7-7" />
      <path d="m14 21 7-7" />
    </SvgIcon>
  );
}

export function XIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <line x1="18" x2="6" y1="6" y2="18" />
      <line x1="6" x2="18" y1="6" y2="18" />
    </SvgIcon>
  );
}

export function ShieldCheckIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
      <path d="m9 12 2 2 4-4" />
    </SvgIcon>
  );
}

export function ChevronDownIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <polyline points="6 9 12 15 18 9" />
    </SvgIcon>
  );
}

export function CloudIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
    </SvgIcon>
  );
}

export function DownloadIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </SvgIcon>
  );
}

export function UploadIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" x2="12" y1="3" y2="15" />
    </SvgIcon>
  );
}

export function HelpCircleIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <line x1="12" x2="12.01" y1="17" y2="17" />
    </SvgIcon>
  );
}

export function ClockIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </SvgIcon>
  );
}

export function TrashIcon({ size, className }: IconProps) {
  return (
    <SvgIcon size={size} className={className}>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" x2="10" y1="11" y2="17" />
      <line x1="14" x2="14" y1="11" y2="17" />
    </SvgIcon>
  );
}
