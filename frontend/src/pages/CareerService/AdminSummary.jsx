import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  BarChart2, Shield, Users, Layers, Award, RefreshCw, AlertCircle, FileText, CheckCircle, Check, MapPin, Building, Clock
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const AdminSummary = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('http://localhost:5000/api/tracking/summary');
      if (!res.data.error) {
        setSummary(res.data.data);
      }
    } catch (err) {
      console.error('[AdminSummary.jsx] fetchSummary error:', err);
      setError('Failed to load portal aggregate summaries.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">University Placement Hub</h2>
          <p className="text-slate-500 text-sm mt-1">Aggregated platform analytics, student internship placements, and tracking oversight</p>
        </div>
        <button
          onClick={fetchSummary}
          disabled={loading}
          className="self-start px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Portal
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-slate-500 text-sm">Loading system metrics and placements...</div>
      ) : summary ? (
        <div className="space-y-8">
          {/* Visual Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <GlassCard className="bg-white border-slate-200 shadow-sm p-5">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Enrolled Placements</p>
                  <h3 className="text-2xl font-black text-slate-800 mt-0.5">{summary.total_placements}</h3>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="bg-white border-slate-200 shadow-sm p-5">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <Layers className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Placements</p>
                  <h3 className="text-2xl font-black text-slate-800 mt-0.5">{summary.active}</h3>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="bg-white border-slate-200 shadow-sm p-5">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100">
                  <Check className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Completed Tracks</p>
                  <h3 className="text-2xl font-black text-slate-800 mt-0.5">{summary.completed}</h3>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="bg-white border-slate-200 shadow-sm p-5">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">GPA / Performance Grade</p>
                  <h3 className="text-2xl font-black text-slate-800 mt-0.5">
                    {summary.average_grade ? `${summary.average_grade} / 20.00` : 'N/A'}
                  </h3>
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Master Placements Catalog */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Active Placements & Tracking Directory</h3>
            
            {summary.records && summary.records.length > 0 ? (
              <div className="space-y-4">
                {summary.records.map((rec) => (
                  <GlassCard key={rec.placement_id} className="bg-white border-slate-200 hover:border-slate-350 shadow-sm p-6">
                    <div className="space-y-4">
                      {/* Placement Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                        <div>
                          <h4 className="text-base font-bold text-slate-800 leading-normal">
                            {rec.academic_option} ({rec.department})
                          </h4>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-semibold mt-0.5">
                            <span>Host Corp: <strong className="text-slate-700">{rec.corporate_name}</strong></span>
                            <span className="text-slate-300">•</span>
                            <span>Sector: <strong className="text-slate-700">{rec.industry_sector}</strong></span>
                          </div>
                        </div>

                        <span className={`text-[10px] font-bold px-3 py-1 rounded-xl uppercase tracking-wider ${
                          rec.lifecycle_state === 'ACTIVE'
                            ? 'badge-active'
                            : rec.lifecycle_state === 'COMPLETED'
                            ? 'badge-info'
                            : rec.lifecycle_state === 'PENDING_APPROVAL'
                            ? 'badge-pending animate-pulse'
                            : 'badge-rejected'
                        }`}>
                          {rec.lifecycle_state}
                        </span>
                      </div>

                      {/* Mentoring Matrix & Supervision Roles */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                        <div>
                          <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Academic Mentorship</h5>
                          <p className="text-xs text-slate-700 font-medium leading-normal flex items-center gap-1.5">
                            <Shield className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            Academic ID: <strong className="text-slate-800">{rec.acad_faculty_id}</strong>
                          </p>
                        </div>
                        <div>
                          <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Field/Corporate Mentorship</h5>
                          <p className="text-xs text-slate-700 font-medium leading-normal flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            Supervisor: <strong className="text-slate-800">{rec.prof_supervisor_name}</strong>
                          </p>
                        </div>
                      </div>

                      {/* Weekly reports stats */}
                      <div className="flex flex-wrap items-center justify-between gap-4 pt-1.5">
                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500 font-semibold">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-indigo-500" />
                            Total Reports: <strong className="text-slate-700">{rec.total_reports}</strong>
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            Field Approved: <strong className="text-slate-700">{rec.validated_reports}</strong>
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-blue-500" />
                            Academic Countersigned: <strong className="text-slate-700">{rec.acknowledged_reports}</strong>
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            Accumulated Hours: <strong className="text-slate-700">{rec.total_hours_worked || 0} Hrs</strong>
                          </span>
                        </div>

                        {rec.performance_grade !== null ? (
                          <div className="p-2.5 rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center gap-2">
                            <Award className="w-4 h-4 shrink-0 text-indigo-600" />
                            Grade Sealed: {rec.performance_grade.toFixed(2)} / 20.00
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider italic flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" /> Grade Not Filed Yet
                          </div>
                        )}
                      </div>

                      {rec.qualitative_feedback && (
                        <div className="mt-3.5 pt-3.5 border-t border-slate-100 space-y-1.5">
                          <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Field Appraisal Notes</h5>
                          <p className="text-xs text-slate-600 italic font-sans leading-relaxed p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                            "{rec.qualitative_feedback}"
                          </p>
                        </div>
                      )}
                    </div>
                  </GlassCard>
                ))}
              </div>
            ) : (
              <div className="text-center py-24 bg-white border border-slate-200 rounded-3xl text-slate-500 text-sm max-w-xl mx-auto flex flex-col items-center shadow-sm">
                <FileText className="w-12 h-12 text-slate-300 mb-3" />
                <h3 className="text-lg font-bold text-slate-800 mb-2">No Placements Registered</h3>
                <p className="text-slate-500 text-sm leading-relaxed px-6">
                  There are currently no internship placements initiated or tracked in the system.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-20 text-slate-500 text-sm">Failed to generate summary metrics.</div>
      )}
    </div>
  );
};

export default AdminSummary;
