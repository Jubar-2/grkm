import { ResultForm } from "@/components/results/result-form";

export default async function EditResultPage({
  params,
}: PageProps<"/class-6/result/[id]/edit">) {
  const { id } = await params;
  return <ResultForm resultId={id} />;
}
