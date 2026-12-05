import { translate } from '~/utils/i18n'

const pad = (value: number) => String(value).padStart(2, '0')

export function versionName(at: string | Date): string {
  const date = new Date(at)
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return translate('wiki.history.version', {
    time: `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`,
  })
}
