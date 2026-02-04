"use server";

import { createAction } from "@/lib/actions";
import { withAuth } from "@poultry-pro/auth";
import { createAdminClient } from "@poultry-pro/auth";
import {
  db,
  documents,
  documentAccess,
  documentCategories,
  documentAccessLog,
  employees,
} from "@poultry-pro/db";
import { eq, and, desc, asc, sql, ilike, or } from "drizzle-orm";
import { checkAccess } from "./document-access";
import type { ActionState } from "@poultry-pro/types";
import {
  uploadDocumentSchema,
  listDocumentsSchema,
  getDocumentSchema,
  updateDocumentSchema,
  archiveDocumentSchema,
  restoreDocumentSchema,
  deleteDocumentSchema,
  createNewVersionSchema,
  getDocumentDownloadUrlSchema,
  getDocumentVersionsSchema,
  MAX_FILE_SIZE,
  ALLOWED_MIME_TYPES,
} from "../schemas/document";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Build a storage path for a document within the org's namespace.
 * Format: {orgId}/documents/{timestamp}-{sanitizedFileName}
 */
function buildStoragePath(
  orgId: string,
  fileName: string,
): string {
  const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const timestamp = Date.now();
  return `${orgId}/documents/${timestamp}-${sanitized}`;
}

// ---------------------------------------------------------------------------
// Upload document (accepts FormData with a file + metadata)
// ---------------------------------------------------------------------------

const uploadDocumentInner = withAuth<FormData, Record<string, unknown>>(
  async (formData, ctx) => {
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new Error("No file provided");
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      throw new Error(`File exceeds maximum size of ${MAX_FILE_SIZE / 1_048_576}MB`);
    }

    // Validate MIME type
    if (
      file.type &&
      !ALLOWED_MIME_TYPES.includes(file.type as (typeof ALLOWED_MIME_TYPES)[number])
    ) {
      throw new Error(`File type "${file.type}" is not allowed`);
    }

    // Parse metadata from FormData
    const metadata = {
      title: formData.get("title") as string,
      description: (formData.get("description") as string) || null,
      categoryId: (formData.get("categoryId") as string) || null,
      ownerEmployeeId: (formData.get("ownerEmployeeId") as string) || null,
      tags: formData.getAll("tags").map(String).filter(Boolean),
      status: (formData.get("status") as string) || "draft",
      expiresAt: (formData.get("expiresAt") as string) || null,
      fileName: file.name,
      fileType: file.name.split(".").pop() ?? "unknown",
      fileSize: file.size,
      mimeType: file.type || null,
    };

    // Validate metadata with Zod
    const parsed = uploadDocumentSchema.safeParse(metadata);
    if (!parsed.success) {
      const fieldErr = parsed.error.flatten().fieldErrors;
      const err = new Error("Validation failed");
      (err as Record<string, unknown>).fieldErrors = fieldErr;
      throw err;
    }

    const input = parsed.data;
    const storagePath = buildStoragePath(ctx.orgId, input.fileName);

    // Upload to Supabase Storage using admin client
    const supabase = createAdminClient();
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(storagePath, buffer, {
        contentType: input.mimeType ?? "application/octet-stream",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    // Insert metadata record
    const [document] = await db
      .insert(documents)
      .values({
        title: input.title,
        description: input.description,
        fileName: input.fileName,
        fileType: input.fileType,
        fileSize: input.fileSize,
        storagePath,
        mimeType: input.mimeType,
        categoryId: input.categoryId,
        ownerEmployeeId: input.ownerEmployeeId,
        tags: input.tags.length ? input.tags : null,
        status: input.status,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        versionNumber: 1,
        isLatestVersion: true,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
        updatedBy: ctx.userId,
      })
      .returning();

    return document;
  },
  { permission: "hr_employees.create" },
);

export async function uploadDocument(
  formData: FormData,
): Promise<ActionState<Record<string, unknown>>> {
  return uploadDocumentInner(formData);
}

// ---------------------------------------------------------------------------
// List documents (with search, filters, pagination)
// ---------------------------------------------------------------------------

export const listDocuments = createAction(
  listDocumentsSchema,
  async (input, ctx) => {
    const BYPASS_ROLES = ["super_admin", "admin", "hr_manager"];
    const isBypassRole = BYPASS_ROLES.includes(ctx.role);

    const conditions = [
      eq(documents.orgId, ctx.orgId),
      eq(documents.isLatestVersion, true),
    ];

    if (input.status) {
      conditions.push(eq(documents.status, input.status));
    }

    if (input.categoryId) {
      conditions.push(eq(documents.categoryId, input.categoryId));
    }

    if (input.ownerEmployeeId) {
      conditions.push(eq(documents.ownerEmployeeId, input.ownerEmployeeId));
    }

    if (input.search) {
      conditions.push(
        or(
          ilike(documents.title, `%${input.search}%`),
          ilike(documents.description, `%${input.search}%`),
          ilike(documents.fileName, `%${input.search}%`),
        )!,
      );
    }

    if (input.tags && input.tags.length > 0) {
      // Match documents that contain ANY of the specified tags
      conditions.push(
        sql`${documents.tags} && ARRAY[${sql.join(
          input.tags.map((t) => sql`${t}`),
          sql`,`,
        )}]::text[]`,
      );
    }

    // Access control filtering for non-bypass roles
    if (!isBypassRole) {
      // Look up employee's department
      let employeeDepartmentId: string | null = null;
      if (ctx.employeeId) {
        const [emp] = await db
          .select({ departmentId: employees.departmentId })
          .from(employees)
          .where(
            and(
              eq(employees.id, ctx.employeeId),
              eq(employees.orgId, ctx.orgId),
            ),
          )
          .limit(1);
        employeeDepartmentId = emp?.departmentId ?? null;
      }

      // Build access condition: user can see a document if:
      // 1. They own it
      // 2. They have a document-level grant (by employee, department, or role)
      // 3. The category visibility allows it
      const accessConditions: ReturnType<typeof sql>[] = [];

      // Owner check
      if (ctx.employeeId) {
        accessConditions.push(
          sql`${documents.ownerEmployeeId} = ${ctx.employeeId}`,
        );
      }

      // Document-level grant exists (subquery)
      const grantMatchParts: ReturnType<typeof sql>[] = [];
      if (ctx.employeeId) {
        grantMatchParts.push(
          sql`(${documentAccess.granteeType} = 'employee' AND ${documentAccess.granteeEmployeeId} = ${ctx.employeeId})`,
        );
      }
      if (employeeDepartmentId) {
        grantMatchParts.push(
          sql`(${documentAccess.granteeType} = 'department' AND ${documentAccess.granteeDepartmentId} = ${employeeDepartmentId})`,
        );
      }
      grantMatchParts.push(
        sql`(${documentAccess.granteeType} = 'role' AND ${documentAccess.granteeRole} = ${ctx.role})`,
      );

      accessConditions.push(
        sql`EXISTS (
          SELECT 1 FROM hr_document_access da
          WHERE da.document_id = ${documents.id}
            AND da.org_id = ${ctx.orgId}
            AND (da.expires_at IS NULL OR da.expires_at > now())
            AND (${sql.join(grantMatchParts, sql` OR `)})
        )`,
      );

      // Category visibility fallback
      if (ctx.employeeId) {
        // all_employees: any employee
        accessConditions.push(
          sql`${documentCategories.visibility} = 'all_employees'`,
        );
      }
      if (ctx.role === "manager") {
        accessConditions.push(
          sql`${documentCategories.visibility} = 'managers'`,
        );
      }

      conditions.push(or(...accessConditions)!);
    }

    // Sort
    const sortColumn = {
      title: documents.title,
      createdAt: documents.createdAt,
      updatedAt: documents.updatedAt,
      fileSize: documents.fileSize,
    }[input.sortBy];

    const orderFn = input.sortOrder === "asc" ? asc : desc;

    const [data, countResult] = await Promise.all([
      db
        .select({
          id: documents.id,
          title: documents.title,
          description: documents.description,
          fileName: documents.fileName,
          fileType: documents.fileType,
          fileSize: documents.fileSize,
          mimeType: documents.mimeType,
          categoryId: documents.categoryId,
          categoryName: documentCategories.name,
          ownerEmployeeId: documents.ownerEmployeeId,
          tags: documents.tags,
          status: documents.status,
          versionNumber: documents.versionNumber,
          expiresAt: documents.expiresAt,
          createdAt: documents.createdAt,
          updatedAt: documents.updatedAt,
        })
        .from(documents)
        .leftJoin(
          documentCategories,
          eq(documents.categoryId, documentCategories.id),
        )
        .where(and(...conditions))
        .orderBy(orderFn(sortColumn))
        .limit(input.limit)
        .offset(input.offset),
      db
        .select({ count: sql<number>`count(*)` })
        .from(documents)
        .leftJoin(
          documentCategories,
          eq(documents.categoryId, documentCategories.id),
        )
        .where(and(...conditions)),
    ]);

    return {
      data,
      total: Number(countResult[0]?.count ?? 0),
    };
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Get a single document by ID
// ---------------------------------------------------------------------------

export const getDocument = createAction(
  getDocumentSchema,
  async (input, ctx) => {
    const [document] = await db
      .select({
        id: documents.id,
        title: documents.title,
        description: documents.description,
        fileName: documents.fileName,
        fileType: documents.fileType,
        fileSize: documents.fileSize,
        mimeType: documents.mimeType,
        storagePath: documents.storagePath,
        categoryId: documents.categoryId,
        categoryName: documentCategories.name,
        ownerEmployeeId: documents.ownerEmployeeId,
        ownerFirstName: employees.firstName,
        ownerLastName: employees.lastName,
        tags: documents.tags,
        status: documents.status,
        parentDocumentId: documents.parentDocumentId,
        versionNumber: documents.versionNumber,
        isLatestVersion: documents.isLatestVersion,
        expiresAt: documents.expiresAt,
        templateId: documents.templateId,
        createdAt: documents.createdAt,
        updatedAt: documents.updatedAt,
        createdBy: documents.createdBy,
        updatedBy: documents.updatedBy,
      })
      .from(documents)
      .leftJoin(
        documentCategories,
        eq(documents.categoryId, documentCategories.id),
      )
      .leftJoin(
        employees,
        eq(documents.ownerEmployeeId, employees.id),
      )
      .where(
        and(
          eq(documents.id, input.id),
          eq(documents.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!document) {
      throw new Error("Document not found");
    }

    // Access control check
    const hasAccess = await checkAccess(input.id, "view", ctx);
    if (!hasAccess) {
      throw new Error("You don't have access to this document");
    }

    return document;
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Update document metadata
// ---------------------------------------------------------------------------

export const updateDocument = createAction(
  updateDocumentSchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    const [existing] = await db
      .select({ id: documents.id, status: documents.status })
      .from(documents)
      .where(
        and(eq(documents.id, id), eq(documents.orgId, ctx.orgId)),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Document not found");
    }

    // Access control: require "edit" level
    const hasAccess = await checkAccess(id, "edit", ctx);
    if (!hasAccess) {
      throw new Error("You don't have permission to edit this document");
    }

    const setValues: Record<string, unknown> = {
      updatedBy: ctx.userId,
    };

    if (updates.title !== undefined) setValues.title = updates.title;
    if (updates.description !== undefined)
      setValues.description = updates.description;
    if (updates.categoryId !== undefined)
      setValues.categoryId = updates.categoryId;
    if (updates.ownerEmployeeId !== undefined)
      setValues.ownerEmployeeId = updates.ownerEmployeeId;
    if (updates.tags !== undefined)
      setValues.tags = updates.tags.length ? updates.tags : null;
    if (updates.status !== undefined) setValues.status = updates.status;
    if (updates.expiresAt !== undefined)
      setValues.expiresAt = updates.expiresAt
        ? new Date(updates.expiresAt)
        : null;

    const [updated] = await db
      .update(documents)
      .set(setValues)
      .where(and(eq(documents.id, id), eq(documents.orgId, ctx.orgId)))
      .returning();

    return updated;
  },
  { permission: "hr_employees.create" },
);

// ---------------------------------------------------------------------------
// Archive document
// ---------------------------------------------------------------------------

export const archiveDocument = createAction(
  archiveDocumentSchema,
  async (input, ctx) => {
    const [existing] = await db
      .select({ status: documents.status })
      .from(documents)
      .where(
        and(
          eq(documents.id, input.id),
          eq(documents.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Document not found");
    }

    if (existing.status === "archived") {
      throw new Error("Document is already archived");
    }

    // Access control: require "manage" level to archive
    const hasAccess = await checkAccess(input.id, "manage", ctx);
    if (!hasAccess) {
      throw new Error("You don't have permission to archive this document");
    }

    const [updated] = await db
      .update(documents)
      .set({ status: "archived", updatedBy: ctx.userId })
      .where(eq(documents.id, input.id))
      .returning();

    return updated;
  },
  { permission: "hr_employees.create" },
);

// ---------------------------------------------------------------------------
// Restore document (from archived back to active)
// ---------------------------------------------------------------------------

export const restoreDocument = createAction(
  restoreDocumentSchema,
  async (input, ctx) => {
    const [existing] = await db
      .select({ status: documents.status })
      .from(documents)
      .where(
        and(
          eq(documents.id, input.id),
          eq(documents.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Document not found");
    }

    if (existing.status !== "archived") {
      throw new Error("Only archived documents can be restored");
    }

    // Access control: require "manage" level to restore
    const hasAccess = await checkAccess(input.id, "manage", ctx);
    if (!hasAccess) {
      throw new Error("You don't have permission to restore this document");
    }

    const [updated] = await db
      .update(documents)
      .set({ status: "active", updatedBy: ctx.userId })
      .where(eq(documents.id, input.id))
      .returning();

    return updated;
  },
  { permission: "hr_employees.create" },
);

// ---------------------------------------------------------------------------
// Delete document (draft only — removes file from storage too)
// ---------------------------------------------------------------------------

export const deleteDocument = createAction(
  deleteDocumentSchema,
  async (input, ctx) => {
    const [existing] = await db
      .select({ status: documents.status, storagePath: documents.storagePath })
      .from(documents)
      .where(
        and(
          eq(documents.id, input.id),
          eq(documents.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Document not found");
    }

    if (existing.status !== "draft") {
      throw new Error("Only draft documents can be deleted");
    }

    // Access control: require "manage" level to delete
    const hasAccess = await checkAccess(input.id, "manage", ctx);
    if (!hasAccess) {
      throw new Error("You don't have permission to delete this document");
    }

    // Delete from storage
    const supabase = createAdminClient();
    await supabase.storage.from("documents").remove([existing.storagePath]);

    // Delete metadata (cascades to access entries, logs, acknowledgments)
    await db.delete(documents).where(eq(documents.id, input.id));

    return { deleted: true };
  },
  { permission: "hr_employees.create" },
);

// ---------------------------------------------------------------------------
// Create new version of a document (accepts FormData with new file)
// ---------------------------------------------------------------------------

const createNewVersionInner = withAuth<FormData, Record<string, unknown>>(
  async (formData, ctx) => {
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new Error("No file provided");
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new Error(`File exceeds maximum size of ${MAX_FILE_SIZE / 1_048_576}MB`);
    }

    if (
      file.type &&
      !ALLOWED_MIME_TYPES.includes(file.type as (typeof ALLOWED_MIME_TYPES)[number])
    ) {
      throw new Error(`File type "${file.type}" is not allowed`);
    }

    const metadata = {
      parentDocumentId: formData.get("parentDocumentId") as string,
      title: (formData.get("title") as string) || undefined,
      description: (formData.get("description") as string) || undefined,
      fileName: file.name,
      fileType: file.name.split(".").pop() ?? "unknown",
      fileSize: file.size,
      mimeType: file.type || null,
    };

    const parsed = createNewVersionSchema.safeParse(metadata);
    if (!parsed.success) {
      const fieldErr = parsed.error.flatten().fieldErrors;
      const err = new Error("Validation failed");
      (err as Record<string, unknown>).fieldErrors = fieldErr;
      throw err;
    }

    const input = parsed.data;

    // Fetch the parent document (must be latest version)
    const [parent] = await db
      .select()
      .from(documents)
      .where(
        and(
          eq(documents.id, input.parentDocumentId),
          eq(documents.orgId, ctx.orgId),
          eq(documents.isLatestVersion, true),
        ),
      )
      .limit(1);

    if (!parent) {
      throw new Error("Parent document not found or is not the latest version");
    }

    // Access control: require "edit" level to create a new version
    const hasAccess = await checkAccess(input.parentDocumentId, "edit", ctx);
    if (!hasAccess) {
      throw new Error("You don't have permission to create a new version of this document");
    }

    const storagePath = buildStoragePath(ctx.orgId, input.fileName);
    const supabase = createAdminClient();
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(storagePath, buffer, {
        contentType: input.mimeType ?? "application/octet-stream",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    // Transaction: mark old version as not latest, insert new version
    const result = await db.transaction(async (tx) => {
      // Mark parent as no longer latest
      await tx
        .update(documents)
        .set({ isLatestVersion: false, updatedBy: ctx.userId })
        .where(eq(documents.id, parent.id));

      // Insert new version
      const [newVersion] = await tx
        .insert(documents)
        .values({
          title: input.title ?? parent.title,
          description: input.description ?? parent.description,
          fileName: input.fileName,
          fileType: input.fileType,
          fileSize: input.fileSize,
          storagePath,
          mimeType: input.mimeType,
          categoryId: parent.categoryId,
          ownerEmployeeId: parent.ownerEmployeeId,
          tags: parent.tags,
          status: parent.status,
          parentDocumentId: parent.id,
          versionNumber: parent.versionNumber + 1,
          isLatestVersion: true,
          expiresAt: parent.expiresAt,
          templateId: parent.templateId,
          orgId: ctx.orgId,
          createdBy: ctx.userId,
          updatedBy: ctx.userId,
        })
        .returning();

      return newVersion;
    });

    return result;
  },
  { permission: "hr_employees.create" },
);

export async function createNewVersion(
  formData: FormData,
): Promise<ActionState<Record<string, unknown>>> {
  return createNewVersionInner(formData);
}

// ---------------------------------------------------------------------------
// Get a signed download URL for a document
// ---------------------------------------------------------------------------

export const getDocumentDownloadUrl = createAction(
  getDocumentDownloadUrlSchema,
  async (input, ctx) => {
    const [document] = await db
      .select({
        storagePath: documents.storagePath,
        fileName: documents.fileName,
      })
      .from(documents)
      .where(
        and(
          eq(documents.id, input.id),
          eq(documents.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!document) {
      throw new Error("Document not found");
    }

    // Access control: require "download" level
    const hasAccess = await checkAccess(input.id, "download", ctx);
    if (!hasAccess) {
      throw new Error("You don't have permission to download this document");
    }

    const supabase = createAdminClient();

    const { data, error } = await supabase.storage
      .from("documents")
      .createSignedUrl(document.storagePath, 3600, {
        download: document.fileName,
      });

    if (error) {
      throw new Error(`Failed to generate download URL: ${error.message}`);
    }

    // Log the download access
    if (ctx.employeeId) {
      await db.insert(documentAccessLog).values({
        documentId: input.id,
        employeeId: ctx.employeeId,
        action: "downloaded",
        orgId: ctx.orgId,
      });
    }

    return { url: data.signedUrl, fileName: document.fileName };
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Get version history for a document
// ---------------------------------------------------------------------------

export const getDocumentVersions = createAction(
  getDocumentVersionsSchema,
  async (input, ctx) => {
    // First get the document to find the root of the version chain
    const [doc] = await db
      .select({
        id: documents.id,
        parentDocumentId: documents.parentDocumentId,
      })
      .from(documents)
      .where(
        and(
          eq(documents.id, input.documentId),
          eq(documents.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!doc) {
      throw new Error("Document not found");
    }

    // Access control: require "view" level
    const hasAccess = await checkAccess(input.documentId, "view", ctx);
    if (!hasAccess) {
      throw new Error("You don't have access to this document");
    }

    // Walk up to find the root document ID
    let rootId = doc.id;
    let parentId = doc.parentDocumentId;

    while (parentId) {
      const [parent] = await db
        .select({
          id: documents.id,
          parentDocumentId: documents.parentDocumentId,
        })
        .from(documents)
        .where(
          and(
            eq(documents.id, parentId),
            eq(documents.orgId, ctx.orgId),
          ),
        )
        .limit(1);

      if (!parent) break;
      rootId = parent.id;
      parentId = parent.parentDocumentId;
    }

    // Now get all versions in the chain by walking forward from root.
    // Use a recursive CTE for efficiency.
    const versions = await db.execute<{
      id: string;
      title: string;
      file_name: string;
      file_size: number;
      version_number: number;
      is_latest_version: boolean;
      created_at: Date;
      created_by: string | null;
    }>(sql`
      WITH RECURSIVE version_chain AS (
        SELECT id, title, file_name, file_size, version_number,
               is_latest_version, created_at, created_by
        FROM hr_documents
        WHERE id = ${rootId} AND org_id = ${ctx.orgId}
        UNION ALL
        SELECT d.id, d.title, d.file_name, d.file_size, d.version_number,
               d.is_latest_version, d.created_at, d.created_by
        FROM hr_documents d
        INNER JOIN version_chain vc ON d.parent_document_id = vc.id
        WHERE d.org_id = ${ctx.orgId}
      )
      SELECT * FROM version_chain
      ORDER BY version_number DESC
    `);

    return versions;
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Log document access (view)
// ---------------------------------------------------------------------------

export const logDocumentView = createAction(
  getDocumentSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      return { logged: false };
    }

    // Verify document exists in org
    const [doc] = await db
      .select({ id: documents.id })
      .from(documents)
      .where(
        and(
          eq(documents.id, input.id),
          eq(documents.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!doc) {
      throw new Error("Document not found");
    }

    // Access control: require "view" level
    const hasAccess = await checkAccess(input.id, "view", ctx);
    if (!hasAccess) {
      throw new Error("You don't have access to this document");
    }

    await db.insert(documentAccessLog).values({
      documentId: input.id,
      employeeId: ctx.employeeId,
      action: "viewed",
      orgId: ctx.orgId,
    });

    return { logged: true };
  },
  { permission: "hr_employees.read" },
);
