import React from 'react';
import { CloudOff, ExternalLink, KeyRound, X } from 'lucide-react';

interface FirebaseSetupModalProps {
  open: boolean;
  errorMessage?: string | null;
  onClose: () => void;
}

export const FirebaseSetupModal: React.FC<FirebaseSetupModalProps> = ({
  open,
  errorMessage,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="firebase-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[24px] bg-white dark:bg-[#131A26] border border-[#DCE3EE] dark:border-[#263247] p-6 sm:p-7 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#DBEAFE] dark:bg-[#1E3A5F] text-[#1D4ED8] dark:text-sky-300 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 id="firebase-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
                Connect Firebase Cloud Sync
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Currently running in Guest / Offline Mode with localStorage
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close Firebase setup dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMessage && (
          <p className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-2xl px-4 py-3">
            {errorMessage}
          </p>
        )}

        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            ElementCraft works fully offline right now using your browser’s local storage. To enable one-click Google Sign-In and real-time Cloud Firestore sync across devices:
          </p>
          <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm">
            <li>
              Open <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">firebase-config.js</code> in the repository root and paste your Firebase Web App credentials.
            </li>
            <li>
              In the Firebase Console, enable <strong>Google</strong> under Authentication → Sign-in method, and add your GitHub Pages domain to Authorized Domains.
            </li>
            <li>
              Create a Cloud Firestore database with per-user security rules scoping access to{' '}
              <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">users/&#123;uid&#125;</code> (full guide included in <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">README.md</code>).
            </li>
          </ol>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#DCE3EE] dark:border-[#263247]">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <CloudOff className="w-3.5 h-3.5" />
            <span>Progress saved locally automatically</span>
          </span>

          <div className="flex items-center gap-2">
            <a
              href="https://console.firebase.google.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold border border-[#DCE3EE] dark:border-[#263247] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <span>Firebase Console</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-5 py-2 text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Continue in Guest Mode
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
