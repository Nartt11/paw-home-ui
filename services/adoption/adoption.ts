import http from "@/lib/http";
import apiEndpoints from "@/services/endpoint";
import {
  Adoption,
  AdoptionListParams,
  AdoptionSummary,
  AdoptionCreatePayload,
  AdoptionApprovePayload,
  AdoptionRejectPayload,
  ReclaimLog,
} from "@/types/adoption.type";
import { PaginatedResponse } from "@/types/api.type";

const adoptionService = {
  // GET /api/v1/adoptions is for admins only. With an organizationId the list comes from
  // GET /api/v1/adoptions/organization/{orgId}, which owners and staff may read.
  async getAllAdoptions(
    params: AdoptionListParams,
  ): Promise<PaginatedResponse<AdoptionSummary>> {
    const { organizationId, ...rest } = params;
    const url = organizationId ? apiEndpoints.adoptions.byOrganization(organizationId) : apiEndpoints.adoptions.root;
    return await http.get<PaginatedResponse<AdoptionSummary>>(url, {
      params: rest,
      // The backend reads status=A&status=B, not status[]=A.
      paramsSerializer: { indexes: null },
    });
  },

  // GET /api/v1/adoptions/{id} - Get adoption application by ID
  async getAdoptionCaseById(id: string): Promise<Adoption> {
    const adoption = await http.get<Adoption>(apiEndpoints.adoptions.byId(id));
    return adoption;
  },

  // POST /api/v1/adoptions - Submit an adoption application
  async createAdoption(payload: AdoptionCreatePayload): Promise<Adoption> {
    const adoption = await http.post<Adoption, AdoptionCreatePayload>(
      apiEndpoints.adoptions.root,
      payload,
    );
    return adoption;
  },

  // PATCH /api/v1/adoptions/{id}/approve - Approve an adoption application
  async approveAdoption(
    id: string,
    params: AdoptionApprovePayload,
  ): Promise<Adoption> {
    const adoption = await http.patch<Adoption, AdoptionApprovePayload>(
      apiEndpoints.adoptions.approve(id),
      params,
    );
    return adoption;
  },

  // PATCH /api/v1/adoptions/{id}/reject - Reject an adoption application
  async rejectAdoption(id: string, params: AdoptionRejectPayload): Promise<Adoption> {
    const adoption = await http.patch<Adoption, AdoptionRejectPayload>(
      apiEndpoints.adoptions.reject(id),
      params,
    );
    return adoption;
  },

  // PATCH /api/v1/adoptions/{id}/cancel - Cancel an adoption application
  async cancelAdoption(id: string): Promise<Adoption> {
    const adoption = await http.patch<Adoption>(
      apiEndpoints.adoptions.cancel(id),
    );
    return adoption;
  },

  // PATCH /api/v1/adoptions/{id}/complete - Complete an approved adoption
  async completeAdoption(id: string): Promise<Adoption> {
    const adoption = await http.patch<Adoption>(
      apiEndpoints.adoptions.complete(id),
    );
    return adoption;
  },

  // GET /api/v1/adoptions/user/{userId} - List adoptions by user
  async getAdoptionsByUser(
    userId: string,
    params?: AdoptionListParams,
  ): Promise<PaginatedResponse<AdoptionSummary>> {
    return await http.get<PaginatedResponse<AdoptionSummary>>(
      apiEndpoints.adoptions.byUser(userId),
      { params },
    );
  },

  // GET /api/v1/adoptions/reclaims - all for an admin, one organization for its members
  async getReclaimLogs(params: {
    organizationId?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedResponse<ReclaimLog>> {
    return await http.get<PaginatedResponse<ReclaimLog>>(
      apiEndpoints.adoptions.reclaims,
      { params },
    );
  },

  // POST /api/v1/adoptions/{id}/reclaim - take an adopted pet back (reason 10-2000 chars, proof photo)
  async reclaim(id: string, body: { reason: string; proofId: string }): Promise<ReclaimLog> {
    return await http.post<ReclaimLog>(apiEndpoints.adoptions.reclaim(id), body);
  },
};

export default adoptionService;
