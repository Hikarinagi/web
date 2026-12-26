import { visitorId } from '~/features/recommend/session'

export default defineNuxtPlugin({
  name: 'visitor',
  setup() {
    onNuxtReady(() => {
      visitorId()
    })
  },
})
