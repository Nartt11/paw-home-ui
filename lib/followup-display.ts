import type {
  AdoptionOutcomeType,
  FollowupAlertResolution,
  FollowupAlertStatus,
  FollowupHandling,
  FollowupMilestone,
  FollowupSeverity,
  ReturnReasonCode,
} from "@/types/followup.type";
import { formatDate } from "@/lib/datetime";
import { STATUS_TONE_SOFT } from "@/lib/status-tone";

export const FOLLOWUP_MILESTONE_LABEL: Record<FollowupMilestone, string> = {
  DAY_2: "Ngày 2",
  WEEK_2: "Tuần 2",
  MONTH_3: "Tháng 3",
  MONTH_6: "Tháng 6",
};

export const FOLLOWUP_SEVERITY_LABEL: Record<FollowupSeverity, string> = {
  RED: "Khẩn",
  YELLOW: "Cần theo dõi",
  GREEN: "Ổn",
};

export const FOLLOWUP_SEVERITY_BADGE: Record<FollowupSeverity, string> = {
  RED: STATUS_TONE_SOFT.danger,
  YELLOW: STATUS_TONE_SOFT.warning,
  GREEN: STATUS_TONE_SOFT.success,
};

export const FOLLOWUP_ALERT_STATUS_LABEL: Record<FollowupAlertStatus, string> = {
  OPEN: "Chưa ai nhận",
  IN_PROGRESS: "Đang xử lý",
  RESOLVED: "Đã xong",
};

export const FOLLOWUP_RESOLUTION_LABEL: Record<FollowupAlertResolution, string> = {
  ADVISED: "Đã tư vấn",
  VISITED: "Đã đến thăm",
  RETURNED: "Đã nhận bé về",
  NO_ACTION_NEEDED: "Không cần làm gì",
  UNREACHABLE: "Không liên lạc được",
  OTHER: "Khác",
};

/** The five questions, short enough to read back next to the answers. */
export const FOLLOWUP_ANSWER_SHORT_LABEL: Record<string, string> = {
  stillHasPet: "Bé còn ở nhà",
  wellbeing: "Ăn, ngủ, vệ sinh",
  fear: "Sợ hãi, cắn phá",
  incident: "Cắn, tấn công",
  support: "Cần hỗ trợ",
};

/** Answers worth noticing when reading back; the severity itself comes from the backend. */
export function isWorryingAnswer(key: string, value: string) {
  if (key === "stillHasPet") return value === "false";
  if (key === "wellbeing") return value !== "NORMAL";
  if (key === "fear") return value === "MUCH";
  return value !== "NONE";
}

/** How far the centre got. To the adopter an unread answer reads "đã nhận", not "chưa ai nhận". */
export function followupHandlingText(handling: FollowupHandling, forAdopter: boolean) {
  if (handling.status === "RESOLVED") {
    const how = handling.resolution ? (FOLLOWUP_RESOLUTION_LABEL[handling.resolution] ?? "Đã xử lý xong") : "Đã xử lý xong";
    return `${how}${handling.resolvedAt ? ` · ${formatDate(handling.resolvedAt)}` : ""}`;
  }
  if (handling.status === "IN_PROGRESS") {
    return `Đang xử lý${handling.firstActionAt ? ` từ ${formatDate(handling.firstActionAt)}` : ""}`;
  }
  return forAdopter ? "Đã nhận được, sẽ liên hệ với bạn" : "Chưa ai nhận";
}

/** Why an adopter can no longer keep the pet, in the adopter's words. */
export const RETURN_REASON_LABEL: Record<ReturnReasonCode, string> = {
  BEHAVIOR: "Bé có vấn đề hành vi",
  PET_CONFLICT: "Không hợp với thú khác trong nhà",
  CHILDREN: "Không hợp với trẻ nhỏ",
  HOUSING_MOVING: "Chuyển nhà, nhà không cho nuôi",
  ALLERGY: "Người nhà bị dị ứng",
  FINANCIAL: "Không đủ chi phí",
  HEALTH_OWNER: "Sức khoẻ của tôi",
  TIME: "Không đủ thời gian",
  HEALTH_PET: "Bé bệnh, tôi không chăm được",
  OTHER: "Lý do khác",
};

export const ADOPTION_OUTCOME_LABEL: Record<AdoptionOutcomeType, string> = {
  RETURNED_BY_ADOPTER: "Người nhận trả bé về",
  REHOMED: "Bé đã có nhà mới",
  LOST: "Bé bị lạc",
  DECEASED: "Bé đã mất",
};

/** What the reasons on an alert mean; the backend sends short codes. */
export function followupReasonLabel(reason: string, forAdopter = false) {
  if (forAdopter && reason === "SUPPORT_REQUESTED") return "Bạn nhờ tư vấn";
  if (forAdopter && reason === "RETURN_REQUESTED") return "Bạn báo không nuôi được nữa";
  const map: Record<string, string> = {
    PET_GONE: "Không còn nuôi bé",
    CONSIDERING_RETURN: "Đang tính trả bé",
    BITE_INJURY: "Bé cắn gây thương tích",
    BITE_NO_INJURY: "Bé cắn, không bị thương",
    PET_HEALTH: "Bé có dấu hiệu sức khoẻ đáng lo",
    PET_HEALTH_WORRIED: "Người nhận đang lo về sức khoẻ bé",
    BEHAVIOR: "Bé sợ hãi hoặc khó thích nghi",
    SUPPORT_REQUESTED: "Người nhận xin tư vấn",
    RETURN_REQUESTED: "Người nhận muốn trả bé",
    NO_RESPONSE: "Không trả lời hỏi thăm",
  };
  return map[reason] ?? RETURN_REASON_LABEL[reason as ReturnReasonCode] ?? reason;
}
