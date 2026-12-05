<script setup lang="ts">
  definePageMeta({
    layout: 'creator',
    title: 'common.editEntry',
    floatingToolbar: false,
    middleware: ['auth', 'wiki-editor-content-limit', 'wiki-resource-target'],
  })
</script>
