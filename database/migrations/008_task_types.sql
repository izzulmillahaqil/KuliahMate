-- Jalankan satu kali pada database yang sudah memiliki tabel tasks.
ALTER TABLE tasks
  ADD COLUMN task_type ENUM('tugas', 'ujian', 'proyek', 'kuis', 'lainnya')
    NOT NULL DEFAULT 'tugas' AFTER description;

CREATE INDEX idx_tasks_user_type_due ON tasks (user_id, task_type, due_at);
CREATE INDEX idx_tasks_user_priority_due ON tasks (user_id, priority, due_at);
