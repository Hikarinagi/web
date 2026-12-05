import type { GuideSection } from '~/features/workbench/guide'

export function mangaGuide(): Record<'UPLOAD' | 'TRANSLATION', GuideSection[]> {
  const upload = [
    translate('workbench.manga.guide.uploadDrop'),
    translate('workbench.manga.guide.uploadMore'),
  ]
  const invite = translate('workbench.guide.invite')
  return {
    UPLOAD: [
      { title: translate('workbench.manga.upload.title'), lines: upload },
      {
        title: translate('workbench.guide.collab'),
        lines: [`${invite}${translate('workbench.manga.guide.uploadRoles')}`],
      },
      {
        title: translate('workbench.guide.submit'),
        lines: [translate('workbench.manga.guide.uploadSubmit')],
      },
    ],
    TRANSLATION: [
      { title: translate('workbench.manga.upload.title'), lines: upload },
      {
        title: translate('workbench.manga.guide.label'),
        lines: [
          translate('workbench.manga.guide.labelTools'),
          translate('workbench.manga.guide.labelAuto'),
        ],
      },
      {
        title: translate('workbench.manga.guide.translate'),
        lines: [
          translate('workbench.manga.guide.translateMode'),
          translate('workbench.manga.guide.proofreadMode'),
        ],
      },
      {
        title: translate('workbench.manga.side.mode.typeset'),
        lines: [
          translate('workbench.manga.guide.typesetMode'),
          translate('workbench.manga.guide.typesetRender'),
        ],
      },
      {
        title: translate('common.shortcuts'),
        lines: [translate('workbench.guide.macKeyNote')],
        keys: [
          { combos: [['Ctrl', 'Enter']], text: translate('workbench.manga.side.saveNext') },
          { combos: [['Alt', '↑']], text: translate('workbench.manga.guide.keyPrevious') },
          { combos: [['Alt', '↓']], text: translate('workbench.manga.guide.keyNext') },
          {
            combos: [['Ctrl', '←'], ['PageUp']],
            text: translate('common.prevPage'),
          },
          {
            combos: [['Ctrl', '→'], ['PageDown']],
            text: translate('common.nextPage'),
          },
        ],
      },
      {
        title: 'LabelPlus',
        lines: [
          translate('workbench.manga.guide.labelplusImport'),
          translate('workbench.manga.guide.labelplusExport'),
        ],
      },
      {
        title: translate('workbench.guide.collab'),
        lines: [
          `${invite}${translate('workbench.manga.guide.translationRoles')}`,
          translate('workbench.manga.guide.sourceLock'),
        ],
      },
      {
        title: translate('workbench.guide.submit'),
        lines: [translate('workbench.manga.guide.translationSubmit')],
      },
    ],
  }
}
