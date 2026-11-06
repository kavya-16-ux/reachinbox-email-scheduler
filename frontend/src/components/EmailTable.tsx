import React from 'react';
import { ScheduledEmail } from '../utils/api';
import { CheckCircle2, Clock, AlertTriangle, RefreshCw } from 'lucide-react';

interface EmailTableProps {
  emails: ScheduledEmail[];
  loading: boolean;
}

export default function EmailTable({ emails, loading }: EmailTableProps) {
  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
        Loading email dispatch records...
      </div>
    );
  }

  if (emails.length === 0) {
    return (
      <div className="p-12 text-center text-sm text-slate-400 bg-white rounded-xl border border-slate-200">
        No emails found matching your filter or query.
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SENT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> Sent
          </span>
        );
      case 'SCHEDULED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3.5 h-3.5" /> Scheduled
          </span>
        );
      case 'RESCHEDULED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5" /> Rate Limited (Rescheduled)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 uppercase text-xs tracking-wider">
            <tr>
              <th className="px-6 py-3">Recipient</th>
              <th className="px-6 py-3">Subject</th>
              <th className="px-6 py-3">Scheduled Time</th>
              <th className="px-6 py-3">Sent Time</th>
              <th className="px-6 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-normal">
            {emails.map((email) => (
              <tr key={email.id} className="hover:bg-slate-50 transition">
                <td className="px-6 py-4 font-medium text-slate-900">{email.recipient}</td>
                <td className="px-6 py-4 truncate max-w-xs">{email.subject}</td>
                <td className="px-6 py-4 text-xs text-slate-500">
                  {new Date(email.scheduledTime).toLocaleString()}
                </td>
                <td className="px-6 py-4 text-xs text-slate-500">
                  {email.sentTime ? new Date(email.sentTime).toLocaleString() : '—'}
                </td>
                <td className="px-6 py-4">{getStatusBadge(email.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}