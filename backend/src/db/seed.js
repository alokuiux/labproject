// Sample data: 1 admin, 3 patients, 3 doctors (+ availability) and a few appointments.
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { toSqlDate, addDays, weekdayOf, pad } = require('../utils/time');

const ADMIN_PW = 'Admin@123';
const PATIENT_PW = 'Patient@123';
const DOCTOR_PW = 'Doctor@123';

(async () => {
  const [h1, h2, h3] = await Promise.all([ADMIN_PW, PATIENT_PW, DOCTOR_PW].map((p) => bcrypt.hash(p, 10)));

  await pool.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const t of ['appointments', 'availability', 'doctors', 'users']) await pool.query(`TRUNCATE TABLE ${t}`);
  await pool.query('SET FOREIGN_KEY_CHECKS = 1');

  const addUser = async (name, email, hash, role, phone, mustChange = 0) => {
    const [r] = await pool.query(
      'INSERT INTO users (name, email, password_hash, role, phone, must_change_password) VALUES (?,?,?,?,?,?)',
      [name, email, hash, role, phone, mustChange]
    );
    return r.insertId;
  };
  const addDoctor = async (userId, specialty, bio) => (await pool.query('INSERT INTO doctors (user_id, specialty, bio) VALUES (?,?,?)', [userId, specialty, bio]))[0].insertId;
  const addBlocks = (doctorId, days, start, end) =>
    Promise.all(days.map((d) => pool.query('INSERT INTO availability (doctor_id, weekday, start_time, end_time) VALUES (?,?,?,?)', [doctorId, d, start, end])));

  // The first user (id = 1) is the admin, which is what the stub login uses by default.
  await addUser('Clinic Admin', 'admin@clinic.test', h1, 'admin', '01700000000');

  const p1 = await addUser('Nusrat Jahan', 'patient1@clinic.test', h2, 'patient', '01711111111');
  const p2 = await addUser('Rahim Uddin', 'patient2@clinic.test', h2, 'patient', '01722222222');
  await addUser('Tania Akter', 'patient3@clinic.test', h2, 'patient', '01733333333');

  const d1 = await addDoctor(await addUser('Dr. Farhana Rahman', 'dr.farhana@clinic.test', h3, 'doctor', '01800000001'),
    'Cardiology', 'Heart health, blood pressure and preventive screening.');
  const d2 = await addDoctor(await addUser('Dr. Imran Hossain', 'dr.imran@clinic.test', h3, 'doctor', '01800000002'),
    'Dermatology', 'Skin, hair and allergy care for all ages.');
  // This doctor still has a temporary password -> shows the "must change password" flow
  const d3 = await addDoctor(await addUser('Dr. Sabrina Karim', 'dr.sabrina@clinic.test', h3, 'doctor', '01800000003', 1),
    'Pediatrics', 'Friendly care for babies, children and teenagers.');
  const d4 = await addDoctor(await addUser('Dr. Tanvir Ahmed', 'dr.tanvir@clinic.test', h3, 'doctor', '01800000004'),
    'Orthopedics', 'Bone, joint and sports-injury treatment and rehabilitation.');
  const d5 = await addDoctor(await addUser('Dr. Nadia Sultana', 'dr.nadia@clinic.test', h3, 'doctor', '01800000005'),
    'Gynecology', 'Women\'s health, pregnancy care and family planning.');

  // weekday: 0 = Sunday ... 6 = Saturday
  await addBlocks(d1, [0, 1, 2, 3, 4], '10:00:00', '13:00:00');
  await addBlocks(d1, [0, 2, 4], '16:00:00', '18:00:00');
  await addBlocks(d2, [0, 2, 4], '09:00:00', '12:00:00');
  await addBlocks(d2, [1, 3], '14:00:00', '18:00:00');
  await addBlocks(d3, [0, 1, 2, 3, 4], '15:00:00', '18:00:00');
  await addBlocks(d4, [1, 3, 5], '10:00:00', '13:00:00');
  await addBlocks(d5, [0, 2, 4], '11:00:00', '14:00:00');

  // A few appointments, dated relative to "today"
  const today = toSqlDate(new Date());
  const nextDateOn = (weekdays, fromOffset) => {
    for (let i = fromOffset; i < fromOffset + 14; i++) { const d = addDays(today, i); if (weekdays.includes(weekdayOf(d))) return d; }
    return addDays(today, fromOffset);
  };
  const appt = (patient, doctor, date, time, status, notes) =>
    pool.query('INSERT INTO appointments (patient_id, doctor_id, start_at, status, notes, active_slot) VALUES (?,?,?,?,?,?)', [patient, doctor, `${date} ${time}`, status, notes, status === 'booked' ? `${date} ${time}` : null]);

  await appt(p1, d1, nextDateOn([0, 1, 2, 3, 4], 2), '10:30:00', 'booked', 'Regular blood pressure check');
  await appt(p2, d1, nextDateOn([0, 1, 2, 3, 4], 2), '11:00:00', 'booked', 'Chest discomfort when climbing stairs');
  await appt(p2, d2, nextDateOn([0, 2, 4], 3), '09:30:00', 'booked', 'Skin rash on arms');
  await appt(p1, d2, addDays(today, -5), '10:00:00', 'completed', 'Follow-up visit');
  await appt(p1, d1, nextDateOn([0, 1, 2, 3, 4], 4), '10:00:00', 'cancelled', 'Cancelled by patient');

  console.log('✔ Seed data inserted.\n');
  console.log('  Role     Email                      Password');
  console.log(`  admin    admin@clinic.test          ${ADMIN_PW}`);
  console.log(`  patient  patient1@clinic.test       ${PATIENT_PW}   (also patient2, patient3)`);
  console.log(`  doctor   dr.farhana@clinic.test     ${DOCTOR_PW}   (also dr.imran, dr.tanvir, dr.nadia)`);
  console.log(`  doctor   dr.sabrina@clinic.test     ${DOCTOR_PW}   (must change password at first login)\n`);
  await pool.end();
})().catch((e) => { console.error('✖ seed failed:', e.message); process.exit(1); });
