import { translate } from '~/utils/i18n'

export function publicationStatusLabel(
  code: string | null | undefined,
  t: typeof translate = translate,
): string | null {
  return code === 'ONGOING' || code === 'COMPLETED' || code === 'HIATUS'
    ? t(`code.publicationStatus.${code}`)
    : null
}
