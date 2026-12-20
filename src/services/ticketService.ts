import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { SupportTicket, TicketProblemTag, TicketStatus } from '../types';

export const TICKET_PROBLEM_TAGS: TicketProblemTag[] = [
  'Account & Login',
  'Article & Publishing',
  'Comments & Moderation',
  'Bug & Technical',
  'Billing & Support',
  'Other',
];

const ensureDbReady = () => {
  if (!db || !isFirebaseConfigured()) {
    throw new Error('Firebase Firestore is not configured.');
  }
};

function generateTicketNumber(): string {
  const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `TKT-${randomPart}`;
}

export const ticketService = {
  async createTicket(input: {
    name: string;
    email: string;
    user_id?: string;
    problem_tag: TicketProblemTag;
    subject: string;
    message: string;
  }): Promise<SupportTicket> {
    ensureDbReady();
    const now = new Date().toISOString();
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanSubject = input.subject.trim();
    const cleanMessage = input.message.trim();
    if (!cleanEmail || !cleanSubject || !cleanMessage) {
      throw new Error('Please fill in your email, subject, and message.');
    }

    const payload = {
      ticket_number: generateTicketNumber(),
      name: input.name.trim() || 'Reader / Author',
      email: cleanEmail,
      ...(input.user_id ? { user_id: input.user_id } : {}),
      problem_tag: input.problem_tag,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'open' as TicketStatus,
      created_at: now,
      updated_at: now,
    };

    const ref = await addDoc(collection(db!, 'support_tickets'), payload);
    return { id: ref.id, ...payload };
  },

  async getMyTickets(userId: string): Promise<SupportTicket[]> {
    if (!db || !isFirebaseConfigured() || !userId) return [];
    const q = query(
      collection(db, 'support_tickets'),
      where('user_id', '==', userId)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as SupportTicket))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async getAllTicketsForAdmin(): Promise<SupportTicket[]> {
    if (!db || !isFirebaseConfigured()) return [];
    const q = query(collection(db, 'support_tickets'), orderBy('created_at', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as SupportTicket));
  },

  async updateTicketStatus(
    ticket: Pick<SupportTicket, 'id' | 'user_id' | 'ticket_number' | 'subject'>,
    status: TicketStatus,
    adminReply?: string
  ): Promise<void> {
    ensureDbReady();
    const now = new Date().toISOString();
    const cleanReply = adminReply !== undefined ? adminReply.trim() : undefined;

    await updateDoc(doc(db!, 'support_tickets', ticket.id), {
      status,
      ...(cleanReply !== undefined ? { admin_reply: cleanReply } : {}),
      ...(status === 'solved' ? { solved_at: now } : {}),
      updated_at: now,
    });

    if (ticket.user_id) {
      const statusLabel = status === 'solved' ? 'Solved' : status === 'in_progress' ? 'In Progress' : 'Updated';
      await addDoc(collection(db!, 'user_notifications'), {
        user_id: ticket.user_id,
        title: `Help Ticket ${ticket.ticket_number} ${statusLabel}`,
        message: cleanReply || `Your ticket "${ticket.subject}" was marked ${statusLabel}.`,
        link: '/help#my-tickets',
        created_at: now,
      });
    }
  },

  async deleteTicket(ticketId: string): Promise<void> {
    ensureDbReady();
    await deleteDoc(doc(db!, 'support_tickets', ticketId));
  },
};
