export function revisionTime(value: string | Date): string {
  const date = new Date(value)
  const clock = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  const parts = { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() }
  return date.getFullYear() === new Date().getFullYear()
    ? `${translate('time.monthDay', parts)} ${clock}`
    : `${translate('time.date', parts)} ${clock}`
}
