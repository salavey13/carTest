import { redirectLegacyReelsRoute } from "../legacy-redirect";

export default async function ReelsAiFactoryLegacyRedirect() {
  await redirectLegacyReelsRoute("reels-ai-factory");
}
