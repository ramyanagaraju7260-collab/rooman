const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export async function getJobs() {
  const response = await fetch(`${API_BASE}/jobs`);
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || 'Failed to fetch jobs');
  }
  return response.json();
}

export async function getJob(jobId) {
  const response = await fetch(`${API_BASE}/jobs/${jobId}`);
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || 'Failed to fetch job details');
  }
  return response.json();
}

export async function createJob(title, description) {
  const response = await fetch(`${API_BASE}/jobs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title, description }),
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || 'Failed to create job');
  }
  return response.json();
}

export async function deleteJob(jobId) {
  const response = await fetch(`${API_BASE}/jobs/${jobId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || 'Failed to delete job');
  }
  return response.json();
}

export async function uploadResumes(jobId, files, onProgress) {
  const formData = new FormData();
  for (let i = 0; i < files.length; i++) {
    formData.append('resumes', files[i]);
  }

  // Use XMLHttpRequest to get upload progress notifications if needed,
  // or a simple fetch request for speed and simplicity. We will use fetch.
  const response = await fetch(`${API_BASE}/jobs/${jobId}/resumes`, {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || 'Failed to upload resumes');
  }
  return response.json();
}

export async function getCandidates(jobId) {
  const response = await fetch(`${API_BASE}/jobs/${jobId}/candidates`);
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || 'Failed to fetch candidates');
  }
  return response.json();
}

export function getExportCsvUrl(jobId) {
  return `${API_BASE}/jobs/${jobId}/export/csv`;
}

export function getExportJsonUrl(jobId) {
  return `${API_BASE}/jobs/${jobId}/export/json`;
}

export async function getCandidateQuestions(candidateId) {
  try {
    const response = await fetch(`${API_BASE}/candidates/${candidateId}/questions`, {
      method: 'POST'
    });
    if (!response.ok) {
      try {
        const err = await response.json();
        throw new Error(err.error || 'Failed to generate custom interview questions');
      } catch (jsonErr) {
        throw new Error(`Backend route not active (${response.status}). Please restart your Flask backend (python app.py) to load the new question generator routes.`);
      }
    }
    return await response.json();
  } catch (err) {
    throw new Error(err.message || 'Connection to backend failed');
  }
}

