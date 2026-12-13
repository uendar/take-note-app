import { formatDate, formatDuration, timeAgo } from './format.js';

describe('format', () => {
  it('writes dates with Albanian month names', () => {
    expect(formatDate('2026-11-24T12:00:00Z')).toBe('24 nëntor 2026');
    expect(formatDate('2026-12-02T12:00:00Z')).toBe('2 dhjetor 2026');
  });

  it('shows duration in minutes, at least one', () => {
    expect(formatDuration(2520)).toBe('42 min');
    expect(formatDuration(20)).toBe('1 min');
  });

  it('says how long ago something changed', () => {
    const ago = (ms) => new Date(Date.now() - ms).toISOString();
    expect(timeAgo(ago(10 * 1000))).toBe('tani');
    expect(timeAgo(ago(5 * 60 * 1000))).toBe('5 min më parë');
    expect(timeAgo(ago(2 * 3600 * 1000))).toBe('2 orë më parë');
    expect(timeAgo(ago(3 * 86400 * 1000))).toBe('3 ditë më parë');
  });
});
