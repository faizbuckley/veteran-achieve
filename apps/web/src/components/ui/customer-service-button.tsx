/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Tombol bantuan mengambang di kanan bawah (Figma: "Customer Service").
 * Sudah dipasang di AppLayout; pasang manual hanya di halaman tanpa AppLayout:
 * <CustomerServiceButton />
 */
export function CustomerServiceButton({ className }: { className?: string }) {
  return (
    <Link
      href="/customer-service"
      aria-label="Customer Service"
      title="Customer Service"
      className={cn(
        "fixed right-5.5 bottom-17.5 z-30 flex size-13 items-center justify-center rounded-lg border border-[#eadfe2] bg-white shadow-xs outline-none hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <img src="/img/cs/help.svg" alt="" width={20} height={20} />
    </Link>
  );
}
