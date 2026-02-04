/** Row type returned by the listDocuments action (with joined fields) */
export interface DocumentListRow {
  id: string;
  title: string;
  description: string | null;
  fileName: string;
  fileType: string;
  fileSize: number;
  mimeType: string | null;
  categoryId: string | null;
  categoryName: string | null;
  ownerEmployeeId: string | null;
  tags: string[] | null;
  status: "draft" | "active" | "archived" | "expired";
  versionNumber: number;
  expiresAt: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

/** Full document data returned by getDocument */
export interface DocumentDetailData {
  id: string;
  title: string;
  description: string | null;
  fileName: string;
  fileType: string;
  fileSize: number;
  mimeType: string | null;
  storagePath: string;
  categoryId: string | null;
  categoryName: string | null;
  ownerEmployeeId: string | null;
  ownerFirstName: string | null;
  ownerLastName: string | null;
  tags: string[] | null;
  status: "draft" | "active" | "archived" | "expired";
  parentDocumentId: string | null;
  versionNumber: number;
  isLatestVersion: boolean;
  expiresAt: Date | string | null;
  templateId: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
  createdBy: string | null;
  updatedBy: string | null;
}

/** Version history row */
export interface DocumentVersionRow {
  id: string;
  title: string;
  file_name: string;
  file_size: number;
  version_number: number;
  is_latest_version: boolean;
  created_at: Date | string;
  created_by: string | null;
}

/** Access log row */
export interface DocumentAccessLogRow {
  id: string;
  documentId: string;
  employeeId: string | null;
  employeeFirstName: string | null;
  employeeLastName: string | null;
  action: string;
  ipAddress: string | null;
  accessedAt: Date | string;
}

/** Row type returned by listTemplates */
export interface TemplateListRow {
  id: string;
  name: string;
  description: string | null;
  categoryId: string | null;
  categoryName: string | null;
  status: "draft" | "active" | "archived";
  isActive: boolean;
  placeholderCount: number;
  createdAt: Date | string;
  updatedAt: Date | string;
}

/** Full template data returned by getTemplate */
export interface TemplateDetailData {
  id: string;
  name: string;
  description: string | null;
  content: string;
  placeholders: Array<{
    key: string;
    label: string;
    type: "text" | "date" | "number" | "email";
  }> | null;
  categoryId: string | null;
  categoryName: string | null;
  status: "draft" | "active" | "archived";
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  createdBy: string | null;
  updatedBy: string | null;
}
