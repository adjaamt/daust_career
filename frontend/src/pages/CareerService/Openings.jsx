import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Briefcase, Search, Filter, Building2, MapPin, RefreshCw, AlertCircle
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const Openings = () => {
  const [opportunities, setOpportunities] = useState([]);
  const [filterMajor, setFilterMajor] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const daustMajors = [
    { value: "ALL", label: "All Majors" },
    { value: "Computer Science Engineering", label: "Computer Science" },
    { value: "Mechanical Engineering", label: "Mechanical" },
    { value: "Electrical Engineering", label: "Electrical" }
  ];

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const fetchOpportunities = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('http://localhost:5000/api/applications/opportunities');
      if (!res.data.error) {
        setOpportunities(res.data.data || []);
      }
    } catch (err) {
      console.error('[Openings.jsx] fetchOpportunities error:', err);
      setError('Failed to fetch corporate internship postings.');
    } finally {
      setLoading(false);
    }
  };

  const filteredOpportunities = opportunities.filter(opp => {
    const matchesSearch = 
      opp.job_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      opp.Organization?.corporate_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesMajor = 
      filterMajor === 'ALL' || 
      opp.job_title.toLowerCase().includes(filterMajor.split(' ')[0].toLowerCase()) ||
      opp.description.toLowerCase().includes(filterMajor.toLowerCase()) ||
      opp.description.toLowerCase().includes(filterMajor.split(' ')[0].toLowerCase());

    return matchesSearch && matchesMajor;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Active Opportunities</h2>
          <p className="text-slate-500 text-sm mt-1">Audit and view internship opportunities posted by host organizations</p>
        </div>
        <button
          onClick={fetchOpportunities}
          disabled={loading}
          className="self-start px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Registry
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4 flex flex-col md:flex-row gap-4 items-center">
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
            className="w-full md:w-48 px-4 py-2.5 glass-input rounded-xl text-sm cursor-pointer bg-white"
          >
            {daustMajors.map((major) => (
              <option key={major.value} value={major.value}>{major.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid of Opportunities */}
      {loading ? (
        <div className="text-center py-20 text-slate-500 text-sm">Querying active registry...</div>
      ) : filteredOpportunities.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredOpportunities.map((opp) => (
            <GlassCard key={opp.opportunity_id} className="bg-white border-slate-200 hover:border-slate-350 shadow-sm p-5">
              <div className="space-y-3.5 h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 uppercase tracking-wide">
                      {opp.available_slots} Slots Available
                    </span>
                    <span className="text-[10px] text-slate-400 font-semibold">ID: OPP-{opp.opportunity_id}</span>
                  </div>

                  <h3 className="text-base font-bold text-slate-800 leading-normal mt-2">{opp.job_title}</h3>
                  
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-1">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                      {opp.Organization?.corporate_name}
                    </span>
                    <span className="flex items-center gap-1.5 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                      {opp.Organization?.corporate_address || 'Remote'}
                    </span>
                  </div>
                  
                  <p className="text-xs text-slate-600 font-sans leading-relaxed pt-3">{opp.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  <span>Target major: {opp.target_major || 'All Majors'}</span>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-white border border-slate-200 rounded-3xl text-slate-500 text-sm max-w-xl mx-auto flex flex-col items-center shadow-sm">
          <Briefcase className="w-12 h-12 text-slate-300 mb-3" />
          <h3 className="text-lg font-bold text-slate-800 mb-2">No Postings Found</h3>
          <p className="text-slate-500 text-sm leading-relaxed px-6">
            There are currently no internship opportunities listed in the university registry matching the filters.
          </p>
        </div>
      )}
    </div>
  );
};

export default Openings;
