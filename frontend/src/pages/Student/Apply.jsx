import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Briefcase, Search, Filter, Clock, Building2, MapPin, CheckSquare, XSquare, AlertCircle, RefreshCw
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const Apply = () => {
  const [opportunities, setOpportunities] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [filterMajor, setFilterMajor] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);
  const [handshakeId, setHandshakeId] = useState(null);
  const [hasActivePlacement, setHasActivePlacement] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const daustMajors = [
    { value: "ALL", label: "All Majors" },
    { value: "Computer Science Engineering", label: "Computer Science" },
    { value: "Mechanical Engineering", label: "Mechanical" },
    { value: "Electrical Engineering", label: "Electrical" }
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [oppRes, appRes, placementRes] = await Promise.all([
        axios.get('http://localhost:5000/api/applications/opportunities'),
        axios.get('http://localhost:5000/api/applications/applications/my'),
        axios.get('http://localhost:5000/api/placements/all')
      ]);

      if (!oppRes.data.error) setOpportunities(oppRes.data.data);
      if (!appRes.data.error) setMyApplications(appRes.data.data);
      if (!placementRes.data.error) {
        const active = placementRes.data.data.some(p => p.lifecycle_state === 'ACTIVE');
        setHasActivePlacement(active);
      }
    } catch (err) {
      console.error('[Apply.jsx] fetchData error:', err);
      setError('Failed to fetch opportunity data. Check if backend server is active.');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (opportunity_id) => {
    setSubmittingId(opportunity_id);
    setMessage('');
    setError('');
    try {
      const res = await axios.post('http://localhost:5000/api/applications/applications', { opportunity_id });
      if (!res.data.error) {
        setMessage('Application submitted successfully! Recruiter has been notified.');
        fetchData();
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('[Apply.jsx] handleApply error:', err);
      setError(err.response?.data?.message || 'Failed to submit application.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleRetract = async (application_id) => {
    setSubmittingId(application_id);
    setMessage('');
    setError('');
    try {
      const res = await axios.put(`http://localhost:5000/api/applications/applications/${application_id}/retract`);
      if (!res.data.error) {
        setMessage('Application retracted successfully.');
        fetchData();
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('[Apply.jsx] handleRetract error:', err);
      setError(err.response?.data?.message || 'Failed to retract application.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleHandshake = async (application_id, action) => {
    setHandshakeId(application_id);
    setMessage('');
    setError('');
    try {
      const res = await axios.post(`http://localhost:5000/api/applications/applications/${application_id}/handshake`, { action });
      if (!res.data.error) {
        setMessage(`Offer ${action === 'ACCEPT' ? 'accepted' : 'declined'} successfully!`);
        fetchData();
        setTimeout(() => setMessage(''), 4000);
      }
    } catch (err) {
      console.error('[Apply.jsx] handleHandshake error:', err);
      setError(err.response?.data?.message || 'Failed to process handshake.');
    } finally {
      setHandshakeId(null);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return <span className="badge-pending text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Pending Review</span>;
      case 'OFFERED':
        return <span className="badge-info text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider animate-pulse">Offer Extended!</span>;
      case 'ACCEPTED':
        return <span className="badge-active text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Offer Accepted</span>;
      case 'DECLINED':
        return <span className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Declined</span>;
      case 'RETRACTED':
        return <span className="bg-slate-500/10 border border-slate-500/30 text-slate-400 text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Retracted</span>;
      case 'REJECTED':
        return <span className="badge-rejected text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">Rejected</span>;
      default:
        return <span className="bg-slate-800 text-slate-400 text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">{status}</span>;
    }
  };

  const isApplied = (opportunity_id) => {
    return myApplications.some(app => 
      app.opportunity_id === opportunity_id && 
      !['RETRACTED', 'DECLINED', 'REJECTED'].includes(app.status)
    );
  };

  const filteredOpportunities = opportunities.filter(opp => {
    const matchesSearch = 
      opp.job_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      opp.Organization?.corporate_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    // We search description for matches to filters as well
    const matchesMajor = 
      filterMajor === 'ALL' || 
      opp.job_title.toLowerCase().includes(filterMajor.split(' ')[0].toLowerCase()) ||
      opp.description.toLowerCase().includes(filterMajor.toLowerCase()) ||
      opp.description.toLowerCase().includes(filterMajor.split(' ')[0].toLowerCase());

    return matchesSearch && matchesMajor;
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Browse Opportunities</h2>
          <p className="text-slate-500 text-sm mt-1">Discover host organizations and manage active applications</p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="self-start px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-650 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <CheckSquare className="w-5 h-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {hasActivePlacement && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
          <span>You currently have an ACTIVE internship placement and are restricted from applying to new opportunities.</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Left column: Browse Job postings */}
        <div className="xl:col-span-2 space-y-6">
          {/* Filters card */}
          <GlassCard className="bg-white border border-slate-200 shadow-sm p-4 flex flex-col md:flex-row gap-4 items-center" hoverGlow={false}>
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search job titles or corporate partners..."
                className="w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-sm"
              />
            </div>
            
            <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
              <Filter className="w-4 h-4 text-indigo-500 shrink-0" />
              <select
                value={filterMajor}
                onChange={(e) => setFilterMajor(e.target.value)}
                className="w-full md:w-48 px-4 py-2.5 glass-input rounded-xl text-sm appearance-none cursor-pointer bg-white"
              >
                {daustMajors.map((major) => (
                  <option key={major.value} value={major.value}>{major.label}</option>
                ))}
              </select>
            </div>
          </GlassCard>

          {/* Job listings */}
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-12 text-slate-500 text-sm">Searching DAUST directory...</div>
            ) : filteredOpportunities.length > 0 ? (
              filteredOpportunities.map((opp) => (
                <GlassCard key={opp.opportunity_id} className="bg-white border border-slate-200 shadow-sm hover:border-indigo-200" hoverGlow={false}>
                  <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 uppercase tracking-wide">
                          {opp.available_slots} Slots Available
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-800 leading-snug">{opp.job_title}</h3>
                      
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                          {opp.Organization?.corporate_name}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                          {opp.Organization?.corporate_address || 'Remote'}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-indigo-500" />
                          Duration: {opp.duration_months} {opp.duration_months === 1 ? 'Month' : 'Months'}
                        </span>
                      </div>
                      
                      {opp.tech_requirements && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {opp.tech_requirements.split(',').map((req, idx) => {
                            const trimmed = req.trim();
                            return trimmed ? (
                              <span key={idx} className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-650 border border-slate-200/60">
                                {trimmed}
                              </span>
                            ) : null;
                          })}
                        </div>
                      )}
                      
                      <p className="text-xs text-slate-600 font-sans line-clamp-3 pt-2">{opp.description}</p>
                    </div>

                    <div className="shrink-0 w-full md:w-auto pt-3 md:pt-0">
                      {isApplied(opp.opportunity_id) ? (
                        <span className="block text-center px-5 py-3 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold select-none uppercase tracking-wide">
                          Applied
                        </span>
                      ) : (
                        <button
                          onClick={() => handleApply(opp.opportunity_id)}
                          disabled={submittingId !== null || opp.available_slots <= 0 || hasActivePlacement}
                          className="w-full md:w-auto px-5 py-3 rounded-xl glass-btn-primary text-xs font-semibold cursor-pointer disabled:opacity-50 text-center"
                        >
                          {submittingId === opp.opportunity_id ? 'Applying...' : 'Apply Now'}
                        </button>
                      )}
                    </div>
                  </div>
                </GlassCard>
              ))
            ) : (
              <div className="text-center py-12 bg-white border border-slate-200 shadow-sm rounded-2xl text-slate-500 text-sm">
                No active openings found matching your criteria.
              </div>
            )}
          </div>
        </div>

        {/* Right column: My Applications & Handshake Actions */}
        <div className="space-y-6">
          <GlassCard className="bg-white border border-slate-200 shadow-sm h-full flex flex-col" hoverGlow={false}>
            <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">My Applications</h3>
            <p className="text-slate-500 text-xs mt-2 mb-4">Track progress of your applications.</p>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 max-h-[500px]">
              {myApplications.length > 0 ? (
                myApplications.map((app) => (
                  <div key={app.application_id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {new Date(app.submission_timestamp).toLocaleDateString()}
                      </span>
                      {getStatusBadge(app.status)}
                    </div>

                    <div className="truncate">
                      <h4 className="text-sm font-semibold text-slate-800 truncate">{app.Opportunity?.job_title}</h4>
                      <p className="text-xs text-slate-500 truncate">{app.Opportunity?.Organization?.corporate_name}</p>
                    </div>

                    {/* Retract button if pending */}
                    {app.status === 'PENDING' && (
                      <button
                        onClick={() => handleRetract(app.application_id)}
                        disabled={submittingId !== null}
                        className="w-full py-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold border border-rose-200 transition-all cursor-pointer text-center uppercase tracking-wider"
                      >
                        Retract Application
                      </button>
                    )}

                    {/* Handshake: Accept or Decline if offered */}
                    {app.status === 'OFFERED' && (
                      <div className="space-y-2 border-t border-slate-200 pt-3">
                        <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-100 text-[10px] font-medium text-indigo-700 leading-normal mb-2 text-center">
                          💡 Accepting this offer automatically spawns your internship placement!
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleHandshake(app.application_id, 'ACCEPT')}
                            disabled={handshakeId !== null}
                            className="flex-1 py-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold border border-emerald-200 transition-all cursor-pointer flex items-center justify-center gap-1.5 uppercase tracking-wider"
                          >
                            <CheckSquare className="w-3.5 h-3.5" />
                            Accept
                          </button>
                          <button
                            onClick={() => handleHandshake(app.application_id, 'DECLINE')}
                            disabled={handshakeId !== null}
                            className="flex-1 py-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold border border-rose-200 transition-all cursor-pointer flex items-center justify-center gap-1.5 uppercase tracking-wider"
                          >
                            <XSquare className="w-3.5 h-3.5" />
                            Decline
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-16 text-slate-400 text-sm flex flex-col items-center">
                  <Clock className="w-8 h-8 text-slate-300 mb-2" />
                  <span>No submissions yet. Apply to listed roles.</span>
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

export default Apply;
