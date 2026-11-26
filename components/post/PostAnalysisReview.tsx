"use client";

import * as React from "react";
import { Check, Loader2, Pencil, RotateCcw, Sparkles, X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { POST_CATEGORIES, POST_CATEGORY_LABEL } from "@/constants/post";
import { usePetTaxonomy } from "@/hooks/use-pet";
import { usePostAnalysis, useReviewPostAnalysis } from "@/hooks/use-post-analysis";
import { apiErrorMessage } from "@/lib/api-error";
import type { PostCategory } from "@/types/post.type";

const NO_SPECIES = "__none";

/**
 * Shown to the author only: what the AI read from the post, and their answer. Confirmed labels
 * file the post under the right topic, species and place in the feed filters.
 */
export function PostAnalysisReview({ postId }: { postId: string }) {
  const analysis = usePostAnalysis(postId);
  const review = useReviewPostAnalysis(postId);
  const taxonomy = usePetTaxonomy();
  const [editing, setEditing] = React.useState(false);
  const s = analysis.data?.suggestion;

  const [category, setCategory] = React.useState<PostCategory>("GENERAL");
  const [species, setSpecies] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [province, setProvince] = React.useState("");
  const [needsRescue, setNeedsRescue] = React.useState(false);

  const startEditing = () => {
    setCategory(s?.category ?? "GENERAL");
    setSpecies(s?.species ?? "");
    setDistrict(s?.district ?? "");
    setProvince(s?.province ?? "");
    setNeedsRescue(!!s?.needsRescue);
    setEditing(true);
  };

  if (analysis.isPending || analysis.isError || !analysis.data) return null;
  const status = analysis.data.status;
  const busy = review.confirm.isPending || review.reject.isPending || review.retry.isPending;
  const speciesName = (name?: string | null) =>
    taxonomy.data?.find((t) => t.name === name)?.nameVi || name || "Chưa rõ";

  const run = async (action: () => Promise<unknown>, message: string) => {
    try {
      await action();
      toast.success(message);
      setEditing(false);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  const confirmAsIs = () =>
    run(
      () =>
        review.confirm.mutateAsync({
          category: s?.category ?? "GENERAL",
          species: s?.species ?? null,
          district: s?.district ?? null,
          province: s?.province ?? null,
          needsRescue: !!s?.needsRescue,
          tags: s?.tags ?? [],
        }),
      "Đã xác nhận. Bài sẽ hiện đúng chủ đề và khu vực trong bộ lọc.",
    );

  const confirmEdited = () =>
    run(
      () =>
        review.confirm.mutateAsync({
          category,
          species: species || null,
          district: district.trim() || null,
          province: province.trim() || null,
          needsRescue,
          tags: s?.tags ?? [],
        }),
      "Đã lưu nhãn bạn sửa.",
    );

  return (
    <section className="space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Sparkles className="size-4 text-primary" aria-hidden />
        <span className="font-semibold">AI đọc bài của bạn</span>
        {status === "CONFIRMED" ? <Badge className="bg-emerald-50 text-emerald-700">Bạn đã xác nhận</Badge> : null}
        {status === "REJECTED" ? <Badge variant="outline">Bạn đã bỏ qua</Badge> : null}
        {status === "PENDING" || status === "ANALYZING" ? <Badge variant="outline">Đang đọc...</Badge> : null}
        {status === "FAILED" ? <Badge variant="destructive">Chưa đọc được</Badge> : null}
      </div>

      {s && !editing ? (
        <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1">
          <dt className="text-muted-foreground">Chủ đề</dt>
          <dd>{s.category ? POST_CATEGORY_LABEL[s.category] : "Chưa rõ"}</dd>
          <dt className="text-muted-foreground">Loài</dt>
          <dd>{speciesName(s.species)}</dd>
          <dt className="text-muted-foreground">Khu vực</dt>
          <dd>{[s.locationText, s.district, s.province].filter(Boolean).join(", ") || "Chưa rõ"}</dd>
          {s.needsRescue ? (
            <>
              <dt className="text-muted-foreground">Cần cứu</dt>
              <dd>{s.rescueSummary || "Có"}</dd>
            </>
          ) : null}
        </dl>
      ) : null}

      {editing ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Chủ đề</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as PostCategory)}>
              <SelectTrigger className="bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {POST_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {POST_CATEGORY_LABEL[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Loài</Label>
            <Select value={species || NO_SPECIES} onValueChange={(v) => setSpecies(v === NO_SPECIES ? "" : v)}>
              <SelectTrigger className="bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_SPECIES}>Chưa rõ</SelectItem>
                {(taxonomy.data ?? []).map((t) => (
                  <SelectItem key={t.speciesId} value={t.name}>
                    {t.nameVi || t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="pa-district">Phường, xã</Label>
            <Input id="pa-district" className="bg-background" maxLength={100} value={district} onChange={(e) => setDistrict(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pa-province">Tỉnh, thành phố</Label>
            <Input id="pa-province" className="bg-background" maxLength={100} value={province} onChange={(e) => setProvince(e.target.value)} />
          </div>
          <label className="flex items-center justify-between gap-3 rounded-lg border bg-background p-2.5 sm:col-span-2">
            <span>Bé trong bài đang cần cứu</span>
            <Switch checked={needsRescue} onCheckedChange={setNeedsRescue} />
          </label>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {status === "ANALYZED" && !editing ? (
          <>
            <Button size="sm" onClick={confirmAsIs} disabled={busy}>
              <Check aria-hidden /> Đúng rồi
            </Button>
            <Button size="sm" variant="outline" onClick={startEditing} disabled={busy}>
              <Pencil aria-hidden /> Sửa lại
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => run(() => review.reject.mutateAsync(), "Đã bỏ qua gợi ý của AI.")}
              disabled={busy}
            >
              <X aria-hidden /> Sai hết, bỏ qua
            </Button>
          </>
        ) : null}
        {editing ? (
          <>
            <Button size="sm" onClick={confirmEdited} disabled={busy}>
              {review.confirm.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
              Lưu và xác nhận
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={busy}>
              Huỷ
            </Button>
          </>
        ) : null}
        {status === "FAILED" || status === "REJECTED" ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => run(() => review.retry.mutateAsync(), "Đã gửi AI đọc lại bài.")}
            disabled={busy}
          >
            <RotateCcw aria-hidden /> Nhờ AI đọc lại
          </Button>
        ) : null}
      </div>
    </section>
  );
}
