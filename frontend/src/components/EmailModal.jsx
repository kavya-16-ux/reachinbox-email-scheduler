'use client';

import React, { useState } from 'react';
import Papa from 'papaparse';
import { api } from '../utils/api';
import { X, Upload, Send } from 'lucide-react';

export default function EmailModal({ isOpen, onClose, onSuccess }) {
  const [senderEmail, setSenderEmail] = useState('test@reachinbox.ai');
  const [recipientInput, setRecipientInput] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [scheduleDelayMin, setScheduleDelayMin] = useState(1);
  const [rateLimitDelaySec, setRateLimitDelaySec] = useState(2);
  const [csvFile, setCsvFile] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFile(file);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const emails = results.data
          .map((row) => row.email || row.Email || Object.values(row)[0])
          .filter((em) => em && typeof em === 'string' && em.includes('@'));

        if (emails.length > 0) {
          setRecipientInput(emails.join(', '));
        } else {
          alert('No valid email column detected in CSV.');
        }
      },
      error: (err) => {
        alert('Failed to parse CSV: ' + err.message);
      },
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const recipients = recipientInput
        .split(',')
        .map((r) => r.trim())
        .filter((r) => r.length > 0);

      if (recipients.length === 0) {
        alert('Please specify at least one recipient email.');
        setLoading(false);
        return;
      }

      await api.post('/emails/schedule', {
        senderEmail,
        recipients,
        subject,
        body,
        scheduleDelayMinutes: Number(scheduleDelayMin),
        rateLimitDelaySeconds: Number(rateLimitDelaySec),
      });

      onSuccess();
      onClose();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to schedule emails.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-xl w-full p-6 border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Compose & Schedule Batch</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Sender Email</label>
            <input
              type="email"
              required
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Recipients (Comma-separated or CSV)</label>
              <label className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 cursor-pointer font-medium">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload CSV Leads</span>
                <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
            <textarea
              required
              rows={3}
              placeholder="lead1@example.com, lead2@example.com"
              value={recipientInput}
              onChange={(e) => setRecipientInput(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {csvFile && (
              <p className="text-[11px] text-emerald-600 mt-1 font-medium">
                Loaded leads from: {csvFile.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Schedule Delay (Minutes)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={scheduleDelayMin}
                onChange={(e) => setScheduleDelayMin(Number(e.target.value))}
                className="w-full text-xs border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Rate Limit Delay (Seconds)</label>
              <input
                type="number"
                step="1"
                min="0"
                required
                value={rateLimitDelaySec}
                onChange={(e) => setRateLimitDelaySec(Number(e.target.value))}
                className="w-full text-xs border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Body (HTML supported)</label>
            <textarea
              required
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {loading ? 'Queueing...' : 'Queue Emails'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}