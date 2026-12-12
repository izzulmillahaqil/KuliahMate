-- KuliahMate database schema for MySQL 8.0+
-- DATETIME values are stored in UTC. Data owned by a user is linked through user_id, including composite course
-- foreign keys, so a row cannot reference another user's course.

CREATE DATABASE IF NOT EXISTS kuliahmate
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE kuliahmate;

CREATE TABLE IF NOT EXISTS users (
  user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(2048) NULL,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Jakarta',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id),
  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT chk_users_is_active CHECK (is_active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS semesters (
  semester_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(80) NOT NULL,
  academic_year VARCHAR(9) NULL,
  term ENUM('ganjil', 'genap', 'antara') NULL,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  is_current TINYINT(1) NOT NULL DEFAULT 0,
  current_user_id BIGINT UNSIGNED GENERATED ALWAYS AS
    (CASE WHEN is_current = 1 THEN user_id ELSE NULL END) STORED,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (semester_id),
  CONSTRAINT uq_semesters_id_user UNIQUE (semester_id, user_id),
  CONSTRAINT uq_semesters_user_year_term UNIQUE (user_id, academic_year, term),
  CONSTRAINT uq_semesters_one_current_per_user UNIQUE (current_user_id),
  CONSTRAINT fk_semesters_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_semesters_dates CHECK (ends_on >= starts_on),
  CONSTRAINT chk_semesters_is_current CHECK (is_current IN (0, 1)),
  KEY idx_semesters_user_dates (user_id, starts_on, ends_on)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS courses (
  course_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  semester_id BIGINT UNSIGNED NOT NULL,
  course_code VARCHAR(32) NULL,
  name VARCHAR(160) NOT NULL,
  credits TINYINT UNSIGNED NOT NULL DEFAULT 3,
  lecturer_name VARCHAR(120) NULL,
  room VARCHAR(120) NULL,
  color CHAR(7) NULL,
  description TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (course_id),
  CONSTRAINT uq_courses_id_user UNIQUE (course_id, user_id),
  CONSTRAINT uq_courses_code_per_semester UNIQUE (user_id, semester_id, course_code),
  CONSTRAINT fk_courses_semester_owner FOREIGN KEY (semester_id, user_id)
    REFERENCES semesters (semester_id, user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_courses_credits CHECK (credits BETWEEN 1 AND 30),
  CONSTRAINT chk_courses_color CHECK (color IS NULL OR color REGEXP '^#[0-9A-Fa-f]{6}$'),
  KEY idx_courses_user_semester (user_id, semester_id),
  KEY idx_courses_semester_name (semester_id, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS class_schedules (
  class_schedule_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NOT NULL,
  day_of_week TINYINT UNSIGNED NOT NULL COMMENT '1=Senin sampai 7=Minggu',
  starts_at TIME NOT NULL,
  ends_at TIME NOT NULL,
  room VARCHAR(120) NULL,
  valid_from DATE NULL,
  valid_until DATE NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (class_schedule_id),
  CONSTRAINT fk_class_schedules_course_owner FOREIGN KEY (course_id, user_id)
    REFERENCES courses (course_id, user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_class_schedules_day CHECK (day_of_week BETWEEN 1 AND 7),
  CONSTRAINT chk_class_schedules_time CHECK (ends_at > starts_at),
  CONSTRAINT chk_class_schedules_validity CHECK (
    valid_from IS NULL OR valid_until IS NULL OR valid_until >= valid_from
  ),
  CONSTRAINT uq_class_schedules_meeting UNIQUE
    (course_id, day_of_week, starts_at, ends_at),
  KEY idx_class_schedules_user_day_time (user_id, day_of_week, starts_at),
  KEY idx_class_schedules_course_day (course_id, day_of_week)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS tasks (
  task_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NULL,
  task_type ENUM('tugas', 'ujian', 'proyek', 'kuis', 'lainnya') NOT NULL DEFAULT 'tugas',
  due_at DATETIME(3) NULL,
  priority ENUM('rendah', 'sedang', 'tinggi') NOT NULL DEFAULT 'sedang',
  status ENUM('belum', 'dikerjakan', 'selesai') NOT NULL DEFAULT 'belum',
  completed_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (task_id),
  CONSTRAINT fk_tasks_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tasks_course_owner FOREIGN KEY (course_id, user_id)
    REFERENCES courses (course_id, user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_tasks_user_status_due (user_id, status, due_at),
  KEY idx_tasks_user_type_due (user_id, task_type, due_at),
  KEY idx_tasks_user_priority_due (user_id, priority, due_at),
  KEY idx_tasks_course_due (course_id, due_at),
  KEY idx_tasks_user_created (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS notes (
  note_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NULL,
  title VARCHAR(180) NOT NULL,
  content LONGTEXT NOT NULL,
  is_pinned TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (note_id),
  CONSTRAINT fk_notes_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_notes_course_owner FOREIGN KEY (course_id, user_id)
    REFERENCES courses (course_id, user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_notes_is_pinned CHECK (is_pinned IN (0, 1)),
  KEY idx_notes_user_updated (user_id, updated_at),
  KEY idx_notes_user_pinned_updated (user_id, is_pinned, updated_at),
  KEY idx_notes_course_updated (course_id, updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS study_sessions (
  study_session_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NULL,
  started_at DATETIME(3) NOT NULL,
  ended_at DATETIME(3) NULL,
  focus_score TINYINT UNSIGNED NULL COMMENT 'Skala opsional 1 sampai 5',
  reflection TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (study_session_id),
  CONSTRAINT fk_study_sessions_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_study_sessions_course_owner FOREIGN KEY (course_id, user_id)
    REFERENCES courses (course_id, user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_study_sessions_time CHECK (ended_at IS NULL OR ended_at > started_at),
  CONSTRAINT chk_study_sessions_focus CHECK (focus_score IS NULL OR focus_score BETWEEN 1 AND 5),
  KEY idx_study_sessions_user_started (user_id, started_at),
  KEY idx_study_sessions_course_started (course_id, started_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS auth_sessions (
  session_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  revoked_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (session_id),
  CONSTRAINT fk_auth_sessions_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  KEY idx_auth_sessions_user_revoked_expiry (user_id, revoked_at, expires_at),
  KEY idx_auth_sessions_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
