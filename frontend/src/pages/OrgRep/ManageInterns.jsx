import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, Mail, UserPlus, CheckCircle, RefreshCw, AlertCircle, Calendar, ShieldCheck
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const ManageInterns = () => {
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);
  const [supNames, setSupNames] = useState({});
  const [supEmails, setSupEmails] = useState({});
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
        setPlacements(res.data.data || []);
      }
    } catch (err) {
      console.error('[ManageInterns.jsx] fetchPlacements error:', err);
      setError('Failed to fetch corporate placements.');
    } finally {
      setLoading(false);
    }
  };

  const handleInviteSupervisor = async (e, placement_id) => {
    e.preventDefault();
    const name = supNames[placement_id] || '';
    const email = supEmails[placement_id] || '';
    if (!name || !email) {
      setError('Please provide both the name and email of the supervisor.');
      return;
    }

    setSubmittingId(placement_id);
    setMessage('');
    setError('');

    try {
      const res = await axios.post(`http://localhost:5000/api/placements/${placement_id}/invite-prof-supervisor`, {
        full_name: name,
        email: email
      });

      if (!res.data.error) {
        setMessage('Professional Supervisor successfully invited! Invitation link printed in backend console.');
        setSupNames(prev => ({ ...prev, [placement_id]: '' }));
        setSupEmails(prev => ({ ...prev, [placement_id]: '' }));
        fetchPlacements();
        setTimeout(() => setMessage(''), 5000);
      }
    } catch (err) {
      console.error('[ManageInterns.jsx] inviteSupervisor error:', err);
      setError(err.response?.data?.message || 'Failed to invite supervisor.');
    } finally {
      setSubmittingId(null);
    }
  };


  const getLifecycleBadge = (state) => {
    switch (state) {
      case 'PENDING_APPROVAL':
        return <span className="badge-pending text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Awaiting CS Activation</span>;
      case 'ACTIVE':
        return <span className="badge-active text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Active Contract</span>;
      case 'REVISION_REQUIRED':
        return <span className="bg-amber-50 border border-amber-200 text-amber-700 text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Revision Flagged</span>;
      case 'COMPLETED':
        return <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Completed</span>;
      default:
        return <span className="bg-slate-100 text-slate-600 text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">{state}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Internships Management</h2>
          <p className="text-slate-500 text-sm mt-1">Monitor active placement lifecycle states and invite field mentors</p>
        </div>
        <button
          onClick={fetchPlacements}
          disabled={loading}
          className="self-start px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-650 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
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
        <div className="text-center py-20 text-slate-500 text-sm">Querying active internships...</div>
      ) : placements.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {placements.map((p) => (
            <GlassCard key={p.placement_id} className="bg-white border border-slate-200 shadow-sm hover:border-indigo-200" hoverGlow={false}>
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-800 leading-normal">{p.Student?.full_name}</h3>
                    <p className="text-xs text-slate-500 font-semibold">{p.Student?.department} Intern</p>
                  </div>
                  {getLifecycleBadge(p.lifecycle_state)}
                </div>

                <div className="flex items-center gap-2.5 text-xs text-slate-600">
                  <Calendar className="w-5 h-5 text-indigo-500" />
                  <span>
                    Contract Term: <strong className="text-slate-800">{p.start_date || 'N/A'}</strong> to <strong className="text-slate-800">{p.end_date || 'N/A'}</strong>
                  </span>
                </div>

                {/* Professional Supervisor Segment */}
                <div className="border-t border-slate-100 pt-4 space-y-4">
                  {p.ProfessionalSupervisor ? (
                    <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100 space-y-2 flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Field Mentor Assigned</h4>
                        <p className="text-sm font-semibold text-slate-800 mt-1">{p.ProfessionalSupervisor.full_name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{p.ProfessionalSupervisor.corporate_email}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        <UserPlus className="w-4 h-4 text-indigo-500" />
                        <span>Appoint Field Supervisor</span>
                      </div>
                      
                      <p className="text-xs text-slate-500 font-sans leading-relaxed">
                        Assign an engineering lead or mentor to oversee this student. An invitation will be dispatched automatically to let them set credentials and validate logs.
                      </p>

                      <form onSubmit={(e) => handleInviteSupervisor(e, p.placement_id)} className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            required
                            value={supNames[p.placement_id] || ''}
                            onChange={(e) => setSupNames({ ...supNames, [p.placement_id]: e.target.value })}
                            placeholder="Supervisor Name"
                            className="w-full px-3 py-2.5 glass-input rounded-xl text-xs"
                          />
                          <input
                            type="email"
                            required
                            value={supEmails[p.placement_id] || ''}
                            onChange={(e) => setSupEmails({ ...supEmails, [p.placement_id]: e.target.value })}
                            placeholder="Email (e.g. mentor@techvision.com)"
                            className="w-full px-3 py-2.5 glass-input rounded-xl text-xs"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={submittingId !== null || p.lifecycle_state === 'PENDING_APPROVAL'}
                          className="w-full py-3 rounded-xl glass-btn-primary text-xs font-semibold cursor-pointer disabled:opacity-50 text-center flex items-center justify-center gap-2"
                        >
                          <Mail className="w-4 h-4 text-indigo-200" />
                          {submittingId === p.placement_id ? 'Inviting...' : 'Invite & Assign Mentor'}
                        </button>
                      </form>
                      
                      {p.lifecycle_state === 'PENDING_APPROVAL' && (
                        <p className="text-[10px] text-amber-700 leading-normal bg-amber-50 border border-amber-200 p-2.5 rounded-lg text-center font-medium">
                          ⚠️ Assigning is disabled. Career Services must activate the placement first.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-white border border-slate-200 shadow-sm rounded-3xl text-slate-500 text-sm flex flex-col items-center max-w-xl mx-auto">
          <Users className="w-12 h-12 text-slate-400 mb-3" />
          <h3 className="text-lg font-bold text-slate-800 mb-2">No Interns Assigned</h3>
          <p className="text-slate-500 text-sm leading-relaxed px-6">
            There are currently no active or pending placement contracts linked to your corporate account. 
            Once a student accepts your offer, the record will show up here.
          </p>
        </div>
      )}
    </div>
  );
};

export default ManageInterns;
