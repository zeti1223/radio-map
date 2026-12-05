-- The primary key is optional (the UNIQUE index remains; in MariaDB, multiple NULL values are allowed)
ALTER TABLE `User` MODIFY `callsign` VARCHAR(16) NULL;
