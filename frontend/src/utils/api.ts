import axios from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
});

export interface ScheduledEmail {
  id: string;
  recipient: string;
  subject: string;
  body: string;
  senderEmail: string;
  scheduledTime: string;
  sentTime?: string | null;
  status: 'SCHEDULED' | 'SENT' | 'FAILED' | 'RESCHEDULED';
}