export interface AdoptionSummary {
  applicationId: string;
  adoptionCode: string;
  petName: string;
  petPrimaryImageUrl: string;
  applicantUsername: string;
  /** The applicant's display name; show this rather than the username. */
  applicantName?: string;
  status: AdoptionStatus;
  experience: string;
  liveCondition: string;
  createdAt: string;
  petId?: string;
  organizationId?: string;
  organizationName?: string;
  /** Pick-up date set when the organization approves. */
  readyAt?: string;
}

export interface Adoption extends Omit<AdoptionSummary, "petId" | "organizationId" | "organizationName" | "readyAt"> {
  petId: string;
  applicantId: string;
  organizationId: string;
  organizationName: string;
  decidedAt: string;
  decidedBy: string;
  decidedByUsername: string;
  rejectReason: string;
  readyAt: string;
  decisionReasonCode?: string | null;
  match?: MatchResult | null;
}

/** Mirrors the backend's AdoptionApplicationStatus. */
export type AdoptionStatus = "PENDING" | "APPROVED" | "COMPLETED" | "REJECTED" | "CANCELED";
export interface AdoptionRejectPayload {
  note: string;
  rejectReason: string;
  readyAt: string;
  decisionReasonCode?: string | null;
  match?: MatchResult | null;
}

export interface AdoptionApprovePayload {
  note: string;
  rejectReason: string;
  readyAt: string;
  decisionReasonCode?: string | null;
  match?: MatchResult | null;
}

export interface AdoptionCreatePayload {
  petId: string;
  organizationId: string;
  experience: string;
  liveCondition: string;
  housingCondition: "HOUSE" | "APARTMENT" | "DORMITORY" | "FARM" | "OTHER";
  /** Required (true) when the pet has compatibility warnings for this applicant. */
  acknowledgedWarnings?: boolean;
}

export interface AdoptionListParams {
  page?: number;
  pageSize?: number;
  status?: AdoptionStatus[];
  organizationId?: string;
}
// MatchResultDto (MatchResult.Reason / Warning) on an application, staff view.
export type MatchLevel = "HIGH" | "MEDIUM" | "LOW" | "NOT_SUITABLE";
export type MatchCertainty = "HIGH" | "MEDIUM" | "LOW" | "NONE";

export interface MatchReason {
  code: "LIFESTYLE" | "HOUSING" | "FAMILY" | "EXISTING_PETS" | "READINESS";
  weight: number;
  status: "OK" | "WARN" | "UNKNOWN";
  certainty: MatchCertainty;
  text: string;
}

export interface MatchWarning {
  code: string;
  text: string;
}

export interface MatchResult {
  level: MatchLevel;
  /** 0-100, staff only; null when a warning fired. */
  score?: number | null;
  certainty: MatchCertainty;
  weightsVersion?: number;
  reasons?: MatchReason[];
  warnings?: MatchWarning[];
  preparation?: string[];
  /** The applicant confirmed they read the warnings. */
  warningsAcknowledged?: boolean | null;
}

// ReclaimLogResponseDto: an organization took a pet back from its adopter.
export interface ReclaimLog {
  reclaimId: string;
  applicationId: string;
  petId: string;
  organizationId?: string | null;
  userId: string;
  reclaimedBy: string;
  reason: string;
  proofId?: string | null;
  reputationDelta?: number | null;
  reclaimedAt: string;
}
