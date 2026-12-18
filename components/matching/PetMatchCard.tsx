"use client";

import Link from "next/link";
import { ClipboardList, HeartHandshake } from "lucide-react";

import { AdoptionMatchSection } from "@/components/adoption/AdoptionMatchSection";
import { Button } from "@/components/ui/button";
import { usePetMatch } from "@/hooks/use-matching";
import { APP_ROUTES } from "@/constants/routes";

export const ADOPTER_PROFILE_HREF = "/ho-so-cua-toi?tab=adopter-profile";

/** How well this pet fits the signed-in visitor, or what to do to find out. */
export function PetMatchCard({ petId, signedIn }: { petId: string; signedIn: boolean }) {
  const match = usePetMatch(petId, signedIn);

  if (!signedIn) {
    return (
      <Prompt
        title="Bé có hợp với nhà bạn không?"
        body="Đăng nhập và trả lời vài câu về chỗ ở, gia đình, thời gian của bạn để biết bé hợp tới đâu và cần chuẩn bị gì."
        href={APP_ROUTES.LOGIN}
        action="Đăng nhập"
      />
    );
  }
  if (match.needsProfile) {
    return (
      <Prompt
        title="Bé có hợp với nhà bạn không?"
        body="Điền hồ sơ người nhận nuôi một lần (khoảng 2 phút) để xem mức phù hợp với từng bé."
        href={ADOPTER_PROFILE_HREF}
        action="Điền hồ sơ"
      />
    );
  }
  if (match.isPending) {
    return <div className="h-40 animate-pulse rounded-3xl bg-muted" aria-busy="true" />;
  }
  if (!match.data) return null;

  return (
    <div className="space-y-2 rounded-[28px] bg-white">
      <AdoptionMatchSection match={match.data} />
      <p className="px-1 text-xs text-muted-foreground">
        So với hồ sơ người nhận nuôi của bạn.{" "}
        <Link href={ADOPTER_PROFILE_HREF} className="font-medium text-primary hover:underline">
          Sửa hồ sơ
        </Link>
      </p>
    </div>
  );
}

function Prompt({ title, body, href, action }: { title: string; body: string; href: string; action: string }) {
  return (
    <section className="space-y-3 rounded-3xl border bg-white p-5">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <HeartHandshake className="size-4 text-primary" aria-hidden /> {title}
      </p>
      <p className="text-sm text-muted-foreground">{body}</p>
      <Button asChild variant="outline" size="sm">
        <Link href={href}>
          <ClipboardList aria-hidden /> {action}
        </Link>
      </Button>
    </section>
  );
}
