import { ResultsList } from "@/components/results/results-list";

export default async function DynamicClassResultsPage({
  params,
}: {
  params: Promise<{ classSlug: string }>;
}) {
  const { classSlug } = await params;
  return <ResultsList classSlug={classSlug} />;
}
