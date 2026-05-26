import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Plus, Briefcase, FileText, CheckCircle, RefreshCw, Layers, AlertCircle, Sparkles
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const CreateJob = () => {
  const [opportunities, setOpportunities] = useState([]);
  const [jobTitle, setJobTitle] = useState('');
  const [description, setDescription] = useState('');
  const [slots, setSlots] = useState('1');
  const [duration, setDuration] = useState('3');
  const [techRequirements, setTechRequirements] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const fetchOpportunities = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('http://localhost:5000/api/applications/opportunities/org');
      if (!res.data.error) {
        setOpportunities(res.data.data || []);
      }
    } catch (err) {
      console.error('[CreateJob.jsx] fetchOpportunities error:', err);
      setError('Failed to load posted opportunities.');
    } finally {
      setLoading(false);
    }
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    if (!jobTitle || !description) {
      setError('Please fill in all fields.');
      return;
    }

    setPosting(true);
    setMessage('');
    setError('');

    try {
      const res = await axios.post('http://localhost:5000/api/applications/opportunities', {
        job_title: jobTitle,
        description,
        available_slots: parseInt(slots, 10),
        duration_months: parseInt(duration, 10),
        tech_requirements: techRequirements
      });

      if (!res.data.error) {
        setMessage('Internship slot successfully posted to DAUST directory!');
        setJobTitle('');
        setDescription('');
        setSlots('1');
        setDuration('3');
        setTechRequirements('');
        fetchOpportunities();
      }
    } catch (err) {
      console.error('[CreateJob.jsx] handlePostJob error:', err);
      setError(err.response?.data?.message || 'Failed to post opening.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Corporate Postings</h2>
          <p className="text-slate-500 text-sm mt-1">Configure your internship openings and view active positions</p>
        </div>
        <button
          onClick={fetchOpportunities}
          disabled={loading}
          className="self-start px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* LEFT COLUMN (3/5 width): List of posted openings */}
        <div className="lg:col-span-3 space-y-4">
          <h3 className="text-lg font-bold text-slate-800 pl-1 flex items-center gap-2 mb-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            <span>Active Listings ({opportunities.length})</span>
          </h3>

          {loading ? (
            <div className="text-center py-12 text-slate-400 text-sm">Querying company database...</div>
          ) : opportunities.length > 0 ? (
            <div className="space-y-4">
              {opportunities.map((opp) => (
                <GlassCard key={opp.opportunity_id} className="bg-white border border-slate-200 shadow-sm hover:border-indigo-200" hoverGlow={false}>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <h4 className="text-base font-bold text-slate-800">{opp.job_title}</h4>
                      <span className="badge-active text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                        {opp.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 font-sans leading-relaxed line-clamp-3">{opp.description}</p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1.5">
                      <span>Duration: <strong className="text-indigo-600">{opp.duration_months} {opp.duration_months === 1 ? 'Month' : 'Months'}</strong></span>
                      {opp.tech_requirements && (
                        <span className="truncate">Tech: <strong className="text-slate-700">{opp.tech_requirements}</strong></span>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 bg-slate-50 p-2.5 rounded-lg text-xs font-medium text-slate-500">
                      <span>Available Slots: <strong className="text-slate-800">{opp.available_slots}</strong></span>
                      <span>Posted: <strong className="text-slate-800">{new Date(opp.created_at || Date.now()).toLocaleDateString()}</strong></span>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-white border border-slate-200 shadow-sm rounded-2xl text-slate-450 text-sm flex flex-col items-center">
              <Briefcase className="w-10 h-10 text-slate-350 mb-3" />
              <span>No internship opportunities posted yet. Complete the form on the right.</span>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (2/5 width): Split-screen post new opening form */}
        <div className="lg:col-span-2">
          <GlassCard className="bg-white sticky top-4 border border-slate-200 shadow-sm flex flex-col" hoverGlow={false}>
            <div className="flex items-center gap-2 mb-5 border-b border-slate-100 pb-3">
              <div className="bg-indigo-50 p-2 rounded-xl border border-indigo-100 text-indigo-600">
                <Plus className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Post Internship Slot</h3>
            </div>

            <form onSubmit={handlePostJob} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Job / Project Title</label>
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Software Engineering Intern (React/Node)"
                  className="w-full px-4 py-3.5 glass-input rounded-xl text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Description & Requirements</label>
                <textarea
                  required
                  rows="6"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Specify key tasks, learning opportunities, required skills, and target majors (Computer Science, Electrical, or Mechanical)..."
                  className="w-full px-4 py-3.5 glass-input rounded-xl text-sm font-sans resize-none leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Available Slots</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="10"
                    value={slots}
                    onChange={(e) => setSlots(e.target.value)}
                    placeholder="e.g. 1"
                    className="w-full px-4 py-3.5 glass-input rounded-xl text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Duration (Months)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="12"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g. 3"
                    className="w-full px-4 py-3.5 glass-input rounded-xl text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Technical Requirements (Comma Separated)</label>
                <input
                  type="text"
                  value={techRequirements}
                  onChange={(e) => setTechRequirements(e.target.value)}
                  placeholder="e.g. React, Node.js, SQL, Git"
                  className="w-full px-4 py-3.5 glass-input rounded-xl text-sm font-semibold"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={posting}
                  className="w-full py-4 rounded-xl glass-btn-primary text-xs font-semibold cursor-pointer disabled:opacity-50 text-center flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-indigo-200" />
                  {posting ? 'Posting opportunity...' : 'Publish to DAUST Portal'}
                </button>
              </div>
            </form>

            {message && (
              <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            {error && (
              <div className="mt-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

export default CreateJob;
