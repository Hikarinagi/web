<script setup lang="ts">
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@hina-ui/vue'

  defineOptions({ name: 'DownloadBandTable' })

  defineProps<{ novelBand: number; mangaBand: number }>()

  const { t } = useLocaleText()
</script>

<template>
  <Table variant="secondary" :hover="false">
    <TableHeader>
      <TableRow>
        <TableHead>{{ t('common.kind.lightNovel') }}</TableHead>
        <TableHead>{{ t('common.kind.manga') }}</TableHead>
        <TableHead align="end">{{ t('download.band.total') }}</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow v-for="band in 3" :key="band">
        <TableCell>
          {{
            t('download.band.volumes', { from: (band - 1) * novelBand + 1, to: band * novelBand })
          }}
        </TableCell>
        <TableCell>
          {{
            t('download.band.chapters', { from: (band - 1) * mangaBand + 1, to: band * mangaBand })
          }}
        </TableCell>
        <TableCell align="end">{{
          t('common.cardCount', { count: (band * (band + 1)) / 2 })
        }}</TableCell>
      </TableRow>
    </TableBody>
  </Table>
</template>
