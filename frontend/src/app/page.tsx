'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';
import StatsCard from '../components/StatsCard';
import EmailTable from '../components/EmailTable';
import EmailModal from '../components/EmailModal';
import { api, ScheduledEmail } from '../utils/api';
import { Mail, Clock, CheckCircle2, Search, RefreshCw } from 'lucide-react';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<'SCHEDULED' | 'SENT'>('SCHEDULED');
  const [emails, setEmails] = useState<ScheduledEmail[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [isSlackOpen, setIsSlackOpen] = useState(false);
  const [slackUrl, setSlackUrl] = useState('');

  const fetchEmails = useCallback(async () => {
    setLoading(true);
    try {
      if (searchQuery.trim().length > 0) {
        const res = await api.get(`/emails/search?q=${encodeURIComponent(searchQuery)}`);
        setEmails(res.data);
      } else {
        const res = await api.get(`/emails?status=${activeTab}`);
        setEmails(res.data);
      }
    } catch (err) {
      console.error('Error fetching emails:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery]);

  useEffect(() => {
    fetchEmails();
    const interval = setInterval(fetchEmails, 5000);
    return () => clearInterval(interval);
  }, [fetchEmails]);

  const handleConnectSlack = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/slack/connect', {
        userId: 'default-user-id',
        webhookUrl: slackUrl,
      });
      alert('Slack Webhook connected successfully!');
      setIsSlackOpen(false);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to connect Slack');
    }
  };

  const scheduledCount = emails.filter((e) => e.status === 'SCHEDULED' || e.status === 'RESCHEDULED').length;
  const sentCount = emails.filter((e) => e.status === 'SENT').length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar onOpenModal={() => setIsModalOpen(true)} onOpenSlackModal={() => setIsSlackOpen(true)} />

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-1 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <StatsCard
            title="Scheduled In Queue"
            value={scheduledCount}
            icon={<Clock className="w-5 h-5 text-blue-600" />}
            colorClass="bg-blue-50"
            description="Pending execution by BullMQ"
          />
          <StatsCard
            title="Successfully Dispatched"
            value={sentCount}
            icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
            colorClass="bg-emerald-50"
            description="Verified via fake SMTP"
          />
          <StatsCard
            title="Hourly Dispatch Cap"
            value={200}
            icon={<Mail className="w-5 h-5 text-purple-600" />}
            colorClass="bg-purple-50"
            description="Redis sliding window limit"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setActiveTab('SCHEDULED');
                setSearchQuery('');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'SCHEDULED' && searchQuery === ''
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Scheduled Emails
            </button>
            <button
              onClick={() => {
                setActiveTab('SENT');
                setSearchQuery('');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'SENT' && searchQuery === ''
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Sent History
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="Search (Elasticsearch)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            </div>

            <button
              onClick={fetchEmails}
              className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <EmailTable emails={emails} loading={loading} />
      </main>

      <EmailModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchEmails}
      />

      {isSlackOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg max-w-md w-full p-6 border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">Connect Slack Incoming Webhook</h3>
            <p className="text-xs text-slate-500 mb-4">
              Alerts will ping your channel when rate limits are exceeded.
            </p>
            <form onSubmit={handleConnectSlack} className="space-y-4">
              <input
                type="url"
                required
                placeholder="https://hooks.slack.com/services/..."
                value={slackUrl}
                onChange={(e) => setSlackUrl(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSlackOpen(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  Save Webhook
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}