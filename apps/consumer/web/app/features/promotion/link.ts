import { flushPromo, reportPromo } from '~/features/promotion/report'

export function promoLink(
  token: string,
  creative: { id: number; link: string | null; direct_link: boolean; open_in_new: boolean },
) {
  const outbound = /^https?:\/\//i.test(creative.link ?? '')
  const rel = outbound ? 'sponsored noopener' : 'sponsored'
  const target = creative.open_in_new ? '_blank' : undefined
  if (outbound && !creative.direct_link) {
    return {
      to: `/promotions/click?token=${token}&creative=${creative.id}`,
      external: true,
      target,
      rel,
      onClick: flushPromo,
      onAuxclick: (event: MouseEvent) => {
        if (event.button === 1) flushPromo()
      },
    }
  }
  const report = () => reportPromo(token, 'CLICK', true)
  return {
    to: creative.link ?? undefined,
    target,
    rel,
    onClick: report,
    onAuxclick: (event: MouseEvent) => {
      if (event.button === 1) report()
    },
  }
}
