import React from 'react';
import { ErrorPage } from './ErrorPage';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Unhandled UI error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorPage
          code={500}
          onRetry={() => window.location.reload()}
          onGoHome={() => {
            this.setState({ hasError: false });
            window.location.href = '/lobby';
          }}
        />
      );
    }
    return this.props.children;
  }
}
