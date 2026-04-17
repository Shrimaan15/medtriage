# MedTriage

RAG-enhanced agentic healthcare triage system built with Next.js 16 App Router, Tailwind CSS, MongoDB Atlas, LangGraph, and Groq.

## Features

- Patient intake with text and voice capture
- Retrieval-based RAG over `knowledge_base/protocols.json` (ranked context, top matches)
- Stateful triage workflow with retrieval, triage, SBAR generation, and persistence
- MongoDB-backed patient, doctor, and appointment schemas
- 4 departments with seeded doctors (2 doctors per department)
- Doctor dashboard filtered by department and sorted by ESI priority
- Doctor login with unique credentials per doctor and session-based dashboard access
- Logged-in doctors can only view patients assigned to their own doctor ID
- Appointment scheduling by doctor availability and rating
- SBAR rendered in a readable report-style component

## Environment variables

Copy `.env.example` to `.env.local` and set:

- `MONGODB_URI`
- `GROQ_API_KEY`

## Run locally

```bash
npm install
npm run dev
```

## Initialize MongoDB Atlas data

After setting `.env.local`, initialize collections and seed doctors:

- `POST /api/setup`

This seeds 8 doctors across:

- Cardiology
- Ophthalmology
- Neurology
- Internal Medicine

## Build

```bash
npm run build
```

## Routes

- `/` landing page
- `/patient` patient intake
- `/doctor` doctor dashboard
- `/api/triage` executes the LangGraph triage workflow
- `/api/doctors` returns doctors by department
- `/api/doctors/login` doctor login and credential listing
- `/api/doctors/logout` doctor logout
- `/api/appointments` schedules appointments with slot validation
- `/api/setup` initializes database records

## Seeded doctor login credentials (demo)

- `maya.shah` / `DOC1001`
- `arjun.mehta` / `DOC1002`
- `anya.kapoor` / `DOC2001`
- `liam.chen` / `DOC2002`
- `neha.iyer` / `DOC3001`
- `omar.rahman` / `DOC3002`
- `sofia.reed` / `DOC4001`
- `ethan.park` / `DOC4002`

## Notes

- Department assignment is determined by the RAG + LLM triage pipeline from user symptoms and uploaded document context.
- Uploaded PDF files are parsed and used as supplemental RAG context.
- Uploaded images are forwarded and shown in the doctor dashboard without processing.
