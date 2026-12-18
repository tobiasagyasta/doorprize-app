import DrawStage from "./DrawStage";

export default async function ChristmasDrawPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId?: string; sessionID?: string; drawId: string }>;
  searchParams: Promise<{ quick?: string | string[]; instant?: string | string[] }>;
}) {
  const route = await params;
  const { drawId } = route;
  const sessionId = route.sessionId ?? route.sessionID;
  if (!sessionId) return null;
  const { quick, instant } = await searchParams;
  const timing = instant === "1" ? "instant" : quick === "1" ? "quick" : "standard";
  return <DrawStage key={`${sessionId}/${drawId}/${timing}`} sessionId={sessionId} drawId={drawId} timing={timing} />;
}
