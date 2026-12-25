import { Suspense } from "react";
import { ResultsList } from "@/components/results/results-list";

async function DynamicClassResultsContent({
  params,
}: {
  params: Promise<{ classSlug: string }>;
}) {
  const { classSlug } = await params;
  return <ResultsList classSlug={classSlug} />;
}

export default function DynamicClassResultsPage({
  params,
}: {
  params: Promise<{ classSlug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl animate-pulse rounded-xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900">
          Loading results…
        </div>
      }
    >
      <DynamicClassResultsContent params={params} />
    </Suspense>
  );
}
