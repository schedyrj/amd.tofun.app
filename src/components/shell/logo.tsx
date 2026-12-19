import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * ToFun's own mark, served by tofun.app — one file for the site and the
 * panel, so a new logo there is a new logo here without a release.
 */
export const LOGO_BLUE = "https://tofun.app/assets/img/logo-mark-blue.png";
export const LOGO_WHITE = "https://tofun.app/assets/img/logo-mark-white.png";

export function LogoMark({ className, white }: { className?: string; white?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={white ? LOGO_WHITE : LOGO_BLUE} alt="ToFun" width={40} height={40} className={cn("size-10 object-contain", className)} />
  );
}

export function Logo() {
  return (
    <Link href="/" className="focus-ring flex items-center gap-2 rounded-xl" title="ToFun admin">
      <LogoMark />
    </Link>
  );
}
