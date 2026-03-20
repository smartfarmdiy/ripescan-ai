import React, { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  public state: State;
  public props: Props;
  public setState: any;

  constructor(props: Props) {
    super(props);
    this.props = props;
    this.setState = this.setState.bind(this);
    this.state = {
      hasError: false,
      error: null
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log the error to an error reporting service if needed
    if (process.env.NODE_ENV === 'development') {
      console.error('Uncaught error:', error, errorInfo);
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center px-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-md w-full bg-zinc-900 border border-white/10 rounded-[2.5rem] p-8 md:p-12 text-center shadow-2xl"
          >
            <div className="w-20 h-20 bg-rose-500/10 border border-rose-500/20 rounded-3xl flex items-center justify-center mx-auto mb-8">
              <AlertTriangle className="w-10 h-10 text-rose-500" />
            </div>
            
            <h1 className="text-2xl font-black text-white mb-4 uppercase tracking-tight">Something went wrong</h1>
            <p className="text-zinc-500 text-sm mb-8 leading-relaxed">
              An unexpected error occurred. We've been notified and are working to fix it.
            </p>

            {this.state.error && (
              <div className="mb-8 p-4 bg-black/40 border border-white/5 rounded-2xl text-left overflow-hidden">
                <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-2">Error Details</p>
                <p className="text-xs font-mono text-rose-400/80 break-words">
                  {(() => {
                    try {
                      const errorData = JSON.parse(this.state.error.message);
                      if (errorData.operationType && errorData.error) {
                        if (errorData.error.includes('permission-denied')) {
                          return `Access Denied: You don't have permission to ${errorData.operationType} data at ${errorData.path || 'this path'}.`;
                        }
                        if (errorData.error.includes('offline')) {
                          return "Connection Error: Please check your internet connection and try again.";
                        }
                        return `Firestore Error (${errorData.operationType}): ${errorData.error}`;
                      }
                    } catch {
                      // Not a JSON error, fall back to original message
                    }
                    return this.state.error.message;
                  })()}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <button
                onClick={this.handleReset}
                className="w-full py-4 bg-emerald-500 text-black rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-emerald-500/20"
              >
                <RefreshCw className="w-4 h-4" />
                Reload Application
              </button>
              <a
                href="/"
                className="w-full py-4 bg-white/5 text-white rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-white/10 transition-all border border-white/5"
              >
                <Home className="w-4 h-4" />
                Back to Home
              </a>
            </div>
          </motion.div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
