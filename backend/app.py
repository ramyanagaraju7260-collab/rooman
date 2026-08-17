import os
import json

# Load environment variables from .env file if it exists
ENV_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
if os.path.exists(ENV_PATH):
    with open(ENV_PATH, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, val = line.split("=", 1)
                os.environ[key.strip()] = val.strip().strip('"').strip("'")

from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from werkzeug.utils import secure_filename

from database import (
    init_db, create_job, get_all_jobs, get_job, delete_job, 
    add_candidate, get_candidates_for_job
)
from parser import extract_raw_text
from scorer import calculate_semantic_similarity, evaluate_candidate_with_gemini
from utils import (
    allowed_file, extract_email_fallback, extract_phone_fallback, 
    generate_csv_data, generate_json_data
)

app = Flask(__name__)
# Enable CORS for frontend cross-origin requests
CORS(app)

# Ensure temp directory exists for parsing
TEMP_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "temp_uploads")
os.makedirs(TEMP_DIR, exist_ok=True)

# Initialize database schema on startup
init_db()

@app.route('/api/jobs', methods=['POST'])
def add_job_desc():
    """Endpoint to upload a job title and description."""
    data = request.get_json()
    if not data or 'title' not in data or 'description' not in data:
        return jsonify({"error": "Missing title or description"}), 400
        
    title = data['title'].strip()
    description = data['description'].strip()
    
    if not title or not description:
        return jsonify({"error": "Title and description cannot be empty"}), 400
        
    try:
        job_id = create_job(title, description)
        return jsonify({
            "message": "Job description uploaded successfully",
            "job_id": job_id
        }), 201
    except Exception as e:
        return jsonify({"error": f"Failed to save job: {str(e)}"}), 500

@app.route('/api/jobs', methods=['GET'])
def list_jobs():
    """Endpoint to retrieve all jobs."""
    try:
        jobs = get_all_jobs()
        return jsonify(jobs), 200
    except Exception as e:
        return jsonify({"error": f"Failed to retrieve jobs: {str(e)}"}), 500

@app.route('/api/jobs/<int:job_id>', methods=['GET'])
def get_job_detail(job_id):
    """Endpoint to retrieve a specific job."""
    try:
        job = get_job(job_id)
        if not job:
            return jsonify({"error": "Job not found"}), 404
        return jsonify(job), 200
    except Exception as e:
        return jsonify({"error": f"Failed to retrieve job: {str(e)}"}), 500

@app.route('/api/jobs/<int:job_id>', methods=['DELETE'])
def remove_job(job_id):
    """Endpoint to delete a job description and its candidate scores."""
    try:
        job = get_job(job_id)
        if not job:
            return jsonify({"error": "Job not found"}), 404
        delete_job(job_id)
        return jsonify({"message": "Job and associated candidates deleted successfully"}), 200
    except Exception as e:
        return jsonify({"error": f"Failed to delete job: {str(e)}"}), 500

@app.route('/api/jobs/<int:job_id>/resumes', methods=['POST'])
def process_resumes(job_id):
    """Endpoint to upload multiple resumes, extract text, score, run Gemini, and save."""
    job = get_job(job_id)
    if not job:
        return jsonify({"error": "Job description not found"}), 404
        
    if 'resumes' not in request.files:
        return jsonify({"error": "No file field 'resumes' provided"}), 400
        
    files = request.files.getlist('resumes')
    if not files or files[0].filename == '':
        return jsonify({"error": "No files selected"}), 400
        
    processed_count = 0
    errors = []
    
    for file in files:
        if not allowed_file(file.filename):
            errors.append(f"File {file.filename} is not a supported format (PDF, DOCX, TXT only)")
            continue
            
        filename = secure_filename(file.filename)
        temp_path = os.path.join(TEMP_DIR, filename)
        
        try:
            # Save file to temp folder
            file.save(temp_path)
            
            # Extract raw text
            raw_text = extract_raw_text(temp_path)
            if not raw_text.strip():
                errors.append(f"Could not extract text from {file.filename}")
                # Clean up and skip
                if os.path.exists(temp_path):
                    os.remove(temp_path)
                continue
                
            # Compute semantic similarity using SentenceTransformers (ranges from 0.0 to 1.0)
            semantic_score = calculate_semantic_similarity(job['description'], raw_text)
            
            # Compute Gemini assessment
            ai_data = evaluate_candidate_with_gemini(job['description'], raw_text)
            
            # Extract names & contact details, falling back to regex if Gemini returned placeholders or empty
            candidate_name = ai_data.get("candidate_name", "Unknown Candidate").strip()
            if candidate_name.lower() in ["unknown", "candidate's full name", "unknown candidate", ""]:
                # Use filename base as a fallback candidate name
                base_name, _ = os.path.splitext(filename)
                candidate_name = base_name.replace("_", " ").replace("-", " ").title()
                
            email = ai_data.get("email", "").strip()
            if not email or "@" not in email:
                email = extract_email_fallback(raw_text)
                
            phone = ai_data.get("phone", "").strip()
            if not phone:
                phone = extract_phone_fallback(raw_text)
                
            ats_score = ai_data.get("ats_score", 50.0)
            parsed_skills = json.dumps(ai_data.get("parsed_skills", []))
            
            # Structure AI analysis output
            ai_feedback_summary = {
                "strengths": ai_data.get("strengths", []),
                "weaknesses": ai_data.get("weaknesses", []),
                "missing_skills": ai_data.get("missing_skills", []),
                "feedback_summary": ai_data.get("feedback_summary", "No summary provided.")
            }
            ai_feedback = json.dumps(ai_feedback_summary)
            
            # Add to database
            add_candidate(
                job_id=job_id,
                filename=filename,
                candidate_name=candidate_name,
                email=email,
                phone=phone,
                raw_text=raw_text,
                ats_score=ats_score,
                semantic_score=semantic_score,
                ai_feedback=ai_feedback,
                parsed_skills=parsed_skills
            )
            processed_count += 1
            
        except Exception as e:
            errors.append(f"Failed to process {file.filename}: {str(e)}")
            
        finally:
            # Clean up temp file
            if os.path.exists(temp_path):
                os.remove(temp_path)
                
    return jsonify({
        "message": f"Successfully processed {processed_count} resumes.",
        "processed_count": processed_count,
        "errors": errors
    }), 200

@app.route('/api/jobs/<int:job_id>/candidates', methods=['GET'])
def get_candidates(job_id):
    """Endpoint to fetch candidate rankings for a specific job."""
    job = get_job(job_id)
    if not job:
        return jsonify({"error": "Job not found"}), 404
        
    try:
        candidates = get_candidates_for_job(job_id)
        return jsonify(candidates), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch candidates: {str(e)}"}), 500

@app.route('/api/jobs/<int:job_id>/export/csv', methods=['GET'])
def export_csv(job_id):
    """Endpoint to download candidates in CSV format."""
    job = get_job(job_id)
    if not job:
        return jsonify({"error": "Job not found"}), 404
        
    try:
        candidates = get_candidates_for_job(job_id)
        csv_data = generate_csv_data(candidates)
        
        filename = f"candidates_job_{job_id}.csv"
        return Response(
            csv_data,
            mimetype="text/csv",
            headers={"Content-disposition": f"attachment; filename={filename}"}
        )
    except Exception as e:
        return jsonify({"error": f"Failed to export CSV: {str(e)}"}), 500

@app.route('/api/jobs/<int:job_id>/export/json', methods=['GET'])
def export_json(job_id):
    """Endpoint to download candidates in JSON format."""
    job = get_job(job_id)
    if not job:
        return jsonify({"error": "Job not found"}), 404
        
    try:
        candidates = get_candidates_for_job(job_id)
        json_data = generate_json_data(candidates)
        
        filename = f"candidates_job_{job_id}.json"
        return Response(
            json_data,
            mimetype="application/json",
            headers={"Content-disposition": f"attachment; filename={filename}"}
        )
    except Exception as e:
        return jsonify({"error": f"Failed to export JSON: {str(e)}"}), 500

@app.route('/api/candidates/<int:candidate_id>/questions', methods=['POST'])
def get_candidate_questions(candidate_id):
    """Endpoint to generate tailored interview questions for a candidate."""
    from database import get_candidate
    from scorer import generate_interview_questions as gen_questions
    
    candidate = get_candidate(candidate_id)
    if not candidate:
        return jsonify({"error": "Candidate not found"}), 404
        
    try:
        questions = gen_questions(
            job_title=candidate['job_title'],
            job_desc=candidate['job_description'],
            candidate_name=candidate['candidate_name'],
            resume_text=candidate['raw_text'],
            ai_feedback=candidate['ai_feedback']
        )
        return jsonify(questions), 200
    except Exception as e:
        return jsonify({"error": f"Failed to generate questions: {str(e)}"}), 500

if __name__ == '__main__':
    # Flask dev server running on port 5000
    app.run(host='0.0.0.0', port=5000, debug=True)
