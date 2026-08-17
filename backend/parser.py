import os
from pypdf import PdfReader
import docx2txt

def parse_pdf(file_path):
    """Extracts text from a PDF file using pypdf."""
    text = ""
    try:
        reader = PdfReader(file_path)
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    except Exception as e:
        print(f"Error parsing PDF {file_path}: {e}")
    return text.strip()

def parse_docx(file_path):
    """Extracts text from a DOCX file using docx2txt."""
    try:
        text = docx2txt.process(file_path)
        return text.strip() if text else ""
    except Exception as e:
        print(f"Error parsing DOCX {file_path}: {e}")
        return ""

def parse_txt(file_path):
    """Extracts text from a plain text file using UTF-8 or Latin-1 fallback."""
    try:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            return f.read().strip()
    except Exception as e:
        print(f"Error parsing TXT {file_path}: {e}")
        return ""

def extract_raw_text(file_path):
    """Detects file extension and extracts raw text accordingly."""
    _, ext = os.path.splitext(file_path.lower())
    if ext == '.pdf':
        return parse_pdf(file_path)
    elif ext == '.docx':
        return parse_docx(file_path)
    elif ext in ['.txt', '.rtf']:
        return parse_txt(file_path)
    else:
        return ""
