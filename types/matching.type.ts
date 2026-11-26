export type HousingType = "HOUSE" | "APARTMENT" | "DORMITORY" | "FARM" | "OTHER";
export type BuildingPetRule = "ALLOWED" | "NO_PETS" | "NO_DOGS" | "NO_CATS" | "SMALL_ONLY" | "UNKNOWN";

/** GET/PUT /users/me/adopter-profile. Organizations the adopter applies to can read it. */
export interface AdopterProfile {
  housingType: HousingType;
  buildingRule?: BuildingPetRule;
  hasChildrenUnder5: boolean;
  hasChildren5To8: boolean;
  hasChildrenOver8: boolean;
  allergyDog: boolean;
  allergyCat: boolean;
  hasDog: boolean;
  hasCat: boolean;
  hoursAwayPerDay?: number | null;
  /** 1 quiet, 5 very active */
  activityLevel?: number | null;
  monthlyBudget?: number | null;
  emergencyVetBudget?: number | null;
  adjustmentWeeksExpected?: number | null;
  intolerableBehaviors?: string | null;
  returnCircumstances?: string | null;
  relocationPlan?: string | null;
  /** 1-5, read by the organization; does not change the score */
  experienceLevel?: number | null;
  willingTraining?: boolean | null;
  provinceCode?: string | null;
  /** Must be true when saving */
  consent: boolean;
  version?: number;
  updatedAt?: string;
}

/** GET /users/me/adopter-profile/suggestion: dog and cat at home, from the pets kept here. */
export interface AdopterProfileSuggestion {
  hasDog: boolean;
  hasCat: boolean;
  basedOnPetIds: string[];
}
