export type ScamRiskLevel = "LOW" | "MEDIUM" | "HIGH";

export type ScamSignalType =
  | "BANK_ACCOUNT"
  | "UPFRONT_FEE"
  | "PET_PRICE"
  | "DONATION_TO_PERSONAL"
  | "OFF_PLATFORM_PAYMENT"
  | "URGENT_MONEY_PRESSURE"
  | "TOO_GOOD_TO_BE_TRUE"
  | "IMAGE_REUSED"
  | "NEW_ACCOUNT"
  | "UNVERIFIED_EMAIL"
  | "NO_TRACK_RECORD";

/** Where a signal came from: text rules, the AI reading, photo hashes, or the author's history. */
export type ScamSignalSource = "RULE" | "AI" | "IMAGE" | "ACCOUNT";

export type ScamReviewStatus = "CLEARED" | "CONFIRMED";

export interface ScamSignal {
  type: ScamSignalType;
  source: ScamSignalSource;
  /** 0..1: how likely a scam if this were the only clue. */
  weight: number;
  /** The author's own words, or a short description for photo and account signals. */
  evidence: string;
}

/** GET /admin/posts/{id}/risk and items of GET /admin/posts/risk (ADMIN). */
export interface PostRisk {
  postId: string;
  authorId?: string;
  authorName: string;
  content: string;
  imageUrls: string[];
  postCreatedAt: string;
  postDeleted: boolean;
  level: ScamRiskLevel;
  score: number;
  paymentNotice: boolean;
  signals: ScamSignal[];
  assessedAt: string;
  reviewStatus?: ScamReviewStatus | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
}

export interface PostRiskListParams {
  levels?: ScamRiskLevel[];
  /** false: the queue of undecided posts; true: past decisions. */
  reviewed?: boolean;
  page?: number;
  size?: number;
}

export interface ScamReviewPayload {
  status: ScamReviewStatus;
  note?: string;
}

export interface ScamRiskMetrics {
  assessed: number;
  byLevel: Record<ScamRiskLevel, number>;
  withPaymentNotice: number;
  awaitingReview: number;
  cleared: number;
  confirmed: number;
  /** confirmed / (confirmed + cleared); null until an admin decided something. */
  reviewedPrecision: number | null;
  bySignal: Partial<Record<ScamSignalType, number>>;
}
