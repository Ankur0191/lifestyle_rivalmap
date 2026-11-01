"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

type Props = {
  section: string;
  children: ReactNode;
};

type State = {
  hasError: boolean;
  errorMessage: string;
};

export default class CompetitorDetailSectionBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: "" };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : "Unknown render error",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Gives production telemetry a precise section label and React component
    // stack instead of losing the whole competitor route behind a generic page.
    console.error("[CompetitorDetailSectionBoundary] Section render failed", {
      section: this.props.section,
      message: error.message,
      componentStack: info.componentStack,
    });
  }

  private retry = () => {
    this.setState({ hasError: false, errorMessage: "" });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="my-2 rounded-xl border border-rose-200 bg-rose-50/70 px-5 py-6">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-rose-600 ring-1 ring-rose-100">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-slate-900">{this.props.section} is temporarily unavailable</p>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                The rest of this competitor profile is still available. Retry this section or continue with another tab.
              </p>
              {process.env.NODE_ENV !== "production" && this.state.errorMessage && (
                <p className="mt-2 break-words font-mono text-[10px] text-rose-700">{this.state.errorMessage}</p>
              )}
              <button
                type="button"
                onClick={this.retry}
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry section
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
