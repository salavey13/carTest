import { redirectLegacyReelsRoute } from "./legacy-redirect";

export default async function ReelsLegacyRedirect() {
  await redirectLegacyReelsRoute("reels-league");
}
