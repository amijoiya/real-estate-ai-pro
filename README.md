# PIXORA AI â€“ An AI-Powered Real Estate Image Enhancement Platform

## Project Overview

PIXORA AI is a web-based real estate image enhancement platform designed to help users improve property photographs through image-processing tools and an intuitive editing interface.

The platform provides a dashboard, project management, image editing controls, bulk-processing interface, and a Python-based image-processing backend.

The project follows a modular architecture so that the current demo processing provider can be extended or replaced with real AI models in future development.

## Academic Information

| Detail | Information |
|---|---|
| University | The Islamia University of Bahawalpur |
| Campus | Baghdad-ul-Jadeed Campus |
| Department | Artificial Intelligence |
| Semester | 3rd Semester |
| Project Title | PIXORA AI â€“ An AI-Powered Real Estate Image Enhancement Platform |
| Group Leader | Muhammad Amir |
| Project Session | Fall 2026 |

## Group Members

| No. | Student Name | Roll Number |
|---:|---|---|
| 1 | Syed Danish | F25BARIN1M01258 |
| 2 | Rehman Mehar | F25BARIN1M01243 |
| 3 | Riyan Rajpoot | F25BARIN1M01261 |
| 4 | Muhammad Usman | F25BARIN1M01257 |
| 5 | Muhammad Sami | F25BARIN1M01278 |
| 6 | Muhammad Yasir | F25BARIN1M01283 |
| 7 | Husnain Khalid | F25BARIN1M01263 |
| 8 | Rizwan Bashir | F25BARIN1M01290 |
| 9 | Muhammad Amir | F25BARIN1M01245 |

## Main Features

- Responsive landing page and application interface.
- User authentication interface (login, signup and forgot password).
- Dashboard for viewing projects and image-processing activity.
- Project creation and management.
- Image upload and preview interface.
- Before-and-after image comparison.
- Image editing controls, including auto enhancement, exposure, HDR and colour adjustments.
- Sky replacement and other editing-tool demonstrations.
- Bulk image-processing interface with a simulated processing queue.
- Pricing and subscription interface.
- Storage and usage overview.
- Modular image-processing service architecture.

## Image Processing

The project includes a local Python image-processing backend built with FastAPI.

The implemented Pillow-based enhancement process applies:

- Brightness adjustment.
- Contrast adjustment.
- Colour enhancement.
- Sharpness enhancement.

NumPy is used to calculate image statistics, including mean pixel intensity and standard deviation.

**Important implementation note:** The frontend currently uses a demo processing provider by default. Its editing tools simulate results using preview filters and demo assets. The Python backend separately provides actual image enhancement through Pillow. The project does not currently claim that all editing tools use trained AI or machine-learning models.

## Technology Stack

### Frontend
- React 19
- TypeScript
- TanStack Start
- TanStack Router
- Vite
- Tailwind CSS
- Radix UI
- Lucide React

### Backend
- Python
- FastAPI
- Uvicorn
- Pillow
- NumPy
- rawpy (RAW image decoding support)

## Backend API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Checks backend availability |
| POST | `/api/enhance` | Processes an uploaded image |
| POST | `/api/raw-preview` | Attempts to generate a JPEG preview from a supported RAW image |

The backend runs locally on port `8000`.

RAW decoding is implemented in the backend, but RAW preview integration in the frontend remains limited and experimental.

## Project Setup

### Requirements

- Node.js and npm
- Python
- Git
- Windows, macOS or Linux

### 1. Clone the Repository

```bash
git clone <YOUR-GITHUB-REPOSITORY-URL>
cd <YOUR-REPOSITORY-FOLDER>
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Set Up the Python Backend

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the backend dependencies:

```bash
python -m pip install fastapi uvicorn python-multipart pillow numpy rawpy
```

### 4. Start the Backend

Run this command from the project root:

```powershell
python -m uvicorn python_backend.api:app --host 127.0.0.1 --port 8000 --reload
```

Backend health check:

```text
http://127.0.0.1:8000/api/health
```

### 5. Start the Frontend

Open another terminal in the project directory and run:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser. The frontend development server may select an available port automatically.

## Build and Type Check

To create a production build:

```bash
npm run build
```

To check TypeScript:

```bash
npx tsc --noEmit
```

## Project Structure

```text
PIXORA-AI/
â”œâ”€â”€ python_backend/
â”‚   â”œâ”€â”€ api.py
â”‚   â””â”€â”€ image_processor.py
â”œâ”€â”€ public/
â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ components/
â”‚   â”œâ”€â”€ routes/
â”‚   â”œâ”€â”€ services/
â”‚   â””â”€â”€ store/
â”œâ”€â”€ .gitignore
â”œâ”€â”€ package.json
â”œâ”€â”€ package-lock.json
â””â”€â”€ README.md
```

## Current Project Status and Future Scope

PIXORA AI is an academic semester project under development.

The current implementation provides a frontend application, project-management interface, demo editing workflows and a working local image-processing backend.

Future improvements may include:

- Integration of trained AI image-enhancement models.
- Improved RAW image preview and processing integration.
- Real sky replacement and virtual staging models.
- Persistent cloud storage.
- Complete authentication and subscription integrations.
- Production deployment and performance optimization.

## Academic Submission

**Submitted to:** The Islamia University of Bahawalpur
**Campus:** Baghdad-ul-Jadeed Campus
**Department:** Artificial Intelligence
**Semester:** 3rd Semester
**Project Session:** Fall 2026

**Group Leader:** Muhammad Amir

---

*PIXORA AI â€“ Improving Real Estate Photography Through Image Processing and AI-Assisted Technology.*
