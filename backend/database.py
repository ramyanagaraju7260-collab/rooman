import sqlite3
import os

DATABASE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "resume_screening.db")

def get_db_connection():
    """Establishes a connection to the SQLite database with row factory enabled."""
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db():
    """Initializes the database schema if it doesn't already exist."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Create jobs table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Create candidates/resumes table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS candidates (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            job_id INTEGER NOT NULL,
            filename TEXT NOT NULL,
            candidate_name TEXT,
            email TEXT,
            phone TEXT,
            raw_text TEXT,
            ats_score REAL,
            semantic_score REAL,
            ai_feedback TEXT,
            parsed_skills TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (job_id) REFERENCES jobs (id) ON DELETE CASCADE
        )
    """)
    
    conn.commit()
    conn.close()

def create_job(title, description):
    """Inserts a new job description and returns its ID."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO jobs (title, description) VALUES (?, ?)",
        (title, description)
    )
    job_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return job_id

def get_all_jobs():
    """Returns a list of all job descriptions."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, title, description, created_at FROM jobs ORDER BY created_at DESC")
    jobs = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jobs

def get_job(job_id):
    """Retrieves a single job description by its ID."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, title, description, created_at FROM jobs WHERE id = ?", (job_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def delete_job(job_id):
    """Deletes a job description and its associated candidates."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM jobs WHERE id = ?", (job_id,))
    conn.commit()
    conn.close()

def add_candidate(job_id, filename, candidate_name, email, phone, raw_text, ats_score, semantic_score, ai_feedback, parsed_skills):
    """Inserts a parsed and evaluated candidate resume."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO candidates (
            job_id, filename, candidate_name, email, phone, raw_text, 
            ats_score, semantic_score, ai_feedback, parsed_skills
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        job_id, filename, candidate_name, email, phone, raw_text, 
        ats_score, semantic_score, ai_feedback, parsed_skills
    ))
    candidate_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return candidate_id

def get_candidates_for_job(job_id):
    """Retrieves all candidates for a specific job, ordered by composite score descending."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, job_id, filename, candidate_name, email, phone, raw_text, 
               ats_score, semantic_score, ai_feedback, parsed_skills, created_at,
               ((ats_score + (semantic_score * 100)) / 2) AS match_score
        FROM candidates 
        WHERE job_id = ? 
        ORDER BY match_score DESC
    """, (job_id,))
    candidates = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return candidates

def get_candidate(candidate_id):
    """Retrieves a single candidate record joined with their job details."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT c.id, c.job_id, c.filename, c.candidate_name, c.email, c.phone, c.raw_text, 
               c.ats_score, c.semantic_score, c.ai_feedback, c.parsed_skills, c.created_at,
               j.title AS job_title, j.description AS job_description
        FROM candidates c
        JOIN jobs j ON c.job_id = j.id
        WHERE c.id = ?
    """, (candidate_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

