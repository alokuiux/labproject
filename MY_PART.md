# Clinic Care — Member 2
**Features: F3 Doctor availability, F4 30-minute slot generation + public doctor pages**

Ei zip-e pura project ache (shared base soho), tai ekhane run korlei shob kaj korbe. Karon login, doctor, slot ar booking ekta arekta-r upor nirbhorshil, alada kore dile run hoy na.
Tomar nijer part-er file gulo niche. Presentation/viva-te ei file gulo-i tumi explain korbe.

## F3 Availability
- backend/src/controllers/availabilityController.js
- backend/src/utils/rules.js (validateBlock, overlaps), config/rules.js
- frontend/src/pages/doctor/Availability.jsx, components/WeeklyHours.jsx
- database: availability table

## F4 Slots + doctor pages
- backend/src/services/slotService.js
- backend/src/controllers/doctorController.js (public list, profile, slots)
- frontend/src/pages/Doctors.jsx, DoctorProfile.jsx (public, no login)
- frontend/src/components/DoctorCard.jsx, pages/doctor/Day.jsx

## Run
```
npm run install:all
npm run setup        # database + demo data (backend/.env e DB_PASSWORD dao)
npm run dev:api      # terminal 1
npm run dev:web      # terminal 2 -> http://localhost:5173
```
Demo: admin@clinic.test / Admin@123 · patient1@clinic.test / Patient@123 · dr.farhana@clinic.test / Doctor@123
