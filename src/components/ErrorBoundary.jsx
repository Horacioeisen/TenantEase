import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  reset = () => {
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = "/";
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ maxWidth: 520, margin: "12vh auto", padding: 24, fontFamily: "system-ui, sans-serif" }}>
        <h2>Something went wrong</h2>
        <p style={{ color: "#5e6f73" }}>The page crashed. This is often caused by old saved data from an earlier version.</p>
        <pre style={{ background: "#f4f6f5", padding: 12, borderRadius: 8, whiteSpace: "pre-wrap", fontSize: 13 }}>
          {String(this.state.error?.message || this.state.error)}
        </pre>
        <button onClick={this.reset} style={{ padding: "10px 16px", borderRadius: 8, border: 0, background: "#0e6b5f", color: "#fff", fontWeight: 700 }}>
          Clear saved data and restart
        </button>
      </div>
    );
  }
}
