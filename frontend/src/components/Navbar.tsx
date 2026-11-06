'use client';

import React from 'react';
import { Mail, Send, Activity } from 'lucide-react';

interface NavbarProps {
  onOpenModal: () => void;
  onOpenSlackModal: () => void;
}

export default function Navbar({ onOpenModal, onOpenSlackModal }: NavbarProps) {
  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 text-white p-2 rounded-lg">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">ReachInbox Scheduler</h1>
            <p className="text-xs text-slate-500">BullMQ & Redis Automated Dispatcher</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="http://localhost:5000/admin/queues"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-indigo-600 border border-slate-200 rounded-lg transition"
          >
            <Activity className="w-4 h-4 text-emerald-500" />
            Live Queue Board
          </a>

          <button
            onClick={onOpenSlackModal}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 border border-slate-300 rounded-lg transition"
          >
            Connect Slack
          </button>

          <button
            onClick={onOpenModal}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm transition"
          >
            <Send className="w-3.5 h-3.5" />
            Compose Batch
          </button>
        </div>
      </div>
    </header>
  );
}