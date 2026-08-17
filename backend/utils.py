import re
import csv
import io
import json

ALLOWED_EXTENSIONS = {'pdf', 'docx', 'txt'}

def allowed_file(filename):
    """Checks if the uploaded file has a supported format."""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def extract_email_fallback(text):
    """Regex-based email extraction fallback."""
    if not text:
        return ""
    email_pattern = r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+'
    match = re.search(email_pattern, text)
    return match.group(0) if match else ""

def extract_phone_fallback(text):
    """Regex-based phone number extraction fallback."""
    if not text:
        return ""
    # Matches common international and domestic formats
    phone_pattern = r'(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}'
    match = re.search(phone_pattern, text)
    return match.group(0) if match else ""

def generate_csv_data(candidates):
    """Generates a CSV string from a list of candidate records."""
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header row
    writer.writerow([
        "Rank", "Candidate Name", "Email", "Phone", "Filename", 
        "ATS Score (%)", "Semantic Similarity (%)", "Overall Match Score (%)", 
        "Skills", "Strengths", "Weaknesses", "Feedback Summary"
    ])
    
    for idx, cand in enumerate(candidates, 1):
        parsed_skills = cand.get("parsed_skills", "")
        # Handle parsed_skills storage representation (could be json or raw string list)
        skills = ""
        if parsed_skills:
            try:
                skills_list = json.loads(parsed_skills)
                skills = ", ".join(skills_list) if isinstance(skills_list, list) else str(parsed_skills)
            except Exception:
                skills = str(parsed_skills)
                
        # Handle strengths/weaknesses if they are saved in candidate fields or feedback
        feedback_raw = cand.get("ai_feedback", "")
        strengths = ""
        weaknesses = ""
        feedback_summary = ""
        if feedback_raw:
            try:
                feedback_json = json.loads(feedback_raw)
                strengths = ", ".join(feedback_json.get("strengths", []))
                weaknesses = ", ".join(feedback_json.get("weaknesses", []))
                feedback_summary = feedback_json.get("feedback_summary", "")
            except Exception:
                feedback_summary = str(feedback_raw)

        # Match score is composite
        ats = cand.get("ats_score", 0.0)
        semantic = cand.get("semantic_score", 0.0)
        overall = cand.get("match_score", (ats + (semantic * 100)) / 2.0)
        
        writer.writerow([
            idx,
            cand.get("candidate_name", "Unknown"),
            cand.get("email", ""),
            cand.get("phone", ""),
            cand.get("filename", ""),
            f"{ats:.1f}" if isinstance(ats, (int, float)) else ats,
            f"{semantic * 100:.1f}" if isinstance(semantic, (int, float)) else semantic,
            f"{overall * 100 if overall <= 1.0 else overall:.1f}",
            skills,
            strengths,
            weaknesses,
            feedback_summary
        ])
        
    return output.getvalue()

def generate_json_data(candidates):
    """Generates a formatted JSON string from a list of candidate records."""
    formatted_list = []
    for idx, cand in enumerate(candidates, 1):
        parsed_skills = []
        if cand.get("parsed_skills"):
            try:
                parsed_skills = json.loads(cand.get("parsed_skills"))
            except Exception:
                parsed_skills = [cand.get("parsed_skills")]
                
        ai_details = {}
        if cand.get("ai_feedback"):
            try:
                ai_details = json.loads(cand.get("ai_feedback"))
            except Exception:
                ai_details = {"feedback_summary": cand.get("ai_feedback")}

        ats = cand.get("ats_score", 0.0)
        semantic = cand.get("semantic_score", 0.0)
        overall = cand.get("match_score", (ats + (semantic * 100)) / 2.0)

        formatted_list.append({
            "rank": idx,
            "candidate_name": cand.get("candidate_name", "Unknown"),
            "email": cand.get("email", ""),
            "phone": cand.get("phone", ""),
            "filename": cand.get("filename", ""),
            "scores": {
                "ats_score": ats,
                "semantic_similarity": semantic,
                "overall_match_score": overall
            },
            "skills": parsed_skills,
            "strengths": ai_details.get("strengths", []),
            "weaknesses": ai_details.get("weaknesses", []),
            "missing_skills": ai_details.get("missing_skills", []),
            "feedback_summary": ai_details.get("feedback_summary", "")
        })
        
    return json.dumps(formatted_list, indent=2)
