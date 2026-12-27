# E-WELL

Engineering Wellness is a campus wellness app for final-year students. It tracks daily habits, warns during exam week, and gives a short path from stress to rest, medicine reminders, reports, and help.

## Stack

- React, Vite, and Material UI
- Express API with JWT login
- PostgreSQL
- Gemini for the AI companion and wellness coach

## Local run

1. Create a PostgreSQL database named `ewell_db`.
2. Copy `server/.env.example` to `server/.env` and fill in the values.
3. Install dependencies in `server/` and `client/`.
4. From `server/`, run `npm run setup`, then `npm run seed` if you want a ready demo account.
5. Start the API with `npm start`.
6. Start the app with `npm run dev` in `client/`.

Open `http://localhost:5173`.

Demo account after seeding: `demo@ewell.test` / `ewelldemo`.

Teacher login: `teacher@ewell.test` / `ewellteacher`. College login: `college@ewell.test` / `ewellcollege`. New staff can register from the teacher login page. Staff see campus stress counts only. Student names stay private.

## Scaled run

The API is prepared for more students on one server:

- Database pool of 20 connections
- Indexes on user history, reminders, batch pulse, and buddy alerts
- History queries return the recent window instead of every past row
- Login and AI routes are rate limited
- JSON responses are compressed
- Production mode can serve the built React app from the API

For a classroom or lab machine with Docker:

```bash
docker compose up --build
```

Then open `http://localhost:8080`. Set `JWT_SECRET` and `GEMINI_API_KEY` in the shell before starting if you want the AI features in that deployment.

## Demo path

Login, open Home, show the exam-week warning, log stress, open Breathe, mark a medicine reminder, open Reports, then AI companion, then Emergency help. For staff, open Teacher login and show the campus stress counts.
