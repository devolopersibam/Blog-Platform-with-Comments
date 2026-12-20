import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { ContactMessage, ContactMessageStatus } from '../types';

const ensureDbReady = () => {
  if (!db || !isFirebaseConfigured()) {
    throw new Error('Firebase Firestore is not configured.');
  }
};

export const contactService = {
  async submitMessage(input: {
    name: string;
    email: string;
    user_id?: string;
    subject: string;
    message: string;
  }): Promise<ContactMessage> {
    ensureDbReady();
    const now = new Date().toISOString();
    const cleanName = input.name.trim() || 'Reader';
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanSubject = input.subject.trim() || 'General Inquiry';
    const cleanMessage = input.message.trim();

    if (!cleanEmail || !cleanMessage) {
      throw new Error('Please provide your email and message.');
    }

    const payload = {
      name: cleanName,
      email: cleanEmail,
      ...(input.user_id ? { user_id: input.user_id } : {}),
      subject: cleanSubject,
      message: cleanMessage,
      status: 'unread' as ContactMessageStatus,
      created_at: now,
      updated_at: now,
    };

    const ref = await addDoc(collection(db!, 'contact_messages'), payload);

    // Notify admin in real time (best-effort so contact submission never fails if alert fails)
    addDoc(collection(db!, 'admin_notifications'), {
      title: `New Contact: ${cleanSubject}`,
      message: `${cleanName} (${cleanEmail}): ${cleanMessage.slice(0, 140)}`,
      link: '/editorial-console?tab=contacts',
      created_at: now,
    }).catch((err) => {
      console.warn('Unable to create admin notification:', err);
    });

    return { id: ref.id, ...payload };
  },

  async getAllMessagesForAdmin(): Promise<ContactMessage[]> {
    if (!db || !isFirebaseConfigured()) return [];
    const q = query(collection(db, 'contact_messages'), orderBy('created_at', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ContactMessage));
  },

  async replyToMessage(
    msg: Pick<ContactMessage, 'id' | 'user_id' | 'subject'>,
    adminReply: string
  ): Promise<void> {
    ensureDbReady();
    const now = new Date().toISOString();
    const cleanReply = adminReply.trim();
    if (!cleanReply) {
      throw new Error('Please write a reply before saving.');
    }

    await updateDoc(doc(db!, 'contact_messages', msg.id), {
      status: 'replied' as ContactMessageStatus,
      admin_reply: cleanReply,
      replied_at: now,
      updated_at: now,
    });

    if (msg.user_id) {
      await addDoc(collection(db!, 'user_notifications'), {
        user_id: msg.user_id,
        title: `Reply to "${msg.subject}"`,
        message: cleanReply,
        link: '/contact',
        created_at: now,
      });
    }
  },

  async deleteMessage(id: string): Promise<void> {
    ensureDbReady();
    await deleteDoc(doc(db!, 'contact_messages', id));
  },
};
