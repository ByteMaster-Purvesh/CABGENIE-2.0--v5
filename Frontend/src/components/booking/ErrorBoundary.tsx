import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in component:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="w-full h-full min-h-[200px] flex items-center justify-center bg-muted/50 rounded-2xl border border-border">
          <div className="text-center p-6">
            <h3 className="text-lg font-bold text-foreground mb-2">Map Unavailable</h3>
            <p className="text-sm text-muted-foreground">The Google Maps API key has expired or is invalid.</p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
