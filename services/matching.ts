import http, { HttpError } from "@/lib/http";
import apiEndpoints from "@/services/endpoint";
import type { MatchResult } from "@/types/adoption.type";
import type { AdopterProfile, AdopterProfileSuggestion } from "@/types/matching.type";

const matchingService = {
  // GET /api/v1/users/me/adopter-profile - 404 until saved once, returned here as null
  async getMyProfile(): Promise<AdopterProfile | null> {
    try {
      return await http.get<AdopterProfile>(apiEndpoints.users.adopterProfile);
    } catch (error) {
      if (error instanceof HttpError && error.status === 404) return null;
      throw error;
    }
  },

  // PUT /api/v1/users/me/adopter-profile - creates or replaces it; consent must be true
  saveMyProfile(profile: AdopterProfile) {
    return http.put<AdopterProfile, AdopterProfile>(apiEndpoints.users.adopterProfile, profile);
  },

  // GET /api/v1/users/me/adopter-profile/suggestion - dog and cat at home, from pets kept here
  getSuggestion() {
    return http.get<AdopterProfileSuggestion>(apiEndpoints.users.adopterProfileSuggestion);
  },

  // GET /api/v1/pets/{petId}/match - 422 ADOPTER_PROFILE_REQUIRED without a saved profile
  matchForPet(petId: string) {
    return http.get<MatchResult>(apiEndpoints.pets.match(petId));
  },
};

export default matchingService;
