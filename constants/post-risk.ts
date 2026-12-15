import type { ScamRiskLevel, ScamSignalSource, ScamSignalType } from "@/types/post-risk.type";

export const SCAM_RISK_LEVEL_LABEL: Record<ScamRiskLevel, string> = {
  LOW: "Thấp",
  MEDIUM: "Trung bình",
  HIGH: "Cao",
};

export const SCAM_RISK_LEVEL_CLASS: Record<ScamRiskLevel, string> = {
  LOW: "bg-muted text-muted-foreground",
  MEDIUM: "bg-amber-100 text-amber-900",
  HIGH: "bg-red-100 text-red-800",
};

export const SCAM_SIGNAL_LABEL: Record<ScamSignalType, string> = {
  BANK_ACCOUNT: "Có số tài khoản / ví",
  UPFRONT_FEE: "Đòi cọc hoặc phí trước khi giao",
  PET_PRICE: "Có giá cho thú",
  DONATION_TO_PERSONAL: "Kêu gọi tiền vào tài khoản cá nhân",
  OFF_PLATFORM_PAYMENT: "Kéo sang Zalo / inbox để trả tiền",
  URGENT_MONEY_PRESSURE: "Giục chuyển tiền gấp",
  TOO_GOOD_TO_BE_TRUE: "Lời mời khó tin",
  IMAGE_REUSED: "Ảnh trùng ảnh người khác đã đăng",
  NEW_ACCOUNT: "Tài khoản mới",
  UNVERIFIED_EMAIL: "Email chưa xác thực",
  NO_TRACK_RECORD: "Chưa có ca cứu hộ / nhận nuôi hoàn tất",
};

export const SCAM_SIGNAL_SOURCE_LABEL: Record<ScamSignalSource, string> = {
  RULE: "Luật",
  AI: "AI",
  IMAGE: "Ảnh",
  ACCOUNT: "Tài khoản",
};

/** Shown to every reader of a post that asks for money, unless an admin cleared it. */
export const PAYMENT_NOTICE_TEXT =
  "Bài này có nhắc tới chuyển tiền. PawHome không thu phí nhận nuôi và không đứng ra nhận tiền ủng hộ thay ai. Hãy gặp trực tiếp hoặc liên hệ trung tâm đã xác minh trước khi chuyển khoản.";
