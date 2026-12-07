const router = require('express').Router();
const { authenticate, optionalAuth, requireRole } = require('../middleware/auth');
const auth = require('../controllers/authController');
const admin = require('../controllers/adminController');
const doctors = require('../controllers/doctorController');
const availability = require('../controllers/availabilityController');
const appointments = require('../controllers/appointmentController');

router.get('/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// ---- Member 1 · F1 + F2 -------------------------------------------------------------
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.get('/auth/me', authenticate({ allowPasswordChange: true }), auth.me);
router.post('/auth/change-password', authenticate({ allowPasswordChange: true }), auth.changePassword);

router.get('/admin/stats', authenticate(), requireRole('admin'), admin.stats);
router.get('/admin/doctors', authenticate(), requireRole('admin'), admin.listDoctors);
router.post('/admin/doctors', authenticate(), requireRole('admin'), admin.createDoctor);
router.get('/admin/appointments', authenticate(), requireRole('admin'), admin.listAppointments);
router.get('/admin/doctors/:id', authenticate(), requireRole('admin'), admin.doctorProfile);
router.delete('/admin/doctors/:id', authenticate(), requireRole('admin'), admin.removeDoctor);
router.get('/admin/doctor-stats', authenticate(), requireRole('admin'), admin.doctorStats);

// ---- Member 2 · F3 + F4 -------------------------------------------------------------
// Public: anyone (even without an account) can browse doctors, profiles and free slots.
router.get('/doctors', doctors.list);
router.get('/doctors/:id', doctors.profile);
router.get('/doctors/:id/slots', optionalAuth, doctors.slots);

router.get('/availability', authenticate(), requireRole('doctor'), availability.listMine);
router.post('/availability', authenticate(), requireRole('doctor'), availability.create);
router.put('/availability/:id', authenticate(), requireRole('doctor'), availability.update);
router.delete('/availability/:id', authenticate(), requireRole('doctor'), availability.remove);

// ---- Member 3 · F5 + F6 -------------------------------------------------------------
router.post('/appointments', authenticate(), requireRole('patient'), appointments.book);
router.get('/appointments/mine', authenticate(), requireRole('patient'), appointments.mine);
router.patch('/appointments/:id/cancel', authenticate(), requireRole('patient'), appointments.cancel);
router.get('/appointments/doctor/list', authenticate(), requireRole('doctor'), appointments.doctorList);
router.get('/appointments/doctor/day', authenticate(), requireRole('doctor'), appointments.doctorDay);
router.patch('/appointments/:id/status', authenticate(), requireRole('doctor'), appointments.updateStatus);

module.exports = router;
