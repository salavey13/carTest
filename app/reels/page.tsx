import { redirectLegacyReelsRoute } from "./legacy-redirect";

export const dynamic = "force-dynamic";

export default async function ReelsLegacyRedirect() {
  await redirectLegacyReelsRoute("reels-league");
}
