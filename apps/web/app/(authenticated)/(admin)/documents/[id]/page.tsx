import { notFound } from "next/navigation";

import {
  getDocument,
  getDocumentVersions,
  getDocumentDownloadUrl,
  logDocumentView,
} from "@/features/documents/actions/documents";
import { getDocumentAccessLog } from "@/features/documents/actions/document-access";
import { DocumentDetail } from "@/features/documents/components/document-detail";
import type {
  DocumentDetailData,
  DocumentVersionRow,
  DocumentAccessLogRow,
} from "@/features/documents/types";

interface DocumentDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function DocumentDetailPage({
  params,
}: DocumentDetailPageProps) {
  const { id } = await params;

  const documentResult = await getDocument({ id });

  if (!documentResult.success || !documentResult.data) {
    notFound();
  }

  const doc = documentResult.data as DocumentDetailData;

  // Fetch related data in parallel
  const [versionsResult, accessLogResult, downloadUrlResult] =
    await Promise.all([
      getDocumentVersions({ documentId: id }),
      getDocumentAccessLog({ documentId: id, limit: 50, offset: 0 }),
      getDocumentDownloadUrl({ id }),
      logDocumentView({ id }),
    ]);

  const versions: DocumentVersionRow[] = versionsResult.success
    ? (versionsResult.data ?? [])
    : [];

  const accessLog: DocumentAccessLogRow[] = accessLogResult.success
    ? (accessLogResult.data?.data ?? [])
    : [];
  const accessLogTotal = accessLogResult.success
    ? (accessLogResult.data?.total ?? 0)
    : 0;

  const downloadUrl =
    downloadUrlResult.success && downloadUrlResult.data?.url
      ? downloadUrlResult.data.url
      : null;

  return (
    <DocumentDetail
      document={doc}
      versions={versions}
      accessLog={accessLog}
      accessLogTotal={accessLogTotal}
      downloadUrl={downloadUrl}
    />
  );
}
