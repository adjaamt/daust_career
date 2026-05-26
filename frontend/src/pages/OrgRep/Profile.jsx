import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  User, Building, Save, CheckCircle, Briefcase, Phone, MapPin, Mail, Sparkles
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const OrgProfile = () => {
  const [profile, setProfile] = useState({
    full_name: '',
    job_title: '',
    contact_phone: '',
    corporate_name: '',
    industry_sector: '',
    corporate_address: ''
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('http://localhost:5000/api/applications/org/profile');
      if (res.data && !res.data.error) {
        const { org, orgRep } = res.data.data;
        setProfile({
          full_name: orgRep.full_name || '',
          job_title: orgRep.job_title || '',
          contact_phone: orgRep.contact_phone || '',
          corporate_name: org.corporate_name || '',
          industry_sector: org.industry_sector || '',
          corporate_address: org.corporate_address || ''
        });
      }
    } catch (err) {
      console.error('[OrgProfile.jsx] fetchProfile error:', err);
      setError('Failed to load corporate profile. Make sure the backend server is active.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const res = await axios.put('http://localhost:5000/api/applications/org/profile', profile);
      if (res.data && !res.data.error) {
        const { org, orgRep } = res.data.data;
        setProfile({
          full_name: orgRep.full_name || '',
          job_title: orgRep.job_title || '',
          contact_phone: orgRep.contact_phone || '',
          corporate_name: org.corporate_name || '',
          industry_sector: org.industry_sector || '',
          corporate_address: org.corporate_address || ''
        });
        setMessage('Workspace and profile settings updated successfully!');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('[OrgProfile.jsx] saveProfile error:', err);
      setError('Failed to save corporate workspace profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] text-slate-400">
        Loading organization workspace settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Workspace Settings</h2>
        <p className="text-slate-500 text-sm mt-1">Configure your DAUST corporate representative profile and host organization metadata</p>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-250 text-emerald-700 text-sm font-medium flex items-center gap-3 animate-in fade-in duration-200">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-250 text-rose-700 text-sm font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSave}>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Representative Details Card */}
          <GlassCard className="space-y-6 bg-white border border-slate-200 shadow-sm" hoverGlow={false}>
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <User className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-bold text-slate-800">Recruiter Details</h3>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Representative Full Name</label>
                <div className="relative flex items-center">
                  <User className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={profile.full_name}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    placeholder="Adama Faye"
                    className="w-full pl-12 pr-4 py-3.5 glass-input rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Professional Job Title</label>
                <div className="relative flex items-center">
                  <Briefcase className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={profile.job_title}
                    onChange={(e) => setProfile({ ...profile, job_title: e.target.value })}
                    placeholder="Senior HR Manager / Lead Engineer"
                    className="w-full pl-12 pr-4 py-3.5 glass-input rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Direct Contact Phone</label>
                <div className="relative flex items-center">
                  <Phone className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={profile.contact_phone}
                    onChange={(e) => setProfile({ ...profile, contact_phone: e.target.value })}
                    placeholder="+221 77 123 45 67"
                    className="w-full pl-12 pr-4 py-3.5 glass-input rounded-xl text-sm"
                  />
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Host Organization Details Card */}
          <GlassCard className="space-y-6 bg-white border border-slate-200 shadow-sm" hoverGlow={false}>
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <Building className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-bold text-slate-800">Organization Details</h3>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Corporate Legal Name</label>
                <div className="relative flex items-center">
                  <Building className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={profile.corporate_name}
                    onChange={(e) => setProfile({ ...profile, corporate_name: e.target.value })}
                    placeholder="Senegal Tech Hub Inc"
                    className="w-full pl-12 pr-4 py-3.5 glass-input rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Industry Sector</label>
                <div className="relative flex items-center">
                  <Sparkles className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={profile.industry_sector}
                    onChange={(e) => setProfile({ ...profile, industry_sector: e.target.value })}
                    placeholder="Software / Cybersecurity / Telecommunications"
                    className="w-full pl-12 pr-4 py-3.5 glass-input rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Corporate HQ Address</label>
                <div className="relative flex items-center">
                  <MapPin className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={profile.corporate_address}
                    onChange={(e) => setProfile({ ...profile, corporate_address: e.target.value })}
                    placeholder="Almadies, Dakar, Senegal"
                    className="w-full pl-12 pr-4 py-3.5 glass-input rounded-xl text-sm"
                  />
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3.5 rounded-xl glass-btn-primary flex items-center gap-2 text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving changes...' : 'Save Workspace Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default OrgProfile;
