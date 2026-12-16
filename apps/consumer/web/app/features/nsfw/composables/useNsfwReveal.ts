import { emitMascotEvent } from '~/features/mascot/bus'

export function useNsfwReveal() {
  const revealed = useState<string[]>('nsfw-revealed', () => [])

  function reveal(sources: string[]) {
    revealed.value = [...new Set([...revealed.value, ...sources])]
    emitMascotEvent('nsfw:toggle', { revealed: true, count: sources.length })
  }

  function conceal(sources: string[]) {
    revealed.value = revealed.value.filter(source => !sources.includes(source))
    emitMascotEvent('nsfw:toggle', { revealed: false, count: sources.length })
  }

  return { revealed, reveal, conceal }
}
