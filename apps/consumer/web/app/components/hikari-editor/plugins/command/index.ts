import {
  AtSign,
  Baseline,
  Braces,
  Heading2,
  Heading3,
  Heading4,
  Image as ImageIcon,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Smile,
  Table,
  Vote,
} from '@lucide/vue'
import { Extension, type Range } from '@tiptap/core'
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state'
import { useMediaLibrary } from '~/components/media-library/composables/useMediaLibrary'
import { pickInitialWidthPercent } from '../image/composables/useImageResize'
import { insertHorizontalRule } from '../horizontal-rule'
import { getSelectionAnchor, readLinkContext } from '../link/helpers'
import type { EditorPlugin, EditorPluginContext } from '../types'
import { ENTITY_CARD_META } from '../entity-card/labels'
import { entityCardsFull } from '../entity-card/limit'
import { ENTITY_CARD_TYPES, type EntityCardType } from '../entity-card/types'
import { openPollInsert } from '../poll'
import { insertTable } from '../table'
import { insertAfterTable } from '../table/insert'
import { useCommandMenu, type CommandMenuState } from './composables/useCommandMenu'
import type { CommandActionContext, CommandMenuItem } from './types'

const MAX_COMMAND_ITEMS = 32

const ENTITY_CARD_COMMANDS: Record<EntityCardType, string> = {
  galgame: '/galgame',
  light_novel: '/ln',
  light_novel_volume: '/lnv',
  manga: '/manga',
  person: '/person',
  producer: '/producer',
  character: '/character',
  article: '/article',
  post: '/post',
  galgame_rate: '/galgame-rate',
  light_novel_rate: '/ln-rate',
  manga_rate: '/manga-rate',
  lottery: '/lottery',
}

const ENTITY_CARD_KEYWORDS: Record<EntityCardType, readonly string[]> = {
  get galgame() {
    return ['game', 'gal', ...translate('hikariEditor.command.cardKeywords.galgame').split(',')]
  },
  get light_novel() {
    return [
      'light novel',
      'novel',
      'lnovel',
      ...translate('hikariEditor.command.cardKeywords.light_novel').split(','),
    ]
  },
  get light_novel_volume() {
    return [
      'light novel volume',
      'volume',
      'lnvolume',
      ...translate('hikariEditor.command.cardKeywords.light_novel_volume').split(','),
    ]
  },
  get manga() {
    return ['manga', 'comic', ...translate('hikariEditor.command.cardKeywords.manga').split(',')]
  },
  get person() {
    return ['people', 'staff', ...translate('hikariEditor.command.cardKeywords.person').split(',')]
  },
  get producer() {
    return [
      'company',
      'brand',
      'studio',
      ...translate('hikariEditor.command.cardKeywords.producer').split(','),
    ]
  },
  get character() {
    return ['char', 'role', ...translate('hikariEditor.command.cardKeywords.character').split(',')]
  },
  get article() {
    return ['news', ...translate('hikariEditor.command.cardKeywords.article').split(',')]
  },
  get post() {
    return [
      'community',
      'thread',
      ...translate('hikariEditor.command.cardKeywords.post').split(','),
    ]
  },
  get galgame_rate() {
    return [
      'rate',
      'score',
      ...translate('hikariEditor.command.cardKeywords.galgame_rate').split(','),
    ]
  },
  get light_novel_rate() {
    return [
      'rate',
      'score',
      ...translate('hikariEditor.command.cardKeywords.light_novel_rate').split(','),
    ]
  },
  get manga_rate() {
    return [
      'rate',
      'score',
      ...translate('hikariEditor.command.cardKeywords.manga_rate').split(','),
    ]
  },
  get lottery() {
    return ['lottery', 'giveaway', translate('lottery.name'), translate('lottery.prize.heading')]
  },
}

function normalize(value: string): string {
  return value.trim().toLowerCase()
}

function insertParagraph(ctx: CommandActionContext) {
  ctx.editor.chain().focus().deleteRange(ctx.range).setParagraph().run()
}

function setHeading(ctx: CommandActionContext, level: 2 | 3 | 4) {
  ctx.editor.chain().focus().deleteRange(ctx.range).setNode('heading', { level }).run()
}

function openOverlay(ctx: CommandActionContext, id: string, props: Record<string, unknown>) {
  ctx.editor.chain().focus().deleteRange(ctx.range).run()
  ctx.pluginContext.openOverlay(id, getSelectionAnchor(ctx.editor), props)
}

async function insertImage(ctx: CommandActionContext) {
  ctx.editor.chain().focus().deleteRange(ctx.range).run()
  const picks = await useMediaLibrary().open({ mode: 'single' })
  const media = picks[0]
  if (!media) return

  const surfaceWidth = (ctx.editor.view.dom as HTMLElement).clientWidth || 0
  const widthPercent = pickInitialWidthPercent(media.width ?? 0, surfaceWidth)
  const content = [
    {
      type: 'image_block',
      attrs: {
        media_asset_id: media.id,
        src: media.src,
        alt: null,
        caption: null,
        width: media.width ?? 0,
        height: media.height ?? 0,
        width_percent: widthPercent,
      },
    },
    { type: 'paragraph' },
  ]
  if (insertAfterTable(ctx.editor, content)) return
  ctx.editor.chain().focus().insertContent(content).run()
}

function openEntityCard(ctx: CommandActionContext, entityType: EntityCardType) {
  if (entityCardsFull(ctx.editor, ctx.pluginContext.entityCardLimit)) {
    ctx.editor.chain().focus().deleteRange(ctx.range).run()
    return
  }
  openOverlay(ctx, 'entity-card', {
    editor: ctx.editor,
    entityType,
    summariesRef: ctx.pluginContext.summariesRef,
  })
}

function createCommandItems(): CommandMenuItem[] {
  const entityItems: CommandMenuItem[] = ENTITY_CARD_TYPES.map(entityType => ({
    id: `entity-${entityType}`,
    icon: ENTITY_CARD_META[entityType].icon,
    command: ENTITY_CARD_COMMANDS[entityType],
    label: translate('hikariEditor.command.card.label', {
      label: ENTITY_CARD_META[entityType].label,
    }),
    description: translate('hikariEditor.command.card.description', {
      label: ENTITY_CARD_META[entityType].label,
    }),
    keywords: [
      'card',
      'entity',
      ...translate('hikariEditor.command.card.keywords').split(','),
      entityType.replaceAll('_', ' '),
      ENTITY_CARD_META[entityType].label,
      ...ENTITY_CARD_KEYWORDS[entityType],
    ],
    action: ctx => openEntityCard(ctx, entityType),
  }))

  return [
    {
      id: 'paragraph',
      icon: Pilcrow,
      command: '/p',
      label: translate('hikariEditor.block.paragraph'),
      description: translate('hikariEditor.command.paragraph.description'),
      keywords: [
        'p',
        'paragraph',
        ...translate('hikariEditor.command.paragraph.keywords').split(','),
      ],
      action: insertParagraph,
    },
    {
      id: 'heading-2',
      icon: Heading2,
      command: '/h2',
      label: translate('hikariEditor.block.h2'),
      description: translate('hikariEditor.command.h2.description'),
      keywords: [
        'h2',
        'heading',
        'title',
        ...translate('hikariEditor.command.h2.keywords').split(','),
      ],
      action: ctx => setHeading(ctx, 2),
    },
    {
      id: 'heading-3',
      icon: Heading3,
      command: '/h3',
      label: translate('hikariEditor.block.h3'),
      description: translate('hikariEditor.command.h3.description'),
      keywords: [
        'h3',
        'heading',
        'subtitle',
        ...translate('hikariEditor.command.h3.keywords').split(','),
      ],
      action: ctx => setHeading(ctx, 3),
    },
    {
      id: 'heading-4',
      icon: Heading4,
      command: '/h4',
      label: translate('hikariEditor.block.h4'),
      description: translate('hikariEditor.command.h4.description'),
      keywords: ['h4', 'heading', ...translate('hikariEditor.command.h4.keywords').split(',')],
      action: ctx => setHeading(ctx, 4),
    },
    {
      id: 'bullet-list',
      icon: List,
      command: '/ul',
      label: translate('hikariEditor.block.bulletList'),
      description: translate('hikariEditor.command.bulletList.description'),
      keywords: [
        'ul',
        'list',
        'bullet',
        ...translate('hikariEditor.command.bulletList.keywords').split(','),
      ],
      action: ctx => ctx.editor.chain().focus().deleteRange(ctx.range).toggleBulletList().run(),
    },
    {
      id: 'ordered-list',
      icon: ListOrdered,
      command: '/ol',
      label: translate('hikariEditor.block.orderedList'),
      description: translate('hikariEditor.command.orderedList.description'),
      keywords: [
        'ol',
        'list',
        'ordered',
        'number',
        ...translate('hikariEditor.command.orderedList.keywords').split(','),
      ],
      action: ctx => ctx.editor.chain().focus().deleteRange(ctx.range).toggleOrderedList().run(),
    },
    {
      id: 'blockquote',
      icon: Quote,
      command: '/quote',
      label: translate('hikariEditor.block.blockquote'),
      description: translate('hikariEditor.command.blockquote.description'),
      keywords: [
        'quote',
        'blockquote',
        ...translate('hikariEditor.command.blockquote.keywords').split(','),
      ],
      action: ctx => ctx.editor.chain().focus().deleteRange(ctx.range).toggleBlockquote().run(),
    },
    {
      id: 'code-block',
      icon: Braces,
      command: '/code',
      label: translate('hikariEditor.block.codeBlock'),
      description: translate('hikariEditor.command.codeBlock.description'),
      keywords: ['code', 'pre', ...translate('hikariEditor.command.codeBlock.keywords').split(',')],
      action: ctx => ctx.editor.chain().focus().deleteRange(ctx.range).toggleCodeBlock().run(),
    },
    {
      id: 'horizontal-rule',
      icon: Minus,
      command: '/hr',
      label: translate('hikariEditor.block.horizontalRule'),
      description: translate('hikariEditor.command.horizontalRule.description'),
      keywords: [
        'hr',
        'rule',
        'divider',
        ...translate('hikariEditor.command.horizontalRule.keywords').split(','),
      ],
      action: ctx => {
        ctx.editor.chain().focus().deleteRange(ctx.range).run()
        insertHorizontalRule(ctx.editor)
      },
    },
    {
      id: 'image',
      icon: ImageIcon,
      command: '/image',
      label: translate('common.image.label'),
      description: translate('hikariEditor.command.image.description'),
      keywords: [
        'image',
        'media',
        'photo',
        ...translate('hikariEditor.command.image.keywords').split(','),
      ],
      action: insertImage,
    },
    {
      id: 'link',
      icon: Link2,
      command: '/link',
      label: translate('common.link'),
      description: translate('hikariEditor.command.link.description'),
      keywords: [
        'link',
        'url',
        'href',
        ...translate('hikariEditor.command.link.keywords').split(','),
      ],
      action: ctx =>
        openOverlay(ctx, 'link', {
          editor: ctx.editor,
          ...readLinkContext(ctx.editor),
        }),
    },
    {
      id: 'emoji',
      icon: Smile,
      command: '/emoji',
      label: translate('hikariEditor.command.emoji.label'),
      description: translate('hikariEditor.command.emoji.description'),
      keywords: [
        'emoji',
        'sticker',
        ...translate('hikariEditor.command.emoji.keywords').split(','),
      ],
      action: ctx => openOverlay(ctx, 'emoji-picker', { editor: ctx.editor }),
    },
    {
      id: 'poll',
      icon: Vote,
      command: '/poll',
      label: translate('common.poll'),
      description: translate('hikariEditor.command.poll.description'),
      keywords: ['poll', 'vote', ...translate('hikariEditor.command.poll.keywords').split(',')],
      action: ctx => {
        ctx.editor.chain().focus().deleteRange(ctx.range).run()
        openPollInsert(ctx.editor)
      },
    },
    {
      id: 'table',
      icon: Table,
      command: '/table',
      label: translate('hikariEditor.command.table.label'),
      description: translate('hikariEditor.command.table.description'),
      keywords: ['table', 'grid', ...translate('hikariEditor.command.table.keywords').split(',')],
      action: ctx => {
        ctx.editor.chain().focus().deleteRange(ctx.range).run()
        insertTable(ctx.editor)
      },
    },
    {
      id: 'mention',
      icon: AtSign,
      command: '/mention',
      label: translate('common.editor.mention'),
      description: translate('hikariEditor.command.mention.description'),
      keywords: [
        'mention',
        'user',
        '@',
        ...translate('hikariEditor.command.mention.keywords').split(','),
      ],
      action: ctx => ctx.editor.chain().focus().insertContentAt(ctx.range, '@').run(),
    },
    {
      id: 'text-color',
      icon: Baseline,
      command: '/color',
      label: translate('common.textColor'),
      description: translate('hikariEditor.command.textColor.description'),
      keywords: [
        'color',
        'text',
        ...translate('hikariEditor.command.textColor.keywords').split(','),
      ],
      action: ctx => openOverlay(ctx, 'text-color', { editor: ctx.editor }),
    },
    ...entityItems,
  ]
}

function matchScore(item: CommandMenuItem, query: string): number | null {
  const q = normalize(query)
  if (!q) return 0

  const command = normalize(item.command).replace(/^\//, '')
  if (command === q) return 0
  if (command.startsWith(q)) return 1
  if (normalize(item.label).includes(q)) return 2
  if (item.keywords.map(normalize).some(keyword => keyword === q)) return 3
  if (item.keywords.map(normalize).some(keyword => keyword.includes(q))) return 4
  if (normalize(item.description).includes(q)) return 5

  return null
}

function filterItems(items: CommandMenuItem[], query: string): CommandMenuItem[] {
  return items
    .map((item, index) => ({ item, index, score: matchScore(item, query) }))
    .filter((entry): entry is { item: CommandMenuItem; index: number; score: number } => {
      return entry.score !== null
    })
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map(entry => entry.item)
    .slice(0, MAX_COMMAND_ITEMS)
}

interface CommandMatch {
  range: Range
  query: string
  text: string
}

interface CommandPluginState extends CommandMenuState {
  dismissed: { from: number; text: string } | null
}

interface CommandExtensionOptions {
  pluginContext: EditorPluginContext
  items: CommandMenuItem[]
}

interface CommandPluginMeta {
  dismiss?: boolean
}

const commandPluginKey = new PluginKey<CommandPluginState>('hikariCommand')

function inactive(dismissed: CommandPluginState['dismissed'] = null): CommandPluginState {
  return { active: false, query: '', range: null, items: [], dismissed }
}

function findCommandMatch(state: EditorState): CommandMatch | null {
  const { selection } = state
  if (!selection.empty) return null

  const $from = selection.$from
  if (!$from.parent.isTextblock) return null

  const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\n', '\n')
  const match = /(^|\s)\/([^\s/]*)$/.exec(textBefore)
  if (!match) return null

  const prefix = match[1] ?? ''
  const query = match[2] ?? ''
  const slashOffset = match.index + prefix.length
  const from = $from.start() + slashOffset

  return {
    range: { from, to: $from.pos },
    query,
    text: `/${query}`,
  }
}

function toMenuState(items: CommandMenuItem[], match: CommandMatch): CommandPluginState {
  return {
    active: true,
    query: match.query,
    range: match.range,
    items: filterItems(items, match.query),
    dismissed: null,
  }
}

const CommandExtension = Extension.create<CommandExtensionOptions>({
  name: 'hikari_command',

  addProseMirrorPlugins() {
    const editor = this.editor
    const { items, pluginContext } = this.options
    const menu = useCommandMenu()

    function sync(state: CommandPluginState) {
      if (!state.active || !state.range) {
        menu.hide(editor)
        return
      }
      menu.show({
        ownerId: pluginContext.ownerId,
        editor,
        pluginContext,
        query: state.query,
        range: state.range,
        items: state.items,
      })
    }

    return [
      new Plugin<CommandPluginState>({
        key: commandPluginKey,
        state: {
          init: () => inactive(),
          apply: (tr, value, _oldState, newState) => {
            const meta = tr.getMeta(commandPluginKey) as CommandPluginMeta | undefined
            const match = findCommandMatch(newState)

            if (meta?.dismiss) {
              return inactive(
                match ? { from: match.range.from, text: match.text } : value.dismissed,
              )
            }

            if (!match) return inactive(null)

            if (
              value.dismissed &&
              value.dismissed.from === match.range.from &&
              value.dismissed.text === match.text
            ) {
              return inactive(value.dismissed)
            }

            return toMenuState(items, match)
          },
        },
        props: {
          handleKeyDown(view, event) {
            const state = commandPluginKey.getState(view.state)
            if (!state?.active) return false

            if (event.key === 'Escape') {
              view.dispatch(view.state.tr.setMeta(commandPluginKey, { dismiss: true }))
              return true
            }
            if (event.isComposing || event.keyCode === 229) return false

            switch (event.key) {
              case 'ArrowDown':
                return menu.move(1)
              case 'ArrowUp':
                return menu.move(-1)
              case 'Enter':
              case 'Tab':
                return menu.commit()
            }

            return false
          },
        },
        view: view => {
          sync(commandPluginKey.getState(view.state) ?? inactive())

          return {
            update(nextView) {
              sync(commandPluginKey.getState(nextView.state) ?? inactive())
            },
            destroy() {
              menu.hide(editor)
            },
          }
        },
      }),
    ]
  },
})

export const command: EditorPlugin = {
  id: 'command',
  group: null,
  order: 0,
  extensions: (pluginContext: EditorPluginContext) => {
    const items = createCommandItems()
    return [
      CommandExtension.configure({
        pluginContext,
        items,
      }),
    ]
  },
}
