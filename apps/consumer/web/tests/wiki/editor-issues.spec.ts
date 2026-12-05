import { describe, expect, it } from 'vitest'
import type { EditPreview } from '~/features/wiki/editor/draft'
import { evidenceErrors, issuesOf, refusalText, uncovered } from '~/features/wiki/editor/issues'
import type { Trace } from '~/features/wiki/editor/operations'

const trace: Trace[] = [
  { entry: -1, property: null, value: null, evidence: null },
  { entry: -1, property: 'NAME', value: -2, evidence: null },
  { entry: 5, property: 'ALIAS', value: 11, evidence: '11' },
  { entry: 8, property: null, value: null, evidence: 'entry-8' },
]

const preview = (violations: EditPreview['violations']) => ({
  violations,
  locked: [],
  entries: [{ entry_id: -7, ref: 'n1' }] as unknown as EditPreview['entries'],
})

describe('issuesOf', () => {
  it('puts a refusal of a written value on that value through its operation', () => {
    expect(
      issuesOf(
        preview([
          {
            reason: 'reading_pattern',
            operation: 1,
            field: 'operations.1.value.reading',
            entry_id: -7,
            property: 'NAME',
            statement_id: -3,
          },
        ]),
        trace,
      ),
    ).toEqual([
      {
        reason: 'reading_pattern',
        entry: -1,
        property: 'NAME',
        value: -2,
        field: 'value.reading',
        evidence: null,
      },
    ])
  })

  it('puts a missing category from a save that was refused on the select of that value', () => {
    const issues = issuesOf(
      preview([
        {
          reason: 'code_required',
          operation: 2,
          field: 'operations.2.value.code',
          entry_id: 5,
          property: 'EXTERNAL_LINK',
          statement_id: 11,
        },
        { reason: 'basis_required', operation: 0, entry_id: -7, field: 'basis' },
      ]),
      trace,
    )
    expect(issues.map(({ value, field }) => ({ value, field }))).toEqual([
      { value: 11, field: 'value.code' },
      { value: null, field: null },
    ])
    expect(refusalText(issues[0]!.reason)).toBe('需要选择类别')
  })

  it('puts an external number written as a whole address on the value that holds it', () => {
    expect(
      issuesOf(
        preview([
          {
            reason: 'identifier_format',
            operation: 2,
            field: 'operations.2.value.text',
            entry_id: 5,
            property: 'EXTERNAL_LINK',
            statement_id: 11,
          },
        ]),
        trace,
      ),
    ).toEqual([
      {
        reason: 'identifier_format',
        entry: 5,
        property: 'EXTERNAL_LINK',
        value: 11,
        field: 'value.text',
        evidence: null,
      },
    ])
  })

  it('finds a created entry by its ref when the refusal names no operation', () => {
    expect(
      issuesOf(preview([{ reason: 'required', entry_id: -7, property: 'NAME' }]), trace),
    ).toEqual([
      { reason: 'required', entry: -1, property: 'NAME', value: null, field: null, evidence: null },
    ])
    expect(
      issuesOf(
        preview([{ reason: 'single', entry_id: 5, property: 'TITLE', statement_id: 14 }]),
        trace,
      ),
    ).toEqual([
      { reason: 'single', entry: 5, property: 'TITLE', value: 14, field: null, evidence: null },
    ])
  })

  it('puts a refusal of a source on the url or excerpt of that withdrawal or deletion', () => {
    const issues = issuesOf(
      preview([
        { reason: 'contradicting_source_required', operation: 2, field: 'operations.2.evidence' },
        {
          reason: 'deletion_source_required',
          operation: 3,
          field: 'operations.3.evidence.0.excerpt',
        },
      ]),
      trace,
    )
    expect(issues.map(issue => issue.evidence)).toEqual(['11.url', 'entry-8.excerpt'])
    expect(evidenceErrors(issues)).toEqual({
      '11.url': '以内容有误或不属于此条目作废，需要附上与之矛盾的来源',
      'entry-8.excerpt': '删除条目需要附上来源',
    })
  })

  it('leaves conflicts to the conflict dialog and reports locked entries', () => {
    expect(
      issuesOf(
        {
          ...preview([{ reason: 'conflict', entry_id: 5, statement_id: 11 }]),
          locked: [5],
        },
        trace,
      ),
    ).toEqual([
      { reason: 'locked', entry: 5, property: null, value: null, field: null, evidence: null },
    ])
  })
})

describe('uncovered', () => {
  it('drops a refusal of a value field the editor already explains, and keeps the rest', () => {
    const issues = issuesOf(
      preview([
        { reason: 'code_required', operation: 2, field: 'operations.2.value.code' },
        { reason: 'text_required', operation: 1, field: 'operations.1.value.text' },
        { reason: 'contradicting_source_required', operation: 2, field: 'operations.2.evidence' },
      ]),
      trace,
    )
    expect(issues.filter(uncovered(new Set([11]))).map(issue => issue.reason)).toEqual([
      'text_required',
      'contradicting_source_required',
    ])
    expect(issues.filter(uncovered(new Set()))).toHaveLength(3)
  })
})

describe('refusalText', () => {
  it('shows the shared copy of a reason and never the code itself', () => {
    expect(refusalText('malformed_valid')).toBe(
      '这个值符合这一项现行的格式，无法以不是这一项的值作废',
    )
    expect(refusalText('identifier_format')).toContain('不写整条网址')
    expect(refusalText('something_new')).toBe('这一项不符合规则')
  })
})
