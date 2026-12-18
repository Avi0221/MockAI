import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Mail, FileText, RefreshCw } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';

const POLICY_CONTENT = {
  terms: {
    title: 'Terms & Conditions',
    icon: FileText,
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Platform Usage',
        body: 'MockAI provides AI-powered mock interviews, resume parsing, and structured evaluation reports for educational and interview preparation purposes. Account credentials are personal and non-transferable.',
      },
      {
        heading: '2. Subscription Credits & Validity',
        body: 'Purchased interview credits are added to your account immediately upon payment verification and remain valid for the duration specified in your selected plan. Unused credits expire at the end of the plan validity window.',
      },
      {
        heading: '3. Acceptable Conduct',
        body: 'Users agree not to misuse APIs, attempt to bypass proctoring or session controls, or upload unlawful or malicious files.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    icon: ShieldCheck,
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Zero Raw Video or Audio Storage',
        body: 'MockAI enforces privacy-first browser proctoring. Live webcam video, microphone audio streams, and screen-sharing tracks are processed strictly inside your browser and are NEVER uploaded, recorded, or stored on our servers.',
      },
      {
        heading: '2. Data We Store',
        body: 'We store account profile details, uploaded resume text/parsed profile, interview text transcripts, AI evaluation reports, neutral session focus/permission timestamps, and payment transaction IDs.',
      },
      {
        heading: '3. Payment Security',
        body: 'All online payments are processed via PCI-DSS compliant payment gateways (such as Razorpay). MockAI does not store card numbers, CVVs, or UPI PINs.',
      },
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    icon: RefreshCw,
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Digital Interview Credits',
        body: 'MockAI subscription plans grant instant digital interview credits upon activation. Once interview credits have been consumed, purchases are generally non-refundable.',
      },
      {
        heading: '2. Eligible Refunds & Duplicate Charges',
        body: 'If you experience a failed or duplicate payment where funds were debited without credits being added, or an unresolved technical outage prevented your unused plan from working, contact support within 7 days of the transaction for a full review and refund.',
      },
      {
        heading: '3. Refund Processing Timeline',
        body: 'Approved refunds are initiated back to the original payment method within 5–7 business days.',
      },
    ],
  },
  contact: {
    title: 'Contact Us',
    icon: Mail,
    updated: 'December 2026',
    sections: [
      {
        heading: 'Customer Support & Billing Inquiries',
        body: 'For account assistance, payment/refund queries, or technical support, reach our team at support@mockai.com. We respond to all inquiries within 24–48 business hours.',
      },
      {
        heading: 'Operating Hours',
        body: 'Monday to Saturday, 10:00 AM – 7:00 PM IST.',
      },
    ],
  },
};

export default function PolicyPage({ type = 'terms' }) {
  const doc = POLICY_CONTENT[type] || POLICY_CONTENT.terms;
  const Icon = doc.icon;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{doc.title}</h1>
              <p className="text-xs text-slate-500">Last updated: {doc.updated}</p>
            </div>
          </div>

          <div className="mt-8 space-y-6">
            {doc.sections.map((section) => (
              <div key={section.heading}>
                <h2 className="text-base font-bold text-slate-900">{section.heading}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{section.body}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
