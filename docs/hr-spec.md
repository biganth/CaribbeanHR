i'm not sure if we want to stick with next, might want to keep it simple with react but this is targeted as an enterprise app and i'm pretty sure we want to go with a separate backend, maybe with go,a monorepo structure with pnpm workspaces, go into plan mode and give me some advice, we are focusing on the hr module at first, here is some base info on that, we r using the supabase for the back end with supabase auth and only google login limited to a particular set of workspace domains # HR System POC - Technical Specification

## Overview

A BambooHR-equivalent HR management system for international (non-US) companies, built on Supabase (PostgreSQL) with multi-factor authentication.

**Target Market:** Barbados / Caribbean companies
**Database:** PostgreSQL via Supabase
**Authentication:** Supabase Auth with MFA
**Core Features:** 5 modules

---

## Authentication Architecture

### Overview

Authentication uses **Google OAuth only** via Supabase Auth. The company uses Google Workspace for business email, so all users authenticate with their company Google accounts. No email/password sign-up is allowed.

### Security Layers

**Layer 1: Google OAuth Internal App (Primary)**
- Configure the Google Cloud OAuth app as "Internal" user type
- This restricts authentication to ONLY users within the company's Google Workspace organization
- Anyone with a personal Gmail or different organization domain cannot even initiate sign-in
- No Google verification process required for internal apps

**Layer 2: Database Domain Validation (Backup)**
- A BEFORE INSERT trigger on `auth.users` validates email domain
- Rejects any email not matching the allowed company domain(s)
- Provides defense-in-depth even if Google config is misconfigured

**Layer 3: Role-Based Access Control**
- Users cannot self-register—must exist in database first
- Roles determine what data/features each user can access
- HR admins cannot see each other's salary; employees cannot see HR admin features
- Single application with conditional UI rendering based on role

### Google Cloud Console Setup

```
1. Go to Google Cloud Console → APIs & Services → OAuth consent screen
2. Select "Internal" for User Type (CRITICAL - this restricts to your domain only)
3. Fill in App name, support email, developer contact
4. No scopes verification needed for internal apps
5. Go to Credentials → Create OAuth Client ID
6. Select "Web application"
7. Add authorized redirect URI: https://your-project.supabase.co/auth/v1/callback
8. Copy Client ID and Client Secret to Supabase Dashboard
```

### Supabase Dashboard Configuration

```
1. Authentication → Providers → Google → Enable
2. Paste Client ID and Client Secret from Google Cloud
3. Authentication → URL Configuration:
   - Site URL: https://your-app-domain.com
   - Redirect URLs: https://your-app-domain.com/auth/callback
4. Authentication → Settings:
   - Disable "Enable email confirmations" (not needed with OAuth)
   - Disable "Enable email signup" (prevent non-OAuth registration)
```

### Supabase Auth Configuration

```sql
-- Supabase manages auth.users internally
-- We extend it with a profiles table

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'employee' CHECK (role IN ('super_admin', 'admin', 'hr_manager', 'manager', 'employee')),
    avatar_url TEXT,
    last_login_at TIMESTAMPTZ,
    login_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Allowed email domains (for multi-domain companies or future expansion)
CREATE TABLE public.allowed_domains (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    domain TEXT NOT NULL UNIQUE, -- e.g., 'companyname.com.bb' or 'companyname.com'
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insert your company domain(s)
-- INSERT INTO public.allowed_domains (domain) VALUES ('yourcompany.com.bb');

-- CRITICAL: Domain validation trigger (Layer 2 security)
CREATE OR REPLACE FUNCTION public.validate_email_domain()
RETURNS TRIGGER AS $
DECLARE
    v_email_domain TEXT;
    v_is_allowed BOOLEAN;
BEGIN
    -- Extract domain from email
    v_email_domain := split_part(NEW.email, '@', 2);
    
    -- Check if domain is in allowed list
    SELECT EXISTS (
        SELECT 1 FROM public.allowed_domains 
        WHERE domain = v_email_domain 
        AND is_active = true
    ) INTO v_is_allowed;
    
    IF NOT v_is_allowed THEN
        -- Reject the insert - user will see a generic auth error
        RAISE EXCEPTION 'Email domain not authorized for this application';
        RETURN NULL;
    END IF;
    
    RETURN NEW;
END;
$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply BEFORE insert to catch unauthorized domains
CREATE TRIGGER trg_validate_email_domain
    BEFORE INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.validate_email_domain();

-- Trigger to create profile after successful auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $
DECLARE
    v_employee_id UUID;
BEGIN
    -- Try to find matching employee by email
    SELECT id INTO v_employee_id 
    FROM public.employees 
    WHERE work_email = NEW.email;
    
    -- Create profile linked to employee (if found)
    INSERT INTO public.profiles (id, email, employee_id, avatar_url)
    VALUES (
        NEW.id, 
        NEW.email,
        v_employee_id,
        NEW.raw_user_meta_data->>'avatar_url' -- Google profile picture
    );
    
    RETURN NEW;
END;
$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Session/login tracking
CREATE TABLE public.login_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    ip_address INET,
    user_agent TEXT,
    login_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_login_history_user_id ON public.login_history(user_id);
CREATE INDEX idx_login_history_date ON public.login_history(login_at);

-- Function to log successful logins (call from app after OAuth callback)
CREATE OR REPLACE FUNCTION public.log_user_login(
    p_ip_address INET DEFAULT NULL,
    p_user_agent TEXT DEFAULT NULL
)
RETURNS VOID AS $
BEGIN
    -- Log the login
    INSERT INTO public.login_history (user_id, ip_address, user_agent)
    VALUES (auth.uid(), p_ip_address, p_user_agent);
    
    -- Update profile
    UPDATE public.profiles
    SET 
        last_login_at = NOW(),
        login_count = login_count + 1
    WHERE id = auth.uid();
END;
$ LANGUAGE plpgsql SECURITY DEFINER;
```

### Frontend OAuth Implementation

```typescript
// lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
)

// Sign in with Google (only option)
export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: {
        // Request offline access for refresh tokens
        access_type: 'offline',
        prompt: 'consent',
        // Only request what we need
        hd: 'yourcompany.com.bb' // OPTIONAL: Hint to Google to show only this domain
      }
    }
  })
  
  return { data, error }
}

// Sign out
export async function signOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}

// Get current session
export async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession()
  return { session, error }
}

// Auth callback handler (pages/auth/callback.ts or app/auth/callback/route.ts)
export async function handleAuthCallback() {
  const { data: { session }, error } = await supabase.auth.getSession()
  
  if (session) {
    // Log the successful login
    await supabase.rpc('log_user_login', {
      p_ip_address: null, // Can be passed from server-side
      p_user_agent: navigator.userAgent
    })
  }
  
  return { session, error }
}
```

### Admin vs Employee Access (No Separate Subdomain Needed)

The same application serves both admin/HR users and employees. Access is controlled through:

1. **Role-Based UI Rendering**: Components check user role before displaying
2. **Protected Routes**: Middleware redirects unauthorized role access
3. **RLS Policies**: Database refuses to return data user shouldn't see

```typescript
// middleware.ts - Route protection example
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()
  const supabase = createMiddlewareClient({ req, res })
  
  const { data: { session } } = await supabase.auth.getSession()
  
  // Not logged in - redirect to login
  if (!session) {
    return NextResponse.redirect(new URL('/login', req.url))
  }
  
  // Check role for admin routes
  if (req.nextUrl.pathname.startsWith('/admin') || 
      req.nextUrl.pathname.startsWith('/hr')) {
    
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()
    
    const adminRoles = ['super_admin', 'admin', 'hr_manager']
    
    if (!profile || !adminRoles.includes(profile.role)) {
      // Employee trying to access admin area - redirect to employee portal
      return NextResponse.redirect(new URL('/portal', req.url))
    }
  }
  
  return res
}

export const config = {
  matcher: ['/admin/:path*', '/hr/:path*', '/portal/:path*']
}
```

```typescript
// components/RoleGate.tsx - Component-level protection
'use client'
import { useProfile } from '@/hooks/useProfile'

type AllowedRoles = ('super_admin' | 'admin' | 'hr_manager' | 'manager' | 'employee')[]

export function RoleGate({ 
  children, 
  allowedRoles,
  fallback = null 
}: { 
  children: React.ReactNode
  allowedRoles: AllowedRoles
  fallback?: React.ReactNode
}) {
  const { profile, loading } = useProfile()
  
  if (loading) return null
  if (!profile || !allowedRoles.includes(profile.role)) return fallback
  
  return <>{children}</>
}

// Usage in components:
// <RoleGate allowedRoles={['super_admin', 'admin', 'hr_manager']}>
//   <SalaryManagement />
// </RoleGate>
```

### Role-Based Access Control (RBAC)

```sql
CREATE TABLE public.permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    module TEXT NOT NULL CHECK (module IN ('employees', 'time_off', 'onboarding', 'documents', 'reports', 'settings')),
    action TEXT NOT NULL CHECK (action IN ('create', 'read', 'update', 'delete', 'approve', 'export')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'hr_manager', 'manager', 'employee')),
    permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(role, permission_id)
);

CREATE INDEX idx_role_permissions_role ON public.role_permissions(role);
```

---

## Feature 1: Employee Database & Records Management

### Synopsis

Central repository for all employee information including personal data, employment history, job details, compensation, and organizational structure. Supports custom fields for Barbados-specific requirements (NIS numbers, tax IDs, etc.).

### Database Schema

```sql
-- Core employee record
CREATE TABLE public.employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Personal Information
    employee_number TEXT UNIQUE NOT NULL,
    first_name TEXT NOT NULL,
    middle_name TEXT,
    last_name TEXT NOT NULL,
    preferred_name TEXT,
    date_of_birth DATE,
    gender TEXT CHECK (gender IN ('male', 'female', 'non_binary', 'prefer_not_to_say', 'other')),
    marital_status TEXT CHECK (marital_status IN ('single', 'married', 'divorced', 'widowed', 'separated', 'domestic_partnership')),
    nationality TEXT,
    
    -- Contact Information
    personal_email TEXT,
    work_email TEXT NOT NULL UNIQUE,
    personal_phone TEXT,
    work_phone TEXT,
    mobile_phone TEXT,
    
    -- Address
    address_line_1 TEXT,
    address_line_2 TEXT,
    city TEXT,
    parish TEXT, -- Barbados uses parishes instead of states
    postal_code TEXT,
    country TEXT NOT NULL DEFAULT 'Barbados',
    
    -- Employment Details
    hire_date DATE NOT NULL,
    original_hire_date DATE, -- For rehires
    termination_date DATE,
    employment_status TEXT NOT NULL DEFAULT 'active' CHECK (employment_status IN ('active', 'inactive', 'terminated', 'on_leave', 'suspended')),
    employment_type TEXT NOT NULL CHECK (employment_type IN ('full_time', 'part_time', 'contract', 'temporary', 'intern')),
    
    -- Job Information
    job_title TEXT NOT NULL,
    department_id UUID REFERENCES public.departments(id),
    division_id UUID REFERENCES public.divisions(id),
    location_id UUID REFERENCES public.locations(id),
    reports_to UUID REFERENCES public.employees(id),
    
    -- Compensation (stored in local currency - BBD)
    salary_amount DECIMAL(12, 2),
    salary_currency TEXT NOT NULL DEFAULT 'BBD',
    pay_frequency TEXT CHECK (pay_frequency IN ('weekly', 'bi_weekly', 'semi_monthly', 'monthly')),
    pay_type TEXT CHECK (pay_type IN ('salary', 'hourly')),
    hourly_rate DECIMAL(10, 2),
    
    -- Barbados-Specific Fields
    national_id TEXT, -- National Registration Number
    nis_number TEXT, -- National Insurance Scheme
    tax_id TEXT, -- Barbados Revenue Authority Tax ID
    work_permit_number TEXT,
    work_permit_expiry DATE,
    
    -- Emergency Contact
    emergency_contact_name TEXT,
    emergency_contact_relationship TEXT,
    emergency_contact_phone TEXT,
    
    -- System Fields
    profile_photo_url TEXT,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id)
);

-- Indexes for common queries
CREATE INDEX idx_employees_department ON public.employees(department_id);
CREATE INDEX idx_employees_reports_to ON public.employees(reports_to);
CREATE INDEX idx_employees_status ON public.employees(employment_status);
CREATE INDEX idx_employees_hire_date ON public.employees(hire_date);
CREATE INDEX idx_employees_employee_number ON public.employees(employee_number);
CREATE INDEX idx_employees_work_email ON public.employees(work_email);

-- Departments
CREATE TABLE public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE,
    description TEXT,
    parent_department_id UUID REFERENCES public.departments(id),
    department_head_id UUID REFERENCES public.employees(id),
    cost_center TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_departments_parent ON public.departments(parent_department_id);

-- Divisions (higher level grouping)
CREATE TABLE public.divisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE,
    description TEXT,
    division_head_id UUID REFERENCES public.employees(id),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Office Locations
CREATE TABLE public.locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    address_line_1 TEXT,
    address_line_2 TEXT,
    city TEXT,
    parish TEXT,
    postal_code TEXT,
    country TEXT NOT NULL DEFAULT 'Barbados',
    phone TEXT,
    timezone TEXT NOT NULL DEFAULT 'America/Barbados',
    is_headquarters BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Employment History (tracks promotions, transfers, etc.)
CREATE TABLE public.employment_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    effective_date DATE NOT NULL,
    change_type TEXT NOT NULL CHECK (change_type IN ('hire', 'promotion', 'demotion', 'transfer', 'title_change', 'department_change', 'salary_change', 'status_change', 'termination', 'rehire')),
    
    -- Previous values
    previous_job_title TEXT,
    previous_department_id UUID REFERENCES public.departments(id),
    previous_location_id UUID REFERENCES public.locations(id),
    previous_reports_to UUID REFERENCES public.employees(id),
    previous_salary DECIMAL(12, 2),
    previous_employment_status TEXT,
    
    -- New values
    new_job_title TEXT,
    new_department_id UUID REFERENCES public.departments(id),
    new_location_id UUID REFERENCES public.locations(id),
    new_reports_to UUID REFERENCES public.employees(id),
    new_salary DECIMAL(12, 2),
    new_employment_status TEXT,
    
    -- Metadata
    reason TEXT,
    notes TEXT,
    approved_by UUID REFERENCES auth.users(id),
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_employment_history_employee ON public.employment_history(employee_id);
CREATE INDEX idx_employment_history_date ON public.employment_history(effective_date);

-- Custom Fields (for extensibility)
CREATE TABLE public.custom_field_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    field_name TEXT NOT NULL,
    field_key TEXT NOT NULL UNIQUE, -- snake_case identifier
    field_type TEXT NOT NULL CHECK (field_type IN ('text', 'number', 'date', 'boolean', 'select', 'multi_select', 'url', 'email', 'phone')),
    options JSONB, -- For select/multi_select types
    is_required BOOLEAN NOT NULL DEFAULT false,
    applies_to TEXT NOT NULL DEFAULT 'employees' CHECK (applies_to IN ('employees', 'departments', 'locations')),
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.custom_field_values (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    field_definition_id UUID NOT NULL REFERENCES public.custom_field_definitions(id) ON DELETE CASCADE,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('employees', 'departments', 'locations')),
    entity_id UUID NOT NULL,
    value_text TEXT,
    value_number DECIMAL(15, 4),
    value_date DATE,
    value_boolean BOOLEAN,
    value_json JSONB, -- For multi_select
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_custom_field_values_entity ON public.custom_field_values(entity_type, entity_id);
CREATE INDEX idx_custom_field_values_field ON public.custom_field_values(field_definition_id);
```

### Row Level Security (RLS) Policies

```sql
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

-- Employees can view their own record
CREATE POLICY employees_select_own ON public.employees
    FOR SELECT
    USING (
        id = (SELECT employee_id FROM public.profiles WHERE id = auth.uid())
    );

-- Managers can view their direct reports
CREATE POLICY employees_select_reports ON public.employees
    FOR SELECT
    USING (
        reports_to = (SELECT employee_id FROM public.profiles WHERE id = auth.uid())
    );

-- HR and Admins can view all
CREATE POLICY employees_select_hr ON public.employees
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('super_admin', 'admin', 'hr_manager')
        )
    );

-- HR and Admins can insert/update
CREATE POLICY employees_insert_hr ON public.employees
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('super_admin', 'admin', 'hr_manager')
        )
    );

CREATE POLICY employees_update_hr ON public.employees
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('super_admin', 'admin', 'hr_manager')
        )
    );
```

---

## Feature 2: Time Off / Leave Management

### Synopsis

Complete leave management system supporting multiple leave types (vacation, sick, personal, Barbados public holidays), accrual calculations, request/approval workflows, balance tracking, and calendar visualization. Configurable for Barbados labor law requirements.

### Database Schema

```sql
-- Leave/Time Off Policy Types
CREATE TABLE public.time_off_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    
    -- Policy Configuration
    policy_type TEXT NOT NULL CHECK (policy_type IN ('vacation', 'sick', 'personal', 'bereavement', 'maternity', 'paternity', 'unpaid', 'public_holiday', 'compensatory', 'other')),
    
    -- Accrual Settings
    accrual_type TEXT NOT NULL CHECK (accrual_type IN ('none', 'annual', 'monthly', 'bi_weekly', 'weekly', 'per_pay_period', 'hours_worked')),
    accrual_amount DECIMAL(10, 4) NOT NULL DEFAULT 0, -- Days or hours accrued per period
    accrual_unit TEXT NOT NULL DEFAULT 'days' CHECK (accrual_unit IN ('days', 'hours')),
    accrual_start_date TEXT CHECK (accrual_start_date IN ('hire_date', 'calendar_year', 'fiscal_year', 'custom')),
    
    -- Limits
    max_balance DECIMAL(10, 2), -- Maximum that can be accrued
    max_carryover DECIMAL(10, 2), -- Maximum that can roll over to next year
    carryover_expiry_months INTEGER, -- Months before carryover expires (NULL = never)
    min_increment DECIMAL(10, 2) NOT NULL DEFAULT 0.5, -- Minimum request increment (0.5 = half day)
    
    -- Waiting Period
    waiting_period_days INTEGER DEFAULT 0, -- Days before policy is available to new hires
    
    -- Request Settings
    requires_approval BOOLEAN NOT NULL DEFAULT true,
    requires_documentation BOOLEAN NOT NULL DEFAULT false,
    min_notice_days INTEGER DEFAULT 0, -- Advance notice required
    max_consecutive_days INTEGER, -- Maximum days in a single request
    
    -- Pay Settings
    is_paid BOOLEAN NOT NULL DEFAULT true,
    pay_percentage DECIMAL(5, 2) DEFAULT 100.00, -- Percentage of regular pay
    
    -- Barbados Specific
    is_statutory BOOLEAN NOT NULL DEFAULT false, -- Required by Barbados labor law
    statutory_minimum DECIMAL(10, 2), -- Legal minimum if statutory
    
    -- Display
    color_hex TEXT DEFAULT '#3B82F6',
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Employee Time Off Balances
CREATE TABLE public.time_off_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    policy_id UUID NOT NULL REFERENCES public.time_off_policies(id) ON DELETE CASCADE,
    
    -- Current Period
    balance_year INTEGER NOT NULL,
    
    -- Balances
    opening_balance DECIMAL(10, 2) NOT NULL DEFAULT 0,
    accrued DECIMAL(10, 2) NOT NULL DEFAULT 0,
    used DECIMAL(10, 2) NOT NULL DEFAULT 0,
    pending DECIMAL(10, 2) NOT NULL DEFAULT 0, -- Approved but not yet taken
    adjustment DECIMAL(10, 2) NOT NULL DEFAULT 0, -- Manual adjustments
    carryover_from_previous DECIMAL(10, 2) NOT NULL DEFAULT 0,
    carryover_expired DECIMAL(10, 2) NOT NULL DEFAULT 0,
    
    -- Calculated field (can also be computed)
    current_balance DECIMAL(10, 2) GENERATED ALWAYS AS (
        opening_balance + accrued + adjustment + carryover_from_previous - used - pending - carryover_expired
    ) STORED,
    
    last_accrual_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    UNIQUE(employee_id, policy_id, balance_year)
);

CREATE INDEX idx_time_off_balances_employee ON public.time_off_balances(employee_id);
CREATE INDEX idx_time_off_balances_year ON public.time_off_balances(balance_year);

-- Balance Adjustment History
CREATE TABLE public.time_off_balance_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    balance_id UUID NOT NULL REFERENCES public.time_off_balances(id) ON DELETE CASCADE,
    adjustment_type TEXT NOT NULL CHECK (adjustment_type IN ('manual', 'accrual', 'carryover', 'expiry', 'correction', 'payout')),
    amount DECIMAL(10, 2) NOT NULL, -- Positive or negative
    previous_balance DECIMAL(10, 2) NOT NULL,
    new_balance DECIMAL(10, 2) NOT NULL,
    reason TEXT,
    effective_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_balance_adjustments_balance ON public.time_off_balance_adjustments(balance_id);

-- Time Off Requests
CREATE TABLE public.time_off_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    policy_id UUID NOT NULL REFERENCES public.time_off_policies(id),
    
    -- Request Details
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    start_half TEXT CHECK (start_half IN ('full', 'first_half', 'second_half')),
    end_half TEXT CHECK (end_half IN ('full', 'first_half', 'second_half')),
    total_days DECIMAL(10, 2) NOT NULL,
    total_hours DECIMAL(10, 2),
    
    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('draft', 'pending', 'approved', 'denied', 'cancelled', 'withdrawn')),
    
    -- Employee Notes
    employee_notes TEXT,
    
    -- Approval
    approver_id UUID REFERENCES public.employees(id),
    approver_notes TEXT,
    approved_at TIMESTAMPTZ,
    denied_at TIMESTAMPTZ,
    
    -- Documentation
    documentation_url TEXT,
    
    -- Cancellation
    cancelled_at TIMESTAMPTZ,
    cancelled_by UUID REFERENCES auth.users(id),
    cancellation_reason TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_time_off_requests_employee ON public.time_off_requests(employee_id);
CREATE INDEX idx_time_off_requests_dates ON public.time_off_requests(start_date, end_date);
CREATE INDEX idx_time_off_requests_status ON public.time_off_requests(status);
CREATE INDEX idx_time_off_requests_approver ON public.time_off_requests(approver_id);

-- Request Approval History
CREATE TABLE public.time_off_approval_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES public.time_off_requests(id) ON DELETE CASCADE,
    action TEXT NOT NULL CHECK (action IN ('submitted', 'approved', 'denied', 'cancelled', 'withdrawn', 'escalated', 'delegated')),
    actor_id UUID NOT NULL REFERENCES auth.users(id),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_approval_history_request ON public.time_off_approval_history(request_id);

-- Public Holidays (Barbados)
CREATE TABLE public.public_holidays (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    date DATE NOT NULL,
    year INTEGER NOT NULL,
    is_observed BOOLEAN NOT NULL DEFAULT true, -- If it falls on weekend, is it observed on Monday?
    observed_date DATE, -- Actual observed date if different
    country TEXT NOT NULL DEFAULT 'Barbados',
    is_mandatory BOOLEAN NOT NULL DEFAULT true, -- Employer must give off
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    UNIQUE(name, year, country)
);

CREATE INDEX idx_public_holidays_date ON public.public_holidays(date);
CREATE INDEX idx_public_holidays_year ON public.public_holidays(year);

-- Who's Out View (Materialized for performance)
CREATE TABLE public.time_off_calendar (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    request_id UUID REFERENCES public.time_off_requests(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    policy_id UUID REFERENCES public.time_off_policies(id),
    day_portion TEXT NOT NULL DEFAULT 'full' CHECK (day_portion IN ('full', 'first_half', 'second_half')),
    is_public_holiday BOOLEAN NOT NULL DEFAULT false,
    public_holiday_id UUID REFERENCES public.public_holidays(id),
    
    UNIQUE(employee_id, date, day_portion)
);

CREATE INDEX idx_time_off_calendar_date ON public.time_off_calendar(date);
CREATE INDEX idx_time_off_calendar_employee ON public.time_off_calendar(employee_id);
```

### Accrual Calculation Function

```sql
-- Function to calculate and apply accruals
CREATE OR REPLACE FUNCTION calculate_time_off_accrual(
    p_employee_id UUID,
    p_policy_id UUID,
    p_as_of_date DATE DEFAULT CURRENT_DATE
)
RETURNS DECIMAL AS $
DECLARE
    v_policy RECORD;
    v_employee RECORD;
    v_balance RECORD;
    v_accrual_amount DECIMAL(10, 4);
    v_periods_since_last INTEGER;
BEGIN
    -- Get policy details
    SELECT * INTO v_policy FROM public.time_off_policies WHERE id = p_policy_id;
    
    -- Get employee hire date
    SELECT * INTO v_employee FROM public.employees WHERE id = p_employee_id;
    
    -- Check waiting period
    IF (p_as_of_date - v_employee.hire_date) < v_policy.waiting_period_days THEN
        RETURN 0;
    END IF;
    
    -- Get current balance record
    SELECT * INTO v_balance 
    FROM public.time_off_balances 
    WHERE employee_id = p_employee_id 
    AND policy_id = p_policy_id 
    AND balance_year = EXTRACT(YEAR FROM p_as_of_date);
    
    -- Calculate based on accrual type
    CASE v_policy.accrual_type
        WHEN 'annual' THEN
            v_accrual_amount := v_policy.accrual_amount;
        WHEN 'monthly' THEN
            v_periods_since_last := EXTRACT(MONTH FROM AGE(p_as_of_date, COALESCE(v_balance.last_accrual_date, v_employee.hire_date)));
            v_accrual_amount := v_policy.accrual_amount * v_periods_since_last;
        WHEN 'bi_weekly' THEN
            v_periods_since_last := (p_as_of_date - COALESCE(v_balance.last_accrual_date, v_employee.hire_date)) / 14;
            v_accrual_amount := v_policy.accrual_amount * v_periods_since_last;
        ELSE
            v_accrual_amount := 0;
    END CASE;
    
    -- Apply max balance cap
    IF v_policy.max_balance IS NOT NULL THEN
        v_accrual_amount := LEAST(v_accrual_amount, v_policy.max_balance - COALESCE(v_balance.current_balance, 0));
    END IF;
    
    RETURN GREATEST(v_accrual_amount, 0);
END;
$ LANGUAGE plpgsql;
```

### RLS Policies

```sql
ALTER TABLE public.time_off_requests ENABLE ROW LEVEL SECURITY;

-- Employees can view their own requests
CREATE POLICY time_off_requests_select_own ON public.time_off_requests
    FOR SELECT
    USING (
        employee_id = (SELECT employee_id FROM public.profiles WHERE id = auth.uid())
    );

-- Managers can view their team's requests
CREATE POLICY time_off_requests_select_manager ON public.time_off_requests
    FOR SELECT
    USING (
        employee_id IN (
            SELECT id FROM public.employees 
            WHERE reports_to = (SELECT employee_id FROM public.profiles WHERE id = auth.uid())
        )
    );

-- HR can view all
CREATE POLICY time_off_requests_select_hr ON public.time_off_requests
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('super_admin', 'admin', 'hr_manager')
        )
    );

-- Employees can create their own requests
CREATE POLICY time_off_requests_insert_own ON public.time_off_requests
    FOR INSERT
    WITH CHECK (
        employee_id = (SELECT employee_id FROM public.profiles WHERE id = auth.uid())
    );

-- Managers can update (approve/deny) their team's requests
CREATE POLICY time_off_requests_update_manager ON public.time_off_requests
    FOR UPDATE
    USING (
        employee_id IN (
            SELECT id FROM public.employees 
            WHERE reports_to = (SELECT employee_id FROM public.profiles WHERE id = auth.uid())
        )
        OR EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('super_admin', 'admin', 'hr_manager')
        )
    );
```

---

## Feature 3: Onboarding

### Synopsis

Structured onboarding workflow system with customizable task templates, document collection, e-signatures, pre-boarding capabilities, progress tracking, and automated notifications. Supports multiple onboarding tracks based on role/department.

### Database Schema

```sql
-- Onboarding Templates (blueprints for different roles/departments)
CREATE TABLE public.onboarding_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    
    -- Targeting
    department_id UUID REFERENCES public.departments(id), -- NULL = all departments
    job_title_pattern TEXT, -- Regex pattern or NULL for all
    employment_type TEXT CHECK (employment_type IN ('full_time', 'part_time', 'contract', 'temporary', 'intern')),
    
    -- Settings
    is_default BOOLEAN NOT NULL DEFAULT false,
    days_before_start INTEGER DEFAULT 7, -- When to begin pre-boarding
    estimated_completion_days INTEGER DEFAULT 30,
    
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_onboarding_templates_department ON public.onboarding_templates(department_id);

-- Task Templates (tasks within an onboarding template)
CREATE TABLE public.onboarding_task_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id UUID NOT NULL REFERENCES public.onboarding_templates(id) ON DELETE CASCADE,
    
    -- Task Details
    name TEXT NOT NULL,
    description TEXT,
    instructions TEXT, -- Detailed instructions in markdown
    
    -- Categorization
    category TEXT NOT NULL CHECK (category IN ('paperwork', 'it_setup', 'training', 'introduction', 'compliance', 'benefits', 'equipment', 'other')),
    
    -- Timing
    phase TEXT NOT NULL CHECK (phase IN ('pre_boarding', 'day_one', 'first_week', 'first_month', 'ongoing')),
    due_day_offset INTEGER NOT NULL DEFAULT 0, -- Days relative to start date (negative = before)
    
    -- Assignment
    assigned_to_type TEXT NOT NULL CHECK (assigned_to_type IN ('new_hire', 'manager', 'hr', 'it', 'specific_employee', 'buddy')),
    assigned_to_employee_id UUID REFERENCES public.employees(id), -- If specific_employee
    
    -- Requirements
    requires_signature BOOLEAN NOT NULL DEFAULT false,
    requires_document_upload BOOLEAN NOT NULL DEFAULT false,
    required_document_types TEXT[], -- Array of expected document types
    is_required BOOLEAN NOT NULL DEFAULT true,
    
    -- Related Document
    document_template_id UUID REFERENCES public.document_templates(id),
    
    -- Ordering
    display_order INTEGER NOT NULL DEFAULT 0,
    depends_on_task_id UUID REFERENCES public.onboarding_task_templates(id), -- Task dependency
    
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_task_templates_template ON public.onboarding_task_templates(template_id);
CREATE INDEX idx_task_templates_phase ON public.onboarding_task_templates(phase);

-- Active Onboarding Sessions (instance of template for specific employee)
CREATE TABLE public.onboarding_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    template_id UUID NOT NULL REFERENCES public.onboarding_templates(id),
    
    -- Dates
    start_date DATE NOT NULL, -- Employee's actual start date
    expected_completion_date DATE,
    actual_completion_date DATE,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'pre_boarding', 'in_progress', 'completed', 'cancelled')),
    
    -- Assigned People
    hr_contact_id UUID REFERENCES public.employees(id),
    buddy_id UUID REFERENCES public.employees(id),
    
    -- Progress
    total_tasks INTEGER NOT NULL DEFAULT 0,
    completed_tasks INTEGER NOT NULL DEFAULT 0,
    progress_percentage DECIMAL(5, 2) GENERATED ALWAYS AS (
        CASE WHEN total_tasks > 0 THEN (completed_tasks::DECIMAL / total_tasks * 100) ELSE 0 END
    ) STORED,
    
    -- Notes
    notes TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_onboarding_sessions_employee ON public.onboarding_sessions(employee_id);
CREATE INDEX idx_onboarding_sessions_status ON public.onboarding_sessions(status);

-- Individual Onboarding Tasks (instances)
CREATE TABLE public.onboarding_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.onboarding_sessions(id) ON DELETE CASCADE,
    task_template_id UUID REFERENCES public.onboarding_task_templates(id),
    
    -- Task Details (copied from template, can be customized)
    name TEXT NOT NULL,
    description TEXT,
    instructions TEXT,
    category TEXT NOT NULL,
    phase TEXT NOT NULL,
    
    -- Dates
    due_date DATE,
    completed_at TIMESTAMPTZ,
    
    -- Assignment
    assigned_to_id UUID REFERENCES public.employees(id),
    assigned_to_type TEXT NOT NULL,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped', 'blocked')),
    
    -- Requirements
    requires_signature BOOLEAN NOT NULL DEFAULT false,
    signature_completed BOOLEAN NOT NULL DEFAULT false,
    signature_date TIMESTAMPTZ,
    signature_ip_address INET,
    
    requires_document_upload BOOLEAN NOT NULL DEFAULT false,
    
    -- Notes
    assignee_notes TEXT,
    completion_notes TEXT,
    
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_onboarding_tasks_session ON public.onboarding_tasks(session_id);
CREATE INDEX idx_onboarding_tasks_assigned ON public.onboarding_tasks(assigned_to_id);
CREATE INDEX idx_onboarding_tasks_status ON public.onboarding_tasks(status);
CREATE INDEX idx_onboarding_tasks_due ON public.onboarding_tasks(due_date);

-- Documents collected during onboarding
CREATE TABLE public.onboarding_task_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES public.onboarding_tasks(id) ON DELETE CASCADE,
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    uploaded_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_task_documents_task ON public.onboarding_task_documents(task_id);

-- Onboarding Checklist Items (quick reference items, not full tasks)
CREATE TABLE public.onboarding_checklist_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.onboarding_sessions(id) ON DELETE CASCADE,
    item_text TEXT NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT false,
    completed_at TIMESTAMPTZ,
    completed_by UUID REFERENCES auth.users(id),
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_checklist_items_session ON public.onboarding_checklist_items(session_id);

-- Notifications for onboarding
CREATE TABLE public.onboarding_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES public.onboarding_sessions(id) ON DELETE CASCADE,
    task_id UUID REFERENCES public.onboarding_tasks(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES auth.users(id),
    
    notification_type TEXT NOT NULL CHECK (notification_type IN ('task_assigned', 'task_due_soon', 'task_overdue', 'task_completed', 'session_started', 'session_completed', 'reminder')),
    
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    
    sent_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_onboarding_notifications_recipient ON public.onboarding_notifications(recipient_id);
CREATE INDEX idx_onboarding_notifications_sent ON public.onboarding_notifications(sent_at);
```

### Trigger to Create Tasks from Template

```sql
-- Function to initialize onboarding tasks from template
CREATE OR REPLACE FUNCTION initialize_onboarding_tasks()
RETURNS TRIGGER AS $
DECLARE
    v_task_template RECORD;
    v_new_task_id UUID;
    v_task_count INTEGER := 0;
BEGIN
    -- Loop through all task templates for this onboarding template
    FOR v_task_template IN 
        SELECT * FROM public.onboarding_task_templates 
        WHERE template_id = NEW.template_id 
        AND is_active = true
        ORDER BY display_order
    LOOP
        INSERT INTO public.onboarding_tasks (
            session_id,
            task_template_id,
            name,
            description,
            instructions,
            category,
            phase,
            due_date,
            assigned_to_type,
            assigned_to_id,
            requires_signature,
            requires_document_upload,
            display_order
        ) VALUES (
            NEW.id,
            v_task_template.id,
            v_task_template.name,
            v_task_template.description,
            v_task_template.instructions,
            v_task_template.category,
            v_task_template.phase,
            NEW.start_date + (v_task_template.due_day_offset * INTERVAL '1 day'),
            v_task_template.assigned_to_type,
            CASE 
                WHEN v_task_template.assigned_to_type = 'new_hire' THEN NEW.employee_id
                WHEN v_task_template.assigned_to_type = 'manager' THEN (SELECT reports_to FROM public.employees WHERE id = NEW.employee_id)
                WHEN v_task_template.assigned_to_type = 'buddy' THEN NEW.buddy_id
                WHEN v_task_template.assigned_to_type = 'specific_employee' THEN v_task_template.assigned_to_employee_id
                ELSE NULL
            END,
            v_task_template.requires_signature,
            v_task_template.requires_document_upload,
            v_task_template.display_order
        );
        
        v_task_count := v_task_count + 1;
    END LOOP;
    
    -- Update total task count
    UPDATE public.onboarding_sessions SET total_tasks = v_task_count WHERE id = NEW.id;
    
    RETURN NEW;
END;
$ LANGUAGE plpgsql;

CREATE TRIGGER trg_initialize_onboarding_tasks
    AFTER INSERT ON public.onboarding_sessions
    FOR EACH ROW EXECUTE FUNCTION initialize_onboarding_tasks();

-- Function to update session progress
CREATE OR REPLACE FUNCTION update_onboarding_progress()
RETURNS TRIGGER AS $
BEGIN
    UPDATE public.onboarding_sessions
    SET 
        completed_tasks = (
            SELECT COUNT(*) FROM public.onboarding_tasks 
            WHERE session_id = COALESCE(NEW.session_id, OLD.session_id) 
            AND status = 'completed'
        ),
        updated_at = NOW()
    WHERE id = COALESCE(NEW.session_id, OLD.session_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_onboarding_progress
    AFTER INSERT OR UPDATE OR DELETE ON public.onboarding_tasks
    FOR EACH ROW EXECUTE FUNCTION update_onboarding_progress();
```

---

## Feature 4: Employee Self-Service Portal

### Synopsis

Employee-facing portal enabling self-management of personal information, document access, time-off requests, directory browsing, and company resource access. Includes notification center and mobile-responsive design support.

### Database Schema

```sql
-- Self-Service Actions (audit trail of employee self-service activities)
CREATE TABLE public.self_service_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    
    action_type TEXT NOT NULL CHECK (action_type IN (
        'profile_view', 'profile_update', 'photo_upload',
        'document_view', 'document_download',
        'time_off_request', 'time_off_cancel',
        'directory_search', 'org_chart_view',
        'password_change', 'mfa_setup', 'mfa_disable',
        'notification_read', 'settings_update'
    )),
    
    -- Details
    entity_type TEXT, -- What was affected (e.g., 'employee', 'document', 'time_off_request')
    entity_id UUID,
    
    -- For profile updates, track what changed
    changes JSONB, -- { "field": { "old": "value", "new": "value" } }
    
    -- Request metadata
    ip_address INET,
    user_agent TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_self_service_actions_employee ON public.self_service_actions(employee_id);
CREATE INDEX idx_self_service_actions_type ON public.self_service_actions(action_type);
CREATE INDEX idx_self_service_actions_date ON public.self_service_actions(created_at);

-- Pending Profile Changes (for changes requiring approval)
CREATE TABLE public.profile_change_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    
    -- What's changing
    field_name TEXT NOT NULL,
    current_value TEXT,
    requested_value TEXT,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied', 'cancelled')),
    
    -- Approval
    reviewed_by UUID REFERENCES auth.users(id),
    reviewed_at TIMESTAMPTZ,
    reviewer_notes TEXT,
    
    -- Employee notes
    reason TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profile_changes_employee ON public.profile_change_requests(employee_id);
CREATE INDEX idx_profile_changes_status ON public.profile_change_requests(status);

-- Employee Notifications
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Notification Details
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    notification_type TEXT NOT NULL CHECK (notification_type IN (
        'time_off_approved', 'time_off_denied', 'time_off_request',
        'onboarding_task', 'document_shared', 'profile_update_approved',
        'announcement', 'birthday', 'work_anniversary', 
        'system', 'reminder', 'approval_needed'
    )),
    
    -- Priority
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    
    -- Related Entity
    entity_type TEXT,
    entity_id UUID,
    action_url TEXT, -- Deep link to relevant page
    
    -- Status
    is_read BOOLEAN NOT NULL DEFAULT false,
    read_at TIMESTAMPTZ,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    
    -- Delivery
    email_sent BOOLEAN NOT NULL DEFAULT false,
    email_sent_at TIMESTAMPTZ,
    push_sent BOOLEAN NOT NULL DEFAULT false,
    push_sent_at TIMESTAMPTZ,
    
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON public.notifications(user_id);
CREATE INDEX idx_notifications_unread ON public.notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX idx_notifications_type ON public.notifications(notification_type);

-- Notification Preferences
CREATE TABLE public.notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    notification_type TEXT NOT NULL,
    
    -- Delivery Channels
    in_app BOOLEAN NOT NULL DEFAULT true,
    email BOOLEAN NOT NULL DEFAULT true,
    push BOOLEAN NOT NULL DEFAULT false,
    
    -- Frequency for digest types
    frequency TEXT DEFAULT 'immediate' CHECK (frequency IN ('immediate', 'daily_digest', 'weekly_digest', 'never')),
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    UNIQUE(user_id, notification_type)
);

CREATE INDEX idx_notification_prefs_user ON public.notification_preferences(user_id);

-- Company Announcements
CREATE TABLE public.announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    content TEXT NOT NULL, -- Markdown supported
    
    -- Targeting
    target_audience TEXT NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'department', 'location', 'specific')),
    target_department_ids UUID[],
    target_location_ids UUID[],
    target_employee_ids UUID[],
    
    -- Display
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'critical')),
    is_pinned BOOLEAN NOT NULL DEFAULT false,
    show_on_dashboard BOOLEAN NOT NULL DEFAULT true,
    
    -- Scheduling
    publish_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    
    -- Acknowledgment
    requires_acknowledgment BOOLEAN NOT NULL DEFAULT false,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    published_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_announcements_status ON public.announcements(status);
CREATE INDEX idx_announcements_publish ON public.announcements(publish_at);

-- Announcement Acknowledgments
CREATE TABLE public.announcement_acknowledgments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    announcement_id UUID NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    UNIQUE(announcement_id, employee_id)
);

CREATE INDEX idx_acknowledgments_announcement ON public.announcement_acknowledgments(announcement_id);

-- Employee Directory Preferences (privacy settings)
CREATE TABLE public.directory_privacy (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE UNIQUE,
    
    -- What to show in directory
    show_personal_email BOOLEAN NOT NULL DEFAULT false,
    show_personal_phone BOOLEAN NOT NULL DEFAULT false,
    show_mobile_phone BOOLEAN NOT NULL DEFAULT true,
    show_birthday BOOLEAN NOT NULL DEFAULT true, -- Just month/day, not year
    show_work_anniversary BOOLEAN NOT NULL DEFAULT true,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Quick Links / Resources
CREATE TABLE public.company_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    url TEXT,
    document_id UUID REFERENCES public.documents(id),
    
    category TEXT NOT NULL CHECK (category IN ('policy', 'benefit', 'form', 'training', 'tool', 'contact', 'other')),
    icon TEXT, -- Icon name or emoji
    
    -- Targeting (who can see)
    visibility TEXT NOT NULL DEFAULT 'all' CHECK (visibility IN ('all', 'department', 'role')),
    visible_to_departments UUID[],
    visible_to_roles TEXT[],
    
    display_order INTEGER NOT NULL DEFAULT 0,
    is_featured BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_company_resources_category ON public.company_resources(category);
```

### Directory View Function

```sql
-- Function to get filtered directory based on privacy settings
CREATE OR REPLACE FUNCTION get_employee_directory(
    p_search TEXT DEFAULT NULL,
    p_department_id UUID DEFAULT NULL,
    p_location_id UUID DEFAULT NULL
)
RETURNS TABLE (
    id UUID,
    employee_number TEXT,
    first_name TEXT,
    last_name TEXT,
    preferred_name TEXT,
    job_title TEXT,
    department_name TEXT,
    location_name TEXT,
    work_email TEXT,
    work_phone TEXT,
    mobile_phone TEXT,
    profile_photo_url TEXT,
    reports_to_name TEXT,
    show_birthday BOOLEAN,
    birthday_display TEXT
) AS $
BEGIN
    RETURN QUERY
    SELECT 
        e.id,
        e.employee_number,
        e.first_name,
        e.last_name,
        e.preferred_name,
        e.job_title,
        d.name AS department_name,
        l.name AS location_name,
        e.work_email,
        e.work_phone,
        CASE WHEN dp.show_mobile_phone THEN e.mobile_phone ELSE NULL END AS mobile_phone,
        e.profile_photo_url,
        CONCAT(m.first_name, ' ', m.last_name) AS reports_to_name,
        COALESCE(dp.show_birthday, true) AS show_birthday,
        CASE 
            WHEN COALESCE(dp.show_birthday, true) 
            THEN TO_CHAR(e.date_of_birth, 'Mon DD')
            ELSE NULL 
        END AS birthday_display
    FROM public.employees e
    LEFT JOIN public.departments d ON e.department_id = d.id
    LEFT JOIN public.locations l ON e.location_id = l.id
    LEFT JOIN public.employees m ON e.reports_to = m.id
    LEFT JOIN public.directory_privacy dp ON e.id = dp.employee_id
    WHERE e.employment_status = 'active'
    AND e.is_archived = false
    AND (p_search IS NULL OR (
        e.first_name ILIKE '%' || p_search || '%'
        OR e.last_name ILIKE '%' || p_search || '%'
        OR e.preferred_name ILIKE '%' || p_search || '%'
        OR e.job_title ILIKE '%' || p_search || '%'
        OR e.work_email ILIKE '%' || p_search || '%'
    ))
    AND (p_department_id IS NULL OR e.department_id = p_department_id)
    AND (p_location_id IS NULL OR e.location_id = p_location_id)
    ORDER BY e.last_name, e.first_name;
END;
$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## Feature 5: Document Management

### Synopsis

Secure document storage and management system for employee records, policy documents, and compliance materials. Supports version control, access permissions, e-signatures, expiration tracking, and document templates.

### Database Schema

```sql
-- Document Categories/Folders
CREATE TABLE public.document_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    parent_category_id UUID REFERENCES public.document_categories(id),
    
    -- Access Control
    visibility TEXT NOT NULL DEFAULT 'hr_only' CHECK (visibility IN ('all_employees', 'managers', 'hr_only', 'admin_only')),
    
    -- Settings
    retention_days INTEGER, -- Auto-archive after X days
    requires_acknowledgment BOOLEAN NOT NULL DEFAULT false,
    
    display_order INTEGER NOT NULL DEFAULT 0,
    icon TEXT,
    color_hex TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_document_categories_parent ON public.document_categories(parent_category_id);

-- Documents
CREATE TABLE public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Basic Info
    name TEXT NOT NULL,
    description TEXT,
    category_id UUID REFERENCES public.document_categories(id),
    
    -- Document Type
    document_type TEXT NOT NULL CHECK (document_type IN (
        'policy', 'handbook', 'form', 'contract', 'certificate',
        'id_document', 'tax_document', 'performance_review',
        'disciplinary', 'training', 'benefit', 'other'
    )),
    
    -- File Info
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL, -- MIME type
    file_size_bytes BIGINT NOT NULL,
    storage_path TEXT NOT NULL, -- Supabase Storage path
    storage_bucket TEXT NOT NULL DEFAULT 'documents',
    
    -- Versioning
    version INTEGER NOT NULL DEFAULT 1,
    is_latest_version BOOLEAN NOT NULL DEFAULT true,
    parent_document_id UUID REFERENCES public.documents(id), -- Previous version
    
    -- Ownership
    owner_type TEXT NOT NULL CHECK (owner_type IN ('company', 'employee', 'department')),
    owner_employee_id UUID REFERENCES public.employees(id),
    owner_department_id UUID REFERENCES public.departments(id),
    
    -- Dates
    effective_date DATE,
    expiration_date DATE,
    review_date DATE, -- When document should be reviewed
    
    -- Status
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'pending_approval', 'active', 'expired', 'archived', 'deleted')),
    
    -- Compliance
    is_confidential BOOLEAN NOT NULL DEFAULT false,
    requires_signature BOOLEAN NOT NULL DEFAULT false,
    requires_acknowledgment BOOLEAN NOT NULL DEFAULT false,
    
    -- Metadata
    tags TEXT[],
    custom_metadata JSONB,
    
    -- Audit
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_documents_category ON public.documents(category_id);
CREATE INDEX idx_documents_owner_employee ON public.documents(owner_employee_id);
CREATE INDEX idx_documents_type ON public.documents(document_type);
CREATE INDEX idx_documents_status ON public.documents(status);
CREATE INDEX idx_documents_expiration ON public.documents(expiration_date);
CREATE INDEX idx_documents_tags ON public.documents USING GIN(tags);

-- Document Templates (for generating new documents)
CREATE TABLE public.document_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    category_id UUID REFERENCES public.document_categories(id),
    document_type TEXT NOT NULL,
    
    -- Template Content
    template_content TEXT, -- HTML/Markdown with placeholders
    placeholders JSONB, -- { "placeholder_name": { "type": "text", "label": "Employee Name", "required": true } }
    
    -- Settings
    output_format TEXT NOT NULL DEFAULT 'pdf' CHECK (output_format IN ('pdf', 'docx', 'html')),
    requires_signature BOOLEAN NOT NULL DEFAULT false,
    signature_fields JSONB, -- Array of signature field definitions
    
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Document Access Control (beyond category-level)
CREATE TABLE public.document_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    
    -- Who has access
    access_type TEXT NOT NULL CHECK (access_type IN ('employee', 'department', 'role', 'all')),
    employee_id UUID REFERENCES public.employees(id),
    department_id UUID REFERENCES public.departments(id),
    role TEXT,
    
    -- What access
    permission TEXT NOT NULL CHECK (permission IN ('view', 'download', 'edit', 'delete', 'share')),
    
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    granted_by UUID REFERENCES auth.users(id),
    expires_at TIMESTAMPTZ,
    
    UNIQUE(document_id, access_type, employee_id, department_id, role, permission)
);

CREATE INDEX idx_document_access_document ON public.document_access(document_id);
CREATE INDEX idx_document_access_employee ON public.document_access(employee_id);

-- Document Views/Downloads (audit trail)
CREATE TABLE public.document_access_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    
    action TEXT NOT NULL CHECK (action IN ('view', 'download', 'print', 'share', 'sign')),
    
    ip_address INET,
    user_agent TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_document_access_log_document ON public.document_access_log(document_id);
CREATE INDEX idx_document_access_log_user ON public.document_access_log(user_id);
CREATE INDEX idx_document_access_log_date ON public.document_access_log(created_at);

-- Document Acknowledgments
CREATE TABLE public.document_acknowledgments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    
    acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip_address INET,
    
    -- For signature-type acknowledgments
    signature_data TEXT, -- Base64 encoded signature image
    signature_type TEXT CHECK (signature_type IN ('typed', 'drawn', 'uploaded')),
    
    UNIQUE(document_id, employee_id)
);

CREATE INDEX idx_document_acks_document ON public.document_acknowledgments(document_id);
CREATE INDEX idx_document_acks_employee ON public.document_acknowledgments(employee_id);

-- E-Signature Requests
CREATE TABLE public.signature_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    
    -- Request Details
    title TEXT NOT NULL,
    message TEXT,
    
    -- Requester
    requested_by UUID NOT NULL REFERENCES auth.users(id),
    requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Due Date
    due_date DATE,
    reminder_sent_at TIMESTAMPTZ,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled', 'expired')),
    completed_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_signature_requests_document ON public.signature_requests(document_id);
CREATE INDEX idx_signature_requests_status ON public.signature_requests(status);

-- Signature Request Recipients
CREATE TABLE public.signature_request_recipients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES public.signature_requests(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    
    -- Signing Order (for sequential signing)
    signing_order INTEGER NOT NULL DEFAULT 1,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'viewed', 'signed', 'declined')),
    
    viewed_at TIMESTAMPTZ,
    signed_at TIMESTAMPTZ,
    declined_at TIMESTAMPTZ,
    decline_reason TEXT,
    
    -- Signature
    signature_data TEXT,
    signature_ip_address INET,
    
    reminder_count INTEGER NOT NULL DEFAULT 0,
    last_reminder_at TIMESTAMPTZ,
    
    UNIQUE(request_id, employee_id)
);

CREATE INDEX idx_sig_recipients_request ON public.signature_request_recipients(request_id);
CREATE INDEX idx_sig_recipients_employee ON public.signature_request_recipients(employee_id);

-- Document Expiration Notifications
CREATE TABLE public.document_expiration_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    
    alert_days_before INTEGER NOT NULL, -- Days before expiration to alert
    alert_sent BOOLEAN NOT NULL DEFAULT false,
    alert_sent_at TIMESTAMPTZ,
    
    recipient_user_ids UUID[] NOT NULL,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_expiration_alerts_document ON public.document_expiration_alerts(document_id);
```

### Storage Policies (Supabase Storage)

```sql
-- Supabase Storage bucket policies
-- These are configured in Supabase Dashboard, but documented here

-- Create buckets via Supabase
-- Bucket: documents (private)
-- Bucket: profile-photos (public)
-- Bucket: signatures (private)

-- RLS policies for storage.objects
CREATE POLICY storage_documents_select ON storage.objects
    FOR SELECT
    USING (
        bucket_id = 'documents'
        AND (
            -- HR can access all
            EXISTS (
                SELECT 1 FROM public.profiles 
                WHERE id = auth.uid() 
                AND role IN ('super_admin', 'admin', 'hr_manager')
            )
            -- Employees can access their own documents
            OR EXISTS (
                SELECT 1 FROM public.documents d
                JOIN public.profiles p ON p.employee_id = d.owner_employee_id
                WHERE p.id = auth.uid()
                AND d.storage_path = objects.name
            )
            -- Access via document_access table
            OR EXISTS (
                SELECT 1 FROM public.documents d
                JOIN public.document_access da ON da.document_id = d.id
                JOIN public.profiles p ON p.id = auth.uid()
                WHERE d.storage_path = objects.name
                AND (
                    (da.access_type = 'employee' AND da.employee_id = p.employee_id)
                    OR (da.access_type = 'role' AND da.role = p.role)
                    OR da.access_type = 'all'
                )
            )
        )
    );
```

---

## Common Utility Tables

```sql
-- Audit Log (for all sensitive operations)
CREATE TABLE public.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Who
    user_id UUID REFERENCES auth.users(id),
    employee_id UUID REFERENCES public.employees(id),
    
    -- What
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    
    -- Details
    old_values JSONB,
    new_values JSONB,
    
    -- Context
    ip_address INET,
    user_agent TEXT,
    session_id UUID,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_log_user ON public.audit_log(user_id);
CREATE INDEX idx_audit_log_entity ON public.audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_date ON public.audit_log(created_at);

-- Generic audit trigger function
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $
BEGIN
    INSERT INTO public.audit_log (
        user_id,
        action,
        entity_type,
        entity_id,
        old_values,
        new_values
    ) VALUES (
        auth.uid(),
        TG_OP,
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN row_to_json(OLD) ELSE NULL END,
        CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN row_to_json(NEW) ELSE NULL END
    );
    
    RETURN COALESCE(NEW, OLD);
END;
$ LANGUAGE plpgsql SECURITY DEFINER;

-- System Settings
CREATE TABLE public.system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key TEXT NOT NULL UNIQUE,
    setting_value JSONB NOT NULL,
    description TEXT,
    is_public BOOLEAN NOT NULL DEFAULT false, -- Can non-admins see this?
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES auth.users(id)
);

-- Company Information
CREATE TABLE public.company_info (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    legal_name TEXT,
    registration_number TEXT, -- Barbados company registration
    tax_id TEXT,
    
    -- Contact
    address_line_1 TEXT,
    address_line_2 TEXT,
    city TEXT,
    parish TEXT,
    postal_code TEXT,
    country TEXT NOT NULL DEFAULT 'Barbados',
    phone TEXT,
    email TEXT,
    website TEXT,
    
    -- Branding
    logo_url TEXT,
    primary_color TEXT,
    
    -- Settings
    fiscal_year_start_month INTEGER DEFAULT 1, -- 1 = January
    default_currency TEXT NOT NULL DEFAULT 'BBD',
    timezone TEXT NOT NULL DEFAULT 'America/Barbados',
    date_format TEXT DEFAULT 'DD/MM/YYYY',
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Updated_at Trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$ LANGUAGE plpgsql;

-- Apply to all relevant tables
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON public.employees
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON public.departments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_time_off_policies_updated_at BEFORE UPDATE ON public.time_off_policies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_time_off_requests_updated_at BEFORE UPDATE ON public.time_off_requests
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON public.documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_onboarding_sessions_updated_at BEFORE UPDATE ON public.onboarding_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

---

## Database Initialization Order

Run migrations in this order to handle foreign key dependencies:

1. `auth` (Supabase built-in)
2. `profiles`
3. `permissions`, `role_permissions`
4. `divisions`
5. `departments`
6. `locations`
7. `employees`
8. `employment_history`
9. `custom_field_definitions`, `custom_field_values`
10. `time_off_policies`
11. `time_off_balances`, `time_off_balance_adjustments`
12. `public_holidays`
13. `time_off_requests`, `time_off_approval_history`, `time_off_calendar`
14. `document_categories`
15. `document_templates`
16. `documents`
17. `document_access`, `document_access_log`, `document_acknowledgments`
18. `signature_requests`, `signature_request_recipients`
19. `onboarding_templates`, `onboarding_task_templates`
20. `onboarding_sessions`, `onboarding_tasks`
21. `notifications`, `notification_preferences`
22. `announcements`, `announcement_acknowledgments`
23. `company_resources`
24. `audit_log`, `system_settings`, `company_info`

---

## Supabase Project Configuration

### Environment Variables

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-key
SUPABASE_SECRET_KEY=sb_secret_your-key

# Google OAuth (for reference - actual values in Supabase Dashboard)
# GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
# GOOGLE_CLIENT_SECRET=your-client-secret

# App Configuration
NEXT_PUBLIC_APP_URL=https://hr.yourcompany.com.bb
ALLOWED_EMAIL_DOMAIN=yourcompany.com.bb
```

### Google OAuth Setup Checklist

1. **Google Cloud Console**
   - [ ] Create new project (or use existing)
   - [ ] Enable Google+ API (for profile info)
   - [ ] OAuth consent screen → Select "Internal" user type
   - [ ] Create OAuth 2.0 Client ID (Web application)
   - [ ] Add redirect URI: `https://your-project.supabase.co/auth/v1/callback`
   - [ ] Copy Client ID and Client Secret

2. **Supabase Dashboard**
   - [ ] Authentication → Providers → Enable Google
   - [ ] Paste Client ID and Client Secret
   - [ ] Authentication → URL Configuration → Set Site URL
   - [ ] Authentication → URL Configuration → Add Redirect URLs
   - [ ] Authentication → Settings → Disable email signup
   - [ ] Authentication → Settings → Disable email confirmations

3. **Database**
   - [ ] Run migration to create `allowed_domains` table
   - [ ] Insert your company domain(s)
   - [ ] Create domain validation trigger on `auth.users`

### Security Configuration Notes

**Why "Internal" User Type is Critical:**
- External apps allow ANY Google account to attempt sign-in
- Internal apps restrict to your Google Workspace organization ONLY
- No OAuth verification process required
- Users outside your org see "This app is restricted to users in [Organization]"

**Defense in Depth:**
Even with Internal OAuth, the database trigger provides backup validation. This protects against:
- Accidental Google Cloud misconfiguration
- Future configuration drift
- Multi-tenant scenarios where you add domains later

---

## Summary Statistics

| Feature | Tables | Indexes | RLS Policies | Functions |
|---------|--------|---------|--------------|-----------|
| Auth & RBAC | 5 | 4 | 6 | 3 |
| Employee Database | 6 | 10 | 5 | 0 |
| Time Off | 7 | 12 | 6 | 1 |
| Onboarding | 6 | 9 | 4 | 2 |
| Self-Service | 8 | 11 | 4 | 1 |
| Documents | 9 | 15 | 4 | 0 |
| Common | 3 | 4 | 0 | 2 |
| **Total** | **44** | **65** | **29** | **9** |

---

## Quick Reference: User Flow

### First-Time Employee Login
1. Employee navigates to `https://hr.yourcompany.com.bb`
2. Clicks "Sign in with Google"
3. Google shows company login (Internal app = only company accounts work)
4. Employee authenticates with their company Google account
5. Supabase creates `auth.users` record
6. Domain validation trigger verifies email domain
7. `handle_new_user` trigger creates `profiles` record
8. Profile auto-links to `employees` record if work_email matches
9. Employee lands on self-service portal

### HR Admin Login
1. Same flow as employee
2. Profile already has role = 'hr_manager' (set by super_admin)
3. Middleware detects admin role, allows access to `/hr/*` routes
4. UI renders full HR dashboard with admin features

### What Employees CANNOT Do
- Access `/admin/*` or `/hr/*` routes (middleware redirects)
- View other employees' salaries (RLS blocks query)
- Approve their own time-off requests (RLS + app logic)
- See HR-only documents (document_access RLS)
- Modify anyone else's data (RLS USING clauses)

-- Continuation: Announcements, Directory, Resources

    target_audience TEXT NOT NULL DEFAULT 'all' CHECK (target_audience IN ('all', 'department', 'location', 'specific')),
    target_department_ids UUID[],
    target_location_ids UUID[],
    target_employee_ids UUID[],

    -- Display
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'critical')),
    is_pinned BOOLEAN NOT NULL DEFAULT false,
    show_on_dashboard BOOLEAN NOT NULL DEFAULT true,

    -- Scheduling
    publish_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,

    -- Status
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),

    -- Acknowledgment
    requires_acknowledgment BOOLEAN NOT NULL DEFAULT false,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    published_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_announcements_status ON public.announcements(status);
CREATE INDEX idx_announcements_publish ON public.announcements(publish_at);

-- Announcement Acknowledgments
CREATE TABLE public.announcement_acknowledgments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    announcement_id UUID NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(announcement_id, employee_id)
);

CREATE INDEX idx_acknowledgments_announcement ON public.announcement_acknowledgments(announcement_id);

-- Employee Directory Preferences (privacy settings)
CREATE TABLE public.directory_privacy (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE UNIQUE,
    show_personal_email BOOLEAN NOT NULL DEFAULT false,
    show_personal_phone BOOLEAN NOT NULL DEFAULT false,
    show_mobile_phone BOOLEAN NOT NULL DEFAULT true,
    show_birthday BOOLEAN NOT NULL DEFAULT true,
    show_work_anniversary BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Quick Links / Resources
CREATE TABLE public.company_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    url TEXT,
    document_id UUID REFERENCES public.documents(id),
    category TEXT NOT NULL CHECK (category IN ('policy', 'benefit', 'form', 'training', 'tool', 'contact', 'other')),
    icon TEXT,
    visibility TEXT NOT NULL DEFAULT 'all' CHECK (visibility IN ('all', 'department', 'role')),
    visible_to_departments UUID[],
    visible_to_roles TEXT[],
    display_order INTEGER NOT NULL DEFAULT 0,
    is_featured BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_company_resources_category ON public.company_resources(category);

### Directory View Function

CREATE OR REPLACE FUNCTION get_employee_directory(
    p_search TEXT DEFAULT NULL,
    p_department_id UUID DEFAULT NULL,
    p_location_id UUID DEFAULT NULL
)
RETURNS TABLE (
    id UUID,
    employee_number TEXT,
    first_name TEXT,
    last_name TEXT,
    preferred_name TEXT,
    job_title TEXT,
    department_name TEXT,
    location_name TEXT,
    work_email TEXT,
    work_phone TEXT,
    mobile_phone TEXT,
    profile_photo_url TEXT,
    reports_to_name TEXT,
    show_birthday BOOLEAN,
    birthday_display TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        e.id,
        e.employee_number,
        e.first_name,
        e.last_name,
        e.preferred_name,
        e.job_title,
        d.name AS department_name,
        l.name AS location_name,
        e.work_email,
        e.work_phone,
        e.mobile_phone,
        e.profile_photo_url,
        -- (function continues...)
    FROM public.employees e
    LEFT JOIN public.departments d ON e.department_id = d.id
    LEFT JOIN public.locations l ON e.location_id = l.id
    LEFT JOIN public.directory_privacy dp ON e.id = dp.employee_id
    WHERE e.employment_status = 'active';
END;
$$ LANGUAGE plpgsql;

-- Continuation: Directory function body + Document Management

-- Complete directory function body:
        e.work_email,
        e.work_phone,
        CASE WHEN dp.show_mobile_phone THEN e.mobile_phone ELSE NULL END AS mobile_phone,
        e.profile_photo_url,
        CONCAT(m.first_name, ' ', m.last_name) AS reports_to_name,
        COALESCE(dp.show_birthday, true) AS show_birthday,
        CASE WHEN COALESCE(dp.show_birthday, true) THEN TO_CHAR(e.date_of_birth, 'Mon DD') ELSE NULL END AS birthday_display
    FROM public.employees e
    LEFT JOIN public.departments d ON e.department_id = d.id
    LEFT JOIN public.locations l ON e.location_id = l.id
    LEFT JOIN public.employees m ON e.reports_to = m.id
    LEFT JOIN public.directory_privacy dp ON e.id = dp.employee_id
    WHERE e.employment_status = 'active'
    AND e.is_archived = false
    AND (p_search IS NULL OR (
        e.first_name ILIKE '%' || p_search || '%'
        OR e.last_name ILIKE '%' || p_search || '%'
        OR e.preferred_name ILIKE '%' || p_search || '%'
        OR e.job_title ILIKE '%' || p_search || '%'
        OR e.work_email ILIKE '%' || p_search || '%'
    ))
    AND (p_department_id IS NULL OR e.department_id = p_department_id)
    AND (p_location_id IS NULL OR e.location_id = p_location_id)
    ORDER BY e.last_name, e.first_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-----

## Feature 5: Document Management

### Synopsis

Secure document storage and management system for employee records, policy documents, and compliance materials. Supports version control, access permissions, e-signatures, expiration tracking, and document templates.

### Database Schema

-- Document Categories/Folders
CREATE TABLE public.document_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    parent_category_id UUID REFERENCES public.document_categories(id),
    visibility TEXT NOT NULL DEFAULT 'hr_only' CHECK (visibility IN ('all_employees', 'managers', 'hr_only', 'admin_only')),
    retention_days INTEGER,
    requires_acknowledgment BOOLEAN NOT NULL DEFAULT false,
    display_order INTEGER NOT NULL DEFAULT 0,
    icon TEXT,
    color_hex TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_document_categories_parent ON public.document_categories(parent_category_id);

-- Documents
CREATE TABLE public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    category_id UUID REFERENCES public.document_categories(id),
    document_type TEXT NOT NULL CHECK (document_type IN (
        'policy', 'handbook', 'form', 'contract', 'certificate',
        'id_document', 'tax_document', 'performance_review',
        'disciplinary', 'training', 'benefit', 'other'
    )),
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    storage_path TEXT NOT NULL,
    storage_bucket TEXT NOT NULL DEFAULT 'documents',
    version INTEGER NOT NULL DEFAULT 1,
    is_latest_version BOOLEAN NOT NULL DEFAULT true,
    parent_document_id UUID REFERENCES public.documents(id),
    owner_type TEXT NOT NULL CHECK (owner_type IN ('company', 'employee', 'department')),
    owner_employee_id UUID REFERENCES public.employees(id),
    owner_department_id UUID REFERENCES public.departments(id),
    effective_date DATE,
    expiration_date DATE,
    review_date DATE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'pending_approval', 'active', 'expired', 'archived', 'deleted')),
    is_confidential BOOLEAN NOT NULL DEFAULT false,
    requires_signature BOOLEAN NOT NULL DEFAULT false,

    requires_acknowledgment BOOLEAN NOT NULL DEFAULT false,

    -- Metadata
    tags TEXT[],
    custom_metadata JSONB,

    -- Audit
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    updated_by UUID REFERENCES auth.users(id),
    archived_at TIMESTAMPTZ,
    archived_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_documents_category ON public.documents(category_id);
CREATE INDEX idx_documents_owner_employee ON public.documents(owner_employee_id);
CREATE INDEX idx_documents_type ON public.documents(document_type);
CREATE INDEX idx_documents_status ON public.documents(status);
CREATE INDEX idx_documents_expiration ON public.documents(expiration_date);
CREATE INDEX idx_documents_tags ON public.documents USING GIN(tags);

-- Document Templates
CREATE TABLE public.document_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    category_id UUID REFERENCES public.document_categories(id),
    document_type TEXT NOT NULL,
    template_content TEXT,
    placeholders JSONB,
    output_format TEXT NOT NULL DEFAULT 'pdf' CHECK (output_format IN ('pdf', 'docx', 'html')),
    requires_signature BOOLEAN NOT NULL DEFAULT false,
    signature_fields JSONB,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Document Access Control
CREATE TABLE public.document_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    access_type TEXT NOT NULL CHECK (access_type IN ('employee', 'department', 'role', 'all')),
    employee_id UUID REFERENCES public.employees(id),
    department_id UUID REFERENCES public.departments(id),
    role TEXT,
    permission TEXT NOT NULL CHECK (permission IN ('view', 'download', 'edit', 'delete', 'share')),
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    granted_by UUID REFERENCES auth.users(id),
    expires_at TIMESTAMPTZ,
    UNIQUE(document_id, access_type, employee_id, department_id, role, permission)
);

CREATE INDEX idx_document_access_document ON public.document_access(document_id);
CREATE INDEX idx_document_access_employee ON public.document_access(employee_id);

-- Document Access Log (audit trail)
CREATE TABLE public.document_access_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    action TEXT NOT NULL CHECK (action IN ('view', 'download', 'print', 'share', 'sign')),
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_document_access_log_document ON public.document_access_log(document_id);
CREATE INDEX idx_document_access_log_user ON public.document_access_log(user_id);
CREATE INDEX idx_document_access_log_date ON public.document_access_log(created_at);

-- Document Acknowledgments
CREATE TABLE public.document_acknowledgments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip_address INET,
    signature_data TEXT,
    signature_type TEXT CHECK (signature_type IN ('typed', 'drawn', 'uploaded')),
    UNIQUE(document_id, employee_id)
);

CREATE INDEX idx_document_acks_document ON public.document_acknowledgments(document_id);
CREATE INDEX idx_document_acks_employee ON public.document_acknowledgments(employee_id);

-- E-Signature Requests
CREATE TABLE public.signature_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT,
    requested_by UUID NOT NULL REFERENCES auth.users(id),
    requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    due_date DATE,
    reminder_sent_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled', 'expired')),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_signature_requests_document ON public.signature_requests(document_id);
CREATE INDEX idx_signature_requests_status ON public.signature_requests(status);

-- Signature Request Recipients
CREATE TABLE public.signature_request_recipients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID NOT NULL REFERENCES public.signature_requests(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
    signing_order INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'viewed', 'signed', 'declined')),
    viewed_at TIMESTAMPTZ,
    signed_at TIMESTAMPTZ,
    declined_at TIMESTAMPTZ,
    decline_reason TEXT,
    signature_data TEXT,
    signature_ip_address INET,
    reminder_count INTEGER NOT NULL DEFAULT 0,
    last_reminder_at TIMESTAMPTZ,
    UNIQUE(request_id, employee_id)
);

CREATE INDEX idx_sig_recipients_request ON public.signature_request_recipients(request_id);
CREATE INDEX idx_sig_recipients_employee ON public.signature_request_recipients(employee_id);

-- Document Expiration Notifications
CREATE TABLE public.document_expiration_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    alert_days_before INTEGER NOT NULL,
    alert_sent BOOLEAN NOT NULL DEFAULT false,
    alert_sent_at TIMESTAMPTZ,
    recipient_user_ids UUID[] NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_expiration_alerts_document ON public.document_expiration_alerts(document_id);

### Storage Policies (Supabase Storage)

-- Supabase Storage bucket policies
-- Buckets: documents (private), profile-photos (public), signatures (private)

CREATE POLICY storage_documents_select ON storage.objects FOR SELECT
USING (
    bucket_id = 'documents'
    AND (
        -- HR can access all
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid()
            AND role IN ('super_admin', 'admin', 'hr_manager')
        )
        -- Employees can access their own documents
        OR EXISTS (
            SELECT 1 FROM public.documents d
            JOIN public.profiles p ON p.employee_id = d.owner_employee_id
            WHERE p.id = auth.uid()
            AND d.storage_path = objects.name
        )
        -- Access via document_access table
        OR EXISTS (
            SELECT 1 FROM public.documents d
            JOIN public.document_access da ON da.document_id = d.id
            JOIN public.profiles p ON p.id = auth.uid()
            WHERE d.storage_path = objects.name
            AND (
                (da.access_type = 'employee' AND da.employee_id = p.employee_id)
                OR (da.access_type = 'all')
            )
        )
    )
);

-- Complete storage policy (role + all access types)
                OR (da.access_type = 'role' AND da.role = p.role)
                OR da.access_type = 'all'
            )
        )
    )
);

-----

## Common Utility Tables

-- Audit Log
CREATE TABLE public.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    employee_id UUID REFERENCES public.employees(id),
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    session_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_log_user ON public.audit_log(user_id);
CREATE INDEX idx_audit_log_entity ON public.audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_date ON public.audit_log(created_at);

-- Generic audit trigger function
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.audit_log (
        user_id, action, entity_type, entity_id, old_values, new_values
    ) VALUES (
        auth.uid(),
        TG_OP,
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN row_to_json(OLD) ELSE NULL END,
        CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN row_to_json(NEW) ELSE NULL END
    );
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- System Settings
CREATE TABLE public.system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key TEXT NOT NULL UNIQUE,
    setting_value JSONB NOT NULL,
    description TEXT,
    is_public BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES auth.users(id)
);

-- Company Information
CREATE TABLE public.company_info (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    legal_name TEXT,
    registration_number TEXT,
    tax_id TEXT,
    address_line_1 TEXT,
    address_line_2 TEXT,
    city TEXT,
    parish TEXT,
    postal_code TEXT,
    country TEXT NOT NULL DEFAULT 'Barbados',
    phone TEXT,
    email TEXT,
    website TEXT,
    logo_url TEXT,
    primary_color TEXT,
    fiscal_year_start_month INTEGER DEFAULT 1,
    default_currency TEXT NOT NULL DEFAULT 'BBD',
    timezone TEXT NOT NULL DEFAULT 'America/Barbados',
    date_format TEXT DEFAULT 'DD/MM/YYYY',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Updated_at Trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all relevant tables
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_time_off_policies_updated_at BEFORE UPDATE ON public.time_off_policies FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_time_off_requests_updated_at BEFORE UPDATE ON public.time_off_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_onboarding_sessions_updated_at BEFORE UPDATE ON public.onboarding_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-----

## Database Initialization Order

Run migrations in this order to handle foreign key dependencies:

1. auth (Supabase built-in)
2. profiles
3. allowed_domains

4. permissions, role_permissions
5. divisions
6. departments
7. locations
8. employees
9. employment_history
10. custom_field_definitions, custom_field_values
11. time_off_policies
12. time_off_balances, time_off_balance_adjustments
13. public_holidays
14. time_off_requests, time_off_approval_history, time_off_calendar
15. document_categories
16. document_templates
17. documents
18. document_access, document_access_log, document_acknowledgments
19. signature_requests, signature_request_recipients
20. onboarding_templates, onboarding_task_templates
21. onboarding_sessions, onboarding_tasks
22. notifications, notification_preferences
23. announcements, announcement_acknowledgments
24. company_resources
25. audit_log, system_settings, company_info

-----

## Supabase Project Configuration

### Environment Variables

NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-key
SUPABASE_SECRET_KEY=sb_secret_your-key
NEXT_PUBLIC_APP_URL=https://hr.yourcompany.com.bb
ALLOWED_EMAIL_DOMAIN=yourcompany.com.bb

### Google OAuth Setup Checklist

1. Google Cloud Console
   - [ ] Create new project (or use existing)
   - [ ] Enable Google+ API (for profile info)
   - [ ] OAuth consent screen → Select "Internal" user type
   - [ ] Create OAuth 2.0 Client ID (Web application)
   - [ ] Add redirect URI: https://your-project.supabase.co/auth/v1/callback
   - [ ] Copy Client ID and Client Secret

2. Supabase Dashboard
   - [ ] Authentication → Providers → Enable Google
   - [ ] Paste Client ID and Client Secret
   - [ ] Authentication → URL Configuration → Set Site URL
   - [ ] Authentication → URL Configuration → Add Redirect URLs
   - [ ] Authentication → Settings → Disable email signup
   - [ ] Authentication → Settings → Disable email confirmations

3. Database
   - [ ] Run migration to create allowed_domains table
   - [ ] Insert your company domain(s)
   - [ ] Create domain validation trigger on auth.users

### Security Configuration Notes

Why "Internal" User Type is Critical:
- External apps allow ANY Google account to attempt sign-in
- Internal apps restrict to your Google Workspace organization ONLY
- No OAuth verification process required
- Users outside your org see "This app is restricted to users in [Organization]"

Defense in Depth: Even with Internal OAuth, the database trigger provides backup validation.

-----

## Summary Statistics

| Feature           | Tables | Indexes | RLS Policies | Functions |
|-------------------|--------|---------|--------------|-----------|
| Auth & RBAC       | 5      | 4       | 6            | 3         |
| Employee Database | 6      | 10      | 5            | 0         |
| Time Off          | 7      | 12      | 6            | 1         |
| Onboarding        | 6      | 9       | 4            | 2         |
| Self-Service      | 8      | 11      | 4            | 1         |
| Documents         | 9      | 15      | 4            | 0         |
| Common            | 3      | 4       | 0            | 2         |
| **Total**         | **44** | **65**  | **29**       | **9**     |

-----

## Quick Reference: User Flow

### First-Time Employee Login
1. Employee navigates to https://hr.yourcompany.com.bb
2. Clicks "Sign in with Google"
3. Google shows company login (Internal app = only company accounts work)
4. Employee authenticates with their company Google account
5. Supabase creates auth.users record
6. Domain validation trigger verifies email domain
7. handle_new_user trigger creates profiles record
8. Profile auto-links to employees record if work_email matches
9. Employee lands on self-service portal

### HR Admin Login
1. Same flow as employee
2. Profile already has role = 'hr_manager' (set by super_admin)
3. Middleware detects admin role, allows access to /hr/* routes
4. UI renders full HR dashboard with admin features

### What Employees CANNOT Do
- Access /admin/* or /hr/* routes (middleware redirects)
- View other employees' salaries (RLS blocks query)
- Approve their own time-off requests (RLS + app logic)
- See HR-only documents (document_access RLS)
- Modify anyone else's data (RLS USING clauses)
