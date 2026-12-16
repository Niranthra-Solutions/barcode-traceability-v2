ALTER TABLE barcode
  ADD INDEX barcode_report_covering_index (status, entrytime, lineno, shift, created_at),
  ADD INDEX barcode_battery_serial_entry_index (battery_serial_no, entrytime),
  ADD INDEX barcode_formation_entry_index (barcode, entrytime),
  ADD INDEX barcode_serial_no_entry_index (serial_no, entrytime),
  ADD INDEX barcode_productcode_entry_index (productcode, entrytime),
  ADD INDEX barcode_year_shift_entry_index (year, shift, entrytime),
  ALGORITHM=INPLACE, LOCK=NONE;

ANALYZE TABLE barcode;
