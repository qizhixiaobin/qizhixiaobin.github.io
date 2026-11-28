<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const treeUrl = computed(() => {
  const params = new URLSearchParams()
  for (const key of ['family', 'from', 'to', 'name'] as const) {
    const value = route.query[key]
    if (typeof value === 'string') params.set(key, value)
  }
  const query = params.toString()
  return `${import.meta.env.BASE_URL}merry-christmas/index.html${query ? `?${query}` : ''}`
})
</script>

<template>
  <div class="packed-tree-page">
    <iframe :src="treeUrl" title="圣诞树祝福页面" allow="fullscreen; autoplay" allowfullscreen />
  </div>
</template>

<style scoped>
.packed-tree-page { position: fixed; inset: 0; z-index: 1000; width: 100vw; height: 100vh; height: 100dvh; max-width: none; min-height: 0; margin: 0; padding: 0; overflow: hidden; background: #07100d; }
.packed-tree-page iframe { display: block; width: 100%; height: 100%; min-width: 100%; min-height: 100%; border: 0; }
</style>
