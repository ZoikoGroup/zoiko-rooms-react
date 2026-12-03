import Link from "next/link";
import { Logo } from "@/components/ui";

export function NavLogo() {
  return (
    <Link href="/" aria-label="Zoiko Rooms home" className="flex min-w-0 shrink-0 items-center">
      <Logo className="h-7 w-auto sm:h-9" />
    </Link>
  );
}
