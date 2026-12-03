import type { ReactNode, SVGProps } from "react";

function Base({ children, ...p }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...p}
    >
      {children}
    </svg>
  );
}
type P = SVGProps<SVGSVGElement>;

export const IconUpload = (p: P) => (
  <Base {...p}><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></Base>
);
export const IconDownload = (p: P) => (
  <Base {...p}><path d="M12 4v12M7 11l5 5 5-5M4 20h16" /></Base>
);
export const IconSearch = (p: P) => (
  <Base {...p}><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></Base>
);
export const IconImage = (p: P) => (
  <Base {...p}><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-8 9" /></Base>
);
export const IconVideo = (p: P) => (
  <Base {...p}><rect x="3" y="5" width="13" height="14" rx="3" /><path d="M16 10l5-3v10l-5-3" /></Base>
);
export const IconDoc = (p: P) => (
  <Base {...p}><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></Base>
);
export const IconFile = (p: P) => (
  <Base {...p}><path d="M21 8l-9-5-9 5v8l9 5 9-5z" /><path d="M3 8l9 5 9-5M12 13v8" /></Base>
);
export const IconLock = (p: P) => (
  <Base {...p}><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 018 0v3M12 15v2" /></Base>
);
export const IconUnlock = (p: P) => (
  <Base {...p}><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 017.5-2M12 15v2" /></Base>
);
export const IconUsers = (p: P) => (
  <Base {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M18 14.5a6.5 6.5 0 013.5 5.5" /></Base>
);
export const IconTrash = (p: P) => (
  <Base {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Base>
);
export const IconX = (p: P) => (
  <Base {...p}><path d="M6 6l12 12M18 6L6 18" /></Base>
);
export const IconSun = (p: P) => (
  <Base {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Base>
);
export const IconMoon = (p: P) => (
  <Base {...p}><path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z" /></Base>
);
export const IconLogout = (p: P) => (
  <Base {...p}><path d="M9 4H6a2 2 0 00-2 2v12a2 2 0 002 2h3M16 8l4 4-4 4M20 12H9" /></Base>
);
export const IconShield = (p: P) => (
  <Base {...p}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></Base>
);
export const IconGrid = (p: P) => (
  <Base {...p}><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></Base>
);
export const IconPlay = (p: P) => (
  <Base {...p}><path d="M8 5l11 7-11 7z" fill="currentColor" /></Base>
);
