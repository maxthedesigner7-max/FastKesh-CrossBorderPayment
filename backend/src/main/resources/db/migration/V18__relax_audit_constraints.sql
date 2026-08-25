-- Relax check constraints on enums to allow new values from Java
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_action_check;

-- Ensure all new columns in admin_api_keys are also free of restrictive check constraints
ALTER TABLE admin_api_keys DROP CONSTRAINT IF EXISTS admin_api_keys_status_check;
