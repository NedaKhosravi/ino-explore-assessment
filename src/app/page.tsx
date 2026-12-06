import { ExploreClient } from "./explore-client";
import { Suspense } from "react";

export default function Home() {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div><p className="mb-3 text-xs font-bold tracking-[0.3em] text-accent">INO / DISCOVER</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Explore</h1>
          <p className="mt-3 text-lg text-muted">Find your next favorite.</p>
          <p className="mt-1 text-sm text-muted">Good finds, shared by people with good taste.</p>
        </div>
        <span className="rounded-full border border-line px-4 py-2 text-xs font-medium text-muted">The discovery edit</span>
      </header>
      <Suspense fallback={<p role="status" className="min-h-96">Preparing your discoveries…</p>}>
        <ExploreClient />
      </Suspense>
    </main>
  );
}
