import { ShieldAlert } from "lucide-react";

import { PAYMENT_NOTICE_TEXT } from "@/constants/post-risk";
import { cn } from "@/lib/utils";

/** Neutral reminder on posts that ask for money: it warns the reader without accusing the author. */
export function PaymentNotice({ className }: { className?: string }) {
  return (
    <p
      role="note"
      className={cn(
        "flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900",
        className,
      )}
    >
      <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{PAYMENT_NOTICE_TEXT}</span>
    </p>
  );
}
