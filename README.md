# Clinic Care

Clinic Care: anyone can browse doctors and their profiles; patients book 30-minute slots; each doctor's profile lists the appointments booked with them; admins add doctors.

**Stack:** React (Vite) · Node.js + Express · MySQL · REST API · responsive for iPad Pro, iPhone and Android.

```
clinic-care/
├── database/schema.sql          users, doctors, availability, appointments
├── backend/                     Express REST API
│   └── src/
│       ├── config/              env, MySQL pool, business-rule constants
│       ├── middleware/auth.js   ← stub login + real JWT login live HERE (one place)
│       ├── controllers/         auth, admin, doctor, availability, appointment
│       ├── services/            slotService (30-minute slot generation)
│       ├── utils/               rules.js (pure business rules), time helpers, selfTest.js
│       ├── routes/index.js      every endpoint, grouped by member
│       └── db/                  init.js (create tables) · seed.js (sample data)
└── frontend/                    React app
    └── src/ pages/ (patient, doctor, admin) · components/ · context/ · styles/
```

## 1. Requirements
- Node.js 18+ and npm
- MySQL 5.7+ or 8.x running locally

## 2. Setup (about 3 minutes)
```bash
# from the project root
npm run install:all                 # installs backend + frontend packages

# put your MySQL password in backend/.env  (a copy of .env.example is already there)
npm run setup                       # creates the database + tables, inserts sample data

# two terminals:
npm run dev:api                     # API  -> http://localhost:5000/api
npm run dev:web                     # Site -> http://localhost:5173
```
Prefer plain SQL? Create a database called `clinic_booking`, then
`mysql -u root -p clinic_booking < database/schema.sql`, then `npm --prefix backend run db:seed`.

## 3. Demo accounts (created by the seed script)
| Role | Email | Password |
|---|---|---|
| Admin | admin@clinic.test | Admin@123 |
| Patient | patient1@clinic.test (also patient2, patient3) | Patient@123 |
| Doctor | dr.farhana, dr.imran, dr.tanvir, dr.nadia @clinic.test | Doctor@123 |
| Doctor (temporary password) | dr.sabrina@clinic.test | Doctor@123 — must be changed at first login |

The login page has tap-to-fill buttons for these.

## 4. Shared skeleton and the stub login
The schema, folder structure and seed script are shared by the whole team. Until real login is merged, everyone can work with the **stub**:

```
# backend/.env
AUTH_MODE=stub
STUB_USER_ID=1        # 1 = admin, 2-4 = patients, 5-7 = doctors
```
In stub mode every request is treated as that user (or the user in an `x-user-id` header, e.g. `curl -H "x-user-id: 2" localhost:5000/api/appointments/mine`).
When Member 1's login is merged, set `AUTH_MODE=jwt` — the stub is replaced in **one place** (`backend/src/middleware/auth.js`). Nothing else changes.

## 5. Who builds what
| Member | Feature | Backend | Frontend |
|---|---|---|---|
| 1 | F1 Patient register + login | `authController.js` | `Login.jsx`, `Register.jsx`, `AuthContext.jsx` |
| 1 | F2 Admin creates doctors, forced password change | `adminController.js`, `auth.js` gate | `admin/Doctors.jsx`, `ChangePassword.jsx` |
| 2 | F3 Doctor availability | `availabilityController.js`, `utils/rules.js` | `doctor/Availability.jsx` |
| 2 | F4 Slot generation | `services/slotService.js`, `doctorController.js` | `patient/Book.jsx`, `doctor/Day.jsx` |
| 3 | F5 Book appointment | `appointmentController.book` | `patient/Book.jsx` |
| 3 | F6 Cancel appointment | `appointmentController.cancel` | `patient/MyAppointments.jsx` |

## 6. Business rules and where they are enforced
| Rule | Enforced in |
|---|---|
| Unique email, hashed password (bcrypt) | `users.email` UNIQUE key · `authController.register` |
| Doctor must change temporary password before any other page | `auth.js` returns `403 PASSWORD_CHANGE_REQUIRED` · React route guard |
| Availability start < end | `rules.validateBlock` + DB CHECK |
| No overlapping blocks on the same day | `rules.overlaps` in `availabilityController` |
| 30-minute slots from weekly availability | `slotService.generateSlots` |
| Past slots cannot be booked | `appointmentController.book` (`PAST_SLOT`) |
| At most 2 upcoming appointments per patient | `book` (patient row locked inside a transaction) |
| No double booking of a slot | `UNIQUE (doctor_id, active_slot)` on `appointments` |
| Cancel only when start is MORE than 2 hours away | `rules.canCancel` used by `cancel` |
| Cancelled slot is free again | `active_slot` is NULL unless status = `booked` |

Times are clinic wall-clock times in `CLINIC_TZ` (default `Asia/Dhaka`), stored as plain DATETIME and sent as `YYYY-MM-DD HH:MM:SS` strings, so phones in other time zones see the same clinic time.

Check the pure rules without a database: `npm --prefix backend run test:rules`.

## 7. REST API
| Method | Path | Who |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | public |
| GET | `/api/auth/me` | any signed-in user |
| POST | `/api/auth/change-password` | any signed-in user |
| GET / POST | `/api/admin/doctors` | admin |
| GET | `/api/admin/stats` · `/api/admin/appointments?status=&date=` | admin |
| GET | `/api/doctors` · `/api/doctors/:id` (profile + weekly hours) | **public (no login)** |
| GET | `/api/doctors/:id/slots?date=YYYY-MM-DD` | **public (no login)** |
| GET | `/api/admin/doctors/:id` (doctor profile + all their appointments) · DELETE same | admin |
| GET | `/api/appointments/doctor/list?scope=upcoming\|past\|all` (my appointments) | doctor |
| GET / POST | `/api/availability` | doctor |
| PUT / DELETE | `/api/availability/:id` | doctor |
| POST | `/api/appointments` `{doctor_id, start_at, notes}` | patient |
| GET | `/api/appointments/mine` | patient |
| PATCH | `/api/appointments/:id/cancel` | patient |
| GET | `/api/appointments/doctor/day?date=` | doctor |
| PATCH | `/api/appointments/:id/status` `{status, doctor_notes}` | doctor |

Errors look like `{ "error": "message", "code": "SLOT_TAKEN" }`.

## 8. Testing on iPad Pro, iPhone and Android
1. Run both servers on your computer and join the phone/tablet to the same Wi-Fi.
2. Find your computer's IP (for example `192.168.0.12`) and open `http://192.168.0.12:5173`.
   Vite already listens on the network and proxies `/api`, so no extra CORS setup is needed.
3. Layout: sidebar on iPad landscape/desktop, bottom tab bar on phones and iPad portrait, 44 px touch targets, 16 px inputs (no iOS zoom), safe-area padding for the iPhone notch and home bar, bottom-sheet dialogs on phones.

Suggested checklist: register → book 2 slots → try a 3rd (blocked) → cancel one → sign in as the doctor → add availability (try an overlap) → sign in as `dr.sabrina` and change the password → sign in as admin and create a doctor.

## 9. Production build
`npm run build:web` creates `frontend/dist`. Serve it with any static host and point `/api` to the Node server (or set `CLIENT_ORIGIN` for CORS). Use a long random `JWT_SECRET`.


## Updated database and role-security notes

### MySQL compatibility fix
The previous appointment table used a generated `active_slot` column. This version replaces it with a normal nullable `DATETIME` column because some XAMPP/MariaDB/MySQL combinations can fail on generated-column definitions.

The backend now maintains it:
- `booked` -> `active_slot = start_at`
- `cancelled`, `completed`, `no_show` -> `active_slot = NULL`
- `UNIQUE (doctor_id, active_slot)` prevents two patients from holding the same active slot.

For the lab/demo database, run:

```bash
npm run setup
```

**Warning:** `npm run setup` recreates the four tables and deletes existing data in `clinic_booking`.

### Role-based access
- **Patient:** registration/login, view doctors, generate slots, book appointments, view/cancel own appointments.
- **Doctor:** own availability, own daily appointments, mark own appointments completed/no-show, add notes, change temporary password.
- **Admin:** create doctors, view all appointments, view clinic statistics and per-doctor no-show percentage.

Role security is enforced in both places:
1. React route guards/navigation.
2. Express `requireRole(...)` middleware on REST endpoints.

The login form also asks for the role, and the backend verifies that the selected role matches the account. A patient cannot select Admin and receive admin access.

## phpMyAdmin import (important)

If phpMyAdmin shows **#1046 - No database selected**, use the new `database/phpmyadmin_import.sql` file. It is self-contained and automatically:

1. creates `clinic_booking` if it does not exist;
2. selects `clinic_booking`;
3. removes old project tables safely;
4. creates all four tables and relationships.

You can also import `database/schema.sql` directly; it now contains the same `CREATE DATABASE` + `USE clinic_booking` statements.

### Recommended XAMPP setup

1. Start **Apache** and **MySQL** in XAMPP.
2. Open `http://localhost/phpmyadmin`.
3. Go to **Import**.
4. Choose `database/phpmyadmin_import.sql`.
5. Click **Import**.
6. Confirm that the `clinic_booking` database appears on the left.

You do **not** need to manually select a database before importing this file.

After that, from the project folder run:

```bash
npm install
npm run install:all
npm run setup
```

If you already imported the SQL manually, `npm run setup` is optional; it recreates the tables and then inserts the demo accounts/data.


## What changed in the Clinic Care version
- **Name and logo:** the app is now called *Clinic Care* and uses the supplied logo (`frontend/public/logo-*.png`) and its blue colour palette everywhere (landing, login, sidebar, favicon).
- **Public doctors:** `/doctors` and `/doctors/:id` need no account. Visitors see every doctor, weekly hours and live free/booked slots. Tapping a free slot sends a guest to sign in and brings them straight back to that doctor.
- **Admin adds doctors:** Admin → Doctors (name, email, specialty, phone, bio, temporary password). The doctor appears on the public page immediately. Admin can open any doctor's profile to see all their appointments, and remove a doctor (blocked while upcoming bookings exist).
- **Doctor profile shows their appointments:** after login a doctor lands on *My profile* with Upcoming / Past / All appointments (patient name, phone, email, reason) and can mark visits completed or no-show. Each doctor sees only their own patients.
- **Bug fix:** the doctor's *My day* page called a patient-only endpoint and failed; slot listing is now public/read-only so it works.
- **Database:** schema unchanged (`clinic_booking`: users, doctors, availability, appointments). Seed now has 5 doctors, each with weekly hours.
