import DrawStage from "./DrawStage";

export default async function ChristmasDrawPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId?: string; sessionID?: string; drawId: string }>;
  searchParams: Promise<{ quick?: string | string[] }>;
}) {
  const route = await params;
  const { drawId } = route;
  const sessionId = route.sessionId ?? route.sessionID;
  if (!sessionId) return null;
  const quick = (await searchParams).quick === "1";
  return <DrawStage key={`${sessionId}/${drawId}/${quick}`} sessionId={sessionId} drawId={drawId} quick={quick} />;
}
