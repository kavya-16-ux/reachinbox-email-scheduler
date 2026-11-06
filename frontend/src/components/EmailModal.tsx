'use client';

import React, { useState } from 'react';
import Papa from 'papaparse';
import { X, Upload, Clock, Users } from 'lucide-react';
import { api } from '../utils/api';

interface EmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EmailModal({ isOpen, onClose, onSuccess }: EmailModalProps) {
  const [senderEmail, setSenderEmail] = useState('kavya@reachinbox.ai');
  const [recipientInput, setRecipientInput] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [delaySeconds, setDelaySeconds] = useState(2);
  const [scheduleDelayMinutes, setScheduleDelayMinutes] = useState(1);
  const [loading, setLoading] = useState(false);
  const [uploadedCount, setUploadedCount] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const emails = results.data
          .map((row: any) => row.email || row.Email || row.EMAIL)
          .filter(Boolean);

        if (emails.length > 0) {
          setRecipientInput((prev) => (prev ? `${prev}, ${emails.join(', ')}` : emails.join(', ')));
          setUploadedCount(emails.length);
        }
      },
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const recipients = recipientInput
        .split(',')
        .map((e) => e.trim())
        .filter((e) => e.length > 0);

      const startTime = new Date(Date.now() + scheduleDelayMinutes * 60 * 1000).toISOString();

      await api.post('/emails/schedule', {
        senderEmail,
        recipients,
        subject,
        body,
        startTime,
        delaySeconds: Number(delaySeconds),
      });

      onSuccess();
      onClose();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to schedule emails');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">Schedule Email Batch</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Sender Email</label>
            <input
              type="email"
              required
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">Recipients (Comma separated)</label>
              <label className="text-xs text-indigo-600 hover:text-indigo-700 font-medium cursor-pointer flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" />
                Upload CSV Leads
                <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
            <textarea
              required
              rows={3}
              placeholder="lead1@reachinbox.ai, lead2@reachinbox.ai"
              value={recipientInput}
              onChange={(e) => setRecipientInput(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            {uploadedCount !== null && (
              <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                <Users className="w-3 h-3" /> Successfully loaded {uploadedCount} leads from CSV
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Schedule Delay (Minutes from now)</label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={scheduleDelayMinutes}
                  onChange={(e) => setScheduleDelayMinutes(Number(e.target.value))}
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <Clock className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Rate Limit Delay Between Emails (Seconds)</label>
              <input
                type="number"
                min="1"
                value={delaySeconds}
                onChange={(e) => setDelaySeconds(Number(e.target.value))}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
            <input
              type="text"
              required
              placeholder="e.g. Quick question regarding your product demo"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Body (HTML supported)</label>
            <textarea
              required
              rows={4}
              placeholder="<p>Hi {{Name}},</p><p>We noticed your product updates...</p>"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 font-mono focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition disabled:opacity-50"
            >
              {loading ? 'Submitting to Queue...' : 'Queue Emails'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}