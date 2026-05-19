import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Award, FileText, CheckCircle, RefreshCw, AlertCircle, Send, Star, User, GraduationCap, Building2
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const Evaluation = () => {
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPlacement, setSelectedPlacement] = useState(null);
  const [grade, setGrade] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPlacements();
  }, []);

  const fetchPlacements = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('http://localhost:5000/api/placements/all');
      if (!res.data.error) {
        // Only allow evaluations for ACTIVE placements that don't have an evaluation yet
        // For our UI, we'll fetch all and filter or display states appropriately
        setPlacements(res.data.data || []);
      }
    } catch (err) {
      console.error('[Evaluation.jsx] fetchPlacements error:', err);
      setError('Failed to fetch assigned active internships.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlacement = (p) => {
    setSelectedPlacement(p);
    setGrade('');
    setFeedback('');
    setMessage('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPlacement) return;

    const parsedGrade = parseFloat(grade);
    if (isNaN(parsedGrade) || parsedGrade < 0 || parsedGrade > 20) {
      setError('Evaluation Constraint Error: Performance grade must be strictly between 0.00 and 20.00.');
      return;
    }

    if (!feedback.trim()) {
      setError('Qualitative feedback comments are required.');
      return;
    }

    setSubmitting(true);
    setMessage('');
    setError('');

    try {
      const res = await axios.post('http://localhost:5000/api/tracking/evaluation', {
        placement_id: selectedPlacement.placement_id,
        performance_grade: parsedGrade,
        qualitative_feedback: feedback
      });

      if (!res.data.error) {
        setMessage('Final evaluation submitted successfully. Placing in Career Staff verification queue.');
        setSelectedPlacement(null);
        setGrade('');
        setFeedback('');
        fetchPlacements();
        setTimeout(() => setMessage(''), 5000);
      }
    } catch (err) {
      console.error('[Evaluation.jsx] submit error:', err);
      setError(err.response?.data?.message || 'Failed to submit final evaluation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Intern Performance Evaluation</h2>
          <p className="text-slate-500 text-sm mt-1">Submit qualitative appraisals and numerical grading for active student placements</p>
        </div>
        <button
          onClick={fetchPlacements}
          disabled={loading}
          className="self-start px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: List of Placements */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider pl-1">Your Mentees</h3>
          {loading ? (
            <div className="text-center py-10 text-slate-500 text-sm">Querying placements...</div>
          ) : placements.length > 0 ? (
            <div className="space-y-3">
              {placements.map((p) => {
                const isSelected = selectedPlacement?.placement_id === p.placement_id;
                const isActive = p.lifecycle_state === 'ACTIVE';

                return (
                  <div
                    key={p.placement_id}
                    onClick={() => isActive && handleSelectPlacement(p)}
                    className={`p-4 rounded-2xl border text-left transition-all duration-200 ${
                      isActive 
                        ? 'cursor-pointer hover:border-indigo-300' 
                        : 'opacity-60 cursor-not-allowed'
                    } ${
                      isSelected 
                        ? 'bg-indigo-50/50 border-indigo-200 shadow-sm' 
                        : 'bg-white border-slate-200 shadow-sm'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-800 leading-normal">{p.Student?.full_name}</h4>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">{p.Student?.department}</p>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border ${
                        p.lifecycle_state === 'ACTIVE' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                          : p.lifecycle_state === 'COMPLETED'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {p.lifecycle_state}
                      </span>
                    </div>

                    <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-semibold">
                      <span className="flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        {p.Organization?.corporate_name}
                      </span>
                      <span>
                        {new Date(p.start_date).toLocaleDateString()} - {new Date(p.end_date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center bg-white border border-slate-200 shadow-sm rounded-2xl text-slate-500 text-sm">
              No assigned interns found.
            </div>
          )}
        </div>

        {/* Right Column: Submission Form */}
        <div className="lg:col-span-7">
          {selectedPlacement ? (
            <GlassCard className="bg-white border border-slate-200 shadow-sm p-6 relative overflow-hidden" hoverGlow={false}>
              <div className="border-b border-slate-100 pb-4 mb-6">
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Award className="w-6 h-6 text-indigo-650" />
                  Evaluate: {selectedPlacement.Student?.full_name}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Menteeship at <span className="text-slate-700 font-medium">{selectedPlacement.Organization?.corporate_name}</span>
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Grade Input */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Academic / Performance Grade (Scale 0 - 20)
                    </label>
                    {grade && (
                      <span className={`text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200`}>
                        {parseFloat(grade).toFixed(2)} / 20.00
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <Star className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      type="number"
                      step="0.01"
                      min="0.00"
                      max="20.00"
                      required
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      placeholder="e.g. 17.50"
                      className="w-full pl-12 pr-4 py-3.5 glass-input rounded-2xl text-sm font-semibold"
                    />
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1.5 font-medium leading-normal">
                    Strict evaluation boundary: Grade must fall strictly in the closed interval [0.00, 20.00].
                  </p>
                </div>

                {/* Qualitative Feedback Textbox */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Qualitative Feedback & Assessment Notes
                  </label>
                  <div className="relative">
                    <FileText className="absolute left-4 top-4 w-5 h-5 text-slate-400" />
                    <textarea
                      required
                      rows={5}
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Discuss the student's technical capabilities, project contributions, soft skills, attendance, and areas of growth..."
                      className="w-full pl-12 pr-4 py-3.5 glass-input rounded-2xl text-sm font-sans resize-none leading-relaxed"
                    />
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 rounded-2xl font-semibold glass-btn-primary cursor-pointer text-sm tracking-wide flex items-center justify-center gap-2.5 disabled:opacity-50"
                >
                  <Send className="w-4 h-4 text-indigo-200" />
                  {submitting ? 'Submitting Evaluation...' : 'Seal & Submit Evaluation'}
                </button>
              </form>

              {/* NON-OVERLAPPING ALERTS placed strictly below all interactive inputs */}
              {error && (
                <div className="mt-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-3 animate-in fade-in duration-200">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </GlassCard>
          ) : (
            <div className="p-12 text-center border border-dashed border-slate-200 bg-slate-50 rounded-3xl text-slate-500 text-sm flex flex-col items-center justify-center">
              <Award className="w-12 h-12 text-slate-400 mb-3" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">No Mentee Selected</h3>
              <p className="text-slate-500 text-sm leading-relaxed max-w-sm">
                Select an active student mentee from the list on the left to file their final performance appraisal and seal grading records.
              </p>
            </div>
          )}
        </div>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}
    </div>
  );
};

export default Evaluation;
