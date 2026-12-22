import React from 'react';
import { PolicyLayout } from '../components/common/PolicyLayout';

export const PrivacyPolicyPage: React.FC = () => (
  <PolicyLayout
    title="Privacy Policy"
    subtitle="How Journal collects, uses, stores, and protects your personal information."
  >
    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">1. Information We Collect</h2>
      <p>
        When you register or interact on Journal, we collect only the information needed to operate
        your author account and community features:
      </p>
      <ul className="list-disc pl-5 space-y-1">
        <li>
          <strong>Account Data:</strong> Email address, display name, password (managed securely by
          Firebase Authentication), and author bio.
        </li>
        <li>
          <strong>Published &amp; Draft Content:</strong> Articles, cover image selections,
          comments, and moderation/report records stored in Cloud Firestore.
        </li>
        <li>
          <strong>Local Draft Backups:</strong> Unsaved article drafts are cached locally in your
          browser&apos;s <code className="font-mono">localStorage</code> to prevent accidental data
          loss while writing.
        </li>
      </ul>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">2. How We Use Your Data</h2>
      <ul className="list-disc pl-5 space-y-1">
        <li>Authenticate your session and enforce role-based access control.</li>
        <li>Display your author profile, published articles, and comments to readers.</li>
        <li>Review user reports, enforce community safety, and notify reporters by email when a report is resolved.</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">3. Third-Party Services</h2>
      <p>
        Journal relies on trusted infrastructure, typography, and media providers:{' '}
        <strong>Google Firebase</strong> (Authentication and Cloud Firestore),{' '}
        <strong>Google Fonts</strong> (serving open-source web fonts in the article editor and
        reader view), <strong>Unsplash</strong> (cover and avatar image search),{' '}
        <strong>DiceBear</strong> (generated SVG avatars), and <strong>Lorem Picsum</strong>{' '}
        (editorial fallback imagery). Each provider processes requests under its own privacy terms.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">4. Privacy Policy Breaches in Comments</h2>
      <p>
        Posting private personal data (doxxing, private emails, phone numbers, or confidential
        credentials) in comments is strictly prohibited. Administrators may immediately block
        offending comments for a privacy policy breach or restrict the offending account.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">
        5. Private &amp; Unlisted Article Privacy
      </h2>
      <p>
        Authors control article visibility using <strong>Public</strong>, <strong>Unlisted</strong>,
        and <strong>Private</strong> settings. When any article (including Private or Unlisted) is
        submitted to publish, it enters <strong>Pending Approval</strong> for administrator
        verification before publication. Once verified/published (or while saved as a draft),{' '}
        <strong>Private</strong> articles are accessible only to the author and{' '}
        <strong>Unlisted</strong> articles are excluded from public feeds, search, author
        profiles, sitemaps, and the Admin Panel — administrators cannot browse or read other
        users&apos; Private or Unlisted articles after verification.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">
        6. Rights Under India&apos;s DPDP Act, 2023 &amp; Contact
      </h2>
      <p>
        In accordance with India&apos;s Digital Personal Data Protection (DPDP) Act, 2023, consent
        is collected freely, specifically, and unambiguously without pre-ticked boxes, and your
        consent timestamp is logged for accountability. You have the right to access, correct, or
        delete your personal data, and to withdraw consent at any time.
      </p>
      <p>
        For account deletion, consent withdrawal, or data grievances, contact our Grievance Officer
        at{' '}
        <a href="mailto:support@bjournal.us.ci" className="font-semibold text-slate-900 underline">
          support@bjournal.us.ci
        </a>
        . If unresolved, you may escalate a complaint to the{' '}
        <strong>Data Protection Board of India (DPBI)</strong>.
      </p>
    </section>
  </PolicyLayout>
);

export const TermsOfServicePage: React.FC = () => (
  <PolicyLayout
    title="Terms of Service"
    subtitle="The rules and conditions governing your use of the Journal publishing platform."
  >
    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">1. Acceptance of Terms</h2>
      <p>
        By accessing, registering for, or publishing content on Journal, you agree to comply with
        these Terms of Service, our Privacy Policy, and our Community Guidelines.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">2. User Accounts &amp; Security</h2>
      <p>
        You are responsible for maintaining the confidentiality of your login credentials and all
        activity under your account. Administrators reserve the right to restrict commenting or
        block accounts that violate platform policies.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">3. Content Ownership &amp; License</h2>
      <p>
        You retain full ownership and copyright of the original articles and comments you write. By
        submitting content for publication on Journal, you grant us a worldwide, non-exclusive,
        royalty-free license to host, display, format, and distribute your content on the platform.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">4. Editorial Review &amp; Moderation</h2>
      <p>
        When pre-publication approval is enabled, submitted articles remain in a pending queue until
        reviewed and accepted by an administrator. Journal may reject, unpublish, or remove content
        that breaches our guidelines or applicable law.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">5. Limitation of Liability</h2>
      <p>
        Journal is provided &ldquo;as is&rdquo; without warranties of any kind. Opinions expressed
        in articles and comments belong solely to their respective authors. We are not liable for
        indirect, incidental, or consequential damages arising from platform use.
      </p>
    </section>
  </PolicyLayout>
);

export const CommunityGuidelinesPage: React.FC = () => (
  <PolicyLayout
    title="Community & Content Guidelines"
    subtitle="Standards for respectful discussion, original writing, and safe participation."
  >
    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">1. Be Respectful &amp; Constructive</h2>
      <p>
        Healthy debate is welcome, but harassment, hate speech, personal attacks, threats, or
        discriminatory language against any author or reader will not be tolerated.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">2. No Spam, Scams, or Malicious Links</h2>
      <p>
        Do not publish repetitive promotional posts, affiliate spam, phishing links, or misleading
        clickbait in articles or comment threads.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">3. Protect Privacy</h2>
      <p>
        Never share another person&apos;s private information (home address, phone number, private
        messages, or financial data) in articles or comments. Violations result in immediate comment
        blocking and potential account suspension.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">4. Originality &amp; Attribution</h2>
      <p>
        Publish original work or properly cite sources and quotes. Plagiarized articles or
        unlicensed media will be rejected or removed.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">5. Enforcement</h2>
      <p>
        Violations may result in article rejection, comment privacy-blocking, comment deletion,
        commenting restrictions, or full account blocking by platform administrators.
      </p>
    </section>
  </PolicyLayout>
);

export const CopyrightPolicyPage: React.FC = () => (
  <PolicyLayout
    title="Copyright & DMCA Policy"
    subtitle="Intellectual property protection and takedown procedures for Journal."
  >
    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">1. Respect for Intellectual Property</h2>
      <p>
        Journal respects the intellectual property rights of creators, photographers, and writers.
        Authors must only publish text and media they created or have permission/license to use
        (such as Unsplash or open-license assets). Article editor typography is powered by{' '}
        <strong>Google Fonts</strong> under open-source licenses (SIL Open Font License and Apache
        License 2.0).
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">2. Submitting a Takedown Notice</h2>
      <p>
        If you believe content on Journal infringes your copyright, you may use the{' '}
        <strong>Report Article</strong> button on the post or email our designated agent with:
      </p>
      <ul className="list-disc pl-5 space-y-1">
        <li>Identification of the copyrighted work claimed to be infringed.</li>
        <li>The exact URL/slug of the infringing article or comment on Journal.</li>
        <li>Your contact details (name and email address).</li>
        <li>A good-faith statement that the disputed use is not authorized by the copyright owner.</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">3. Designated Contact</h2>
      <p>
        Send copyright and DMCA notices to{' '}
        <a href="mailto:support@bjournal.us.ci" className="font-semibold text-slate-900 underline">
          support@bjournal.us.ci
        </a>
        . Verified infringing content will be removed promptly.
      </p>
    </section>
  </PolicyLayout>
);

export const ModerationPolicyPage: React.FC = () => (
  <PolicyLayout
    title="Moderation & Grievance Policy"
    subtitle="How Journal reviews submissions, handles user reports, and resolves grievances."
  >
    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">1. Pre-Publication Article Review</h2>
      <p>
        To maintain editorial quality and safety, newly submitted articles by authors — including{' '}
        <strong>Public</strong>, <strong>Unlisted</strong>, and <strong>Private</strong>{' '}
        submissions — enter a <strong>Pending Approval</strong> state until verified and accepted
        by an administrator. Rejected articles include a reason visible in the author&apos;s
        Dashboard. Once verified or while saved as a draft, <strong>Private</strong> and{' '}
        <strong>Unlisted</strong> articles are excluded from the Admin Panel and cannot be read or
        browsed by administrators.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">2. Reporting Articles, Publishers &amp; Comments</h2>
      <p>
        Signed-in users can report any article, publisher, or comment directly from the article
        page. All reports are logged in the Admin Panel for review.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">3. Resolution &amp; Reporter Notification</h2>
      <p>
        Once an administrator reviews a report and marks it as <strong>Resolved</strong> or{' '}
        <strong>Dismissed</strong>, an email notification with the resolution summary is sent or
        queued to the reporter&apos;s registered email address.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-base font-semibold text-slate-900">4. Grievance Officer</h2>
      <p>
        For escalated complaints, appeals against account blocks, or legal/regulatory requests,
        contact the Grievance Officer at{' '}
        <a href="mailto:support@bjournal.us.ci" className="font-semibold text-slate-900 underline">
          support@bjournal.us.ci
        </a>
        . Complaints are acknowledged within 24–48 hours.
      </p>
    </section>
  </PolicyLayout>
);
