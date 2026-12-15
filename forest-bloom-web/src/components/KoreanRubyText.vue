<script setup lang="ts">
const props = defineProps<{ text: string; reading?: string }>()
</script>
<template><span lang="ko">{{ text }}</span></template>
