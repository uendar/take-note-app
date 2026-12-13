import { render, screen } from '@testing-library/react';
import Markdown from './Markdown.jsx';

describe('Markdown', () => {
  it('shows a script tag as text and does not create an element', () => {
    const { container } = render(<Markdown>{'Hej <script>alert("xss")</script> tek'}</Markdown>);

    expect(container.querySelector('script')).toBeNull();
    expect(container).toHaveTextContent('<script>alert("xss")</script>');
  });

  it('does not turn raw HTML into elements', () => {
    const { container } = render(<Markdown>{'<img src=x onerror="alert(1)"> <b>trim</b>'}</Markdown>);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('b')).toBeNull();
  });

  it('drops javascript: links', () => {
    render(<Markdown>{'[kliko](javascript:alert(1))'}</Markdown>);

    const link = screen.queryByRole('link', { name: 'kliko' });
    expect(link?.getAttribute('href') ?? '').not.toMatch(/^javascript:/i);
  });

  it('opens normal links safely in a new tab', () => {
    render(<Markdown>{'[shembull](https://example.com)'}</Markdown>);

    const link = screen.getByRole('link', { name: 'shembull' });
    expect(link).toHaveAttribute('href', 'https://example.com');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('renders tables and task lists', () => {
    render(<Markdown>{'| A | B |\n|---|---|\n| 1 | 2 |\n\n- [ ] punë'}</Markdown>);

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeInTheDocument();
  });
});
