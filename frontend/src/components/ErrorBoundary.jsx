import { Component } from 'react';

// Catches errors thrown while rendering, so one broken component shows a
// message instead of a blank page. React still needs a class for this.
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error('Render error:', error);
  }

  // moving to another page (resetKey changes) gives the new page a fresh start
  componentDidUpdate(prevProps) {
    if (this.state.failed && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="grid h-full min-h-44 place-items-center px-6 py-10 text-center" role="alert">
        <div>
          <p className="font-medium text-red-600">Diçka shkoi keq</p>
          <p className="mt-1 text-sm text-slate-500">
            Kjo faqe nuk u shfaq dot. Rifreskoni faqen ose provoni një faqe tjetër.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-3 rounded-md border border-slate-200 px-3 py-1 text-sm hover:bg-slate-50"
          >
            Rifresko faqen
          </button>
        </div>
      </div>
    );
  }
}
