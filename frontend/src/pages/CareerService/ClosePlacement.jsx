import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  CheckSquare, RefreshCw, AlertCircle, CheckCircle, Award, Calendar, ShieldAlert, Lock, Unlock, Check
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const ClosePlacement = () => {
  const [placements, setPlacements] = useState([]);
  const [academicGrades, setAcademicGrades] = useState({});
  const [loading, setLoading] = useState(false);
  const [actioningId, setActioningId] = useState(null);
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
        const raw = res.data.data || [];
        const mapped = raw.map(p => ({
          placement_id: p.placement_id,
          lifecycle_state: p.lifecycle_state,
          start_date: p.start_date,
          end_date: p.end_date,
          academic_option: p.Student?.academic_option || 'N/A',
          department: p.Student?.department || 'N/A',
          corporate_name: p.Organization?.corporate_name || 'N/A',
          total_reports: p.WeeklyReports?.length || 0,
          validated_reports: p.WeeklyReports?.filter(r => r.professional_validated).length || 0,
          acknowledged_reports: p.WeeklyReports?.filter(r => r.academic_acknowledged).length || 0,
          performance_grade: p.FinalEvaluation ? p.FinalEvaluation.performance_grade : null,
          student_name: p.Student?.full_name || 'Student'
        }));
        const activeOnly = mapped.filter(r => r.lifecycle_state === 'ACTIVE');
        setPlacements(activeOnly);
      }
    } catch (err) {
      console.error('[ClosePlacement.jsx] fetchPlacements error:', err);
      setError('Failed to fetch tracked active internships.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = async (placement_id) => {
    const grade = academicGrades[placement_id];
    if (!grade) {
      setError('Please provide a final Academic Grade (0.00-20.00) before sealing records.');
      return;
    }
    setActioningId(placement_id);
    setMessage('');
    setError('');
    try {
      const res = await axios.put(`http://localhost:5000/api/placements/${placement_id}/close`, {
        academic_grade: grade
      });
      if (!res.data.error) {
        setMessage('Internship placement validated, graded, and marked COMPLETED successfully!');
        setAcademicGrades(prev => {
          const next = { ...prev };
          delete next[placement_id];
          return next;
        });
        fetchPlacements();
        setTimeout(() => setMessage(''), 5000);
      }
    } catch (err) {
      console.error('[ClosePlacement.jsx] close error:', err);
      setError(err.response?.data?.message || 'Failed to close placement.');
    } finally {
      setActioningId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Seal Active Placements</h2>
          <p className="text-slate-500 text-sm mt-1">Audit active tracks, verify supervisor grading records, and mark placements as Completed</p>
        </div>
        <button
          onClick={fetchPlacements}
          disabled={loading}
          className="self-start px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Tracks
        </button>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-slate-500 text-sm">Querying active tracks...</div>
      ) : placements.length > 0 ? (
        <div className="space-y-5">
          {placements.map((p) => {
            const hasGrade = p.performance_grade !== null;
            const isLocked = !hasGrade;

            return (
              <GlassCard key={p.placement_id} className="bg-white border-slate-200 hover:border-slate-350 shadow-sm p-6">
                <div className="space-y-4">
                  {/* Placement Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-800 leading-normal">
                        {p.student_name} • {p.academic_option} ({p.department})
                      </h3>
                      <p className="text-xs text-slate-500 font-semibold mt-0.5">
                        Internship location: <strong className="text-slate-700">{p.corporate_name}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 font-semibold">
                      <Calendar className="w-4 h-4 shrink-0" />
                      <span>Period: {new Date(p.start_date).toLocaleDateString()} - {new Date(p.end_date).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Grading Status Card */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    <div>
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Weekly Logs Track</h4>
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500 font-semibold">
                        <span>Total: <strong className="text-slate-700">{p.total_reports}</strong></span>
                        <span>•</span>
                        <span>Field Validated: <strong className="text-emerald-600">{p.validated_reports}</strong></span>
                        <span>•</span>
                        <span>Academic Signed: <strong className="text-indigo-600">{p.acknowledged_reports}</strong></span>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Evaluation Status</h4>
                      {hasGrade ? (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-bold">
                          <Award className="w-5 h-5 text-indigo-600" />
                          <span>Sealed Score: {p.performance_grade.toFixed(2)} / 20.00</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl badge-pending text-xs font-semibold">
                          <ShieldAlert className="w-5 h-5 text-amber-600" />
                          <span>Awaiting Mentor final appraisal</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {isLocked && (
                    <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 text-xs font-medium flex items-center gap-2.5">
                      <Lock className="w-5 h-5 shrink-0 text-amber-600" />
                      <span>Exclusivity Lock: Placement cannot be closed or completed because the Professional Field Supervisor has not submitted the final evaluation.</span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-3.5 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                      {isLocked ? <Lock className="w-3.5 h-3.5 text-slate-400" /> : <Unlock className="w-3.5 h-3.5 text-emerald-600" />}
                      <span>Closure Status: {isLocked ? 'LOCKED' : 'READY TO CLOSE'}</span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="20"
                        disabled={isLocked || actioningId !== null}
                        value={academicGrades[p.placement_id] || ''}
                        onChange={(e) => setAcademicGrades(prev => ({ ...prev, [p.placement_id]: e.target.value }))}
                        placeholder="Academic Grade (0.0-20.0)"
                        className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:bg-slate-50 w-full sm:w-44"
                      />
                      <button
                        onClick={() => handleClose(p.placement_id)}
                        disabled={isLocked || actioningId !== null || !academicGrades[p.placement_id]}
                        className={`w-full sm:w-auto px-5 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                          isLocked || !academicGrades[p.placement_id]
                            ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none' 
                            : 'glass-btn-primary cursor-pointer'
                        }`}
                      >
                        <Check className="w-4 h-4 shrink-0" />
                        {actioningId === p.placement_id ? 'Sealing Records...' : 'Seal & Close Placement'}
                      </button>
                    </div>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-24 bg-white border border-slate-200 rounded-3xl text-slate-500 text-sm max-w-xl mx-auto flex flex-col items-center shadow-sm">
          <CheckSquare className="w-12 h-12 text-slate-300 mb-3" />
          <h3 className="text-lg font-bold text-slate-800 mb-2">No Active Placements</h3>
          <p className="text-slate-500 text-sm leading-relaxed px-6">
            There are currently no active tracked internship placements that are eligible for grading audits and closure.
          </p>
        </div>
      )}
    </div>
  );
};

export default ClosePlacement;
