"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="p-16 text-center">
      <p className="font-display text-3xl">Something went wrong</p>
      <button onClick={reset} className="mt-6 border border-ink px-6 py-3 text-sm uppercase tracking-widest">Try again</button>
    </div>
  );
}
