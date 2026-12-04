-- بيانات تجريبية للتطوير المحلي وحده. لا تُطبَّق على قاعدة الإنتاج.
INSERT OR IGNORE INTO departments (id, name_ar, name_en) VALUES
  ('dep_mgmt', 'الإدارة العامة', 'General Management'),
  ('dep_lit', 'التقاضي', 'Litigation'),
  ('dep_ops', 'العمليات', 'Operations');

INSERT OR IGNORE INTO shifts (id, name, start_time, end_time, grace_minutes, work_days, is_default) VALUES
  ('sh_default', 'الدوام الرسمي', '08:00', '16:00', 15, '[0,1,2,3,4]', 1);

INSERT OR IGNORE INTO employees (id, employee_no, email, name_ar, name_en, title_ar, title_en, department_id, manager_id, shift_id, mobile, hire_date, status, card_slug) VALUES
  ('emp_admin', '1001', 'admin@example.test', 'مسؤول التجربة', 'Demo Admin', 'المدير التنفيذي', 'CEO', 'dep_mgmt', NULL, 'sh_default', '0500000001', '2020-01-01', 'active', 'demo-admin'),
  ('emp_mgr', '1002', 'manager@example.test', 'مدير التجربة', 'Demo Manager', 'مدير التقاضي', 'Litigation Manager', 'dep_lit', 'emp_admin', 'sh_default', '0500000002', '2021-03-01', 'active', 'demo-manager'),
  ('emp_hr', '1003', 'hr@example.test', 'موارد التجربة', 'Demo HR', 'أخصائي موارد بشرية', 'HR Specialist', 'dep_ops', 'emp_admin', 'sh_default', '0500000003', '2022-05-15', 'active', 'demo-hr'),
  ('emp_staff', '1004', 'staff@example.test', 'موظف التجربة', 'Demo Staff', 'محامٍ', 'Lawyer', 'dep_lit', 'emp_mgr', 'sh_default', '0500000004', '2023-09-01', 'active', 'demo-staff');

INSERT OR IGNORE INTO members (user_id, display_name, email, role, created_at) VALUES
  ('dev:admin@example.test', 'مسؤول التجربة', 'admin@example.test', 'admin', unixepoch()),
  ('dev:manager@example.test', 'مدير التجربة', 'manager@example.test', 'manager', unixepoch()),
  ('dev:hr@example.test', 'موارد التجربة', 'hr@example.test', 'hr', unixepoch()),
  ('dev:staff@example.test', 'موظف التجربة', 'staff@example.test', 'employee', unixepoch());
