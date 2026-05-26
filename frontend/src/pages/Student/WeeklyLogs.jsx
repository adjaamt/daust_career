import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  FileText, Plus, HelpCircle, CheckCircle, Clock, Calendar, ShieldAlert, Award
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const WeeklyLogs = () => {
  const [placements, setPlacements] = useState([]);
  const [activePlacement, setActivePlacement] = useState(null);
  const [reports, setReports] = useState([]);
  const [weekNumber, setWeekNumber] = useState('');
  const [hoursWorked, setHoursWorked] = useState('');
  const [logSummary, setLogSummary] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPlacementData();
  }, []);

  const fetchPlacementData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch placements
      const placeRes = await axios.get('http://localhost:5000/api/placements/all');
      if (!placeRes.data.error) {
        const list = placeRes.data.data || [];
        setPlacements(list);
        const active = list.find(p => p.lifecycle_state === 'ACTIVE');
        setActivePlacement(active || null);
      }

      // 2. Fetch reports
      const repRes = await axios.get('http://localhost:5000/api/tracking/reports');
      if (!repRes.data.error) {
        setReports(repRes.data.data || []);
      }
    } catch (err) {
      console.error('[WeeklyLogs.jsx] fetchPlacementData error:', err);
      setError('Failed to fetch placement or tracking logs. Check connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitLog = async (e) => {
    e.preventDefault();
    if (!activePlacement) return;
    if (!weekNumber || !logSummary || !hoursWorked) {
      setError('Please fill in all log fields, including hours worked.');
      return;
    }

    setSubmitting(true);
    setMessage('');
    setError('');

    try {
      const res = await axios.post('http://localhost:5000/api/tracking/reports', {
        placement_id: activePlacement.placement_id,
        week_number: parseInt(weekNumber, 10),
        log_summary: logSummary,
        hours_worked: parseInt(hoursWorked, 10) || 0
      });

      if (!res.data.error) {
        setMessage('Weekly progress report logged successfully!');
        setWeekNumber('');
        setHoursWorked('');
        setLogSummary('');
        fetchPlacementData();
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('[WeeklyLogs.jsx] submitLog error:', err);
      setError(err.response?.data?.message || 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  const getVerificationState = (rep) => {
    if (rep.professional_validated && rep.academic_acknowledged) {
      return (
        <span className="badge-active text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-1 w-fit">
          <CheckCircle className="w-3 h-3" /> Fully Verified
        </span>
      );
    }
    if (rep.professional_validated) {
      return (
        <span className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-1 w-fit">
          <Clock className="w-3 h-3" /> Awaiting Academic Prof
        </span>
      );
    }
    return (
      <span className="badge-pending text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-1 w-fit">
        <Clock className="w-3 h-3" /> Awaiting Field Supervisor
      </span>
    );
  };

  // Filter logs only for current active placement if there is one
  const filteredReports = activePlacement 
    ? reports.filter(r => r.placement_id === activePlacement.placement_id)
    : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] text-slate-400">
        Loading placement logs...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Weekly Progress Tracking</h2>
        <p className="text-slate-500 text-sm mt-1">Submit activity logs and monitor supervisor validation states</p>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!activePlacement ? (
        <GlassCard className="bg-white p-8 border border-slate-200 text-center flex flex-col items-center justify-center max-w-xl mx-auto mt-8 shadow-sm" hoverGlow={false}>
          <ShieldAlert className="w-12 h-12 text-amber-500 mb-4" />
          <h3 className="text-lg font-bold text-slate-800 mb-2">No Active Placement Found</h3>
          <p className="text-slate-500 text-sm leading-relaxed mb-6">
            You can only submit weekly progress reports once your internship placement is active. 
          </p>
          {placements.length > 0 && placements[0].lifecycle_state === 'PENDING_APPROVAL' && (
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100 text-xs font-medium text-indigo-700 w-full text-center">
              ⏳ Status: Your placement with <strong className="text-slate-800">{placements[0].Organization?.corporate_name}</strong> is currently pending Career Services activation.
            </div>
          )}
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Submit New log Form */}
          <div className="xl:col-span-1">
            <GlassCard className="bg-white sticky top-4 border-slate-200 shadow-sm" hoverGlow={false}>
              <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3 mb-5 flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                <span>Submit Weekly Log</span>
              </h3>

              <form onSubmit={handleSubmitLog} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Academic Week</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="16"
                    value={weekNumber}
                    onChange={(e) => setWeekNumber(e.target.value)}
                    placeholder="e.g. 1"
                    className="w-full px-4 py-3 glass-input rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Hours Worked</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="100"
                    value={hoursWorked}
                    onChange={(e) => setHoursWorked(e.target.value)}
                    placeholder="e.g. 40"
                    className="w-full px-4 py-3 glass-input rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Log Summary (Activity details)</label>
                  <textarea
                    required
                    rows="6"
                    value={logSummary}
                    onChange={(e) => setLogSummary(e.target.value)}
                    placeholder="Detail your engineering contributions, tasks completed, problems solved, and learning outcomes for this week..."
                    className="w-full px-4 py-3 glass-input rounded-xl text-sm font-sans resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl glass-btn-primary text-xs font-semibold cursor-pointer disabled:opacity-50 mt-2 text-center"
                >
                  {submitting ? 'Logging report...' : 'Submit Progress Log'}
                </button>
              </form>

              <div className="mt-5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-[10px] text-slate-500 leading-normal flex items-start gap-2">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Verification Flow</strong>: Field supervisors validate your reports first. Once validated, academic professors can officially acknowledge them. Closed placements cannot be edited.
                </span>
              </div>
            </GlassCard>
          </div>

          {/* Submitted Logs Listing */}
          <div className="xl:col-span-2 space-y-4">
            <GlassCard className="bg-white p-5 border border-slate-200 shadow-sm mb-4" hoverGlow={false}>
              <div className="flex items-center gap-3.5">
                <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-200 text-emerald-600 shrink-0">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Active Placement</h4>
                  <p className="text-xs text-slate-500 font-medium">
                    Host: <strong className="text-slate-800">{activePlacement.Organization?.corporate_name}</strong> • Supervisor: <strong className="text-slate-800">{activePlacement.ProfessionalSupervisor?.full_name || 'Invited Mentor'}</strong>
                  </p>
                </div>
              </div>
            </GlassCard>

            <h3 className="text-lg font-bold text-slate-800 pl-1 mb-2">Progress Logs History</h3>
            
            {filteredReports.length > 0 ? (
              <div className="space-y-4">
                {filteredReports.map((rep) => (
                  <GlassCard key={rep.report_id} className="bg-white border border-slate-200 shadow-sm hover:border-indigo-200" hoverGlow={false}>
                    <div className="space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center font-bold text-xs text-indigo-700">
                            W{rep.week_number}
                          </span>
                          <span className="text-sm font-bold text-slate-800">Week {rep.week_number} Activity Report</span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-100 flex items-center gap-1 font-semibold text-[10px] text-slate-500">
                            <Clock className="w-3 h-3 text-indigo-500" />
                            {rep.hours_worked} Hours
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-xs text-slate-500">{new Date(rep.submitted_at).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 font-sans leading-relaxed whitespace-pre-line">{rep.log_summary}</p>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 bg-slate-50 p-3.5 rounded-xl">
                        {getVerificationState(rep)}
                        
                        <div className="flex gap-4 text-[10px] text-slate-500 font-medium">
                          <span className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${rep.professional_validated ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            Field Supervisor: {rep.professional_validated ? 'VALIDATED' : 'PENDING'}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${rep.academic_acknowledged ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            Academic Professor: {rep.academic_acknowledged ? 'ACKNOWLEDGED' : 'PENDING'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-white border border-slate-200 shadow-sm rounded-2xl text-slate-400 text-sm flex flex-col items-center">
                <FileText className="w-10 h-10 text-slate-350 mb-3" />
                <span>No logs submitted yet for this placement. Create your first entry on the left panel.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WeeklyLogs;
