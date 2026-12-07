import { Component, ReactNode, ErrorInfo } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Zenith Tracker Error Boundary:', error, errorInfo);
  }

  private handleReset = () => {
    try {
      localStorage.removeItem('zenith_tracker_app_state_v1');
    } catch {
      // Ignore
    }
    window.location.reload();
  };

  public override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
          <div className="max-w-md w-full p-7 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-xl text-center space-y-5">
            <div className="w-12 h-12 mx-auto rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)] font-display">Application Notice</h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              An unexpected interface error occurred. You can restore default settings to resume your workflow immediately.
            </p>
            <button
              onClick={this.handleReset}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Restore & Reload Dashboard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
