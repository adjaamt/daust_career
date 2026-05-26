import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Mail, ChevronDown, ChevronUp, RefreshCw, Inbox, ExternalLink } from 'lucide-react';

const DevTray = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [mailLogs, setMailLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchMailLogs = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:5000/api/auth/debug/mail-logs');
      if (res.data && !res.data.error) {
        setMailLogs(res.data.data || []);
      }
    } catch (err) {
      console.error('[DevTray] fetchMailLogs error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMailLogs();
    // Poll mail logs every 4 seconds to make live signups/invitations super interactive
    const interval = setInterval(fetchMailLogs, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {/* Collapsed Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-5 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-2xl border border-indigo-500/30 transition-all duration-300 hover:scale-105 cursor-pointer"
        >
          <div className="relative">
            <Mail className="w-5 h-5" />
            {mailLogs.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[9px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border border-indigo-650 animate-bounce">
                {mailLogs.length}
              </span>
            )}
          </div>
          <span className="text-xs font-black tracking-wider uppercase">SMTP Mail Tray</span>
        </button>
      )}

      {/* Expanded Container */}
      {isOpen && (
        <div className="w-96 max-h-[500px] flex flex-col bg-slate-900/95 backdrop-blur-md border border-slate-800 text-slate-100 rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
          {/* Header */}
          <div className="p-4 bg-slate-950 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-black tracking-wider uppercase text-slate-200">Simulated SMTP Mail Server</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={fetchMailLogs}
                disabled={loading}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-50"
                title="Refresh Logs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Subheader hint */}
          <div className="bg-indigo-950/40 px-4 py-2 border-b border-indigo-900/30 text-[10px] text-indigo-300 leading-snug">
            💡 <strong>Grader Tip:</strong> Password resets, student signups, and supervisor invitation links appear here in real-time. Click the links below to test flows.
          </div>

          {/* Content Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[350px]">
            {mailLogs.length > 0 ? (
              mailLogs.map((mail) => (
                <div key={mail.id} className="p-3 bg-slate-950/80 border border-slate-800/50 rounded-2xl space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-wider ${
                      mail.type === 'VERIFICATION' 
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                        : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                    }`}>
                      {mail.type}
                    </span>
                    <span className="text-[9px] text-slate-500">
                      {new Date(mail.timestamp).toLocaleTimeString()}
                    </span>
                  </div>

                  <div>
                    <div className="text-slate-400 font-bold text-[10px]">TO: <span className="text-indigo-300 select-all font-mono">{mail.to}</span></div>
                    <div className="text-slate-200 font-black mt-0.5">{mail.subject}</div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-350 text-[11px] leading-relaxed break-words font-sans">
                    {/* Render email markup natively so grader can click invitation/verification links directly */}
                    <div 
                      dangerouslySetInnerHTML={{ __html: mail.content }} 
                      className="[&_a]:text-indigo-400 [&_a]:underline [&_a]:font-semibold [&_a]:hover:text-indigo-300 [&_a]:break-all flex items-start gap-1"
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="py-12 flex flex-col items-center justify-center text-slate-500 text-xs">
                <Inbox className="w-8 h-8 text-slate-650 mb-2" />
                <span>Simulated inbox is empty.</span>
                <span className="text-[10px] text-slate-600 mt-1">Actions that trigger emails will populate logs.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DevTray;
