export const toDate = (value: string | number | Date): Date =>
  value instanceof Date ? value : new Date(value);

export const startOfDay = (value: string | number | Date): Date => {
  const d = toDate(value);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
};

/** Exclusive end of day (00:00 next day). */
export const endOfDayExclusive = (value: string | number | Date): Date => {
  const d = startOfDay(value);
  d.setDate(d.getDate() + 1);
  return d;
};

export const startOfMonth = (value: string | number | Date): Date => {
  const d = toDate(value);
  return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
};

export const addMonths = (value: string | number | Date, amount: number): Date => {
  const d = toDate(value);
  return new Date(d.getFullYear(), d.getMonth() + amount, d.getDate(), d.getHours(), d.getMinutes(), 0, 0);
};

export const addDays = (value: string | number | Date, amount: number): Date => {
  const d = toDate(value);
  const next = new Date(d);
  next.setDate(next.getDate() + amount);
  return next;
};

export const addHours = (value: string | number | Date, amount: number): Date => {
  const d = toDate(value);
  return new Date(d.getTime() + amount * 60 * 60 * 1000);
};

export const sameDay = (a: string | number | Date, b: string | number | Date): boolean => {
  const da = startOfDay(a);
  const db = startOfDay(b);
  return da.getTime() === db.getTime();
};

export const isBefore = (a: string | number | Date, b: string | number | Date): boolean =>
  toDate(a).getTime() < toDate(b).getTime();

export const isWithin = (
  value: string | number | Date,
  start: string | number | Date,
  endExclusive: string | number | Date,
): boolean => {
  const t = toDate(value).getTime();
  return t >= toDate(start).getTime() && t < toDate(endExclusive).getTime();
};

export const atTime = (date: Date, hours: number, minutes = 0): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes, 0, 0);

export const monthMatrix = (year: number, month: number): (Date | null)[] => {
  const first = new Date(year, month, 1);
  const startWeekday = first.getDay(); // 0 = Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
};

export const daysBetween = (start: string | number | Date, end: string | number | Date): number =>
  Math.round((startOfDay(end).getTime() - startOfDay(start).getTime()) / (24 * 60 * 60 * 1000));
