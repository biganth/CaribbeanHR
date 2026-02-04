import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { listDocuments } from "@/features/documents/actions/documents";
import { listEmployees } from "@/features/employees/actions/list-employees";
import { SignatureRequestForm } from "@/features/documents/components/signature-request-form";

interface NewSignaturePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function NewSignaturePage({
  searchParams,
}: NewSignaturePageProps) {
  const params = await searchParams;
  const preselectedDocumentId = Array.isArray(params.documentId)
    ? params.documentId[0]
    : params.documentId;

  // Fetch active documents and active employees in parallel
  const [docsResult, empsResult] = await Promise.all([
    listDocuments({ limit: 100, offset: 0, status: "active" }),
    listEmployees({
      limit: 200,
      offset: 0,
      employmentStatus: "active",
      sortBy: "lastName",
      sortOrder: "asc",
    }),
  ]);

  const documents = docsResult.success
    ? (docsResult.data?.data ?? []).map((d) => ({
        id: d.id,
        title: d.title,
      }))
    : [];

  const employees = empsResult.success
    ? (empsResult.data?.data ?? []).map((e) => ({
        id: e.id,
        firstName: e.firstName,
        lastName: e.lastName,
        employeeNumber: e.employeeNumber,
      }))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/documents/signatures">
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            New Signature Request
          </h1>
          <p className="text-muted-foreground">
            Select a document and add recipients to request signatures
          </p>
        </div>
      </div>

      <SignatureRequestForm
        documents={documents}
        employees={employees}
        preselectedDocumentId={preselectedDocumentId}
      />
    </div>
  );
}
