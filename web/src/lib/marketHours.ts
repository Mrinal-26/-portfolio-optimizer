export interface MarketSessionStatus {
  isOpen: boolean;
  label: string;
  detail: string;
}

function getNewYorkTimeParts(now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const weekday = parts.find(part => part.type === 'weekday')?.value ?? 'Mon';
  const hour = Number(parts.find(part => part.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find(part => part.type === 'minute')?.value ?? '0');

  return { weekday, hour, minute };
}

export function getMarketSessionStatus(now = new Date()): MarketSessionStatus {
  const { weekday, hour, minute } = getNewYorkTimeParts(now);
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const isWeekday = weekdays.includes(weekday);
  const minutesSinceMidnight = hour * 60 + minute;
  const openMinutes = 9 * 60 + 30;
  const closeMinutes = 16 * 60;
  const isOpen = isWeekday && minutesSinceMidnight >= openMinutes && minutesSinceMidnight < closeMinutes;

  if (isOpen) {
    return {
      isOpen: true,
      label: 'Market Is LIve',
      detail: 'Real-time session active',
    };
  }

  return {
    isOpen: false,
    label: 'Market Closed',
    detail: 'Streaming paused until the next session',
  };
}
