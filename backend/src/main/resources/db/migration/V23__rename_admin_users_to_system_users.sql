ALTER TABLE admin_users RENAME TO system_users;
-- Also rename the ID column default if necessary, but gen_random_uuid() is fine.
