const PATROL_BATCH = 100

export async function patrolEdits(
  ids: readonly number[],
  send: (batch: number[]) => Promise<unknown>,
): Promise<void> {
  for (let start = 0; start < ids.length; start += PATROL_BATCH)
    await send(ids.slice(start, start + PATROL_BATCH))
}
