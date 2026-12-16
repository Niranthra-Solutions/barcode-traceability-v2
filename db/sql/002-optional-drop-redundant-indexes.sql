ALTER TABLE barcode
  DROP INDEX barcode_battery_serial_no_index,
  DROP INDEX barcode_formation_process_no_index,
  DROP INDEX barcode_serial_no_index,
  DROP INDEX barcode_productcode_index,
  DROP INDEX barcode_status_entrytime_index,
  DROP INDEX barcode_status_index,
  DROP INDEX barcode_shift_index,
  DROP INDEX barcode_lineno_index,
  DROP INDEX barcode_year_index,
  ALGORITHM=INPLACE, LOCK=NONE;

ANALYZE TABLE barcode;
