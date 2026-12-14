import { render, screen } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary.jsx';

function Broken() {
  throw new Error('boom');
}

beforeEach(() => {
  // React logs the error it catches, keep the test output clean
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('ErrorBoundary', () => {
  it('shows a message instead of a blank page when a component throws', () => {
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Diçka shkoi keq');
    expect(screen.getByRole('button', { name: 'Rifresko faqen' })).toBeInTheDocument();
    expect(screen.queryByText('boom')).not.toBeInTheDocument();
  });

  it('renders the children when nothing fails', () => {
    render(
      <ErrorBoundary>
        <p>Përmbajtja</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('Përmbajtja')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('recovers when the page changes', () => {
    const { rerender } = render(
      <ErrorBoundary resetKey="/a">
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();

    rerender(
      <ErrorBoundary resetKey="/b">
        <p>Faqja tjetër</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('Faqja tjetër')).toBeInTheDocument();
  });
});
