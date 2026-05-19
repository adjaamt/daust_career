import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  User, Mail, GraduationCap, Code, FileText, Upload, Save, CheckCircle, Plus
} from 'lucide-react';
import GlassCard from '../../components/GlassCard';

const Profile = () => {
  const [profile, setProfile] = useState({
    full_name: '',
    department: 'Computer Science Engineering',
    academic_option: 'Software Engineering',
    skills_inventory: [],
    cv_url: ''
  });
  const [newSkill, setNewSkill] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Predefined DAUST Majors
  const daustMajors = [
    "Computer Science Engineering",
    "Mechanical Engineering",
    "Electrical Engineering"
  ];

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:5000/api/applications/student/profile');
      if (res.data && !res.data.error) {
        setProfile(res.data.data);
      }
    } catch (err) {
      console.error('[Profile.jsx] fetchProfile error:', err);
      setError('Failed to load student profile.');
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
      const res = await axios.put('http://localhost:5000/api/applications/student/profile', profile);
      if (res.data && !res.data.error) {
        setProfile(res.data.data);
        setMessage('Profile updated successfully!');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (err) {
      console.error('[Profile.jsx] saveProfile error:', err);
      setError('Failed to save profile. Make sure the backend is active.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !profile.skills_inventory.includes(newSkill.trim())) {
      setProfile({
        ...profile,
        skills_inventory: [...profile.skills_inventory, newSkill.trim()]
      });
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setProfile({
      ...profile,
      skills_inventory: profile.skills_inventory.filter(s => s !== skillToRemove)
    });
  };

  // Mock CV Document uploader
  const handleCVUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Simulate upload by assigning a localized mock url
    const fakeUrl = `http://localhost:5000/uploads/cv_${profile.full_name.toLowerCase().replace(/\s+/g, '_') || 'student'}.pdf`;
    setProfile({
      ...profile,
      cv_url: fakeUrl
    });
    setMessage('Document uploaded successfully to staging server!');
    setTimeout(() => setMessage(''), 3000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] text-slate-400">
        Loading profile details...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-slate-800 font-sans tracking-tight">Student Profile</h2>
        <p className="text-slate-500 text-sm mt-1">Manage your academic major, CV document, and skills inventory</p>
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

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Profile Card & CV Upload */}
        <div className="xl:col-span-2 space-y-6">
          <form onSubmit={handleSave}>
            <GlassCard className="space-y-6 bg-white border border-slate-200 shadow-sm" hoverGlow={false}>
              <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">Academic Credentials</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Full Name</label>
                  <div className="relative flex items-center">
                    <User className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={profile.full_name}
                      onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                      placeholder="Mariama Diallo"
                      className="w-full pl-12 pr-4 py-3.5 glass-input rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div>
                  {/* CSE, ME, EE Dropdown selection strictly required */}
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Academic Major (DAUST)</label>
                  <div className="relative flex items-center">
                    <GraduationCap className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                    <select
                      value={profile.department}
                      onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                      className="w-full pl-12 pr-10 py-3.5 glass-input rounded-xl text-sm appearance-none cursor-pointer bg-white"
                    >
                      {daustMajors.map((major) => (
                        <option key={major} value={major}>{major}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Academic Option / Specialization</label>
                  <div className="relative flex items-center">
                    <GraduationCap className="absolute left-4 w-5 h-5 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={profile.academic_option}
                      onChange={(e) => setProfile({ ...profile, academic_option: e.target.value })}
                      placeholder="Software Engineering"
                      className="w-full pl-12 pr-4 py-3.5 glass-input rounded-xl text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-3 rounded-xl glass-btn-primary flex items-center gap-2 text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving changes...' : 'Save Profile'}
                </button>
              </div>
            </GlassCard>
          </form>

          {/* Curriculum Vitae (CV) Upload Card */}
          <GlassCard className="bg-white border border-slate-200 shadow-sm" hoverGlow={false}>
            <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">Curriculum Vitae (CV)</h3>
            <p className="text-slate-500 text-sm mt-2">Upload your resume document for review by organization representatives.</p>
            
            <div className="mt-5 p-6 rounded-2xl border-2 border-dashed border-slate-200 hover:border-indigo-400 transition-colors flex flex-col items-center justify-center text-center relative bg-slate-50">
              <input 
                type="file" 
                accept=".pdf,.doc,.docx"
                onChange={handleCVUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
              />
              <Upload className="w-10 h-10 text-indigo-500 mb-3" />
              <p className="text-sm text-slate-700 font-semibold">Click to upload CV</p>
              <p className="text-xs text-slate-450 mt-1">Supports PDF or Word up to 5MB</p>
            </div>

            {profile.cv_url && (
              <div className="mt-5 p-4 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 truncate">
                  <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
                  <span className="text-xs font-medium text-slate-700 truncate">{profile.cv_url}</span>
                </div>
                <a 
                  href={profile.cv_url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-800 hover:bg-slate-50 transition-colors uppercase tracking-wider shrink-0"
                >
                  View CV
                </a>
              </div>
            )}
          </GlassCard>
        </div>

        {/* Skills Inventory Section */}
        <div>
          <GlassCard className="h-full bg-white border border-slate-200 shadow-sm flex flex-col" hoverGlow={false}>
            <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">Skills Inventory</h3>
            <p className="text-slate-500 text-sm mt-2">Display key tags in your profile for corporate matching.</p>
            
            <div className="flex gap-2 mt-5">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="e.g. React"
                onKeyDown={(e) => e.key === 'Enter' && handleAddSkill()}
                className="min-w-0 w-full flex-1 px-4 py-2.5 glass-input rounded-xl text-sm"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-4 py-2.5 rounded-xl glass-btn-primary text-sm font-semibold cursor-pointer flex items-center justify-center shrink-0"
                title="Add Skill"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 mt-6 overflow-y-auto max-h-[300px]">
              {profile.skills_inventory.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {profile.skills_inventory.map((skill) => (
                    <span 
                      key={skill}
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs border border-indigo-100 flex items-center gap-1.5 group hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 transition-all duration-150"
                    >
                      <span>{skill}</span>
                      <button 
                        type="button" 
                        onClick={() => handleRemoveSkill(skill)}
                        className="text-[10px] font-bold text-slate-400 group-hover:text-rose-500 cursor-pointer ml-1"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-slate-450 text-sm flex flex-col items-center">
                  <Code className="w-8 h-8 text-slate-350 mb-2" />
                  <span>No skills listed. Type a term and press Add.</span>
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

export default Profile;
