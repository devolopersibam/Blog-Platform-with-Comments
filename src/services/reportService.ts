import {
  addDoc,
  collection,
  doc,
  getDocs,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { Report, ReportStatus, ReportTargetType } from '../types';

const ensureDbReady = () => {
  if (!db || !isFirebaseConfigured()) {
    throw new Error('Firebase Firestore is not configured.');
  }
};

const isEmailJsConfigured = (): boolean => {
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID || '';
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '';
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '';
  return (
    Boolean(serviceId && !serviceId.includes('your-emailjs')) &&
    Boolean(templateId && !templateId.includes('your-emailjs')) &&
    Boolean(publicKey && !publicKey.includes('your-emailjs'))
  );
};

export const buildReporterMailtoUrl = (
  report: Report,
  status: Extract<ReportStatus, 'resolved' | 'dismissed'>,
  resolutionNote: string
): string => {
  const subject = `[Journal] Your ${report.target_type} report has been ${status}`;
  const body = [
    `Hi ${report.reporter_name || 'there'},`,
    '',
    `Your report regarding ${report.target_type} ("${report.target_label}") for "${report.reason}" has been marked as ${status}.`,
    resolutionNote ? `Admin note: ${resolutionNote}` : '',
    '',
    'Thank you for helping keep Journal safe and respectful.',
  ]
    .filter(Boolean)
    .join('\n');

  return `mailto:${encodeURIComponent(report.reporter_email)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
};

const trySendEmailViaEmailJs = async (
  report: Report,
  status: Extract<ReportStatus, 'resolved' | 'dismissed'>,
  resolutionNote: string
): Promise<boolean> => {
  if (!isEmailJsConfigured() || !report.reporter_email) return false;

  const response = await fetch('https://api.emailjs.com/api/v1/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: import.meta.env.VITE_EMAILJS_SERVICE_ID,
      template_id: import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
      user_id: import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
      template_params: {
        to_email: report.reporter_email,
        to_name: report.reporter_name,
        report_type: report.target_type,
        target_label: report.target_label,
        report_status: status,
        resolution_note: resolutionNote || 'Reviewed by our moderation team.',
      },
    }),
  });

  return response.ok;
};

export const reportService = {
  async submitReport(input: {
    target_type: ReportTargetType;
    target_id: string;
    target_label: string;
    post_id?: string;
    post_slug?: string;
    reporter_id: string;
    reporter_email: string;
    reporter_name: string;
    reason: string;
    details: string;
  }): Promise<Report> {
    ensureDbReady();
    const now = new Date().toISOString();
    const payload = {
      ...input,
      status: 'open' as ReportStatus,
      created_at: now,
    };
    const docRef = await addDoc(collection(db!, 'reports'), payload);
    return {
      ...payload,
      id: docRef.id,
    };
  },

  async getAllReportsForAdmin(): Promise<Report[]> {
    ensureDbReady();
    const snapshot = await getDocs(collection(db!, 'reports'));
    const reports = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Report);
    return reports.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async resolveReport(
    report: Report,
    status: Extract<ReportStatus, 'resolved' | 'dismissed'>,
    resolutionNote: string,
    adminId: string
  ): Promise<'sent' | 'queued'> {
    ensureDbReady();
    const now = new Date().toISOString();

    let emailStatus: 'sent' | 'queued' = 'queued';
    try {
      const sent = await trySendEmailViaEmailJs(report, status, resolutionNote);
      if (sent) emailStatus = 'sent';
    } catch {
      emailStatus = 'queued';
    }

    // Queue in Firestore `mail` collection (compatible with Firebase Trigger Email extension)
    if (report.reporter_email) {
      const subject = `[Journal] Your ${report.target_type} report has been ${status}`;
      const text = `Hi ${report.reporter_name || 'there'},\n\nYour report regarding ${report.target_type} ("${report.target_label}") has been ${status}.\n${
        resolutionNote ? `Admin note: ${resolutionNote}\n` : ''
      }\nThank you for helping keep Journal safe.`;

      await addDoc(collection(db!, 'mail'), {
        to: report.reporter_email,
        message: {
          subject,
          text,
          html: `<p>Hi ${report.reporter_name || 'there'},</p><p>Your report regarding <strong>${report.target_type}</strong> ("${report.target_label}") has been <strong>${status}</strong>.</p>${
            resolutionNote ? `<p><strong>Admin note:</strong> ${resolutionNote}</p>` : ''
          }<p>Thank you for helping keep Journal safe.</p>`,
        },
        report_id: report.id,
        created_at: now,
      });
    }

    await updateDoc(doc(db!, 'reports', report.id), {
      status,
      resolution_note: resolutionNote,
      email_notification_status: emailStatus,
      resolved_at: now,
      resolved_by: adminId,
    });

    return emailStatus;
  },
};
