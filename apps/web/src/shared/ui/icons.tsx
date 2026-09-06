import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const baseProps = {
  "aria-hidden": true,
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  strokeWidth: 1.8,
  viewBox: "0 0 24 24",
} as const;

export function ArrowLeftIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="m14 7-5 5 5 5M9 12h10" /></svg>;
}

export function BagIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></svg>;
}

export function CheckIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="m5 12 4 4L19 6" /></svg>;
}

export function ChevronDownIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="m7 10 5 5 5-5" /></svg>;
}

export function ChevronLeftIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="m14 7-5 5 5 5" /></svg>;
}

export function ChevronRightIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="m10 7 5 5-5 5" /></svg>;
}

export function CloseIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="m6 6 12 12M18 6 6 18" /></svg>;
}

export function HeartIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></svg>;
}

export function MailIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><rect height="14" rx="2" width="18" x="3" y="5" /><path d="m4 7 8 6 8-6" /></svg>;
}

export function MenuIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
}

export function MinusIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="M5 12h14" /></svg>;
}

export function PhoneIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" /></svg>;
}

export function PlusIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="M12 5v14M5 12h14" /></svg>;
}

export function SearchIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
}

export function StarIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><path d="m12 2 3 6 6.6 1-4.8 4.7 1.1 6.6-5.9-3.1-5.9 3.1 1.1-6.6L2.4 9 9 8l3-6Z" /></svg>;
}

export function UserIcon(props: IconProps) {
  return <svg {...baseProps} {...props}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;
}
