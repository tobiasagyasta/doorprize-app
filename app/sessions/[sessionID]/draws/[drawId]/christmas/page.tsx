import DrawStage from "./DrawStage";

export default async function ChristmasDrawPage({
  params,
}: {
  params: Promise<{ sessionId?: string; sessionID?: string; drawId: string }>;
}) {
  const route = await params;
  const { drawId } = route;
  const sessionId = route.sessionId ?? route.sessionID;
  if (!sessionId) return null;
  return <DrawStage key={`${sessionId}/${drawId}`} sessionId={sessionId} drawId={drawId} />;
}
