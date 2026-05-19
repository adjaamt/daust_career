import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Layers, RefreshCw, AlertCircle, CheckCircle, Shield, Users, Mail, UserPlus, Check, Award, Info, Lock
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';
import DropdownSearch from '../../components/DropdownSearch';

const ReviewMatches = () => {
  const [placements, setPlacements] = useState([]);
  const [professors, setProfessors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actioningId, setActioningId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Form states for professional supervisor invitation
  const [profNames, setProfNames] = useState({});
  const [profEmails, setProfEmails] = useState({});

  useEffect(() => {
    fetchPendingData();
  }, []);

  const fetchPendingData = async () => {
    setLoading(true);
    setError('');
    try {
      const pendingRes = await axios.get('http://localhost:5000/api/placements/pending');
      const profsRes = await axios.get('http://localhost:5000/api/placements/professors');

      if (!pendingRes.data.error) {
        setPlacements(pendingRes.data.data || []);
      }
      if (!profsRes.data.error) {
        setProfessors(profsRes.data.data || []);
      }
    } catch (err) {
      console.error('[ReviewMatches.jsx] fetch error:', err);
      setError('Failed to fetch pending placements or professors list.');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignAcademic = async (placement_id, acad_supervisor_id) => {
    setActioningId(placement_id);
    setMessage('');
    setError('');
    try {
      const res = await axios.put(`http://localhost:5000/api/placements/${placement_id}/assign-supervisors`, {
        acad_supervisor_id
      });
      if (!res.data.error) {
        setMessage('Academic Supervisor assigned successfully!');
        fetchPendingData();
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('[ReviewMatches.jsx] assign acad supervisor error:', err);
      setError(err.response?.data?.message || 'Failed to assign academic supervisor.');
    } finally {
      setActioningId(null);
    }
  };

  const handleInviteProfessional = async (e, placement_id) => {
    e.preventDefault();
    const full_name = profNames[placement_id] || '';
    const email = profEmails[placement_id] || '';

    if (!full_name.trim() || !email.trim()) {
      setError('Supervisor name and corporate email are required to invite.');
      return;
    }

    setActioningId(placement_id);
    setMessage('');
    setError('');
    try {
      const res = await axios.post(`http://localhost:5000/api/placements/${placement_id}/invite-prof-supervisor`, {
        email,
        full_name
      });
      if (!res.data.error) {
        setMessage('Professional Supervisor invited and assigned successfully!');
        // Clear fields
        setProfNames({ ...profNames, [placement_id]: '' });
        setProfEmails({ ...profEmails, [placement_id]: '' });
        fetchPendingData();
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('[ReviewMatches.jsx] invite professional error:', err);
      setError(err.response?.data?.message || 'Failed to invite professional supervisor.');
    } finally {
      setActioningId(null);
    }
  };

  const handleActivatePlacement = async (placement_id) => {
    setActioningId(placement_id);
    setMessage('');
    setError('');
    try {
      const res = await axios.put(`http://localhost:5000/api/placements/${placement_id}/review`, {
        status: 'ACTIVE',
        comments: 'Handshake approved and placement activated by Career Services Office.'
      });
      if (!res.data.error) {
        setMessage('Internship placement successfully activated! Tracking is now live.');
        fetchPendingData();
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('[ReviewMatches.jsx] activate placement error:', err);
      setError(err.response?.data?.message || 'Failed to activate placement.');
    } finally {
      setActioningId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Review Matches</h2>
          <p className="text-slate-500 text-sm mt-1">Approve accepted student-corporate handshakes, assign mentors, and activate placements</p>
        </div>
        <button
          onClick={fetchPendingData}
          disabled={loading}
          className="self-start px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Matches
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
        <div className="text-center py-20 text-slate-500 text-sm">Querying pending handshakes...</div>
      ) : placements.length > 0 ? (
        <div className="space-y-6">
          {placements.map((p) => {
            const hasAcademic = !!p.academic_supervisor_id;
            const hasProfessional = !!p.professional_supervisor_id;
            const isReadyToActivate = hasAcademic; // BR-3 requires Academic Supervisor

            return (
              <GlassCard key={p.placement_id} className="bg-white border-slate-200 hover:border-slate-350 shadow-sm p-6">
                <div className="space-y-5">
                  {/* Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800 leading-normal">
                        {p.Student?.full_name} • {p.Student?.academic_option || 'N/A'}
                      </h3>
                      <p className="text-xs text-slate-500 font-semibold mt-0.5">
                        Matched Company: <strong className="text-slate-700">{p.Organization?.corporate_name}</strong>
                      </p>
                    </div>
                    <div className="badge-pending text-[10px] px-3.5 py-1.5 rounded-xl font-bold uppercase tracking-wider">
                      Pending Activation
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    {/* Left Column: Academic Supervisor Assignment */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        <Shield className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span>Academic Professor Assignment (Required)</span>
                      </div>

                      {hasAcademic ? (
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                          <div>
                            <p className="text-xs font-bold text-slate-800">{p.AcademicSupervisor?.full_name}</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">{p.AcademicSupervisor?.faculty_id} • {p.AcademicSupervisor?.division}</p>
                          </div>
                          <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                            <Check className="w-4 h-4" /> Assigned
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <DropdownSearch
                            options={professors}
                            placeholder="Search & appoint an Academic Professor..."
                            searchPlaceholder="Type professor's name..."
                            valueKey="acad_supervisor_id"
                            labelKey="full_name"
                            onSelect={(val) => handleAssignAcademic(p.placement_id, val)}
                          />
                          <p className="text-[10px] text-slate-400 font-medium">
                            Select a professor to oversee the scientific/academic aspects of this internship.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Right Column: Professional Field Supervisor Invitation */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Professional Field Supervisor (Optional at Activation)</span>
                      </div>

                      {hasProfessional ? (
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                          <div>
                            <p className="text-xs font-bold text-slate-800">{p.ProfessionalSupervisor?.full_name}</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">{p.ProfessionalSupervisor?.corporate_email}</p>
                          </div>
                          <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                            <Check className="w-4 h-4" /> Assigned
                          </span>
                        </div>
                      ) : (
                        <form onSubmit={(e) => handleInviteProfessional(e, p.placement_id)} className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              required
                              placeholder="Supervisor Full Name"
                              value={profNames[p.placement_id] || ''}
                              onChange={(e) => setProfNames({ ...profNames, [p.placement_id]: e.target.value })}
                              className="w-full px-4 py-2.5 glass-input rounded-xl text-xs bg-white"
                            />
                            <div className="relative">
                              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                              <input
                                type="email"
                                required
                                placeholder="Corporate Email Address"
                                value={profEmails[p.placement_id] || ''}
                                onChange={(e) => setProfEmails({ ...profEmails, [p.placement_id]: e.target.value })}
                                className="w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-xs bg-white"
                              />
                            </div>
                          </div>
                          <button
                            type="submit"
                            disabled={actioningId !== null}
                            className="w-full px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                          >
                            <UserPlus className="w-4 h-4 shrink-0" />
                            Invite & Appoint Field Supervisor
                          </button>
                        </form>
                      )}
                    </div>
                  </div>

                  {/* Activation Action Area */}
                  <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                      <Info className="w-4 h-4 text-slate-400" />
                      <span>
                        Academic assignment is required to activate. 
                        Field supervisor can be appointed by Org Rep later.
                      </span>
                    </div>

                    <button
                      onClick={() => handleActivatePlacement(p.placement_id)}
                      disabled={!isReadyToActivate || actioningId !== null}
                      className={`w-full sm:w-auto px-6 py-3.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center justify-center gap-2 ${
                        isReadyToActivate
                          ? 'glass-btn-primary cursor-pointer'
                          : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none'
                      }`}
                    >
                      <Check className="w-4 h-4 shrink-0" />
                      Approve & Activate Internship
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-24 bg-white border border-slate-200 rounded-3xl text-slate-500 text-sm max-w-xl mx-auto flex flex-col items-center shadow-sm">
          <Layers className="w-12 h-12 text-slate-300 mb-3" />
          <h3 className="text-lg font-bold text-slate-800 mb-2">No Pending Handshakes</h3>
          <p className="text-slate-500 text-sm leading-relaxed px-6">
            There are currently no accepted student-corporate placement handshakes awaiting Career Services verification and activation.
          </p>
        </div>
      )}
    </div>
  );
};

export default ReviewMatches;
