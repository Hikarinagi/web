export function useArticleOwnerActions() {
  const router = useRouter()
  const { confirm } = useHikariConfirm()

  function edit(id: number, status?: string) {
    const to = `/articles/${id}/edit`
    if (status && status !== 'PUBLISHED') {
      void router.push(to)
      return
    }
    confirm({
      title: translate('article.ownerEdit.title'),
      description: translate('article.ownerEdit.description'),
      confirmText: translate('article.ownerEdit.confirm'),
      cancelText: translate('common.cancel'),
      onConfirm: () => router.push(to),
    })
  }

  return { edit }
}
