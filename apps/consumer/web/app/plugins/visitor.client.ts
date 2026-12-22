import { settleVisitor, visitorId } from '~/features/recommend/session'

export default defineNuxtPlugin({
  name: 'visitor',
  setup() {
    onNuxtReady(() => {
      visitorId()
    })
    useRouter().afterEach((_to, from, failure) => {
      if (from.matched.length && !failure) settleVisitor()
    })
  },
})
