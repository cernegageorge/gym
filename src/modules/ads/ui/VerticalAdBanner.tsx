
import { GoogleAdSense } from "@/modules/ads/ui/GoogleAdSense";
import { EzoicAd } from "@/modules/ads/ui/EzoicAd";
import { SponsorSidebar } from "@/modules/ads/ui/custom";
import { AdWrapper } from "@/modules/ads/ui/AdWrapper";
import { AdPlaceholder } from "@/modules/ads/ui/AdPlaceholder";
import { env } from "@/env";

interface VerticalAdBannerProps {
  adSlot: string;
  ezoicPlacementId?: string;
  position?: "left" | "right";
}

export function VerticalAdBanner({ adSlot, ezoicPlacementId, position = "left" }: VerticalAdBannerProps) {
  if (env.NEXT_PUBLIC_AD_PROVIDER === "custom") {
    return (
      <AdWrapper>
        <SponsorSidebar position={position} />
      </AdWrapper>
    );
  }

  const isDevelopment = process.env.NODE_ENV === "development";
  const useEzoic = env.NEXT_PUBLIC_AD_PROVIDER === "ezoic" && ezoicPlacementId;

  if (!env.NEXT_PUBLIC_AD_CLIENT && !useEzoic) {
    return null;
  }

  return (
    <AdWrapper>
      <div className="w-[160px] h-[600px] sticky top-4">
        {isDevelopment ? (
          <AdPlaceholder height="600px" type={`Vertical Ad (${position})`} width="160px" />
        ) : useEzoic ? (
          <EzoicAd className="w-[160px] h-[600px]" placementId={ezoicPlacementId} />
        ) : (
          <GoogleAdSense
            adClient={env.NEXT_PUBLIC_AD_CLIENT as string}
            adSlot={adSlot}
            style={{ display: "block", width: "160px", height: "600px" }}
          />
        )}
      </div>
    </AdWrapper>
  );
}
