import { HorizontalAdBanner } from "@/modules/ads/ui/HorizontalAdBanner";

interface HorizontalTopBannerProps {
  adSlot?: string;
  ezoicPlacementId?: string;
}

export function HorizontalTopBanner({ adSlot, ezoicPlacementId }: HorizontalTopBannerProps) {
  return <HorizontalAdBanner adSlot={adSlot} ezoicPlacementId={ezoicPlacementId} />;
}
