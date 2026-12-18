import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const pageSize = 20;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;
  const query = new URL(request.url).searchParams;
  const requested = Number(query.get("page") ?? 1);
  const search = query.get("name")?.trim();
  const prize = query.get("prize");
  if (!Number.isSafeInteger(requested) || requested < 1) {
    return Response.json({ error: "Invalid page" }, { status: 400 });
  }

  const where: Prisma.WinnerWhereInput = {
    draw: { sessionId, ...(prize ? { prize: { name: prize } } : {}) },
    contestant: {
      sessionId,
      // Treat SQL pattern characters in names as literal text.
      ...(search ? { name: { contains: search.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" } } : {}),
    },
  };
  const summary = await prisma.$transaction(async (db) => {
    const session = await db.session.findUnique({
      where: { id: sessionId },
      select: { name: true },
    });
    if (!session) return null;

    const prizes = await db.prize.findMany({
      where: { sessionId },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { name: true, _count: { select: { draws: true } } },
    });
    // Each draw and its winners are saved together. List undrawn prizes last.
    const pending = search ? [] : prizes.filter(
      (p) => !p._count.draws && (!prize || p.name === prize),
    );
    const awarded = await db.winner.count({ where });
    const total = awarded + pending.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(requested, pages);
    const skip = (page - 1) * pageSize;
    const winners = skip >= awarded ? [] : await db.winner.findMany({
      where,
      select: { contestant: { select: { name: true } }, draw: { select: { prize: { select: { name: true } } } } },
      orderBy: [{ createdAt: "desc" }, { contestant: { name: "asc" } }, { id: "asc" }],
      take: pageSize,
      skip,
    });
    const offset = Math.max(0, skip - awarded);
    return {
      session: session.name,
      prizes: [...new Set(prizes.map((p) => p.name))],
      page, pages, total,
      rows: [
        ...winners.map((w) => ({ name: w.contestant.name, prize: w.draw.prize.name })),
        ...pending.slice(offset, offset + pageSize - winners.length).map((p) => ({ name: null, prize: p.name })),
      ],
    };
  }, { isolationLevel: "RepeatableRead" });

  if (!summary) return Response.json({ error: "Session not found" }, { status: 404 });
  return Response.json(summary, { headers: { "Cache-Control": "private, no-store" } });
}
