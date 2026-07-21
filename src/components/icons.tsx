import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function IconBase({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const ChevronDown = (props: IconProps) => (
  <IconBase {...props}>
    <path d="m6 9 6 6 6-6" />
  </IconBase>
);
export const ArrowRight = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </IconBase>
);
export const PlayIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="m8 5 11 7-11 7Z" />
  </IconBase>
);
export const PauseIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M9 5v14M15 5v14" />
  </IconBase>
);
export const MenuIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </IconBase>
);
export const CloseIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="m6 6 12 12M18 6 6 18" />
  </IconBase>
);
export const LogOutIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M14 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-3" />
    <path d="M10 12h11M18 9l3 3-3 3" />
  </IconBase>
);
export const SunIcon = (props: IconProps) => (
  <IconBase {...props}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41" />
  </IconBase>
);
export const MoonIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M20 15.2A8.5 8.5 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2Z" />
  </IconBase>
);
export const HeadphonesIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
    <path d="M18 19h-1a2 2 0 0 1-2-2v-3h5v3a2 2 0 0 1-2 2ZM6 19H5a2 2 0 0 1-2-2v-3h5v3a2 2 0 0 1-2 2Z" />
  </IconBase>
);
export const WheelchairIcon = (props: IconProps) => (
  <IconBase {...props}>
    <circle cx="10" cy="4.5" r="2" />
    <path d="M9.5 7.5v6.2h5.7l2.6 5" />
    <path d="m10 10 4.8-.1" />
    <path d="M13.7 17.7A6 6 0 1 1 8 10" />
    <path d="M17.8 18.7h2.7" />
  </IconBase>
);
export const VolumeIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M11 5 6 9H3v6h3l5 4Z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" />
  </IconBase>
);
export const MapPinIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
    <circle cx="12" cy="10" r="2.5" />
  </IconBase>
);
export const PhoneIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.7 19.7 0 0 1-8.6-3.1 19.3 19.3 0 0 1-6-6A19.7 19.7 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
  </IconBase>
);
export const MailIcon = (props: IconProps) => (
  <IconBase {...props}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </IconBase>
);
export const MessageCircleIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M21 11.5a8.3 8.3 0 0 1-9 8.3 9.4 9.4 0 0 1-3.8-.9L3 21l1.8-5A8.4 8.4 0 1 1 21 11.5Z" />
    <path d="M8.7 8.4c.2 3 2 4.8 5 5.4" />
  </IconBase>
);
export const WhatsAppIcon = (props: IconProps) => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" {...props}>
    <path
      d="M16 4.25A11.55 11.55 0 0 0 5.96 21.5L4.5 27.75l6.38-1.67A11.55 11.55 0 1 0 16 4.25Z"
      stroke="currentColor"
      strokeWidth="2.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      fill="currentColor"
      d="M11.17 9.25c.25-.08.5-.04.67.35l1.12 2.64c.1.27.05.48-.12.7l-.8 1c-.15.19-.2.38-.08.62.64 1.27 1.74 2.38 3.04 3.07.24.13.45.1.64-.12l1.03-1.25c.2-.24.44-.28.72-.17l2.58 1.23c.31.15.44.35.39.67-.18 1.2-.8 2.3-1.79 2.77-.94.44-2.16.32-3.7-.35-1.8-.78-3.5-2.06-4.83-3.61-1.22-1.43-2.05-2.97-2.28-4.36-.22-1.28.12-2.3.96-2.94.48-.36 1.02-.5 1.45-.25Z"
    />
  </svg>
);
export const EyeIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" />
    <circle cx="12" cy="12" r="2.7" />
  </IconBase>
);
export const EyeOffIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="m3 3 18 18" />
    <path d="M10.6 6.15A9.5 9.5 0 0 1 12 6c6.1 0 9.5 6 9.5 6a15 15 0 0 1-2.1 2.8M6.4 6.4C3.85 8.2 2.5 12 2.5 12s3.4 6 9.5 6a9.4 9.4 0 0 0 3.45-.65" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </IconBase>
);
