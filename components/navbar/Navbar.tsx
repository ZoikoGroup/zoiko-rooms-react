"use client";

import { Container } from "@/components/ui";
import { NavLogo } from "./NavLogo";
import NavLinks from "./NavLinks";
import NavActions from "./NavActions";
import TopBar from "./TopBar";
import { MobileMenu } from "./MobileMenu";

export default function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 w-full">
      <TopBar />
      <div className="border-b border-black/5 bg-white">
        <Container
          wide
          className="flex h-16 w-full items-center justify-between gap-3 lg:h-[72px] lg:px-6"
        >
          <NavLogo />
          <NavLinks />
          <div className="flex shrink-0 items-center gap-2">
            <NavActions />
            <MobileMenu />
          </div>
        </Container>
      </div>
    </header>
  );
}

export { Navbar };
