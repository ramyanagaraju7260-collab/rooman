import React, { useState, useEffect } from 'react';
import { 
  Briefcase, UploadCloud, Search, Download, Trash2, User, 
  AlertCircle, CheckCircle2, ArrowUpDown, X, Plus, FileText, 
  Mail, Phone, ChevronRight, BarChart3, Star, Filter, Sparkles,
  Users, Award, TrendingUp, CheckSquare, Square, Columns,
  HelpCircle, Check, Copy, ClipboardCheck
} from 'lucide-react';
import { 
  getJobs, getJob, createJob, deleteJob, 
  uploadResumes, getCandidates, getExportCsvUrl, getExportJsonUrl,
  getCandidateQuestions
} from './api';

export default function App() {
  // State variables
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [currentJob, setCurrentJob] = useState(null);
  const [candidates, setCandidates] = useState([]);
  
  // UI states
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null); // { success: bool, message: str, errors: [] }
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  
  // Advanced features state
  const [selectedForComparison, setSelectedForComparison] = useState([]);
  const [showComparisonModal, setShowComparisonModal] = useState(false);
  const [selectedSkillFilter, setSelectedSkillFilter] = useState(null);
  const [atsWeight, setAtsWeight] = useState(50); // Default weight is 50/50 blend

  // Custom AI Interview Questions state
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [generatedQuestions, setGeneratedQuestions] = useState([]);
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  // Form states
  const [showCreateJobForm, setShowCreateJobForm] = useState(false);
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobDescription, setNewJobDescription] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  
  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('match_score');
  const [sortOrder, setSortOrder] = useState('desc');
  const [minAtsScore, setMinAtsScore] = useState(0);
  const [minSemanticScore, setMinSemanticScore] = useState(0);

  // Load jobs on mount
  useEffect(() => {
    loadJobs();
  }, []);

  // Load candidates when job selection changes
  useEffect(() => {
    if (selectedJobId) {
      loadJobDetails(selectedJobId);
      loadCandidates(selectedJobId);
    } else {
      setCurrentJob(null);
      setCandidates([]);
    }
    setSelectedCandidate(null);
    setSelectedFiles([]);
    setUploadStatus(null);
    setSelectedForComparison([]);
    setSelectedSkillFilter(null);
  }, [selectedJobId]);

  // Reset interview questions when switching selected candidate
  useEffect(() => {
    setGeneratedQuestions([]);
    setCopiedQuestions(false);
  }, [selectedCandidate]);

  const loadJobs = async () => {
    setLoadingJobs(true);
    try {
      const data = await getJobs();
      setJobs(data);
      if (data.length > 0 && !selectedJobId) {
        setSelectedJobId(data[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingJobs(false);
    }
  };

  const loadJobDetails = async (jobId) => {
    try {
      const data = await getJob(jobId);
      setCurrentJob(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadCandidates = async (jobId) => {
    setLoadingCandidates(true);
    try {
      const data = await getCandidates(jobId);
      setCandidates(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingCandidates(false);
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!newJobTitle.trim() || !newJobDescription.trim()) return;

    try {
      const res = await createJob(newJobTitle, newJobDescription);
      await loadJobs();
      setSelectedJobId(res.job_id);
      setNewJobTitle('');
      setNewJobDescription('');
      setShowCreateJobForm(false);
    } catch (err) {
      alert(err.message || 'Failed to create job');
    }
  };

  const handleDeleteJob = async (jobId, e) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this job description and all its candidates?')) return;
    
    try {
      await deleteJob(jobId);
      if (selectedJobId === jobId) {
        setSelectedJobId(null);
      }
      await loadJobs();
    } catch (err) {
      alert(err.message || 'Failed to delete job');
    }
  };

  const handleFileChange = (e) => {
    setSelectedFiles(Array.from(e.target.files));
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0 || !selectedJobId) return;

    setUploading(true);
    setUploadStatus(null);
    try {
      const res = await uploadResumes(selectedJobId, selectedFiles);
      setUploadStatus({
        success: true,
        message: res.message,
        errors: res.errors || []
      });
      setSelectedFiles([]);
      loadCandidates(selectedJobId);
    } catch (err) {
      setUploadStatus({
        success: false,
        message: err.message || 'Failed to upload and parse resumes.',
        errors: []
      });
    } finally {
      setUploading(false);
    }
  };

  // Generate tailored questions via AI
  const handleGenerateQuestions = async () => {
    if (!selectedCandidate) return;
    setLoadingQuestions(true);
    try {
      const questions = await getCandidateQuestions(selectedCandidate.id);
      setGeneratedQuestions(questions);
    } catch (err) {
      alert(err.message || 'Failed to generate tailored interview questions.');
    } finally {
      setLoadingQuestions(false);
    }
  };

  // Copy interview questions list
  const copyQuestionsToClipboard = () => {
    if (generatedQuestions.length === 0) return;
    const textToCopy = generatedQuestions.map((q, idx) => 
      `Q${idx + 1}: ${q.question}\nExpected Focus: ${q.expected_answer}\n`
    ).join('\n');
    
    navigator.clipboard.writeText(textToCopy);
    setCopiedQuestions(true);
    setTimeout(() => setCopiedQuestions(false), 2000);
  };

  // Score badge class
  const getScoreBadgeClass = (score) => {
    if (score >= 80) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (score >= 60) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  // Checkbox Compare Management
  const toggleCompareCandidate = (cand, e) => {
    e.stopPropagation();
    if (selectedForComparison.some(c => c.id === cand.id)) {
      setSelectedForComparison(selectedForComparison.filter(c => c.id !== cand.id));
    } else {
      if (selectedForComparison.length >= 3) {
        alert("You can compare a maximum of 3 candidates simultaneously.");
        return;
      }
      setSelectedForComparison([...selectedForComparison, cand]);
    }
  };

  // Analytics Computations
  const totalApplicants = candidates.length;
  
  const highestFit = candidates.reduce((max, cand) => {
    const overall = cand.match_score <= 1.0 ? cand.match_score * 100 : cand.match_score;
    return overall > max.score ? { score: overall, name: cand.candidate_name } : max;
  }, { score: 0, name: 'N/A' });

  const averageMatch = totalApplicants > 0 
    ? candidates.reduce((sum, cand) => {
        const overall = cand.match_score <= 1.0 ? cand.match_score * 100 : cand.match_score;
        return sum + overall;
      }, 0) / totalApplicants
    : 0;

  // Extract unique skills and counts
  const skillCounts = {};
  candidates.forEach(cand => {
    try {
      const skills = JSON.parse(cand.parsed_skills || '[]');
      if (Array.isArray(skills)) {
        skills.forEach(skill => {
          const cleanSkill = skill.trim();
          if (cleanSkill) {
            skillCounts[cleanSkill] = (skillCounts[cleanSkill] || 0) + 1;
          }
        });
      }
    } catch(e) {}
  });

  const topSkills = Object.entries(skillCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const filteredCandidates = candidates
    .filter(cand => {
      const parsed_skills = JSON.parse(cand.parsed_skills || '[]');
      
      const matchQuery = 
        cand.candidate_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (cand.email && cand.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
        parsed_skills.some(skill => skill.toLowerCase().includes(searchQuery.toLowerCase()));

      const overall = cand.match_score <= 1.0 ? cand.match_score * 100 : cand.match_score;
      const semantic = cand.semantic_score <= 1.0 ? cand.semantic_score * 100 : cand.semantic_score;
      const ats = cand.ats_score;

      const matchesScores = ats >= minAtsScore && semantic >= minSemanticScore;

      const matchesSkillTag = selectedSkillFilter
        ? parsed_skills.some(skill => skill.trim().toLowerCase() === selectedSkillFilter.toLowerCase())
        : true;

      return matchQuery && matchesScores && matchesSkillTag;
    })
    .sort((a, b) => {
      let valA, valB;
      if (sortBy === 'match_score') {
        // Calculate dynamically based on user weighting state
        const atsA = a.ats_score;
        const semA = a.semantic_score <= 1.0 ? a.semantic_score * 100 : a.semantic_score;
        valA = (atsA * (atsWeight / 100)) + (semA * ((100 - atsWeight) / 100));

        const atsB = b.ats_score;
        const semB = b.semantic_score <= 1.0 ? b.semantic_score * 100 : b.semantic_score;
        valB = (atsB * (atsWeight / 100)) + (semB * ((100 - atsWeight) / 100));
      } else if (sortBy === 'ats_score') {
        valA = a.ats_score;
        valB = b.ats_score;
      } else if (sortBy === 'semantic_score') {
        valA = a.semantic_score <= 1.0 ? a.semantic_score * 100 : a.semantic_score;
        valB = b.semantic_score <= 1.0 ? b.semantic_score * 100 : b.semantic_score;
      } else {
        valA = a.candidate_name.toLowerCase();
        valB = b.candidate_name.toLowerCase();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      
      {/* 1. SIDEBAR - Job Management */}
      <aside className="w-80 bg-white border-r border-slate-200 flex flex-col flex-shrink-0">
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <div className="bg-emerald-500 p-2 rounded-lg text-white">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-800 tracking-tight leading-none text-base">ATS Screener</h1>
            <span className="text-xs text-slate-400 font-medium">Talent Intelligence Portal</span>
          </div>
        </div>

        <div className="p-4">
          <button 
            onClick={() => setShowCreateJobForm(true)}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-all shadow-sm shadow-emerald-200 text-sm"
          >
            <Plus className="w-4 h-4" />
            New Job Description
          </button>
        </div>

        {/* Jobs list */}
        <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1">
          <h3 className="px-2 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Job Descriptions</h3>
          {loadingJobs ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-emerald-500 border-t-transparent"></div>
            </div>
          ) : jobs.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-6">No jobs created yet.</p>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                onClick={() => {
                  setSelectedJobId(job.id);
                  setShowCreateJobForm(false);
                }}
                className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all border text-sm ${
                  selectedJobId === job.id
                    ? 'bg-emerald-50 border-emerald-100 text-emerald-950 font-medium'
                    : 'bg-white border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Briefcase className={`w-4 h-4 flex-shrink-0 ${selectedJobId === job.id ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span className="truncate">{job.title}</span>
                </div>
                <button
                  onClick={(e) => handleDeleteJob(job.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-rose-600 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* 2. MAIN LAYOUT */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* Header */}
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-8 flex-shrink-0">
          <div className="flex items-center gap-4">
            {currentJob && !showCreateJobForm && (
              <div>
                <h2 className="font-semibold text-slate-800 text-lg leading-tight">{currentJob.title}</h2>
                <p className="text-xs text-slate-400">Review candidates, compute AI metrics, and compare fits</p>
              </div>
            )}
            {showCreateJobForm && (
              <h2 className="font-semibold text-slate-800 text-lg">Define New Job Description</h2>
            )}
          </div>
        </header>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          
          {/* CREATE JOB FORM VIEW */}
          {showCreateJobForm || !selectedJobId ? (
            <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-800 mb-2">Create Job Description</h3>
              <p className="text-slate-400 text-xs mb-6">Enter details for the target role. Resumes uploaded to this role will be ranked against these requirements.</p>
              
              <form onSubmit={handleCreateJob} className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Job Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Fullstack Developer"
                    value={newJobTitle}
                    onChange={(e) => setNewJobTitle(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Job Requirements & Description</label>
                  <textarea
                    required
                    rows={8}
                    placeholder="Paste job details, necessary tech stack, qualifications, and experience level required..."
                    value={newJobDescription}
                    onChange={(e) => setNewJobDescription(e.target.value)}
                    className="w-full px-4 py-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all font-sans"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  {jobs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowCreateJobForm(false)}
                      className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-6 rounded-lg transition-all text-sm"
                  >
                    Save & Initialize
                  </button>
                </div>
              </form>
            </div>
          ) : (
            
            // JOB ACTIVE DASHBOARD
            <>
              {/* Pool Analytics Metrics Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-blue-50 text-blue-600">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Applicants</p>
                    <h4 className="text-xl font-black text-slate-800 mt-0.5">{totalApplicants} Resumes</h4>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-amber-50 text-amber-600">
                    <Award className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Highest Fit Match</p>
                    <h4 className="text-xl font-black text-slate-800 mt-0.5 truncate">
                      {highestFit.score > 0 ? `${highestFit.score.toFixed(0)}%` : 'N/A'}
                    </h4>
                    {highestFit.score > 0 && (
                      <p className="text-[10px] text-slate-400 truncate">{highestFit.name}</p>
                    )}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Average Fit Score</p>
                    <h4 className="text-xl font-black text-slate-800 mt-0.5">
                      {averageMatch > 0 ? `${averageMatch.toFixed(0)}%` : 'N/A'}
                    </h4>
                  </div>
                </div>
              </div>

              {/* Job Info Card & Resume Uploader */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Description View (Left 2 cols) */}
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 mb-2 uppercase tracking-wide">Job Description</h3>
                    <p className="text-slate-600 text-sm whitespace-pre-line leading-relaxed max-h-48 overflow-y-auto pr-2">
                      {currentJob?.description}
                    </p>
                  </div>
                  <div className="border-t border-slate-100 pt-4 mt-4 flex items-center justify-between text-xs text-slate-400">
                    <span>Created: {currentJob && new Date(currentJob.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Uploader (Right Col) */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 mb-3 uppercase tracking-wide">Upload Candidate Resumes</h3>
                    <form onSubmit={handleUploadSubmit} className="space-y-4">
                      
                      <div className="border-2 border-dashed border-slate-200 rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer hover:border-emerald-400 transition-all relative">
                        <input
                          type="file"
                          multiple
                          accept=".pdf,.docx,.txt"
                          onChange={handleFileChange}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                        <UploadCloud className="w-8 h-8 text-slate-400 mb-2" />
                        <span className="text-xs font-medium text-slate-600 text-center">Drag files here or click to browse</span>
                        <span className="text-[10px] text-slate-400 text-center mt-1">PDF, DOCX, TXT formats only</span>
                      </div>

                      {selectedFiles.length > 0 && (
                        <div className="bg-slate-50 rounded-lg p-3 max-h-24 overflow-y-auto space-y-1">
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Selected Resumes ({selectedFiles.length})</p>
                          {selectedFiles.map((file, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs text-slate-600 min-w-0">
                              <span className="truncate pr-4">{file.name}</span>
                              <span className="text-[10px] text-slate-400">{(file.size / 1024).toFixed(0)} KB</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={selectedFiles.length === 0 || uploading}
                        className={`w-full py-2 px-4 rounded-lg font-medium text-sm transition-all flex items-center justify-center gap-2 ${
                          selectedFiles.length === 0
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : uploading
                            ? 'bg-emerald-100 text-emerald-700 cursor-wait'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                        }`}
                      >
                        {uploading ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-emerald-700 border-t-transparent"></div>
                            <span>Analyzing with Gemini...</span>
                          </>
                        ) : (
                          <>
                            <span>Analyze Resumes</span>
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                  {/* Upload result alert */}
                  {uploadStatus && (
                    <div className={`mt-3 p-3 rounded-lg border text-xs flex gap-2.5 items-start ${
                      uploadStatus.success 
                        ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                        : 'bg-rose-50 border-rose-100 text-rose-800'
                    }`}>
                      {uploadStatus.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-semibold">{uploadStatus.message}</p>
                        {uploadStatus.errors.length > 0 && (
                          <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[10px]">
                            {uploadStatus.errors.map((err, i) => (
                              <li key={i}>{err}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Skills Tag Cloud section */}
              {topSkills.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Top Skills In Pool (Click to filter)</h4>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setSelectedSkillFilter(null)}
                      className={`text-xs px-3 py-1 rounded-full font-medium transition-all ${
                        selectedSkillFilter === null
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      All Skills
                    </button>
                    {topSkills.map(([skill, count]) => (
                      <button
                        key={skill}
                        onClick={() => setSelectedSkillFilter(selectedSkillFilter === skill ? null : skill)}
                        className={`text-xs px-3 py-1 rounded-full font-medium transition-all flex items-center gap-1.5 ${
                          selectedSkillFilter === skill
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <span>{skill}</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                          selectedSkillFilter === skill ? 'bg-emerald-700 text-emerald-100' : 'bg-slate-200 text-slate-500'
                        }`}>{count}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Candidates Ranking Section */}
              <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
                
                {/* Table Filters & Exports header */}
                <div className="p-6 border-b border-slate-100 flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center bg-slate-50/50">
                  <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto">
                    {/* Search bar */}
                    <div className="relative w-full md:w-56">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search by name, skill..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-1.5 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all text-slate-700"
                      />
                    </div>
                    
                    {/* Range Filters */}
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-medium">
                      <div className="flex items-center gap-1.5">
                        <span>Min ATS:</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={minAtsScore}
                          onChange={(e) => setMinAtsScore(Number(e.target.value))}
                          className="w-16 accent-emerald-600 cursor-pointer"
                        />
                        <span className="font-bold text-slate-700 w-5">{minAtsScore}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span>Min Semantic:</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={minSemanticScore}
                          onChange={(e) => setMinSemanticScore(Number(e.target.value))}
                          className="w-16 accent-emerald-600 cursor-pointer"
                        />
                        <span className="font-bold text-slate-700 w-5">{minSemanticScore}</span>
                      </div>
                    </div>

                    {/* NEW: Weighted Scoring Configurator Slider */}
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium border-t lg:border-t-0 lg:border-l border-slate-200 pt-2 lg:pt-0 lg:pl-4">
                      <span>Score Weights:</span>
                      <span className="font-bold text-slate-700 text-[11px]">{atsWeight}% ATS</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={atsWeight}
                        onChange={(e) => setAtsWeight(Number(e.target.value))}
                        className="w-20 accent-emerald-600 cursor-pointer"
                      />
                      <span className="font-bold text-slate-700 text-[11px]">{100 - atsWeight}% Semantic</span>
                    </div>

                  </div>

                  {/* CSV/JSON Download */}
                  <div className="flex items-center gap-2 self-end lg:self-auto">
                    {candidates.length > 0 && (
                      <>
                        <a
                          href={getExportCsvUrl(selectedJobId)}
                          download
                          className="flex items-center gap-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 font-medium py-1.5 px-3 rounded-lg text-xs transition-all hover:bg-slate-50 shadow-sm"
                        >
                          <Download className="w-3.5 h-3.5 text-slate-500" />
                          <span>CSV</span>
                        </a>
                        <a
                          href={getExportJsonUrl(selectedJobId)}
                          download
                          className="flex items-center gap-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 font-medium py-1.5 px-3 rounded-lg text-xs transition-all hover:bg-slate-50 shadow-sm"
                        >
                          <Download className="w-3.5 h-3.5 text-slate-500" />
                          <span>JSON</span>
                        </a>
                      </>
                    )}
                  </div>
                </div>

                {/* Table layout */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-bold uppercase tracking-wider bg-slate-50/20">
                        <th className="py-3 px-4 w-12 text-center">Compare</th>
                        <th className="py-3 px-4 w-16 text-center">Rank</th>
                        <th className="py-3 px-6">Candidate</th>
                        <th className="py-3 px-6 cursor-pointer hover:bg-slate-50" onClick={() => handleSort('ats_score')}>
                          <div className="flex items-center gap-1">
                            <span>ATS Score</span>
                            <ArrowUpDown className="w-3 h-3" />
                          </div>
                        </th>
                        <th className="py-3 px-6 cursor-pointer hover:bg-slate-50" onClick={() => handleSort('semantic_score')}>
                          <div className="flex items-center gap-1">
                            <span>Semantic Score</span>
                            <ArrowUpDown className="w-3 h-3" />
                          </div>
                        </th>
                        <th className="py-3 px-6 cursor-pointer hover:bg-slate-50" onClick={() => handleSort('match_score')}>
                          <div className="flex items-center gap-1">
                            <span>Overall Match</span>
                            <ArrowUpDown className="w-3 h-3" />
                          </div>
                        </th>
                        <th className="py-3 px-6">Top Skills</th>
                        <th className="py-3 px-6 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {loadingCandidates ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-slate-400">
                            <div className="flex justify-center items-center gap-2">
                              <div className="animate-spin rounded-full h-4 w-4 border-2 border-emerald-500 border-t-transparent"></div>
                              <span>Loading candidate pool...</span>
                            </div>
                          </td>
                        </tr>
                      ) : filteredCandidates.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-slate-400">
                            {candidates.length === 0 
                              ? 'No resumes uploaded yet. Upload resumes above to start screening.'
                              : 'No candidates match your current search queries or score filters.'}
                          </td>
                        </tr>
                      ) : (
                        filteredCandidates.map((cand, idx) => {
                          const parsedSkills = JSON.parse(cand.parsed_skills || '[]');
                          const semantic = cand.semantic_score <= 1.0 ? cand.semantic_score * 100 : cand.semantic_score;
                          const ats = cand.ats_score;
                          
                          // Recalculate dynamic overall match based on weight slider state
                          const overall = (ats * (atsWeight / 100)) + (semantic * ((100 - atsWeight) / 100));
                          
                          const isSelectedForCompare = selectedForComparison.some(c => c.id === cand.id);
                          const isTopMatch = idx === 0 && sortBy === 'match_score';
                          
                          return (
                            <tr 
                              key={cand.id}
                              onClick={() => setSelectedCandidate(cand)}
                              className={`hover:bg-slate-50/80 cursor-pointer group transition-colors ${
                                isTopMatch ? 'bg-amber-50/30 hover:bg-amber-50/50' : ''
                              }`}
                            >
                              <td className="py-4 px-4 text-center">
                                <button
                                  type="button"
                                  onClick={(e) => toggleCompareCandidate(cand, e)}
                                  className={`p-1 rounded-md transition-colors ${
                                    isSelectedForCompare ? 'text-emerald-600' : 'text-slate-300 hover:text-slate-400'
                                  }`}
                                >
                                  {isSelectedForCompare ? (
                                    <CheckSquare className="w-4 h-4" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                              </td>
                              <td className="py-4 px-4 text-center font-bold text-slate-400">
                                {isTopMatch ? (
                                  <span className="text-amber-500 font-extrabold text-sm" title="Top Applicant Fit">🏆</span>
                                ) : (
                                  `#${idx + 1}`
                                )}
                              </td>
                              <td className="py-4 px-6">
                                <div className="flex items-center gap-1.5">
                                  <div className="font-semibold text-slate-800">{cand.candidate_name}</div>
                                  {isTopMatch && (
                                    <span className="bg-amber-100 text-amber-800 text-[8px] font-black uppercase px-1.5 py-0.2 rounded-full border border-amber-200 tracking-wider">Top Match</span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-400 flex items-center gap-1 max-w-[200px] truncate">
                                  <FileText className="w-3 h-3 shrink-0" />
                                  <span>{cand.filename}</span>
                                </div>
                              </td>
                              <td className="py-4 px-6">
                                <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${getScoreBadgeClass(ats)}`}>
                                  {ats.toFixed(0)}%
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${getScoreBadgeClass(semantic)}`}>
                                  {semantic.toFixed(0)}%
                                </span>
                              </td>
                              <td className="py-4 px-6 font-bold text-slate-900">
                                <span className={`px-2.5 py-1 rounded-full border text-[10px] font-bold ${getScoreBadgeClass(overall)}`}>
                                  {overall.toFixed(0)}%
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                <div className="flex flex-wrap gap-1 max-w-[200px] md:max-w-xs">
                                  {parsedSkills.slice(0, 3).map((skill, i) => (
                                    <span key={i} className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px] font-medium truncate">
                                      {skill}
                                    </span>
                                  ))}
                                  {parsedSkills.length > 3 && (
                                    <span className="text-[9px] text-slate-400 font-bold self-center">
                                      +{parsedSkills.length - 3} more
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-4 px-6 text-right">
                                <button className="inline-flex items-center gap-0.5 text-emerald-600 hover:text-emerald-700 font-semibold transition-all">
                                  <span>Details</span>
                                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

        </div>
      </main>

      {/* Floating Compare trigger button */}
      {selectedForComparison.length >= 2 && (
        <div className="fixed bottom-6 right-6 z-40 animate-bounce">
          <button
            onClick={() => setShowComparisonModal(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-5 rounded-full shadow-lg transition-all text-sm"
          >
            <Columns className="w-4 h-4" />
            Compare Candidates ({selectedForComparison.length})
          </button>
        </div>
      )}

      {/* 3. CANDIDATE ANALYSIS DETAILS DRAWER / SIDE SHEET */}
      {selectedCandidate && (() => {
        const feedback = JSON.parse(selectedCandidate.ai_feedback || '{}');
        const skills = JSON.parse(selectedCandidate.parsed_skills || '[]');
        const semantic = selectedCandidate.semantic_score <= 1.0 ? selectedCandidate.semantic_score * 100 : selectedCandidate.semantic_score;
        const ats = selectedCandidate.ats_score;
        
        // Recalculate dynamic overall match in drawer too
        const overall = (ats * (atsWeight / 100)) + (semantic * ((100 - atsWeight) / 100));

        // NEW: Skill Gap Heatmap compiled from extracted and missing skills
        const missingSkillsList = feedback.missing_skills || [];
        const combinedRequiredSkills = Array.from(new Set([...skills, ...missingSkillsList]));
        
        return (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-sm">
            <div className="flex-1" onClick={() => setSelectedCandidate(null)}></div>
            
            <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col overflow-hidden animate-slide-in">
              
              {/* Drawer Header */}
              <div className="p-6 border-b border-slate-100 flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-3">
                  <div className="bg-slate-100 p-2.5 rounded-full">
                    <User className="w-5 h-5 text-slate-500" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-base">{selectedCandidate.candidate_name}</h3>
                    <p className="text-[10px] text-slate-400 truncate max-w-[280px]">File: {selectedCandidate.filename}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedCandidate(null)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                
                {/* Contact card */}
                <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4 flex flex-col md:flex-row justify-between gap-3 text-xs text-slate-600">
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{selectedCandidate.email || 'Email not detected'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{selectedCandidate.phone || 'Phone not detected'}</span>
                  </div>
                </div>

                {/* Score breakdown gauges */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Assessment Metrics (Weighted)</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="border border-slate-150 rounded-xl p-4 text-center">
                      <div className="text-xl font-black text-slate-850 leading-none">{ats.toFixed(0)}%</div>
                      <div className="text-[9px] text-slate-400 font-bold uppercase mt-1">ATS Score</div>
                    </div>
                    <div className="border border-slate-150 rounded-xl p-4 text-center">
                      <div className="text-xl font-black text-slate-850 leading-none">{semantic.toFixed(0)}%</div>
                      <div className="text-[9px] text-slate-400 font-bold uppercase mt-1">Semantic Similarity</div>
                    </div>
                    <div className="bg-emerald-50/50 border border-emerald-150 rounded-xl p-4 text-center">
                      <div className="text-xl font-black text-emerald-700 leading-none">{overall.toFixed(0)}%</div>
                      <div className="text-[9px] text-emerald-600 font-bold uppercase mt-1">Overall Blend</div>
                    </div>
                  </div>
                </div>

                {/* NEW: Skill Gap Heatmap rendering */}
                {combinedRequiredSkills.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">Job Requirements Heatmap</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {combinedRequiredSkills.map((skill) => {
                        const isMatch = skills.includes(skill);
                        return (
                          <div 
                            key={skill}
                            className={`flex items-center justify-between p-2 rounded-lg border text-xs ${
                              isMatch 
                                ? 'bg-emerald-50/30 border-emerald-100 text-emerald-800' 
                                : 'bg-rose-50/20 border-rose-100/50 text-rose-800'
                            }`}
                          >
                            <span className="font-medium truncate pr-2">{skill}</span>
                            <span className={`p-0.5 rounded-full ${isMatch ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                              {isMatch ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* AI Summary Feedback */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Gemini AI Feedback</h4>
                  <p className="text-xs text-slate-600 leading-relaxed bg-emerald-50/20 border border-emerald-100/50 rounded-xl p-4 italic">
                    "{feedback.feedback_summary || 'No feedback details available.'}"
                  </p>
                </div>

                {/* NEW: AI INTERVIEW QUESTIONS GENERATOR */}
                <div className="border border-emerald-150 rounded-xl p-4 bg-emerald-50/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider">AI Interview Prep Assistant</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Generate tailored questions to test resume gaps</p>
                    </div>
                    {generatedQuestions.length > 0 && (
                      <button
                        onClick={copyQuestionsToClipboard}
                        className="flex items-center gap-1 bg-white border border-slate-200 hover:border-slate-300 text-slate-600 px-2.5 py-1 rounded-md text-[10px] font-semibold transition-all"
                      >
                        {copiedQuestions ? (
                          <>
                            <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-500" />
                            <span>Copy Questions</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {generatedQuestions.length === 0 ? (
                    <button
                      onClick={handleGenerateQuestions}
                      disabled={loadingQuestions}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-lg text-xs transition-all flex items-center justify-center gap-2"
                    >
                      {loadingQuestions ? (
                        <>
                          <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent"></div>
                          <span>Gemini is designing questions...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Generate Custom Interview Questions</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="space-y-3 pt-2">
                      {generatedQuestions.map((q, i) => (
                        <div key={i} className="bg-white border border-slate-200/60 rounded-lg p-3 text-xs">
                          <p className="font-bold text-slate-800 flex gap-1">
                            <span className="text-emerald-600">Q{i+1}:</span>
                            <span>{q.question}</span>
                          </p>
                          <div className="mt-2 text-[11px] text-slate-500 bg-slate-50 p-2 rounded border border-slate-100 leading-relaxed">
                            <span className="font-bold text-slate-600 uppercase text-[8px] block tracking-wide mb-0.5">Expected Focus:</span>
                            {q.expected_answer}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Strengths & Weaknesses */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-emerald-100 rounded-xl p-4 bg-emerald-50/10">
                    <h5 className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider mb-2">Key Strengths</h5>
                    <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4">
                      {(feedback.strengths || []).map((strength, i) => (
                        <li key={i}>{strength}</li>
                      ))}
                      {(feedback.strengths || []).length === 0 && <li className="list-none text-slate-400 italic">None analyzed</li>}
                    </ul>
                  </div>

                  <div className="border border-rose-100 rounded-xl p-4 bg-rose-50/10">
                    <h5 className="text-[10px] font-bold text-rose-700 uppercase tracking-wider mb-2">Areas for Improvement</h5>
                    <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4">
                      {(feedback.weaknesses || []).map((weakness, i) => (
                        <li key={i}>{weakness}</li>
                      ))}
                      {(feedback.weaknesses || []).length === 0 && <li className="list-none text-slate-400 italic">None analyzed</li>}
                    </ul>
                  </div>
                </div>

                {/* Scrollable parsed text */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Extracted Resume Text</h4>
                  <pre className="bg-slate-900 text-slate-300 text-[10px] font-mono p-4 rounded-xl max-h-56 overflow-y-auto whitespace-pre-wrap leading-normal">
                    {selectedCandidate.raw_text}
                  </pre>
                </div>

              </div>

            </div>
          </div>
        );
      })()}

      {/* 4. SIDE-BY-SIDE COMPARISON MODAL */}
      {showComparisonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full h-[85vh] flex flex-col overflow-hidden animate-slide-in">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-150 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2">
                <Columns className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800 text-base">Candidate Comparison Grid</h3>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedForComparison([])}
                  className="text-xs text-slate-500 hover:text-slate-700 font-semibold"
                >
                  Clear all selections
                </button>
                <button
                  onClick={() => setShowComparisonModal(false)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Grid Content */}
            <div className="flex-1 overflow-auto p-6">
              <div className={`grid grid-cols-${selectedForComparison.length} gap-6 divide-x divide-slate-100 h-full`}>
                
                {selectedForComparison.map((cand, idx) => {
                  const feedback = JSON.parse(cand.ai_feedback || '{}');
                  const skills = JSON.parse(cand.parsed_skills || '[]');
                  const semantic = cand.semantic_score <= 1.0 ? cand.semantic_score * 100 : cand.semantic_score;
                  const ats = cand.ats_score;
                  
                  // Compute dynamic weighted overall fit score
                  const overall = (ats * (atsWeight / 100)) + (semantic * ((100 - atsWeight) / 100));

                  return (
                    <div key={cand.id} className={`px-4 flex flex-col space-y-5 ${idx > 0 ? 'pl-6' : ''}`}>
                      
                      {/* Personal Info */}
                      <div>
                        <span className="text-[10px] text-slate-400 font-black uppercase">Candidate {idx + 1}</span>
                        <h4 className="text-base font-bold text-slate-800 mt-1">{cand.candidate_name}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5 truncate">{cand.filename}</p>
                        
                        <div className="mt-2.5 space-y-1 text-slate-500 text-[11px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Mail className="w-3 h-3 shrink-0" />
                            <span className="truncate">{cand.email || 'N/A'}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{cand.phone || 'N/A'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Score metrics */}
                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Weighted Metrics</span>
                        <div className="grid grid-cols-3 gap-2 mt-2 text-center">
                          <div className="bg-white p-2 rounded-lg border border-slate-200/50">
                            <div className="text-sm font-black text-slate-800">{ats.toFixed(0)}%</div>
                            <div className="text-[8px] text-slate-400 font-bold mt-0.5">ATS</div>
                          </div>
                          <div className="bg-white p-2 rounded-lg border border-slate-200/50">
                            <div className="text-sm font-black text-slate-800">{semantic.toFixed(0)}%</div>
                            <div className="text-[8px] text-slate-400 font-bold mt-0.5">Semantic</div>
                          </div>
                          <div className="bg-emerald-50/50 p-2 rounded-lg border border-emerald-100">
                            <div className="text-sm font-black text-emerald-700">{overall.toFixed(0)}%</div>
                            <div className="text-[8px] text-emerald-600 font-bold mt-0.5">Overall</div>
                          </div>
                        </div>
                      </div>

                      {/* Strengths */}
                      <div>
                        <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/50 px-2 py-0.5 rounded-full uppercase tracking-wider">Strengths</span>
                        <ul className="list-disc pl-4 text-[11px] text-slate-600 space-y-1 mt-2">
                          {(feedback.strengths || []).slice(0, 3).map((st, i) => (
                            <li key={i}>{st}</li>
                          ))}
                          {(feedback.strengths || []).length === 0 && <li className="list-none text-slate-400 italic">None analyzed</li>}
                        </ul>
                      </div>

                      {/* Weaknesses */}
                      <div>
                        <span className="text-[9px] font-bold text-rose-700 bg-rose-50 border border-rose-200/50 px-2 py-0.5 rounded-full uppercase tracking-wider">Weaknesses</span>
                        <ul className="list-disc pl-4 text-[11px] text-slate-600 space-y-1 mt-2">
                          {(feedback.weaknesses || []).slice(0, 3).map((wk, i) => (
                            <li key={i}>{wk}</li>
                          ))}
                          {(feedback.weaknesses || []).length === 0 && <li className="list-none text-slate-400 italic">None analyzed</li>}
                        </ul>
                      </div>

                      {/* Missing Skills */}
                      {feedback.missing_skills && feedback.missing_skills.length > 0 && (
                        <div>
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200/50 px-2 py-0.5 rounded-full uppercase tracking-wider">Missing Skills</span>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {feedback.missing_skills.slice(0, 4).map((sk, i) => (
                              <span key={i} className="bg-amber-100 text-amber-800 text-[9px] px-1.5 py-0.5 rounded font-medium">
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Top Skills detected */}
                      <div>
                        <span className="text-[9px] font-bold text-slate-500 bg-slate-100 border border-slate-200/50 px-2 py-0.5 rounded-full uppercase tracking-wider">Key Skills</span>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {skills.slice(0, 5).map((sk, i) => (
                            <span key={i} className="bg-slate-100 text-slate-700 text-[9px] px-1.5 py-0.5 rounded font-medium">
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>

                    </div>
                  );
                })}

              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-150 flex justify-end flex-shrink-0 bg-slate-50/50">
              <button
                onClick={() => setShowComparisonModal(false)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-6 rounded-lg text-xs transition-all shadow-sm shadow-emerald-200"
              >
                Close Comparison
              </button>
            </div>

          </div>
        </div>
      )}
      
    </div>
  );
}
