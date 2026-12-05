import { toast } from '@hina-ui/vue'
import { isTerminalStatus, type EpubReview } from './epub-correction'
import { toEpubReportBody, type EpubReportReason } from './epub-report'

const POLL_INTERVAL_MS = 2500

let epubLimitPromise: Promise<number | null> | null = null
function getEpubLimit(): Promise<number | null> {
  epubLimitPromise ??= hikariRequest('/api/v3/light-novel-volumes/epub/limits', {
    method: 'get',
    toast: false,
  })
    .then(r => r.max_epub_bytes)
    .catch((): number | null => {
      epubLimitPromise = null
      return null
    })
  return epubLimitPromise
}

async function validateEpub(picked: File): Promise<boolean> {
  const max = await getEpubLimit()
  if (max && picked.size > max) {
    toast.danger(
      translate('lightNovelVolume.epub.tooLarge', { size: Math.floor(max / 1024 / 1024) }),
    )
    return false
  }
  return true
}

export function useEpubFeedback(volumeId: number) {
  const file = ref<File | null>(null)

  const submitting = ref(false)
  const review = ref<EpubReview | null>(null)
  const status = computed(() => review.value?.status ?? null)
  const isTerminal = computed(() => isTerminalStatus(status.value))

  const { pause, resume } = useIntervalFn(poll, POLL_INTERVAL_MS, { immediate: false })

  async function poll() {
    const current = review.value
    if (!current) return
    try {
      const next = await hikariRequest(
        '/api/v3/light-novel-volumes/{id}/epub/corrections/{reviewId}',
        { method: 'get', path: { id: volumeId, reviewId: current.id }, toast: false },
      )
      if (review.value?.id !== current.id) return
      review.value = next
      if (isTerminalStatus(next.status)) pause()
    } catch {
      return
    }
  }

  async function upload(picked: File) {
    const body = new FormData()
    body.append('file', picked)
    review.value = await hikariRequest('/api/v3/light-novel-volumes/{id}/epub/correction', {
      method: 'post',
      path: { id: volumeId },
      body,
    })
    if (!isTerminalStatus(review.value.status)) resume()
  }

  async function submit(values: {
    reason: EpubReportReason
    description?: string
  }): Promise<'reviewing' | 'reported' | null> {
    const picked = file.value
    if (picked && !(await validateEpub(picked))) return null
    submitting.value = true
    try {
      await hikariRequest<'/api/v3/light-novel-volumes/{id}/epub/report', 'post'>(
        '/api/v3/light-novel-volumes/{id}/epub/report',
        { method: 'post', path: { id: volumeId }, body: toEpubReportBody(values) },
      )
      if (!picked) return 'reported'
      await upload(picked)
      return 'reviewing'
    } finally {
      submitting.value = false
    }
  }

  async function contribute() {
    const picked = file.value
    if (!picked || submitting.value) return
    if (!(await validateEpub(picked))) return
    submitting.value = true
    try {
      await upload(picked)
    } catch {
      return
    } finally {
      submitting.value = false
    }
  }

  function reset() {
    pause()
    file.value = null
    review.value = null
    submitting.value = false
  }

  return {
    file,
    submitting,
    review,
    status,
    isTerminal,
    submit,
    contribute,
    reset,
    pause,
  }
}
