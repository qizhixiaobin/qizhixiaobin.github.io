import { createRouter, createWebHashHistory } from 'vue-router'
import ChristmasTreePage from '../views/ChristmasTreePage.vue'
import ChristmasTreeMakerPage from '../views/ChristmasTreeMakerPage.vue'
import JapaneseStudyPage from '../views/JapaneseStudyPage.vue'
import KoreanStudyPage from '../views/KoreanStudyPage.vue'
import ToolFeaturePage from '../views/ToolFeaturePage.vue'

const router = createRouter({
  // GitHub Pages serves static files and does not rewrite deep URLs to index.html.
  // Hash history keeps nested tool routes refreshable without a 404 fallback page.
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/diy/bead-pattern', name: 'bead-pattern', component: ToolFeaturePage },
    { path: '/diy/christmas-tree', name: 'christmas-tree', component: ChristmasTreePage },
    { path: '/diy/christmas-tree-maker', name: 'christmas-tree-maker', component: ChristmasTreeMakerPage },
    { path: '/diy/japanese-study', name: 'japanese-study', component: JapaneseStudyPage },
    { path: '/diy/korean-study', name: 'korean-study', component: KoreanStudyPage },
  ],
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition ?? { top: 0 }
  },
})

export default router
