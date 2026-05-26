import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  ShieldCheck, FileText, CheckCircle, Clock, RefreshCw, AlertCircle, Calendar, Lock
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const AcknowledgeLogs = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actioningId, setActioningId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('http://localhost:5000/api/tracking/reports');
      if (!res.data.error) {
        setReports(res.data.data || []);
      }
    } catch (err) {
      console.error('[AcknowledgeLogs.jsx] fetchReports error:', err);
      setError('Failed to fetch progress logs.');
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledge = async (report_id) => {
    setActioningId(report_id);
    setMessage('');
    setError('');
    try {
      const res = await axios.put(`http://localhost:5000/api/tracking/reports/${report_id}/acknowledge`);
      if (!res.data.error) {
        setMessage('Progress report officially acknowledged on platform successfully.');
        fetchReports();
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('[AcknowledgeLogs.jsx] acknowledge error:', err);
      setError(err.response?.data?.message || 'Failed to acknowledge report.');
    } finally {
      setActioningId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Academic Sign-Off</h2>
          <p className="text-slate-500 text-sm mt-1">Review student progress reports and countersign after Field Supervisor validation</p>
        </div>
        <button
          onClick={fetchReports}
          disabled={loading}
          className="self-start px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-250 text-emerald-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-250 text-rose-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-slate-500 text-sm">Querying progress logs...</div>
      ) : reports.length > 0 ? (
        <div className="space-y-5">
          {reports.map((rep) => {
            const isLocked = !rep.professional_validated;
            
            return (
              <GlassCard key={rep.report_id} className="bg-white border border-slate-200 shadow-sm hover:border-indigo-200" hoverGlow={false}>
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-800 leading-normal">
                        {rep.Placement?.Student?.full_name} • Week {rep.week_number} Progress Report
                      </h3>
                      <p className="text-xs text-slate-500 font-semibold mt-0.5">
                        Intern at: <strong className="text-slate-700">{rep.Placement?.Organization?.corporate_name}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                      <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 border border-indigo-100 flex items-center gap-1 font-semibold text-[10px] text-indigo-600">
                        <Clock className="w-3 h-3 text-indigo-500" />
                        {rep.hours_worked} Hours Worked
                      </span>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4 shrink-0 text-slate-400" />
                        <span>Submitted: {new Date(rep.submitted_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Log Summary</h4>
                    <p className="text-xs text-slate-600 font-sans leading-relaxed whitespace-pre-line p-4 rounded-xl bg-slate-50 border border-slate-200">
                      {rep.log_summary}
                    </p>
                  </div>

                  {isLocked && (
                    <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 text-xs font-medium flex items-center gap-2.5 animate-in fade-in duration-250">
                      <Lock className="w-5 h-5 shrink-0" />
                      <span>Sequential Lock Active: Professional validation is required before academic sign-off can be recorded.</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
                    <div className="flex gap-4 text-[10px] text-slate-500 font-semibold">
                      <span className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${rep.professional_validated ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        Field Validation: {rep.professional_validated ? 'VALIDATED' : 'PENDING'}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${rep.academic_acknowledged ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        Academic Acknowledgment: {rep.academic_acknowledged ? 'ACKNOWLEDGED' : 'PENDING'}
                      </span>
                    </div>

                    {rep.academic_acknowledged ? (
                      <div className="badge-active text-[10px] px-3.5 py-2 rounded-xl font-bold uppercase tracking-wider flex items-center gap-1.5 w-full sm:w-auto text-center justify-center">
                        <CheckCircle className="w-4 h-4 shrink-0" /> Signed Off & Completed
                      </div>
                    ) : (
                      <button
                        onClick={() => handleAcknowledge(rep.report_id)}
                        disabled={isLocked || actioningId !== null}
                        className={`w-full sm:w-auto px-5 py-3 rounded-xl text-xs font-semibold cursor-pointer flex items-center justify-center gap-2 transition-all ${
                          isLocked 
                            ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none' 
                            : 'glass-btn-primary'
                        }`}
                      >
                        <ShieldCheck className={`w-4 h-4 shrink-0 ${isLocked ? 'text-slate-400' : 'text-indigo-200'}`} />
                        {actioningId === rep.report_id ? 'Acknowledging...' : 'Acknowledge Log'}
                      </button>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-24 bg-white border border-slate-200 shadow-sm rounded-3xl text-slate-500 text-sm flex flex-col items-center max-w-xl mx-auto">
          <FileText className="w-12 h-12 text-slate-400 mb-3" />
          <h3 className="text-lg font-bold text-slate-800 mb-2">No Reports Available</h3>
          <p className="text-slate-500 text-sm leading-relaxed px-6">
            There are currently no progress logs assigned to you for academic sign-off.
          </p>
        </div>
      )}
    </div>
  );
};

export default AcknowledgeLogs;
