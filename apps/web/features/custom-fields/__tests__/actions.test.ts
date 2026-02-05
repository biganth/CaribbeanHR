import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  mockSelectSequence,
  mockInsertResult,
  mockUpdateResult,
  mockDeleteResult,
  resetMockDb,
  drizzleOperators,
} from "../../../test-utils";

// --- Hoisted mocks ---------------------------------------------------

const { mockWithAuth, mockRevalidatePath, mockDb, authMode } = await vi.hoisted(
  async () => {
    const { createMockDb } = await import("../../../test-utils/mock-db");
    const { createMockAuth } = await import("../../../test-utils/mock-auth");
    const mockDb = createMockDb();
    const { mockWithAuth, mockRevalidatePath, authMode } = createMockAuth();
    return { mockWithAuth, mockRevalidatePath, mockDb, authMode };
  },
);

// --- vi.mock calls ---------------------------------------------------

vi.mock("@poultry-pro/auth", () => ({
  withAuth: mockWithAuth,
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock("@poultry-pro/db", () => ({
  db: mockDb,
  customFieldDefinitions: {
    id: "id",
    orgId: "org_id",
    fieldName: "field_name",
    fieldKey: "field_key",
    fieldType: "field_type",
    options: "options",
    isRequired: "is_required",
    appliesTo: "applies_to",
    displayOrder: "display_order",
    isActive: "is_active",
    createdAt: "created_at",
    updatedAt: "updated_at",
  },
  customFieldValues: {
    id: "id",
    fieldDefinitionId: "field_definition_id",
    entityType: "entity_type",
    entityId: "entity_id",
    valueText: "value_text",
    valueNumber: "value_number",
    valueDate: "value_date",
    valueBoolean: "value_boolean",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------

import { createCustomField } from "../actions/create-custom-field";
import { listCustomFields } from "../actions/list-custom-fields";
import { updateCustomField } from "../actions/update-custom-field";
import { deleteCustomField } from "../actions/delete-custom-field";
import { getCustomFieldValues } from "../actions/get-custom-field-values";
import { saveCustomFieldValues } from "../actions/save-custom-field-values";

// --- Helpers ---------------------------------------------------------

function resetMocks() {
  resetMockDb(mockDb);
  mockRevalidatePath.mockClear();
  authMode.current = "success";
}

const VALID_UUID = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";
const VALID_UUID_2 = "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e";

// --- Tests -----------------------------------------------------------

describe("createCustomField", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await createCustomField({
      fieldName: "Shirt Size",
      fieldKey: "shirt_size",
      fieldType: "text",
    });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns fieldErrors when validation fails", async () => {
    const result = await createCustomField({
      fieldName: "",
      fieldKey: "",
      fieldType: "text",
    } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("validates field key format", async () => {
    const result = await createCustomField({
      fieldName: "Bad Key",
      fieldKey: "Bad-Key!",
      fieldType: "text",
    });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("requires options for select field type", async () => {
    const result = await createCustomField({
      fieldName: "Size",
      fieldKey: "size",
      fieldType: "select",
    });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("rejects duplicate field key within the same org", async () => {
    mockSelectSequence(mockDb, [{ id: "existing-field" }]);

    const result = await createCustomField({
      fieldName: "Shirt Size",
      fieldKey: "shirt_size",
      fieldType: "text",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("key already exists");
  });

  it("creates custom field successfully", async () => {
    const newField = {
      id: "cf-1",
      fieldName: "Shirt Size",
      fieldKey: "shirt_size",
      fieldType: "text",
      orgId: "org-456",
    };

    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [newField]);

    const result = await createCustomField({
      fieldName: "Shirt Size",
      fieldKey: "shirt_size",
      fieldType: "text",
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(newField);
  });

  it("creates select field with options successfully", async () => {
    const newField = {
      id: "cf-2",
      fieldName: "Department Type",
      fieldKey: "dept_type",
      fieldType: "select",
      options: ["Production", "Admin", "Sales"],
      orgId: "org-456",
    };

    mockSelectSequence(mockDb, []);
    mockInsertResult(mockDb, [newField]);

    const result = await createCustomField({
      fieldName: "Department Type",
      fieldKey: "dept_type",
      fieldType: "select",
      options: ["Production", "Admin", "Sales"],
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(newField);
  });
});

describe("listCustomFields", () => {
  beforeEach(resetMocks);

  it("returns Unauthorized when no session", async () => {
    authMode.current = "unauthorized";
    const result = await listCustomFields({});
    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });

  it("returns list with pagination", async () => {
    const rawRows = [
      {
        id: "1",
        fieldName: "Shirt Size",
        fieldKey: "shirt_size",
        fieldType: "text",
        options: null,
        isRequired: false,
        appliesTo: "employees",
        displayOrder: 0,
        isActive: true,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
    ];

    mockSelectSequence(mockDb, rawRows, [{ count: 1 }]);

    const result = await listCustomFields({ limit: 50, offset: 0 });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.data).toHaveLength(1);
      expect(result.data.data[0].fieldKey).toBe("shirt_size");
      expect(result.data.pagination.total).toBe(1);
    }
  });
});

describe("updateCustomField", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors for invalid UUID", async () => {
    const result = await updateCustomField({ id: "bad" } as any);
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when custom field not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await updateCustomField({
      id: VALID_UUID,
      fieldName: "Updated",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("updates custom field successfully", async () => {
    const existing = { id: VALID_UUID };
    const updated = { id: VALID_UUID, fieldName: "Updated Name" };

    mockSelectSequence(mockDb, [existing]);
    mockUpdateResult(mockDb, [updated]);

    const result = await updateCustomField({
      id: VALID_UUID,
      fieldName: "Updated Name",
    });

    expect(result.success).toBe(true);
    expect(result.data).toEqual(updated);
  });
});

describe("deleteCustomField", () => {
  beforeEach(resetMocks);

  it("returns fieldErrors for invalid UUID", async () => {
    const result = await deleteCustomField({ id: "bad" });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
  });

  it("returns error when custom field not found", async () => {
    mockSelectSequence(mockDb, []);

    const result = await deleteCustomField({ id: VALID_UUID });

    expect(result.success).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("hard deletes field even with existing values (cascade)", async () => {
    mockSelectSequence(mockDb, [{ id: VALID_UUID }], [{ count: 5 }]);
    mockDeleteResult(mockDb, [{ id: VALID_UUID }]);

    const result = await deleteCustomField({ id: VALID_UUID });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ id: VALID_UUID });
  });

  it("hard deletes field with no existing values", async () => {
    mockSelectSequence(mockDb, [{ id: VALID_UUID }], [{ count: 0 }]);
    mockDeleteResult(mockDb, [{ id: VALID_UUID }]);

    const result = await deleteCustomField({ id: VALID_UUID });

    expect(result.success).toBe(true);
  });
});

describe("getCustomFieldValues", () => {
  beforeEach(resetMocks);

  it("returns empty array when no definitions exist", async () => {
    mockSelectSequence(mockDb, []);

    const result = await getCustomFieldValues({
      entityType: "employees",
      entityId: VALID_UUID,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual([]);
    }
  });

  it("returns definitions with resolved values", async () => {
    const definitions = [
      {
        id: "def-1",
        fieldName: "Shirt Size",
        fieldKey: "shirt_size",
        fieldType: "text",
        options: null,
        isRequired: false,
        displayOrder: 0,
      },
      {
        id: "def-2",
        fieldName: "Years Experience",
        fieldKey: "years_exp",
        fieldType: "number",
        options: null,
        isRequired: false,
        displayOrder: 1,
      },
    ];

    const values = [
      {
        fieldDefinitionId: "def-1",
        valueText: "Large",
        valueNumber: null,
        valueDate: null,
        valueBoolean: null,
      },
      {
        fieldDefinitionId: "def-2",
        valueText: null,
        valueNumber: "5",
        valueDate: null,
        valueBoolean: null,
      },
    ];

    mockSelectSequence(mockDb, definitions, values);

    const result = await getCustomFieldValues({
      entityType: "employees",
      entityId: VALID_UUID,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(2);
      expect(result.data[0].value).toBe("Large");
      expect(result.data[1].value).toBe(5);
    }
  });

  it("returns null value when no value saved for a definition", async () => {
    const definitions = [
      {
        id: "def-1",
        fieldName: "Notes",
        fieldKey: "notes",
        fieldType: "text",
        options: null,
        isRequired: false,
        displayOrder: 0,
      },
    ];

    mockSelectSequence(mockDb, definitions, []);

    const result = await getCustomFieldValues({
      entityType: "employees",
      entityId: VALID_UUID,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data[0].value).toBeNull();
    }
  });
});

describe("saveCustomFieldValues", () => {
  beforeEach(resetMocks);

  it("returns zero saved when no values provided", async () => {
    const result = await saveCustomFieldValues({
      entityType: "employees",
      entityId: VALID_UUID,
      values: {},
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.saved).toBe(0);
    }
  });

  it("saves text value correctly", async () => {
    const definitions = [{ id: VALID_UUID, fieldType: "text" }];

    // Select definitions, then delete existing, then insert new
    mockSelectSequence(mockDb, definitions);

    const result = await saveCustomFieldValues({
      entityType: "employees",
      entityId: VALID_UUID_2,
      values: { [VALID_UUID]: "Hello" },
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.saved).toBe(1);
    }
  });

  it("skips null/empty values during save", async () => {
    const definitions = [
      { id: VALID_UUID, fieldType: "text" },
      { id: VALID_UUID_2, fieldType: "number" },
    ];

    mockSelectSequence(mockDb, definitions);

    const result = await saveCustomFieldValues({
      entityType: "employees",
      entityId: "c3d4e5f6-a7b8-4c9d-8e1f-2a3b4c5d6e70",
      values: {
        [VALID_UUID]: "Value",
        [VALID_UUID_2]: null,
      },
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.saved).toBe(1);
    }
  });
});
