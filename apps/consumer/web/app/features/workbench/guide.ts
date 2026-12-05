export interface GuideSection {
  title: string
  lines: string[]
  keys?: { combos: string[][]; text: string }[]
}

export function novelGuide(): Record<'ENTRY' | 'TRANSLATION', GuideSection[]> {
  const preview = translate('workbench.guide.preview')
  const invite = translate('workbench.guide.invite')
  const credits = translate('workbench.guide.credits')
  return {
    ENTRY: [
      {
        title: translate('workbench.novel.importText'),
        lines: [translate('workbench.guide.novel.importTextIntro'), preview],
      },
      {
        title: translate('workbench.guide.novel.editText'),
        lines: [
          translate('workbench.guide.novel.editSelect'),
          translate('workbench.guide.novel.editChapters'),
          translate('workbench.guide.novel.editConflict'),
        ],
      },
      {
        title: translate('workbench.guide.collab'),
        lines: [`${invite}${translate('workbench.guide.novel.entryRoles')}`, credits],
      },
      {
        title: translate('workbench.guide.submit'),
        lines: [translate('workbench.guide.novel.entrySubmit')],
      },
    ],
    TRANSLATION: [
      {
        title: translate('workbench.novel.importSource'),
        lines: [
          translate('workbench.guide.novel.importSourceIntro'),
          translate('workbench.guide.novel.importEpub'),
          preview,
        ],
      },
      {
        title: translate('workbench.guide.novel.translate'),
        lines: [
          translate('workbench.guide.novel.translateSelect'),
          translate('workbench.guide.novel.translateMarks'),
          translate('workbench.guide.novel.translateReference'),
          translate('workbench.guide.novel.translateOwn'),
          translate('workbench.guide.novel.translateFilter'),
        ],
      },
      {
        title: translate('common.shortcuts'),
        lines: [translate('workbench.guide.macKeyNote')],
        keys: [
          { combos: [['Ctrl', 'Enter']], text: translate('workbench.guide.novel.keySaveNext') },
          {
            combos: [['Ctrl', 'Shift', 'Enter']],
            text: translate('workbench.guide.novel.keyNextUntranslated'),
          },
          { combos: [['Alt', '↑']], text: translate('workbench.guide.novel.keyPrevious') },
          { combos: [['Alt', '↓']], text: translate('workbench.guide.novel.keyNext') },
          { combos: [['Esc']], text: translate('workbench.guide.novel.keyLeave') },
        ],
      },
      {
        title: translate('workbench.guide.novel.glossaryAi'),
        lines: [translate('workbench.guide.novel.glossary'), translate('workbench.guide.novel.ai')],
      },
      {
        title: translate('workbench.guide.collab'),
        lines: [`${invite}${translate('workbench.guide.novel.translationRoles')}`, credits],
      },
      {
        title: translate('workbench.guide.submit'),
        lines: [translate('workbench.guide.novel.translationSubmit')],
      },
    ],
  }
}
