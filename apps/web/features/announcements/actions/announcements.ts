"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  announcements,
  announcementAcknowledgments,
  employees,
  notifications,
  profiles,
} from "@poultry-pro/db";
import { eq, and, desc, sql, ilike, or, isNull, lte, gte } from "drizzle-orm";
import {
  listAnnouncementsSchema,
  listPortalAnnouncementsSchema,
  getAnnouncementSchema,
  createAnnouncementSchema,
  updateAnnouncementSchema,
  publishAnnouncementSchema,
  archiveAnnouncementSchema,
  deleteAnnouncementSchema,
  acknowledgeAnnouncementSchema,
  getAcknowledgmentStatsSchema,
} from "../schemas/announcements";

// ---------------------------------------------------------------------------
// Admin: List all announcements (with optional status/search filter)
// ---------------------------------------------------------------------------

export const listAnnouncements = createAction(
  listAnnouncementsSchema,
  async (input, ctx) => {
    const conditions = [eq(announcements.orgId, ctx.orgId)];

    if (input.status) {
      conditions.push(eq(announcements.status, input.status));
    }

    if (input.search) {
      conditions.push(
        or(
          ilike(announcements.title, `%${input.search}%`),
          ilike(announcements.content, `%${input.search}%`),
        )!,
      );
    }

    const [data, countResult] = await Promise.all([
      db
        .select({
          id: announcements.id,
          title: announcements.title,
          content: announcements.content,
          targetAudience: announcements.targetAudience,
          priority: announcements.priority,
          isPinned: announcements.isPinned,
          showOnDashboard: announcements.showOnDashboard,
          publishAt: announcements.publishAt,
          expiresAt: announcements.expiresAt,
          status: announcements.status,
          requiresAcknowledgment: announcements.requiresAcknowledgment,
          createdAt: announcements.createdAt,
          updatedAt: announcements.updatedAt,
          createdBy: announcements.createdBy,
          publishedBy: announcements.publishedBy,
          targetDepartmentIds: announcements.targetDepartmentIds,
          targetLocationIds: announcements.targetLocationIds,
          targetEmployeeIds: announcements.targetEmployeeIds,
        })
        .from(announcements)
        .where(and(...conditions))
        .orderBy(desc(announcements.isPinned), desc(announcements.createdAt))
        .limit(input.limit)
        .offset(input.offset),
      db
        .select({ count: sql<number>`count(*)` })
        .from(announcements)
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
// Portal: List published announcements visible to current employee
// ---------------------------------------------------------------------------

export const listPortalAnnouncements = createAction(
  listPortalAnnouncementsSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    const now = new Date();

    // Get employee's department and location for targeting
    const [emp] = await db
      .select({
        departmentId: employees.departmentId,
        locationId: employees.locationId,
      })
      .from(employees)
      .where(
        and(eq(employees.id, ctx.employeeId), eq(employees.orgId, ctx.orgId)),
      )
      .limit(1);

    if (!emp) {
      throw new Error("Employee record not found");
    }

    // Build targeting filter: announcement targets "all", or targets employee's
    // department, location, or the employee specifically
    const targetConditions = [eq(announcements.targetAudience, "all")];

    if (emp.departmentId) {
      targetConditions.push(
        and(
          eq(announcements.targetAudience, "department"),
          sql`${announcements.targetDepartmentIds} @> ARRAY[${emp.departmentId}]::uuid[]`,
        )!,
      );
    }

    if (emp.locationId) {
      targetConditions.push(
        and(
          eq(announcements.targetAudience, "location"),
          sql`${announcements.targetLocationIds} @> ARRAY[${emp.locationId}]::uuid[]`,
        )!,
      );
    }

    targetConditions.push(
      and(
        eq(announcements.targetAudience, "specific"),
        sql`${announcements.targetEmployeeIds} @> ARRAY[${ctx.employeeId}]::uuid[]`,
      )!,
    );

    const baseConditions = [
      eq(announcements.orgId, ctx.orgId),
      eq(announcements.status, "published"),
      lte(announcements.publishAt, now),
      or(isNull(announcements.expiresAt), gte(announcements.expiresAt, now))!,
      or(...targetConditions)!,
    ];

    // Left join acknowledgments to determine read status
    const data = await db
      .select({
        id: announcements.id,
        title: announcements.title,
        content: announcements.content,
        targetAudience: announcements.targetAudience,
        priority: announcements.priority,
        isPinned: announcements.isPinned,
        publishAt: announcements.publishAt,
        expiresAt: announcements.expiresAt,
        requiresAcknowledgment: announcements.requiresAcknowledgment,
        createdAt: announcements.createdAt,
        acknowledgedAt: announcementAcknowledgments.acknowledgedAt,
      })
      .from(announcements)
      .leftJoin(
        announcementAcknowledgments,
        and(
          eq(announcementAcknowledgments.announcementId, announcements.id),
          eq(announcementAcknowledgments.employeeId, ctx.employeeId),
        ),
      )
      .where(and(...baseConditions))
      .orderBy(desc(announcements.isPinned), desc(announcements.publishAt))
      .limit(input.limit)
      .offset(input.offset);

    // Filter for unread only if requested
    const filtered = input.unreadOnly
      ? data.filter((a) => !a.acknowledgedAt)
      : data;

    // Get total count
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(announcements)
      .where(and(...baseConditions));

    return {
      data: filtered.map((a) => ({
        ...a,
        isAcknowledged: !!a.acknowledgedAt,
      })),
      total: Number(countResult?.count ?? 0),
    };
  },
);

// ---------------------------------------------------------------------------
// Get a single announcement
// ---------------------------------------------------------------------------

export const getAnnouncement = createAction(
  getAnnouncementSchema,
  async (input, ctx) => {
    const [announcement] = await db
      .select()
      .from(announcements)
      .where(
        and(
          eq(announcements.id, input.id),
          eq(announcements.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!announcement) {
      throw new Error("Announcement not found");
    }

    return announcement;
  },
);

// ---------------------------------------------------------------------------
// Create announcement (admin)
// ---------------------------------------------------------------------------

export const createAnnouncement = createAction(
  createAnnouncementSchema,
  async (input, ctx) => {
    const [announcement] = await db
      .insert(announcements)
      .values({
        title: input.title,
        content: input.content,
        targetAudience: input.targetAudience,
        targetDepartmentIds: input.targetDepartmentIds?.length
          ? input.targetDepartmentIds
          : null,
        targetLocationIds: input.targetLocationIds?.length
          ? input.targetLocationIds
          : null,
        targetEmployeeIds: input.targetEmployeeIds?.length
          ? input.targetEmployeeIds
          : null,
        priority: input.priority,
        isPinned: input.isPinned,
        showOnDashboard: input.showOnDashboard,
        publishAt: input.publishAt ? new Date(input.publishAt) : new Date(),
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        requiresAcknowledgment: input.requiresAcknowledgment,
        status: "draft",
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      })
      .returning();

    return announcement;
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Update announcement (admin, draft only)
// ---------------------------------------------------------------------------

export const updateAnnouncement = createAction(
  updateAnnouncementSchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    const [existing] = await db
      .select({ status: announcements.status })
      .from(announcements)
      .where(and(eq(announcements.id, id), eq(announcements.orgId, ctx.orgId)))
      .limit(1);

    if (!existing) {
      throw new Error("Announcement not found");
    }

    // Build update object
    const setValues: Record<string, unknown> = {};
    if (updates.title !== undefined) setValues.title = updates.title;
    if (updates.content !== undefined) setValues.content = updates.content;
    if (updates.targetAudience !== undefined)
      setValues.targetAudience = updates.targetAudience;
    if (updates.targetDepartmentIds !== undefined)
      setValues.targetDepartmentIds = updates.targetDepartmentIds.length
        ? updates.targetDepartmentIds
        : null;
    if (updates.targetLocationIds !== undefined)
      setValues.targetLocationIds = updates.targetLocationIds.length
        ? updates.targetLocationIds
        : null;
    if (updates.targetEmployeeIds !== undefined)
      setValues.targetEmployeeIds = updates.targetEmployeeIds.length
        ? updates.targetEmployeeIds
        : null;
    if (updates.priority !== undefined) setValues.priority = updates.priority;
    if (updates.isPinned !== undefined) setValues.isPinned = updates.isPinned;
    if (updates.showOnDashboard !== undefined)
      setValues.showOnDashboard = updates.showOnDashboard;
    if (updates.publishAt !== undefined)
      setValues.publishAt = new Date(updates.publishAt);
    if (updates.expiresAt !== undefined)
      setValues.expiresAt = updates.expiresAt
        ? new Date(updates.expiresAt)
        : null;
    if (updates.requiresAcknowledgment !== undefined)
      setValues.requiresAcknowledgment = updates.requiresAcknowledgment;

    const [updated] = await db
      .update(announcements)
      .set(setValues)
      .where(and(eq(announcements.id, id), eq(announcements.orgId, ctx.orgId)))
      .returning();

    return updated;
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Publish announcement
// ---------------------------------------------------------------------------

export const publishAnnouncement = createAction(
  publishAnnouncementSchema,
  async (input, ctx) => {
    const [existing] = await db
      .select({ status: announcements.status })
      .from(announcements)
      .where(
        and(
          eq(announcements.id, input.id),
          eq(announcements.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Announcement not found");
    }

    if (existing.status !== "draft") {
      throw new Error(`Cannot publish a ${existing.status} announcement`);
    }

    const [updated] = await db
      .update(announcements)
      .set({
        status: "published",
        publishedBy: ctx.userId,
      })
      .where(eq(announcements.id, input.id))
      .returning();

    return updated;
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Archive announcement
// ---------------------------------------------------------------------------

export const archiveAnnouncement = createAction(
  archiveAnnouncementSchema,
  async (input, ctx) => {
    const [existing] = await db
      .select({ status: announcements.status })
      .from(announcements)
      .where(
        and(
          eq(announcements.id, input.id),
          eq(announcements.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Announcement not found");
    }

    if (existing.status !== "published") {
      throw new Error(`Cannot archive a ${existing.status} announcement`);
    }

    const [updated] = await db
      .update(announcements)
      .set({ status: "archived" })
      .where(eq(announcements.id, input.id))
      .returning();

    return updated;
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Delete announcement (draft only)
// ---------------------------------------------------------------------------

export const deleteAnnouncement = createAction(
  deleteAnnouncementSchema,
  async (input, ctx) => {
    const [existing] = await db
      .select({ status: announcements.status })
      .from(announcements)
      .where(
        and(
          eq(announcements.id, input.id),
          eq(announcements.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Announcement not found");
    }

    if (existing.status !== "draft") {
      throw new Error("Only draft announcements can be deleted");
    }

    await db
      .delete(announcements)
      .where(eq(announcements.id, input.id));

    return { deleted: true };
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Acknowledge announcement (employee portal)
// ---------------------------------------------------------------------------

export const acknowledgeAnnouncement = createAction(
  acknowledgeAnnouncementSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    // Verify announcement exists and requires acknowledgment
    const [announcement] = await db
      .select({
        id: announcements.id,
        requiresAcknowledgment: announcements.requiresAcknowledgment,
        status: announcements.status,
      })
      .from(announcements)
      .where(
        and(
          eq(announcements.id, input.announcementId),
          eq(announcements.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!announcement) {
      throw new Error("Announcement not found");
    }

    if (announcement.status !== "published") {
      throw new Error("Can only acknowledge published announcements");
    }

    if (!announcement.requiresAcknowledgment) {
      throw new Error("This announcement does not require acknowledgment");
    }

    // Upsert — ignore conflict if already acknowledged
    const [ack] = await db
      .insert(announcementAcknowledgments)
      .values({
        announcementId: input.announcementId,
        employeeId: ctx.employeeId,
        orgId: ctx.orgId,
      })
      .onConflictDoNothing({
        target: [
          announcementAcknowledgments.announcementId,
          announcementAcknowledgments.employeeId,
        ],
      })
      .returning();

    return ack ?? { alreadyAcknowledged: true };
  },
);

// ---------------------------------------------------------------------------
// Get acknowledgment stats for an announcement (admin)
// ---------------------------------------------------------------------------

export const getAcknowledgmentStats = createAction(
  getAcknowledgmentStatsSchema,
  async (input, ctx) => {
    const [announcement] = await db
      .select()
      .from(announcements)
      .where(
        and(
          eq(announcements.id, input.announcementId),
          eq(announcements.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!announcement) {
      throw new Error("Announcement not found");
    }

    // Count total targeted employees
    let totalTargeted: number;

    if (announcement.targetAudience === "all") {
      const [result] = await db
        .select({ count: sql<number>`count(*)` })
        .from(employees)
        .where(
          and(
            eq(employees.orgId, ctx.orgId),
            eq(employees.employmentStatus, "active"),
            isNull(employees.deletedAt),
          ),
        );
      totalTargeted = Number(result?.count ?? 0);
    } else if (announcement.targetAudience === "specific") {
      totalTargeted = announcement.targetEmployeeIds?.length ?? 0;
    } else if (announcement.targetAudience === "department") {
      const deptIds = announcement.targetDepartmentIds ?? [];
      if (deptIds.length === 0) {
        totalTargeted = 0;
      } else {
        const [result] = await db
          .select({ count: sql<number>`count(*)` })
          .from(employees)
          .where(
            and(
              eq(employees.orgId, ctx.orgId),
              eq(employees.employmentStatus, "active"),
              isNull(employees.deletedAt),
              sql`${employees.departmentId} = ANY(${deptIds}::uuid[])`,
            ),
          );
        totalTargeted = Number(result?.count ?? 0);
      }
    } else {
      // location
      const locIds = announcement.targetLocationIds ?? [];
      if (locIds.length === 0) {
        totalTargeted = 0;
      } else {
        const [result] = await db
          .select({ count: sql<number>`count(*)` })
          .from(employees)
          .where(
            and(
              eq(employees.orgId, ctx.orgId),
              eq(employees.employmentStatus, "active"),
              isNull(employees.deletedAt),
              sql`${employees.locationId} = ANY(${locIds}::uuid[])`,
            ),
          );
        totalTargeted = Number(result?.count ?? 0);
      }
    }

    // Count acknowledged
    const [ackResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(announcementAcknowledgments)
      .where(eq(announcementAcknowledgments.announcementId, input.announcementId));

    const acknowledged = Number(ackResult?.count ?? 0);

    // Get list of who acknowledged
    const ackList = await db
      .select({
        employeeId: announcementAcknowledgments.employeeId,
        acknowledgedAt: announcementAcknowledgments.acknowledgedAt,
        firstName: employees.firstName,
        lastName: employees.lastName,
        employeeNumber: employees.employeeNumber,
      })
      .from(announcementAcknowledgments)
      .innerJoin(
        employees,
        eq(announcementAcknowledgments.employeeId, employees.id),
      )
      .where(eq(announcementAcknowledgments.announcementId, input.announcementId))
      .orderBy(desc(announcementAcknowledgments.acknowledgedAt));

    return {
      totalTargeted,
      acknowledged,
      rate: totalTargeted > 0 ? Math.round((acknowledged / totalTargeted) * 100) : 0,
      acknowledgments: ackList,
    };
  },
  { permission: "hr_employees.read" },
);
