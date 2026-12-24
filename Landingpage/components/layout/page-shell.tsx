"use client";

import { type ReactNode, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import Navbar from "@/components/home/navbar";
import HomeFooter from "@/components/home/home-footer";
import ThemeToggle from "@/components/home/theme-toggle";

interface PageShellProps {
  children?: ReactNode;
  /** Set when the page opens with a dark hero that runs behind the navbar */
  heroBehindNav?: boolean;
}

export default function PageShell({ children, heroBehindNav = false }: PageShellProps) {
  const [hideNav, setHideNav] = useState(false);

  useEffect(() => {
    // On phones the keyboard leaves little room, so the navbar steps aside while the fleet form is in use
    const update = () => {
      const form = document.getElementById("create-fleet-account");
      setHideNav(window.innerWidth < 768 && !!form?.contains(document.activeElement));
    };
    const updateAfterBlur = () => setTimeout(update, 50);

    document.addEventListener("focusin", update);
    document.addEventListener("focusout", updateAfterBlur);
    window.addEventListener("resize", update);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", updateAfterBlur);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-[var(--neutral-light)] text-[var(--neutral-dark)] selection:bg-[var(--brand-primary)] selection:text-white">
        <Navbar overlay={heroBehindNav} hide={hideNav} />
        <main className={`flex flex-1 flex-col ${heroBehindNav ? "" : "pt-16 lg:pt-20"}`}>{children}</main>
        <HomeFooter />
        <ThemeToggle />
      </div>
    </MotionConfig>
  );
}
