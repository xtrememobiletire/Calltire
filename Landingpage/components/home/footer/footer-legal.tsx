import Link from "next/link";
import { LOGIN_URL } from "@/lib/config";

interface FooterLegalProps {
  brandName?: string;
}

export default function FooterLegal({ brandName = "CALL TIRE Inc." }: FooterLegalProps) {
  return (
    <div className="flex flex-col gap-3 border-t border-white/15 py-6 text-sm text-zinc-400 md:flex-row md:items-center md:justify-between">
      <p>&copy; 2026 {brandName} All rights reserved.</p>
      <div className="flex gap-6">
        <Link href="/privacy" className="py-2 transition-colors hover:text-white">
          Privacy Policy
        </Link>
        <a href={LOGIN_URL} className="py-2 transition-colors hover:text-white">
          Fleet Portal
        </a>
      </div>
    </div>
  );
}
