# Resume Screening AI Agent

A minimal, high-performance Resume Screening & Candidate Ranking AI Agent built for the Rooman AI Challenge. 

## Features
- **Job Description Upload**: Set specific title and job description parameters.
- **Multiple Resume Processing**: Upload multiple `PDF`, `DOCX`, and `TXT` files concurrently.
- **SentenceTransformers Embeddings**: Calculates semantic cosine similarity of resumes directly against job specifications.
- **Gemini 1.5 Flash evaluation**: Extracts structural candidate contact information, skills, key strengths, improvement zones, missing keywords, and detailed qualitative scoring feedback.
- **Dynamic Recruiter Dashboard**: Filter by minimum scores, search skills/names, sort dynamically, and drill down into AI analysis via detail sheets.
- **Data Export**: Single-click downloads for candidates in `CSV` or `JSON` formats.

## Setup Instructions

### 1. Backend Setup (Flask)
Go to the `backend/` directory, set up your virtual environment, install requirements, and run the server:

```bash
cd backend
python -m venv venv
# On Windows
venv\Scripts\activate
# On macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
```

Set your Gemini API Key environment variable:
```bash
# On Windows Powershell
$env:GEMINI_API_KEY="your_api_key_here"
# On Windows CMD
set GEMINI_API_KEY="your_api_key_here"
# On macOS/Linux
export GEMINI_API_KEY="your_api_key_here"
```

Start the Flask server:
```bash
python app.py
```
The backend server runs at `http://127.0.0.1:5000`.

### 2. Frontend Setup (React + Vite)
Go to the `frontend/` directory, install packages, and start the development server:

```bash
cd frontend
npm install
npm run dev
```
The frontend dev server runs at `http://localhost:3000` and reverse-proxies `/api` requests to the Flask server.
