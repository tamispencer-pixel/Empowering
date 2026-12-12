import React, { useEffect, useState } from 'react';
import { auth } from '../firebase';
import { isVerifiedAdmin, CANONICAL_PROGRAMS } from '../utils/firebaseSecurity';
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  KeyRound,
  RefreshCw,
  Send,
  ShieldCheck,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface WebhookStatusResponse {
  configured: boolean;
  webhookPath: string;
  authHeader: string;
  targetCollection: string;
  firestoreDatabaseId: string;
  canonicalPrograms: string[];
  googleFormUrl: string;
  securityMode: string;
}

export default function GoogleFormWebhookPanel() {
  const [status, setStatus] = useState<WebhookStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testProgram, setTestProgram] = useState<string>(CANONICAL_PROGRAMS[0]);
  const [testFeedback, setTestFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const webhookUrl = `${window.location.origin}/api/webhooks/google-forms-intake`;

  const fetchStatus = async () => {
    setLoadingStatus(true);
    try {
      const resp = await fetch('/api/webhooks/google-forms-intake/status');
      if (resp.ok) {
        const data = (await resp.json()) as WebhookStatusResponse;
        setStatus(data);
      }
    } catch (err) {
      console.warn('Unable to load Google Form webhook status:', err);
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const appsScriptCode = `/**
 * APWTH™ Centralized Google Form -> Firestore Ingestion Trigger
 * Attach this script to the Linked Google Sheet (Extensions -> Apps Script),
 * add Script Property "APWTH_WEBHOOK_SECRET" matching GOOGLE_FORMS_WEBHOOK_SECRET,
 * and install an "On form submit" trigger pointing to onFormSubmit.
 */
function onFormSubmit(e) {
  var webhookUrl = '${webhookUrl}';
  var secret = PropertiesService.getScriptProperties().getProperty('APWTH_WEBHOOK_SECRET');
  if (!secret) {
    throw new Error('Missing Script Property: APWTH_WEBHOOK_SECRET');
  }

  var namedValues = (e && e.namedValues) ? e.namedValues : {};
  var responseId = (e && e.range)
    ? 'row_' + e.range.getRow() + '_' + new Date().getTime()
    : 'gf_' + new Date().getTime();

  var payload = {
    namedValues: namedValues,
    formResponseId: responseId
  };

  var options = {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'X-APWTH-Webhook-Secret': secret
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  var response = UrlFetchApp.fetch(webhookUrl, options);
  var code = response.getResponseCode();
  if (code < 200 || code >= 300) {
    Logger.log('APWTH Webhook Error (' + code + '): ' + response.getContentText());
    throw new Error('Webhook rejected submission with HTTP ' + code);
  }
}`;

  const copyText = async (text: string, setter: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 2000);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  };

  const handleTestLiveWebhook = async () => {
    const currentUser = auth.currentUser;
    if (!isVerifiedAdmin(currentUser)) {
      setTestFeedback({
        type: 'error',
        message: 'Verified administrator authentication is required to test webhook ingestion.',
      });
      return;
    }

    setTesting(true);
    setTestFeedback(null);

    try {
      const idToken = await currentUser!.getIdToken();
      const testResponseId = `admin_test_${Date.now()}`;
      const resp = await fetch('/api/webhooks/google-forms-intake', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          isTest: true,
          formResponseId: testResponseId,
          namedValues: {
            Timestamp: [new Date().toISOString()],
            'Full Name': ['Webhook Verification Applicant'],
            'Email Address': ['intake-verify@apwth.org'],
            'Phone Number': ['(310) 555-0147'],
            'Which program are you applying for?': [testProgram],
            'City / State': ['Compton, CA'],
            'Additional Notes': [`End-to-end Google Form webhook test for ${testProgram}.`],
          },
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        setTestFeedback({
          type: 'error',
          message: data.error || `Webhook test failed with HTTP ${resp.status}.`,
        });
      } else {
        setTestFeedback({
          type: 'success',
          message: `Ingested record (${data.id}) into Firestore 'submissions' under "${data.submission?.program}". Live dashboard updated automatically.`,
        });
      }
    } catch (err: any) {
      setTestFeedback({
        type: 'error',
        message: err?.message || 'Network error while calling webhook endpoint.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      {/* Compact Header Summary */}
      <div className="p-4 sm:p-5 bg-slate-50/80 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl shrink-0">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Centralized Google Form ➔ Firestore Webhook Ingestion
              </h3>
              {loadingStatus ? (
                <span className="text-[11px] font-mono text-slate-500">Checking status...</span>
              ) : status?.configured ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <ShieldCheck className="h-3 w-3" /> Secret Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200">
                  <KeyRound className="h-3 w-3" /> Set GOOGLE_FORMS_WEBHOOK_SECRET
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              Incoming submissions from the centralized Google Form are authenticated, normalized across all 8 APWTH™ programs, validated against Firestore rules, and streamed directly into this <code className="font-mono text-emerald-800 bg-emerald-50 px-1 rounded">submissions</code> dashboard.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {status?.googleFormUrl && (
            <a
              href={status.googleFormUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Open Google Form</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="px-3.5 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>{expanded ? 'Hide Setup & Script' : 'Webhook Setup & Test'}</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Expandable Setup Documentation & Live Test Tool */}
      {expanded && (
        <div className="p-5 space-y-5 text-xs text-slate-700">
          {/* Endpoint + Test Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] font-mono">
                  1. Secure Webhook Endpoint (POST)
                </span>
                <button
                  type="button"
                  onClick={() => copyText(webhookUrl, setCopiedUrl)}
                  className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-md text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedUrl ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
                </button>
              </div>
              <div className="font-mono text-[11px] bg-slate-900 text-emerald-300 px-3 py-2 rounded-lg break-all">
                POST {webhookUrl}
              </div>
              <div className="text-[11px] text-slate-600 space-y-1 leading-relaxed">
                <p>
                  <strong>Required Header:</strong>{' '}
                  <code className="font-mono bg-slate-200/70 px-1 rounded">X-APWTH-Webhook-Secret</code>{' '}
                  (must match the <code className="font-mono bg-slate-200/70 px-1 rounded">GOOGLE_FORMS_WEBHOOK_SECRET</code> server secret, minimum 16 characters).
                </p>
                <p>
                  <strong>Deduplication:</strong> Requests including{' '}
                  <code className="font-mono bg-slate-200/70 px-1 rounded">formResponseId</code> are idempotent so retries never create duplicate records.
                </p>
              </div>
            </div>

            {/* Live Admin Webhook Tester */}
            <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-3">
              <span className="font-bold text-emerald-950 uppercase tracking-wider text-[11px] font-mono block">
                2. Test Live Ingestion Pipeline
              </span>
              <p className="text-[11px] text-emerald-900 leading-relaxed">
                Send an authenticated test Google Form <code className="font-mono bg-white/80 px-1 rounded">namedValues</code> payload through the backend webhook into Firestore and confirm it appears in the table below.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={testProgram}
                  onChange={(e) => setTestProgram(e.target.value)}
                  className="flex-1 text-xs border border-emerald-300 rounded-lg px-2.5 py-2 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {CANONICAL_PROGRAMS.map((prog) => (
                    <option key={prog} value={prog}>
                      {prog}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleTestLiveWebhook}
                  disabled={testing}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors shrink-0"
                >
                  {testing ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  <span>{testing ? 'Sending...' : 'Test Live Webhook'}</span>
                </button>
              </div>
              {testFeedback && (
                <div
                  className={`p-2.5 rounded-lg text-[11px] flex items-start gap-2 border ${
                    testFeedback.type === 'success'
                      ? 'bg-white border-emerald-300 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {testFeedback.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <span>{testFeedback.message}</span>
                </div>
              )}
            </div>
          </div>

          {/* Copyable Google Apps Script Code */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] font-mono">
                3. Google Apps Script Trigger (No Paid Zapier Plan Required)
              </span>
              <button
                type="button"
                onClick={() => copyText(appsScriptCode, setCopiedScript)}
                className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedScript ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedScript ? 'Apps Script Copied!' : 'Copy Apps Script'}</span>
              </button>
            </div>
            <pre className="p-4 bg-slate-900 text-slate-200 rounded-xl overflow-x-auto text-[11px] font-mono leading-relaxed max-h-64">
              {appsScriptCode}
            </pre>
            <ol className="list-decimal list-inside text-[11px] text-slate-600 space-y-1 pl-1">
              <li>Add a strong random secret (16+ chars) as <code className="font-mono bg-slate-100 px-1 rounded">GOOGLE_FORMS_WEBHOOK_SECRET</code> in your app Secrets panel.</li>
              <li>Open the Google Sheet linked to your centralized Google Form → <strong>Extensions → Apps Script</strong>, paste the script above, and save.</li>
              <li>In Apps Script <strong>Project Settings → Script Properties</strong>, add <code className="font-mono bg-slate-100 px-1 rounded">APWTH_WEBHOOK_SECRET</code> with the same secret value.</li>
              <li>In Apps Script <strong>Triggers → Add Trigger</strong>, choose <code className="font-mono bg-slate-100 px-1 rounded">onFormSubmit</code>, event source <strong>From spreadsheet</strong>, event type <strong>On form submit</strong>.</li>
            </ol>
          </div>

          {/* Program Normalization Reference */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] font-mono block">
              4. Automatic Program Mapping (All 8 APWTH™ Programs Supported)
            </span>
            <p className="text-[11px] text-slate-600">
              Google Form answers matching program keywords automatically normalize into canonical dashboard buckets so no submission is missed:
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {CANONICAL_PROGRAMS.map((prog) => (
                <span
                  key={prog}
                  className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[11px] font-medium text-slate-700"
                >
                  {prog}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
