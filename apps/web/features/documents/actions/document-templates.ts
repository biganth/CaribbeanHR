"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  documentTemplates,
  documentCategories,
  documents,
} from "@poultry-pro/db";
import { createAdminClient } from "@poultry-pro/auth";
import { eq, and, sql, asc, desc, ilike } from "drizzle-orm";
import {
  listTemplatesSchema,
  getTemplateSchema,
  createTemplateSchema,
  updateTemplateSchema,
  deleteTemplateSchema,
  generateFromTemplateSchema,
} from "../schemas/document-template";
import type { TemplateListRow, TemplateDetailData } from "../types";

// ---------------------------------------------------------------------------
// List templates
// ---------------------------------------------------------------------------

export const listTemplates = createAction(
  listTemplatesSchema,
  async (input, ctx) => {
    const conditions = [eq(documentTemplates.orgId, ctx.orgId)];

    if (input.status) {
      conditions.push(eq(documentTemplates.status, input.status));
    }
    if (input.categoryId) {
      conditions.push(eq(documentTemplates.categoryId, input.categoryId));
    }
    if (input.search) {
      conditions.push(
        ilike(documentTemplates.name, `%${input.search}%`),
      );
    }

    const rows = await db
      .select({
        id: documentTemplates.id,
        name: documentTemplates.name,
        description: documentTemplates.description,
        categoryId: documentTemplates.categoryId,
        categoryName: documentCategories.name,
        status: documentTemplates.status,
        isActive: documentTemplates.isActive,
        placeholders: documentTemplates.placeholders,
        createdAt: documentTemplates.createdAt,
        updatedAt: documentTemplates.updatedAt,
      })
      .from(documentTemplates)
      .leftJoin(
        documentCategories,
        eq(documentTemplates.categoryId, documentCategories.id),
      )
      .where(and(...conditions))
      .orderBy(desc(documentTemplates.updatedAt))
      .limit(input.limit)
      .offset(input.offset);

    const result: TemplateListRow[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      status: row.status,
      isActive: row.isActive,
      placeholderCount: Array.isArray(row.placeholders)
        ? row.placeholders.length
        : 0,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));

    // Get total count for pagination
    const [countRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(documentTemplates)
      .where(and(...conditions));

    return { rows: result, total: countRow?.count ?? 0 };
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Get single template
// ---------------------------------------------------------------------------

export const getTemplate = createAction(
  getTemplateSchema,
  async (input, ctx) => {
    const [row] = await db
      .select({
        id: documentTemplates.id,
        name: documentTemplates.name,
        description: documentTemplates.description,
        content: documentTemplates.content,
        placeholders: documentTemplates.placeholders,
        categoryId: documentTemplates.categoryId,
        categoryName: documentCategories.name,
        status: documentTemplates.status,
        isActive: documentTemplates.isActive,
        createdAt: documentTemplates.createdAt,
        updatedAt: documentTemplates.updatedAt,
        createdBy: documentTemplates.createdBy,
        updatedBy: documentTemplates.updatedBy,
      })
      .from(documentTemplates)
      .leftJoin(
        documentCategories,
        eq(documentTemplates.categoryId, documentCategories.id),
      )
      .where(
        and(
          eq(documentTemplates.id, input.id),
          eq(documentTemplates.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!row) {
      throw new Error("Template not found");
    }

    return row as TemplateDetailData;
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Create template
// ---------------------------------------------------------------------------

export const createTemplate = createAction(
  createTemplateSchema,
  async (input, ctx) => {
    const [template] = await db
      .insert(documentTemplates)
      .values({
        name: input.name,
        description: input.description ?? null,
        content: input.content,
        placeholders: input.placeholders ?? null,
        categoryId: input.categoryId ?? null,
        status: input.status,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
        updatedBy: ctx.userId,
      })
      .returning();

    return template;
  },
  { permission: "hr_employees.create", revalidatePath: "/documents/templates" },
);

// ---------------------------------------------------------------------------
// Update template
// ---------------------------------------------------------------------------

export const updateTemplate = createAction(
  updateTemplateSchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    const [existing] = await db
      .select({ id: documentTemplates.id })
      .from(documentTemplates)
      .where(
        and(
          eq(documentTemplates.id, id),
          eq(documentTemplates.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Template not found");
    }

    const setValues: Record<string, unknown> = { updatedBy: ctx.userId };
    if (updates.name !== undefined) setValues.name = updates.name;
    if (updates.description !== undefined)
      setValues.description = updates.description;
    if (updates.content !== undefined) setValues.content = updates.content;
    if (updates.placeholders !== undefined)
      setValues.placeholders = updates.placeholders;
    if (updates.categoryId !== undefined)
      setValues.categoryId = updates.categoryId;
    if (updates.status !== undefined) setValues.status = updates.status;
    if (updates.isActive !== undefined) setValues.isActive = updates.isActive;

    const [updated] = await db
      .update(documentTemplates)
      .set(setValues)
      .where(
        and(
          eq(documentTemplates.id, id),
          eq(documentTemplates.orgId, ctx.orgId),
        ),
      )
      .returning();

    return updated;
  },
  { permission: "hr_employees.create", revalidatePath: "/documents/templates" },
);

// ---------------------------------------------------------------------------
// Delete template (only if no documents were generated from it)
// ---------------------------------------------------------------------------

export const deleteTemplate = createAction(
  deleteTemplateSchema,
  async (input, ctx) => {
    const [existing] = await db
      .select({ id: documentTemplates.id, status: documentTemplates.status })
      .from(documentTemplates)
      .where(
        and(
          eq(documentTemplates.id, input.id),
          eq(documentTemplates.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Template not found");
    }

    // Check for documents generated from this template
    const [docCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(documents)
      .where(
        and(
          eq(documents.templateId, input.id),
          eq(documents.orgId, ctx.orgId),
        ),
      );

    if (Number(docCount?.count ?? 0) > 0) {
      throw new Error(
        "Cannot delete a template that has generated documents. Archive it instead.",
      );
    }

    await db
      .delete(documentTemplates)
      .where(
        and(
          eq(documentTemplates.id, input.id),
          eq(documentTemplates.orgId, ctx.orgId),
        ),
      );

    return { deleted: true };
  },
  { permission: "hr_employees.create", revalidatePath: "/documents/templates" },
);

// ---------------------------------------------------------------------------
// Generate document from template
// ---------------------------------------------------------------------------

export const generateFromTemplate = createAction(
  generateFromTemplateSchema,
  async (input, ctx) => {
    // 1. Fetch the template
    const [template] = await db
      .select()
      .from(documentTemplates)
      .where(
        and(
          eq(documentTemplates.id, input.templateId),
          eq(documentTemplates.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!template) {
      throw new Error("Template not found");
    }

    if (template.status !== "active") {
      throw new Error("Only active templates can be used to generate documents");
    }

    // 2. Fill placeholders in the HTML content
    let filledContent = template.content;
    const placeholders = (template.placeholders as Array<{ key: string }>) ?? [];

    for (const ph of placeholders) {
      const value = input.placeholderValues[ph.key] ?? "";
      const regex = new RegExp(`\\{\\{\\s*${ph.key}\\s*\\}\\}`, "g");
      filledContent = filledContent.replace(regex, value);
    }

    // 3. Generate PDF using @react-pdf/renderer
    const { renderToBuffer } = await import("@react-pdf/renderer");
    const { createTemplatePdf } = await import("../lib/template-pdf");

    const title =
      input.title ?? `${template.name} — ${new Date().toLocaleDateString()}`;

    const pdfDoc = createTemplatePdf({ title, htmlContent: filledContent });
    const pdfBuffer = await renderToBuffer(pdfDoc);

    // 4. Upload PDF to Supabase Storage
    const adminClient = createAdminClient();
    const sanitizedTitle = title.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${ctx.orgId}/documents/${Date.now()}-${sanitizedTitle}.pdf`;

    const { error: uploadError } = await adminClient.storage
      .from("documents")
      .upload(storagePath, pdfBuffer, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Failed to upload PDF: ${uploadError.message}`);
    }

    // 5. Create document record
    const [document] = await db
      .insert(documents)
      .values({
        title,
        description: `Generated from template: ${template.name}`,
        fileName: `${sanitizedTitle}.pdf`,
        fileType: "pdf",
        fileSize: pdfBuffer.length,
        storagePath,
        mimeType: "application/pdf",
        categoryId: input.categoryId ?? template.categoryId ?? null,
        ownerEmployeeId: input.ownerEmployeeId ?? null,
        status: "active",
        versionNumber: 1,
        isLatestVersion: true,
        templateId: template.id,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
        updatedBy: ctx.userId,
      })
      .returning();

    return { documentId: document.id, title };
  },
  { permission: "hr_employees.create", revalidatePath: "/documents" },
);
