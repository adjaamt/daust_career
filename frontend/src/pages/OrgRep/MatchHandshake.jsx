import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, Award, FileText, Send, CheckCircle, RefreshCw, AlertCircle, BookmarkCheck
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const MatchHandshake = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actioningId, setActioningId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('http://localhost:5000/api/applications/applications/org');
      if (!res.data.error) {
        setApplications(res.data.data || []);
      }
    } catch (err) {
      console.error('[MatchHandshake.jsx] fetchApplications error:', err);
      setError('Failed to fetch corporate applications.');
    } finally {
      setLoading(false);
    }
  };

  const handleExtendOffer = async (application_id) => {
    setActioningId(application_id);
    setMessage('');
    setError('');
    try {
      const res = await axios.post(`http://localhost:5000/api/applications/applications/${application_id}/handshake`, {
        action: 'OFFER'
      });
      if (!res.data.error) {
        setMessage('Offer successfully extended to student candidate! Awaiting their acceptance handshake.');
        fetchApplications();
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('[MatchHandshake.jsx] extendOffer error:', err);
      setError(err.response?.data?.message || 'Failed to extend offer.');
    } finally {
      setActioningId(null);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return <span className="badge-pending text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Awaiting Decision</span>;
      case 'OFFERED':
        return <span className="badge-info text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Offer Extended</span>;
      case 'ACCEPTED':
        return <span className="badge-active text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Offer Accepted</span>;
      case 'DECLINED':
        return <span className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Declined</span>;
      case 'RETRACTED':
        return <span className="bg-slate-100 border border-slate-200 text-slate-500 text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Retracted</span>;
      case 'REJECTED':
        return <span className="badge-rejected text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Rejected</span>;
      default:
        return <span className="bg-slate-100 text-slate-500 text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Placement Handshakes</h2>
          <p className="text-slate-500 text-sm mt-1">Review student applications and extend contract offers</p>
        </div>
        <button
          onClick={fetchApplications}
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
        <div className="text-center py-20 text-slate-500 text-sm">Querying candidate profiles...</div>
      ) : applications.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {applications.map((app) => (
            <GlassCard key={app.application_id} className="bg-white border border-slate-200 shadow-sm hover:border-indigo-200" hoverGlow={false}>
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-800 leading-normal">{app.Student?.full_name}</h3>
                    <p className="text-xs text-indigo-600 font-medium">{app.Student?.department}</p>
                  </div>
                  {getStatusBadge(app.status)}
                </div>

                <div className="space-y-2">
                  <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Applied for Position</p>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                    <BookmarkCheck className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="text-xs font-semibold text-slate-700 truncate">{app.Opportunity?.job_title}</span>
                  </div>
                </div>

                {app.Student?.skills_inventory?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Candidate Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {app.Student.skills_inventory.map(s => (
                        <span key={s} className="px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 text-[10px] border border-indigo-100">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* CV Action Button */}
                <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-slate-100">
                  {app.Student?.cv_url ? (
                    <a
                      href={app.Student.cv_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-650 text-xs font-semibold border border-slate-200 hover:border-slate-300 transition-all flex items-center justify-center gap-2 cursor-pointer text-center shadow-sm"
                    >
                      <FileText className="w-4 h-4 text-indigo-500" />
                      View Candidate CV
                    </a>
                  ) : (
                    <div className="flex-1 py-3 rounded-xl bg-slate-50 text-slate-400 text-xs font-medium border border-slate-200 text-center flex items-center justify-center gap-2">
                      <FileText className="w-4 h-4 shrink-0" />
                      No CV Uploaded
                    </div>
                  )}

                  {app.status === 'PENDING' && (
                    <button
                      onClick={() => handleExtendOffer(app.application_id)}
                      disabled={actioningId !== null}
                      className="flex-1 py-3 rounded-xl glass-btn-primary text-xs font-semibold cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4 text-indigo-200" />
                      {actioningId === app.application_id ? 'Sending...' : 'Extend Offer'}
                    </button>
                  )}
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-white border border-slate-200 shadow-sm rounded-3xl text-slate-500 text-sm flex flex-col items-center max-w-xl mx-auto">
          <Users className="w-12 h-12 text-slate-400 mb-3" />
          <h3 className="text-lg font-bold text-slate-800 mb-2">No Candidates Yet</h3>
          <p className="text-slate-500 text-sm leading-relaxed px-6">
            There are currently no active applications submitted by DAUST students for your corporate openings. 
            Make sure your postings are active!
          </p>
        </div>
      )}
    </div>
  );
};

export default MatchHandshake;
