# Schema Architecture Research: Multi-Module ERP on Supabase + Drizzle ORM

**Research Date:** February 3, 2026  
**Project:** Poultry Pro ERP  
**Tech Stack:** Supabase (Managed PostgreSQL) + Drizzle ORM + Next.js 16  
**Current State:** All tables in public schema

## Executive Summary

After comprehensive research into enterprise database architectures, Supabase limitations, and industry best practices, I recommend a **hybrid approach** that starts with module-organized schemas and provides migration path flexibility. This balances Supabase constraints with enterprise scalability needs.

## Key Findings

### Supabase Schema Limitations

1. **RLS Dependency on Public Schema**: Supabase's Row Level Security (RLS) system is optimized for the `public` schema
2. **Dashboard Limitations**: Supabase dashboard primarily surfaces tables in the `public` schema
3. **Auth Integration**: `auth.uid()` and JWT helper functions work seamlessly with public schema
4. **API Generation**: Auto-generated APIs focus on public schema by default
5. **No Hard Restrictions**: Multiple schemas are technically supported but with operational friction

### Drizzle ORM Multi-Schema Support

**Excellent Support** for PostgreSQL schemas:

```typescript
// Define schemas
export const hrSchema = pgSchema("hr");
export const productionSchema = pgSchema("production");
export const feedSchema = pgSchema("feed");

// Use in table definitions
export const employees = hrSchema.table('employees', {
  id: serial('id').primaryKey(),
  orgId: uuid('org_id').notNull(),
  // ...
});

export const batches = productionSchema.table('batches', {
  id: serial('id').primaryKey(),
  orgId: uuid('org_id').notNull(),
  // ...
});
```

**Cross-Schema Relations Work Seamlessly:**

```typescript
export const batchEmployees = productionSchema.table('batch_employees', {
  batchId: uuid('batch_id').references(() => batches.id),
  employeeId: uuid('employee_id').references(() => employees.id), // Cross-schema FK
});
```

### Multi-Tenancy Patterns Analysis

**Research shows three viable patterns for SaaS applications:**

1. **Row-Level Tenancy** (Current approach): `org_id` column + RLS policies
   - ✅ Cost-effective, simple deployment
   - ✅ Excellent for Supabase/RLS integration
   - ❌ Shared resources, complex queries at scale

2. **Database-per-Tenant**: Separate database per organization
   - ✅ Perfect isolation, customizable schemas
   - ❌ High cost, complex management, Supabase multi-db complexity

3. **Schema-per-Tenant**: Separate schema per organization
   - ✅ Good isolation, shared infrastructure
   - ❌ Limited by Supabase's public schema focus

### Enterprise ERP Schema Organization Research

**Analysis of Major ERPs:**

1. **SAP**: Uses module-based schemas (FI, CO, SD, MM, PP, HR)
2. **Odoo**: Single schema with module prefixes (account_, stock_, hr_)
3. **ERPNext**: Single schema with module-aware table naming
4. **Microsoft Dynamics**: Hybrid approach with company databases + module schemas

**Common Patterns:**
- Module separation for development organization
- Shared master data (companies, currencies, users)
- Cross-module integration tables
- Audit trails centralized or distributed

## Recommendations

### Phase 1: Optimized Public Schema Organization (Immediate - 0-3 months)

**Stick with public schema but organize systematically:**

```sql
-- Module-organized table naming
-- HR Module
CREATE TABLE public.hr_employees (...);
CREATE TABLE public.hr_departments (...);
CREATE TABLE public.hr_payroll (...);

-- Production Modules  
CREATE TABLE public.hatchery_batches (...);
CREATE TABLE public.broiler_flocks (...);
CREATE TABLE public.layer_flocks (...);
CREATE TABLE public.breeder_flocks (...);

-- Feed Module
CREATE TABLE public.feed_formulations (...);
CREATE TABLE public.feed_mill_production (...);

-- Processing
CREATE TABLE public.processing_batches (...);
CREATE TABLE public.processing_products (...);

-- Shared/Core
CREATE TABLE public.organizations (...);
CREATE TABLE public.users (...);
CREATE TABLE public.audit_logs (...);
```

**Benefits:**
- ✅ Full Supabase feature compatibility
- ✅ Optimal RLS performance
- ✅ Dashboard visibility
- ✅ Zero migration complexity
- ✅ Clear module organization through naming

**Implementation with Drizzle:**

```typescript
// /src/db/schema/index.ts
export * from './core';
export * from './hr';
export * from './production';
export * from './feed';
export * from './processing';

// /src/db/schema/hr.ts
export const hrEmployees = pgTable('hr_employees', {
  id: uuid('id').primaryKey().defaultRandom(),
  orgId: uuid('org_id').notNull().references(() => organizations.id),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  // ... other fields
}, (table) => ({
  orgIdIdx: index().on(table.orgId),
}));

// RLS Policies
-- Enable RLS
ALTER TABLE hr_employees ENABLE ROW LEVEL SECURITY;

-- Policy for multi-tenancy
CREATE POLICY "hr_employees_org_policy" ON hr_employees
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'org_id')::uuid = org_id)
WITH CHECK ((SELECT auth.jwt()->>'org_id')::uuid = org_id);
```

### Phase 2: Selective Module Schema Migration (6-12 months)

**Graduate high-volume or sensitive modules to dedicated schemas:**

```typescript
// Priority schemas to separate:
export const productionSchema = pgSchema("production");
export const feedSchema = pgSchema("feed");
export const auditSchema = pgSchema("audit");

// Keep in public for Supabase integration:
// - User management (auth integration)
// - Organizations (core tenant data)
// - Reporting/dashboard tables
// - Integration tables
```

**Migration Strategy:**

```sql
-- 1. Create new schema
CREATE SCHEMA production;

-- 2. Create tables in new schema
CREATE TABLE production.batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id),
  -- ... fields
);

-- 3. Migrate data
INSERT INTO production.batches 
SELECT * FROM public.production_batches;

-- 4. Update application gradually
-- 5. Drop old table when confirmed
```

### Phase 3: Full Multi-Schema Architecture (12+ months)

**Complete module separation with integration layer:**

```
Schemas:
├── public (core + auth integration)
│   ├── organizations
│   ├── users  
│   └── integration_views
├── hr (human resources)
├── production (hatchery, broiler, layer, breeder)
├── feed (formulations, mill operations)
├── processing (plant operations)
├── audit (centralized audit trail)
└── reporting (materialized views, aggregations)
```

## Multi-Tenancy Implementation

### Recommended Pattern: Enhanced Row-Level Security

```sql
-- 1. Org-based RLS on every table
CREATE POLICY "tenant_isolation" ON {table_name}
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'org_id')::uuid = org_id)
WITH CHECK ((SELECT auth.jwt()->>'org_id')::uuid = org_id);

-- 2. Performance optimization
CREATE INDEX CONCURRENTLY idx_{table}_org_id ON {table}(org_id);

-- 3. Application-level verification
CREATE OR REPLACE FUNCTION verify_org_access(target_org_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN (SELECT auth.jwt()->>'org_id')::uuid = target_org_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### Cross-Module Integration Pattern

```typescript
// Integration service pattern
export class ModuleIntegrationService {
  // Cross-module queries with explicit org_id
  async getEmployeeProductionStats(employeeId: string, orgId: string) {
    return await db
      .select()
      .from(hrEmployees)
      .innerJoin(productionBatches, 
        and(
          eq(productionBatches.supervisorId, hrEmployees.id),
          eq(productionBatches.orgId, orgId)
        )
      )
      .where(
        and(
          eq(hrEmployees.id, employeeId),
          eq(hrEmployees.orgId, orgId)
        )
      );
  }
}
```

## Migration Strategy

### Immediate Actions (Week 1-2)
1. Implement module-based table naming convention
2. Add comprehensive indexing on `org_id` columns
3. Standardize RLS policies across all tables
4. Create Drizzle schema organization by module

### Short-term (Month 1-3)
1. Implement audit logging infrastructure
2. Create cross-module integration service layer
3. Add performance monitoring for large tables
4. Develop migration tooling for future schema changes

### Medium-term (Month 3-12)
1. Migrate high-volume modules to dedicated schemas
2. Implement advanced RLS patterns for performance
3. Create materialized views for reporting
4. Develop schema management automation

### Long-term (Year 1+)
1. Evaluate database-per-tenant for enterprise customers
2. Implement advanced sharding if needed
3. Consider hybrid approaches for different customer tiers

## Performance Considerations

### RLS Optimization Patterns

```sql
-- 1. Use security definer functions for complex policies
CREATE OR REPLACE FUNCTION get_user_accessible_orgs()
RETURNS uuid[] AS $$
BEGIN
  -- Cache this result per session
  RETURN ARRAY[(SELECT auth.jwt()->>'org_id')::uuid];
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Optimize policies with explicit filters
CREATE POLICY "optimized_tenant_policy" ON large_table
FOR SELECT TO authenticated
USING (org_id = ANY(get_user_accessible_orgs()));

-- 3. Always include org_id in application queries
SELECT * FROM production_batches 
WHERE org_id = $1 AND status = 'active'; -- Explicit org_id filter
```

### Indexing Strategy

```sql
-- Multi-column indexes for common query patterns
CREATE INDEX CONCURRENTLY idx_batches_org_status_date 
ON production_batches(org_id, status, created_at);

CREATE INDEX CONCURRENTLY idx_employees_org_dept_active
ON hr_employees(org_id, department_id, is_active);
```

## Monitoring and Maintenance

### Key Metrics to Track
1. Query performance per module
2. RLS policy execution time
3. Cross-schema join performance
4. Storage growth per tenant
5. Connection pool usage

### Automation Requirements
1. Schema migration scripts
2. RLS policy deployment
3. Index maintenance
4. Tenant data archival
5. Performance baseline monitoring

## Risk Mitigation

### Technical Risks
- **RLS Performance**: Mitigate with proper indexing and query patterns
- **Cross-Schema Complexity**: Use integration services and proper abstractions
- **Supabase Limitations**: Maintain public schema compatibility layer

### Operational Risks  
- **Migration Complexity**: Phased approach with rollback capabilities
- **Data Isolation**: Comprehensive testing of RLS policies
- **Scalability**: Regular performance review and optimization

## Conclusion

The recommended hybrid approach provides:
1. **Immediate Value**: Work within Supabase strengths while organizing systematically
2. **Scalability Path**: Clear migration strategy to dedicated schemas as needed
3. **Risk Management**: Phased approach with proven fallback options
4. **Cost Optimization**: Efficient multi-tenancy with shared infrastructure

This architecture supports Poultry Pro's growth from startup to enterprise while maintaining operational simplicity and cost-effectiveness.