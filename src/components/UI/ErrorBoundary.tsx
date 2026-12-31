import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[3D-MINI-GAME-STUDIO ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#050816] text-slate-100 p-6 text-center">
          <div className="glass-panel rounded-2xl p-6 max-w-md">
            <h1 className="text-lg font-semibold text-amber-200">3D Scene Encountered an Error</h1>
            <p className="mt-2 text-xs text-slate-300">
              {this.state.message || 'Please reload the page or switch to a lower quality mode.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 rounded-full bg-amber-500/30 border border-amber-300/40 text-xs font-medium hover:bg-amber-500/45 cursor-pointer"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
