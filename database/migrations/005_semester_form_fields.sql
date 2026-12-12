-- Milestone 5: year and term are optional because semester management collects
-- only the name, start date, end date, and active status.
ALTER TABLE semesters
  MODIFY COLUMN academic_year VARCHAR(9) NULL,
  MODIFY COLUMN term ENUM('ganjil', 'genap', 'antara') NULL;
