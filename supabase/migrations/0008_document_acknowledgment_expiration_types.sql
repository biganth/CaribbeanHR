-- Add document acknowledgment and expiration notification types
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'document_acknowledgment_required';
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'document_expiring_soon';
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'document_expired';
