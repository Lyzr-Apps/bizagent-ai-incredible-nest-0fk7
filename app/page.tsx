'use client';

import React, { useState, useEffect, useRef } from 'react';
import SidebarNav from './sections/SidebarNav';
import DashboardView from './sections/DashboardView';
import IssueResolverView from './sections/IssueResolverView';
import ActionExecutorView from './sections/ActionExecutorView';

// ------- Types -------

interface HistoryEntry {
  id: string;
  type: 'issue_resolver' | 'action_executor';
  timestamp: string;
  summary: string;
  status: string;
  result?: any;
}

// ------- Error Boundary -------

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ------- Main Page -------

export default function Page() {
  const [activePage, setActivePage] = useState('dashboard');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const mountedRef = useRef(false);

  // Load history from localStorage on mount
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      try {
        const stored = localStorage.getItem('bizagent_history');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setHistory(parsed);
          }
        }
      } catch {
        // Ignore parse errors
      }
    }
  }, []);

  const addToHistory = (entry: HistoryEntry) => {
    setHistory(prev => {
      const updated = [entry, ...prev];
      try {
        localStorage.setItem('bizagent_history', JSON.stringify(updated.slice(0, 50)));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  };

  const clearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem('bizagent_history');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <ErrorBoundary>
      <div
        className="flex h-screen bg-background text-foreground overflow-hidden"
        style={{ background: 'linear-gradient(135deg, hsl(160,40%,94%) 0%, hsl(180,35%,93%) 30%, hsl(160,35%,95%) 60%, hsl(140,40%,94%) 100%)' }}
      >
        <SidebarNav activePage={activePage} onNavigate={setActivePage} />
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
            {activePage === 'dashboard' && (
              <DashboardView
                activePage={activePage}
                onNavigate={setActivePage}
                history={history}
                onClearHistory={clearHistory}
              />
            )}
            {activePage === 'issue-resolver' && (
              <IssueResolverView onAddHistory={addToHistory} />
            )}
            {activePage === 'action-executor' && (
              <ActionExecutorView onAddHistory={addToHistory} />
            )}
            {activePage === 'history' && (
              <DashboardView
                activePage={activePage}
                onNavigate={setActivePage}
                history={history}
                onClearHistory={clearHistory}
              />
            )}
            {activePage === 'profile' && (
              <DashboardView
                activePage={activePage}
                onNavigate={setActivePage}
                history={history}
                onClearHistory={clearHistory}
              />
            )}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
}
