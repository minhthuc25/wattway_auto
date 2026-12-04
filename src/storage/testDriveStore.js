import { db } from './db.js';

const TEST_DRIVE_FIELDS = 'id, user_id AS "userId", vehicle_id AS "vehicleId", type, scheduled_at AS "scheduledAt", address, status, created_at AS "createdAt"';
// also select the vehicle name so lists can show which car each test drive is for
const VEHICLE_NAME = `(SELECT year || ' ' || make || ' ' || model FROM vehicles WHERE vehicles.id = test_drives.vehicle_id) AS "vehicleName"`;

export async function listTestDrives(userId) {
  const { rows } = await db.query(`SELECT ${TEST_DRIVE_FIELDS}, ${VEHICLE_NAME} FROM test_drives WHERE user_id = $1 ORDER BY scheduled_at`, [userId]);
  return rows;
}

export async function listAllTestDrives() {
  const { rows } = await db.query(`SELECT ${TEST_DRIVE_FIELDS}, ${VEHICLE_NAME} FROM test_drives ORDER BY scheduled_at`);
  return rows;
}

export async function getTestDrive(id) {
  const { rows } = await db.query(`SELECT ${TEST_DRIVE_FIELDS} FROM test_drives WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

// only the times, so customers can't see who booked them
export async function listBookedSlots(vehicleId) {
  const { rows } = await db.query(
    `SELECT scheduled_at AS "scheduledAt" FROM test_drives
     WHERE vehicle_id = $1 AND status = 'SCHEDULED' AND scheduled_at > now()
     ORDER BY scheduled_at`,
    [vehicleId]
  );
  return rows.map((row) => row.scheduledAt);
}

export async function hasScheduledTestDrive(userId, vehicleId) {
  const { rows } = await db.query(
    `SELECT EXISTS (
       SELECT 1 FROM test_drives WHERE user_id = $1 AND vehicle_id = $2 AND status = 'SCHEDULED'
     ) AS scheduled`,
    [userId, vehicleId]
  );
  return rows[0].scheduled;
}

export async function createTestDrive(userId, vehicleId, type, scheduledAt, address) {
  const { rows } = await db.query(
    `INSERT INTO test_drives (user_id, vehicle_id, type, scheduled_at, address) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (vehicle_id, scheduled_at) WHERE status = 'SCHEDULED' DO NOTHING RETURNING ${TEST_DRIVE_FIELDS}`,
    [userId, vehicleId, type, scheduledAt, address]
  );
  return rows[0] ?? null; // null if the slot is already taken
}

export async function updateTestDriveStatus(id, status) {
  const { rows } = await db.query(`UPDATE test_drives SET status = $2 WHERE id = $1 RETURNING ${TEST_DRIVE_FIELDS}`, [id, status]);
  return rows[0];
}
