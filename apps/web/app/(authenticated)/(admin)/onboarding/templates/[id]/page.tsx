import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTemplate } from "@/features/onboarding/actions/get-template";
import { listEmployees } from "@/features/employees/actions/list-employees";
import { TemplateBuilder } from "@/features/onboarding/components/template-builder";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TemplateDetailPage({ params }: PageProps) {
  const { id } = await params;

  const [templateResult, employeesResult] = await Promise.all([
    getTemplate({ id }),
    listEmployees({ limit: 200, offset: 0 }),
  ]);

  if (!templateResult.success || !templateResult.data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" asChild>
          <Link href="/onboarding/templates">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Templates
          </Link>
        </Button>
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {templateResult.error || "Template not found."}
        </div>
      </div>
    );
  }

  const employees = employeesResult.success
    ? employeesResult.data!.data.map(
        (e: { id: string; firstName: string; lastName: string }) => ({
          id: e.id,
          name: `${e.firstName} ${e.lastName}`,
        }),
      )
    : [];

  return (
    <div className="space-y-4">
      <Button variant="ghost" asChild>
        <Link href="/onboarding/templates">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Templates
        </Link>
      </Button>
      <TemplateBuilder template={templateResult.data} employees={employees} />
    </div>
  );
}
