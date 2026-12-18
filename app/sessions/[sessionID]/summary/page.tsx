"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

type Summary = {
  session: string;
  prizes: string[];
  page: number;
  pages: number;
  total: number;
  rows: { name: string | null; prize: string }[];
};

const button = "min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-50 disabled:opacity-40";
const field = "mt-1.5 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base font-normal focus:outline-2 focus:outline-emerald-700";

export default function SummaryPage() {
  const params = useParams<{ sessionID: string; sessionId: string }>();
  const session = encodeURIComponent(params.sessionID ?? params.sessionId);
  return <SummaryTable key={session} session={session} />;
}

function SummaryTable({ session }: { session: string }) {
  const [request, setRequest] = useState({ page: 1, name: "", prize: "", delay: 0 });
  const [data, setData] = useState<Summary>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function load(changes: Partial<typeof request>) {
    setError("");
    setLoading(true);
    setRequest((prev) => ({ ...prev, delay: 0, ...changes }));
  }

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const query = new URLSearchParams({ page: String(request.page) });
      if (request.name.trim()) query.set("name", request.name.trim());
      if (request.prize) query.set("prize", request.prize);
      try {
        const response = await fetch(`/api/sessions/${session}/summary?${query}`, {
          cache: "no-store", signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const result: Summary = await response.json();
        if (!controller.signal.aborted) setData(result);
      } catch {
        if (!controller.signal.aborted) setError("Unable to load the summary. Refresh to try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, request.delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [request, session]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 text-slate-900 sm:px-8 sm:py-10">
      <Link href={`/sessions/${session}`} className="text-sm text-emerald-800 hover:underline">
        ← Back to session
      </Link>
      <header className="my-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Prize &amp; winner summary</h1>
          <p className="mt-1 text-slate-600 [overflow-wrap:anywhere]">{data?.session}</p>
        </div>
        <button className="min-h-11 rounded-lg bg-emerald-800 px-5 font-medium text-white hover:bg-emerald-900"
          onClick={() => load({})}>
          Refresh
        </button>
      </header>
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Winner name
          <input type="search" placeholder="Search by name" className={field} value={request.name}
            onChange={(e) => load({ name: e.target.value, page: 1, delay: 300 })} />
        </label>
        <label className="min-w-0 text-sm font-medium">
          Prize
          <select className={field} value={request.prize}
            onChange={(e) => load({ prize: e.target.value, page: 1 })}>
            <option value="">All prizes</option>
            {data?.prizes.map((prize) => <option key={prize}>{prize}</option>)}
          </select>
        </label>
      </div>
      <p role="status" className="mb-2 text-sm text-slate-600">
        {loading ? "Loading…" : error || `${data?.total} ${data?.total === 1 ? "result" : "results"}`}
      </p>
      {data && !error && (
        <>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table aria-busy={loading} className="w-full table-fixed text-left [overflow-wrap:anywhere]">
              <thead className="bg-emerald-950 text-sm text-white">
                <tr>
                  <th scope="col" className="p-3 sm:px-5">Winner name</th>
                  <th scope="col" className="p-3 sm:px-5">Prize</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.rows.map(({ name, prize }, index) => (
                  <tr key={index} className="align-top even:bg-slate-50">
                    <td className="p-3 font-medium sm:px-5">{name ?? <em className="font-normal text-slate-500">No winner yet</em>}</td>
                    <td className="p-3 sm:px-5">{prize}</td>
                  </tr>
                ))}
                {!data.rows.length && (
                  <tr><td colSpan={2} className="p-8 text-center text-slate-600">
                    {request.name || request.prize ? "No matching results." : "No prizes yet."}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
          {data.pages > 1 && (
            <nav aria-label="Summary pages" className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <button className={button} disabled={loading || data.page === 1}
                onClick={() => load({ page: data.page - 1 })}>Previous</button>
              <span className="text-sm">Page {data.page} of {data.pages}</span>
              <button className={button} disabled={loading || data.page === data.pages}
                onClick={() => load({ page: data.page + 1 })}>Next</button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}
