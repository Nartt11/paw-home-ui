"use client";

import { useMemo, useState } from "react";

import HeroSection from "@/components/HomePage/HeroSection";
import HowItWorksSection from "@/components/HomePage/HowItWorksSection";
import RescueMapSection from "@/components/HomePage/RescueMapSection";
import StatsSection from "@/components/HomePage/StatsSection";
import VolunteerSection from "@/components/HomePage/VolunteerSection";
import { useActiveBanners } from "@/hooks/use-banner";
import { pickBannerForTargetPage, PUBLIC_BANNER_TARGETS } from "@/lib/banner";
import type { PublicPageData } from "@/types/public-page.type";
import { usePublicStats } from "@/hooks/use-public-stats";

import landingData from "./data.json" assert { type: "json" };

const DATA = landingData as PublicPageData;

// Public figures only (the admin dashboard needs ROLE_ADMIN). There is no public count of adopted
// pets: GET /pets drops status=ADOPTED for guests (it counted every pet), so show pets waiting instead.
function useLiveStats() {
  const query = usePublicStats();
  const live = query.data;

  const stats = useMemo(
    () => [
      { label: "Ca đã cứu", value: live?.casesRescued },
      { label: "Bé đang chờ nhà", value: live?.petsWaiting },
      { label: "Trạm cứu hộ đang hoạt động", value: live?.activeCentres },
    ],
    [live],
  );
  return { stats, isError: query.isError };
}

export default function LandingPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const { stats, isError: statsError } = useLiveStats();
  const activeBannersQuery = useActiveBanners(PUBLIC_BANNER_TARGETS.HOME);
  const banners = useMemo(() => activeBannersQuery.data ?? [], [activeBannersQuery.data]);

  const volunteerBanner = useMemo(
    () => pickBannerForTargetPage(banners, PUBLIC_BANNER_TARGETS.HOME, 1),
    [banners],
  );

  return (
    <div >
      <HeroSection
        hero={DATA.hero}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />
      <StatsSection stats={stats} isError={statsError} />
      <HowItWorksSection steps={DATA.howItWorksSteps} />
      <RescueMapSection stats={DATA.rescueMapStats} />
      <VolunteerSection banner={volunteerBanner} />
    </div>
  );
}
