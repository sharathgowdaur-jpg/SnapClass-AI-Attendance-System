# SnapClass Frontend (Angular)

Unified Angular frontend for **SnapClass — AI Powered Attendance System**, containing:

- `/` — Landing page
- `/app` — Portal selector (Student / Teacher)
- `/app/student` — Student FaceID login, consent-based registration, dashboard, and QR `?join-code=` enrollment
- `/app/teacher` — Teacher login/register, Face & Voice attendance, subject management, QR sharing, and attendance records

## Commands

```bash
npm install      # Install dependencies
npm start        # Run dev server at http://localhost:4200
npm run build    # Production build to dist/frontend
npm test         # Run unit tests
```

## Configuration

Set your deployed FastAPI backend URL in `src/environments/environment.prod.ts` before building for production. Never put Supabase keys or backend secrets inside the Angular project.
