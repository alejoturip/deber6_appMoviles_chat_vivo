export const formatPrice = (value: number) =>
  `$${value.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' });

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export const formatShortDate = (iso: string) => {
  const d = new Date(iso);
  return sameDay(d, new Date()) ? formatTime(iso) : d.toLocaleDateString('es-EC', { day: '2-digit', month: 'short' });
};

export const formatDayLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (sameDay(d, today)) return 'Hoy';
  if (sameDay(d, yesterday)) return 'Ayer';
  return d.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
};

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

export const errorMessage = (e: unknown) =>
  e instanceof Error && e.message ? e.message : 'Algo falló. Revisa tu conexión e inténtalo otra vez.';
