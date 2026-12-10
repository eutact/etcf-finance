import { Component, type ReactNode } from "react";
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main className="full-state">
          <h1>The workspace was interrupted</h1>
          <p>
            Reload to return to saved records. If a payment was in progress,
            check the collection ledger before retrying it.
          </p>
          <button className="button" onClick={() => window.location.reload()}>
            Reload workspace
          </button>
        </main>
      );
    return this.props.children;
  }
}
