import React from 'react';
import { Mail, Plus, MessageSquare, Activity } from 'lucide-react';

export default function Navbar({ onOpenModal, onOpenSlackModal }) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 text-white p-2 rounded-lg">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 leading-tight">ReachInbox Scheduler</h1>
            <p className="text-xs text-slate-500">BullMQ & Redis Automated Dispatcher</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="http://localhost:5000/admin/queues"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
          >
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            Live Queue Board
          </a>

          <button
            onClick={onOpenSlackModal}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition"
          >
            <MessageSquare className="w-3.5 h-3.5 text-purple-600" />
            Connect Slack
          </button>

          <button
            onClick={onOpenModal}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Compose Batch
          </button>
        </div>
      </div>
    </header>
  );
}