import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Download, 
  Smartphone, 
  Check, 
  Copy, 
  ExternalLink, 
  QrCode, 
  Sparkles, 
  Zap, 
  WifiOff, 
  Bell, 
  ShieldCheck, 
  Layers, 
  Chrome, 
  Share2,
  Cpu,
  Info
} from 'lucide-react';
import QRCode from 'qrcode';
import { playHapticClick } from '../services/soundService';

interface AndroidInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  deferredPrompt: any | null;
  onTriggerInstall: () => void;
  isStandalone?: boolean;
}

export const AndroidInstallModal: React.FC<AndroidInstallModalProps> = ({
  isOpen,
  onClose,
  deferredPrompt,
  onTriggerInstall,
  isStandalone = false,
}) => {
  const [activeTab, setActiveTab] = useState<'chrome' | 'samsung' | 'apk' | 'qr'>('chrome');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedManifest, setCopiedManifest] = useState(false);

  const currentUrl = typeof window !== 'undefined' ? window.location.href : 'https://zenithtracker.app';
  const manifestUrl = typeof window !== 'undefined' ? `${window.location.origin}/manifest.json` : 'https://zenithtracker.app/manifest.json';

  useEffect(() => {
    if (isOpen) {
      QRCode.toDataURL(currentUrl, {
        width: 320,
        margin: 2,
        color: {
          dark: '#020617',
          light: '#ffffff',
        },
      })
        .then((url) => setQrDataUrl(url))
        .catch(() => {});
    }
  }, [isOpen, currentUrl]);

  const handleCopyLink = () => {
    playHapticClick('crisp');
    navigator.clipboard.writeText(currentUrl).then(() => {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    });
  };

  const handleCopyManifest = () => {
    playHapticClick('crisp');
    navigator.clipboard.writeText(manifestUrl).then(() => {
      setCopiedManifest(true);
      setTimeout(() => setCopiedManifest(false), 2500);
    });
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="modal-content bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl w-full max-w-2xl p-5 sm:p-7 shadow-2xl space-y-6 max-h-[92vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border-hairline)] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25 flex items-center justify-center text-[var(--accent-primary)]">
              <Smartphone className="w-6 h-6 stroke-[2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg sm:text-xl font-display font-semibold text-[var(--text-primary)] tracking-tight">
                  Download Zenith for Android
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/25 uppercase tracking-wide">
                  PWA & APK
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Install as a high-performance native application directly to your Android App Drawer
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playHapticClick('crisp');
              onClose();
            }}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-sm font-semibold p-1.5 rounded-xl hover:bg-[var(--bg-inset)] transition-colors"
          >
            ✕
          </button>
        </div>

        {/* 1-Click Native Install Banner if prompt available or installed */}
        {isStandalone ? (
          <div className="p-4 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] flex items-center justify-center font-bold">
                <Check className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[var(--text-primary)]">
                  Zenith is Installed & Active
                </h4>
                <p className="text-xs text-[var(--text-secondary)]">
                  You are currently running the full standalone Android OS app.
                </p>
              </div>
            </div>
          </div>
        ) : deferredPrompt ? (
          <div className="p-4 sm:p-5 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-1.5">
                <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />
                <h4 className="text-sm font-bold text-[var(--text-primary)]">
                  Android Quick Install Ready
                </h4>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Your browser supports direct 1-tap installation without any store downloads.
              </p>
            </div>
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => {
                playHapticClick('thock');
                onTriggerInstall();
              }}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-xs font-extrabold flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Install to Android Device</span>
            </motion.button>
          </div>
        ) : null}

        {/* Installation Guides Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-[var(--bg-inset)] rounded-xl border border-[var(--border-hairline)] text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              playHapticClick('crisp');
              setActiveTab('chrome');
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'chrome'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Chrome className="w-4 h-4" />
            <span>Chrome for Android</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHapticClick('crisp');
              setActiveTab('samsung');
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'samsung'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Samsung Internet</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHapticClick('crisp');
              setActiveTab('qr');
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'qr'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Scan from Phone</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHapticClick('crisp');
              setActiveTab('apk');
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'apk'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs font-bold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>Standalone APK (PWABuilder)</span>
          </button>
        </div>

        {/* Tab Content 1: Chrome on Android */}
        {activeTab === 'chrome' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                Installation in Google Chrome (Android):
              </h4>
              <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold flex items-center justify-center shrink-0 tabular-nums">
                    1
                  </span>
                  <p>
                    Open this website in <strong className="text-[var(--text-primary)]">Google Chrome</strong> on your Android phone or tablet.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold flex items-center justify-center shrink-0 tabular-nums">
                    2
                  </span>
                  <p>
                    Tap the <strong className="text-[var(--text-primary)]">⋮ (three dots menu)</strong> in the top-right corner of Chrome.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold flex items-center justify-center shrink-0 tabular-nums">
                    3
                  </span>
                  <p>
                    Select <strong className="text-[var(--text-primary)]">"Install app"</strong> (or <strong className="text-[var(--text-primary)]">"Add to Home screen"</strong>).
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold flex items-center justify-center shrink-0 tabular-nums">
                    4
                  </span>
                  <p>
                    Tap <strong className="text-[var(--text-primary)]">"Install"</strong>. The Android WebAPK builder will add Zenith Tracker with its full custom launcher icon to your App Drawer and Home Screen!
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content 2: Samsung Internet */}
        {activeTab === 'samsung' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                Installation in Samsung Internet:
              </h4>
              <div className="space-y-2.5 text-xs text-[var(--text-secondary)]">
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold flex items-center justify-center shrink-0 tabular-nums">
                    1
                  </span>
                  <p>
                    Open this page in <strong className="text-[var(--text-primary)]">Samsung Internet</strong> on your Galaxy phone or tablet.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold flex items-center justify-center shrink-0 tabular-nums">
                    2
                  </span>
                  <p>
                    Tap the <strong className="text-[var(--text-primary)]">☰ (Menu)</strong> icon in the bottom toolbar (or the install download arrow on the address bar).
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold flex items-center justify-center shrink-0 tabular-nums">
                    3
                  </span>
                  <p>
                    Select <strong className="text-[var(--text-primary)]">"+ Add page to"</strong> and choose <strong className="text-[var(--text-primary)]">"Home screen"</strong> or <strong className="text-[var(--text-primary)]">"App screen"</strong>.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold flex items-center justify-center shrink-0 tabular-nums">
                    4
                  </span>
                  <p>
                    Tap <strong className="text-[var(--text-primary)]">"Add"</strong> to complete installation with standalone full-screen support.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content 3: QR Code Phone Scanner */}
        {activeTab === 'qr' && (
          <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)]">
            {qrDataUrl ? (
              <div className="p-3 bg-white rounded-xl shadow-sm border border-[var(--border-hairline)] shrink-0">
                <img
                  src={qrDataUrl}
                  alt="QR Code for Android Installation"
                  className="w-36 h-36 rounded-lg object-contain"
                />
              </div>
            ) : (
              <div className="w-36 h-36 rounded-xl bg-[var(--bg-surface)] animate-pulse shrink-0" />
            )}

            <div className="space-y-3 text-center sm:text-left">
              <div>
                <h4 className="text-sm font-bold text-[var(--text-primary)]">
                  Scan with Android Camera
                </h4>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Point your phone's camera at the QR code to open Zenith Tracker directly and install in 1 tap.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50 flex items-center gap-1.5 transition-colors"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUrl ? 'Copied Link!' : 'Copy App URL'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content 4: Standalone APK & PWABuilder Packaging */}
        {activeTab === 'apk' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)] flex items-center gap-1.5">
                  <Cpu className="w-4 h-4" />
                  Generate Signed Android APK / AAB
                </h4>
                <span className="text-[10px] font-bold text-[var(--text-muted)] font-mono">
                  Bubblewrap / PWABuilder
                </span>
              </div>

              <p className="text-xs text-[var(--text-secondary)]">
                Zenith includes a 100% Google Play & Android compliant <code className="font-mono text-[var(--accent-primary)] font-bold">manifest.json</code> and service worker. You can convert it into an installable <code className="font-mono text-[var(--accent-primary)] font-bold">.apk</code> file for sideloading or Play Store release.
              </p>

              <div className="space-y-2 pt-1">
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                  Web App Manifest Endpoint:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={manifestUrl}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs font-mono select-all"
                  />
                  <button
                    type="button"
                    onClick={handleCopyManifest}
                    className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] hover:opacity-90 border border-[var(--accent-primary)]/30 text-[var(--accent-primary)] text-xs font-bold flex items-center gap-1 shrink-0 transition-opacity"
                  >
                    {copiedManifest ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedManifest ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <a
                  href={`https://www.pwabuilder.com?url=${encodeURIComponent(currentUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Build APK on PWABuilder.com</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Benefits of Android Standalone App */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-center space-y-1">
            <Zap className="w-4 h-4 text-[var(--accent-primary)] mx-auto" />
            <h5 className="text-xs font-bold text-[var(--text-primary)]">Zero Lag</h5>
            <p className="text-[10px] text-[var(--text-muted)]">Cached locally for instant load</p>
          </div>

          <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-center space-y-1">
            <WifiOff className="w-4 h-4 text-[var(--accent-primary)] mx-auto" />
            <h5 className="text-xs font-bold text-[var(--text-primary)]">Offline OS</h5>
            <p className="text-[10px] text-[var(--text-muted)]">Works seamlessly off-grid</p>
          </div>

          <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-center space-y-1">
            <Layers className="w-4 h-4 text-[var(--accent-primary)] mx-auto" />
            <h5 className="text-xs font-bold text-[var(--text-primary)]">Full Screen</h5>
            <p className="text-[10px] text-[var(--text-muted)]">No browser bar distractions</p>
          </div>

          <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-center space-y-1">
            <Bell className="w-4 h-4 text-[var(--accent-amber)] mx-auto" />
            <h5 className="text-xs font-bold text-[var(--text-primary)]">Push Alerts</h5>
            <p className="text-[10px] text-[var(--text-muted)]">Streak guard notifications</p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Encrypted local storage & zero ad tracking</span>
          </div>

          <button
            type="button"
            onClick={() => {
              playHapticClick('crisp');
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/40 text-xs font-bold transition-colors"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};
