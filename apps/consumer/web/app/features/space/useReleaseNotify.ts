import { toast } from '@hina-ui/vue'
import type { ApiData } from '@hikarinagi/api-contract/v3'

export type ReleaseNotifySetting = ApiData<'/api/v3/user/me/following/notification', 'get'>

export function useReleaseNotify(initial: ReleaseNotifySetting) {
  const setting = ref({ ...initial })
  const saving = ref(false)

  async function save(patch: Partial<ReleaseNotifySetting>) {
    if (saving.value) return
    const before = setting.value
    setting.value = { ...before, ...patch }
    saving.value = true
    try {
      setting.value = await hikariRequest('/api/v3/user/me/following/notification', {
        method: 'PATCH',
        body: patch,
      })
      toast.success(translate('space.setting.releaseNotify.saved'))
    } catch {
      setting.value = before
    } finally {
      saving.value = false
    }
  }

  return { setting, saving, save }
}
