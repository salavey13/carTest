import { redirectLegacyReelsRoute } from "../legacy-redirect";

export const dynamic = "force-dynamic";

export default async function ReelsAiFactoryLegacyRedirect() {
  await redirectLegacyReelsRoute("reels-ai-factory");
}
