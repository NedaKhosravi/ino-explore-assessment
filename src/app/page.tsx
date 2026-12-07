import { ExploreClient } from "./explore-client";
import { Suspense } from "react";

export default function Home() {
  const heading = <div><p className="mb-3 text-xs font-bold tracking-[0.3em] text-accent">INO / DISCOVER</p>
    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Explore</h1>
    <p className="mt-3 text-lg text-muted">Find your next favorite.</p>
    <p className="mt-1 text-sm text-muted">Good finds, shared by people with good taste.</p>
  </div>;
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
      <Suspense fallback={<><header className="mb-8 border-b border-line pb-6">{heading}</header>
        <p role="status" className="min-h-96">Preparing your discoveries…</p></>}>
        <ExploreClient header={heading} />
      </Suspense>
    </main>
  );
}
