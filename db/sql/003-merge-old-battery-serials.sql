SET @old_db = 'old_db';
SET @batch  = 100000;

SET @sql = CONCAT('SELECT COUNT(*) AS old_rows, COUNT(DISTINCT battery_serial_no) AS old_distinct_serials, MIN(id) AS min_id, MAX(id) AS max_id FROM `', @old_db, '`.barcode');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql = CONCAT('SELECT COUNT(*) AS rows_to_insert FROM `', @old_db, '`.barcode o WHERE o.battery_serial_no IS NOT NULL AND NOT EXISTS (SELECT 1 FROM barcode n WHERE n.battery_serial_no = o.battery_serial_no)');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

DROP PROCEDURE IF EXISTS merge_old_battery_serials;
DELIMITER //
CREATE PROCEDURE merge_old_battery_serials(IN old_db VARCHAR(64), IN batch BIGINT)
BEGIN
  DECLARE lo BIGINT;
  DECLARE hi BIGINT;
  DECLARE id_offset BIGINT;
  DECLARE inserted BIGINT DEFAULT 0;

  SET @q = CONCAT('SELECT MIN(id), MAX(id) INTO @lo, @hi FROM `', old_db, '`.barcode');
  PREPARE s FROM @q; EXECUTE s; DEALLOCATE PREPARE s;
  SET lo = @lo, hi = @hi;

  SELECT COALESCE(MAX(id), 0) INTO id_offset FROM barcode;

  WHILE lo IS NOT NULL AND lo <= hi DO
    SET @q = CONCAT(
      'INSERT INTO barcode (id, lineno, barcode, battery_serial_no, serial_no, entrytime, shift, week, year, status, created_at, updated_at, productcode) ',
      'SELECT o.id + ', id_offset, ', o.lineno, o.barcode, o.battery_serial_no, o.serial_no, o.entrytime, o.shift, o.week, o.year, o.status, o.created_at, o.updated_at, o.productcode ',
      'FROM `', old_db, '`.barcode o ',
      'WHERE o.id >= ', lo, ' AND o.id < ', lo + batch, ' ',
      'AND o.battery_serial_no IS NOT NULL ',
      'AND NOT EXISTS (SELECT 1 FROM barcode n WHERE n.battery_serial_no = o.battery_serial_no AND n.id <= ', id_offset, ')'
    );
    PREPARE s FROM @q; EXECUTE s; SET inserted = inserted + ROW_COUNT(); DEALLOCATE PREPARE s;
    COMMIT;
    SET lo = lo + batch;
  END WHILE;

  SELECT inserted AS rows_inserted, id_offset AS id_offset_used;
END //
DELIMITER ;

-- CALL merge_old_battery_serials(@old_db, @batch);
