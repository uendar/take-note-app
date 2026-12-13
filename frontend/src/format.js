const MONTHS = [
  'janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor',
  'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor',
];

const pad = (n) => String(n).padStart(2, '0');

// 24 nëntor 2026
export function formatDate(iso) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

// 10:30
export function formatTime(iso) {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// 42 min
export function formatDuration(seconds) {
  return `${Math.max(1, Math.round(seconds / 60))} min`;
}

// "2 orë më parë"
export function timeAgo(iso) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'tani';
  if (minutes < 60) return `${minutes} min më parë`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} orë më parë`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ditë më parë`;
  return formatDate(iso);
}
