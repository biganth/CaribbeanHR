-- Add signature-related notification types to the notification_type enum
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'signature_requested';
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'signature_completed';
ALTER TYPE "notification_type" ADD VALUE IF NOT EXISTS 'signature_declined';
