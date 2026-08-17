import os
import json
import google.generativeai as genai
from sentence_transformers import SentenceTransformer, util

# Global cache for SentenceTransformer model to prevent reloading on each request
_model_cache = None

def get_sentence_transformer():
    """Lazily loads the SentenceTransformer model."""
    global _model_cache
    if _model_cache is None:
        _model_cache = SentenceTransformer('all-MiniLM-L6-v2')
    return _model_cache

def calculate_semantic_similarity(text1, text2):
    """Computes cosine similarity between two texts using SentenceTransformers."""
    if not text1.strip() or not text2.strip():
        return 0.0
    try:
        model = get_sentence_transformer()
        emb1 = model.encode(text1, convert_to_tensor=True)
        emb2 = model.encode(text2, convert_to_tensor=True)
        similarity = util.cos_sim(emb1, emb2)
        # Cosine similarity is [-1, 1], let's normalize/clip to [0, 1]
        score = float(similarity.item())
        return max(0.0, min(1.0, score))
    except Exception as e:
        print(f"Error calculation semantic similarity: {e}")
        return 0.0

def evaluate_candidate_with_gemini(job_desc, resume_text):
    """
    Uses Google Gemini API to analyze the resume against the job description.
    Returns a dictionary of analysis or fallback if key is missing or call fails.
    """
    api_key = os.environ.get("GEMINI_API_KEY")
    
    fallback_response = {
        "candidate_name": "Unknown",
        "email": "",
        "phone": "",
        "ats_score": 50,
        "missing_skills": [],
        "strengths": ["Parsed raw text successfully"],
        "weaknesses": ["Gemini evaluation skipped (API key missing or invalid)"],
        "parsed_skills": [],
        "feedback_summary": "Resume text parsed. Gemini API key is missing. Please set the GEMINI_API_KEY environment variable to enable detailed AI feedback."
    }

    if not api_key:
        print("Warning: GEMINI_API_KEY environment variable is not set. Returning fallback response.")
        return fallback_response

    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        prompt = f"""
You are an expert ATS (Applicant Tracking System) recruiter and resume screener.
Analyze the following candidate Resume against the given Job Description.
Extract the candidate's name, email, phone number, and a list of skills mentioned.
Compute an ATS Match Score (0 to 100) based on how well the candidate meets the qualifications.
Analyze the candidate's strengths, weaknesses, and identifying missing skills relative to the Job Description.
Provide a concise feedback summary.

Job Description:
\"\"\"
{job_desc}
\"\"\"

Resume Text:
\"\"\"
{resume_text}
\"\"\"

You MUST respond strictly in valid JSON format. Do not wrap the JSON in markdown code blocks or any other characters. The JSON structure must match this schema exactly:
{{
  "candidate_name": "Candidate's full name",
  "email": "Candidate's email",
  "phone": "Candidate's phone number",
  "ats_score": 85,
  "missing_skills": ["Skill A", "Skill B"],
  "strengths": ["Strength A", "Strength B"],
  "weaknesses": ["Weakness A", "Weakness B"],
  "parsed_skills": ["Skill 1", "Skill 2"],
  "feedback_summary": "A detailed 2-3 sentence summary of why this score was given."
}}
"""
        response = model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        
        if response and response.text:
            parsed_data = json.loads(response.text.strip())
            # Ensure ATS score is numeric
            if "ats_score" in parsed_data:
                try:
                    parsed_data["ats_score"] = float(parsed_data["ats_score"])
                except ValueError:
                    parsed_data["ats_score"] = 50.0
            return parsed_data
        else:
            return fallback_response
            
    except Exception as e:
        print(f"Error during Gemini API evaluation: {e}")
        return fallback_response

def generate_interview_questions(job_title, job_desc, candidate_name, resume_text, ai_feedback):
    """
    Generates 5 custom interview questions based on the candidate's resume gaps and strengths.
    """
    api_key = os.environ.get("GEMINI_API_KEY")
    
    default_questions = [
        {
            "question": "Could you walk me through your technical experience related to this role?",
            "expected_answer": "Demonstrate core skills and projects aligning with the job requirements."
        },
        {
            "question": "What is your experience working with technologies mentioned in your resume?",
            "expected_answer": "Detail project work, challenges overcome, and languages utilized."
        },
        {
            "question": "How do you handle learning new technical stacks when starting a project?",
            "expected_answer": "Show adaptive learning strategies, reading documentation, and quick setups."
        },
        {
            "question": "Can you describe a challenging technical bug you resolved recently?",
            "expected_answer": "Detail problem identification, debugging steps, and resolution logic."
        },
        {
            "question": "Why are you interested in this specific role and organization?",
            "expected_answer": "Align personal goals with the job description and team focus."
        }
    ]

    if not api_key:
        print("Warning: GEMINI_API_KEY is not set. Returning default interview questions.")
        return default_questions

    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        prompt = f"""
You are an expert technical interviewer for a role as a "{job_title}".
Analyze the candidate "{candidate_name}"'s resume text and our initial AI feedback (strengths, weaknesses, missing skills).
Generate exactly 5 targeted technical interview questions designed to test the candidate's actual competency, specifically probing the areas where they have skill gaps or weaknesses relative to the job requirements.
For each question, provide a brief guideline of what the expected answer should touch upon.

Job Description:
\"\"\"
{job_desc}
\"\"\"

Resume Text:
\"\"\"
{resume_text}
\"\"\"

AI Feedback Gaps:
\"\"\"
{ai_feedback}
\"\"\"

You MUST respond strictly in valid JSON format. Do not wrap the JSON in markdown code blocks or any other characters. The JSON structure must be a list of 5 objects matching this schema exactly:
[
  {{
    "question": "The interview question text here...",
    "expected_answer": "Brief summary of what a strong answer should cover."
  }},
  ...
]
"""
        response = model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        
        if response and response.text:
            return json.loads(response.text.strip())
            
    except Exception as e:
        print(f"Error generating interview questions: {e}")
        
    return default_questions

