<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import ChristmasTreePage from './views/ChristmasTreePage.vue'
import ChristmasTreeMakerPage from './views/ChristmasTreeMakerPage.vue'
import JapaneseStudyPage from './views/JapaneseStudyPage.vue'
import KoreanStudyPage from './views/KoreanStudyPage.vue'
import ToolFeaturePage from './views/ToolFeaturePage.vue'
import { profile } from './data/profile'
import QRCode from 'qrcode'

type Page = 'journey' | 'interests' | 'notes' | 'tools' | 'diy' | 'map'

const route = useRoute()
const activePage = ref<Page>(route.query.section === 'diy' ? 'diy' : 'journey')
const direction = ref<'forward' | 'back'>('forward')
const toolText = ref('')
const jsonText = ref('')
const jsonMessage = ref('')
const jsonError = ref(false)
const qrValue = ref('')
const qrCanvas = ref<HTMLCanvasElement | null>(null)
const qrErrorCorrection = ref<'L' | 'M' | 'Q' | 'H'>('M')
const qrError = ref('')
const qrReady = ref(false)
let qrGeneration = 0
const pages: Array<{ id: Page; label: string; index: string }> = [
  { id: 'journey', label: '经历', index: '01' },
  { id: 'interests', label: '兴趣', index: '02' },
  { id: 'notes', label: '笔记', index: '03' },
  { id: 'tools', label: 'DIY 工具', index: '04' },
  { id: 'diy', label: 'DIY 功能', index: '05' },
]
const activeLabel = computed(() => pages.find((page) => page.id === activePage.value)?.label)

watch([qrValue, qrErrorCorrection], async () => {
  const current = ++qrGeneration
  qrError.value = ''
  qrReady.value = false
  await nextTick()
  if (!qrValue.value.trim() || !qrCanvas.value) return
  try {
    await QRCode.toCanvas(qrCanvas.value, qrValue.value.trim(), {
      width: 240,
      margin: 2,
      errorCorrectionLevel: qrErrorCorrection.value,
      color: { dark: '#17352d', light: '#ffffff' },
    })
    if (current === qrGeneration) qrReady.value = true
  } catch (cause) {
    if (current === qrGeneration) qrError.value = cause instanceof Error ? cause.message : '生成失败，请检查输入内容。'
  }
})

watch(() => route.query.section, (section) => {
  if (section === 'diy') activePage.value = 'diy'
})

function changePage(page: Page) {
  const next = pages.findIndex((item) => item.id === page)
  const current = pages.findIndex((item) => item.id === activePage.value)
  direction.value = next > current ? 'forward' : 'back'
  activePage.value = page
}

function formatJson() {
  try {
    jsonText.value = JSON.stringify(JSON.parse(jsonText.value), null, 2)
    jsonMessage.value = '格式正确，已完成整理。'
    jsonError.value = false
  } catch {
    jsonMessage.value = '格式有误，请检查 JSON 内容。'
    jsonError.value = true
  }
}

function downloadQrPng() {
  if (!qrCanvas.value || !qrReady.value) return
  const link = document.createElement('a')
  link.download = 'url-qrcode.png'
  link.href = qrCanvas.value.toDataURL('image/png')
  link.click()
}

async function copyQrValue() {
  if (!qrValue.value.trim()) return
  try { await navigator.clipboard.writeText(qrValue.value.trim()) } catch { /* 剪贴板需要安全来源支持。 */ }
}
</script>

<template>
  <ToolFeaturePage v-if="route.name === 'bead-pattern'" />
  <ChristmasTreePage v-else-if="route.name === 'christmas-tree'" />
  <ChristmasTreeMakerPage v-else-if="route.name === 'christmas-tree-maker'" />
  <JapaneseStudyPage v-else-if="route.name === 'japanese-study'" />
  <KoreanStudyPage v-else-if="route.name === 'korean-study'" />
  <div v-else class="app-shell">
    <header class="site-header">
      <div class="profile-hero" :style="profile.coverImage ? { backgroundImage: `url(${profile.coverImage})` } : undefined">
        <span v-if="!profile.coverImage" class="cover-orb orb-blue" aria-hidden="true"></span>
        <span v-if="!profile.coverImage" class="cover-orb orb-pink" aria-hidden="true"></span>
        <div class="hero-shade" aria-hidden="true"></div>
        <div class="profile-details">
          <div class="name-line"><h1>{{ profile.name }}</h1><span class="verified" aria-label="个人认证">✦</span></div>
          <p class="profile-bio">{{ profile.bio }}</p>
          <div class="profile-meta"><span>{{ profile.location }}</span></div>
          <div class="profile-actions">
            <a :href="profile.githubUrl" target="_blank" rel="noreferrer">GitHub <span>↗</span></a>
            <a :href="`mailto:${profile.email}`">写封邮件 <span>↗</span></a>
          </div>
        </div>
        <a class="avatar" :class="{ 'has-image': profile.avatarImage }" :style="profile.avatarImage ? { backgroundImage: `url(${profile.avatarImage})` } : undefined" href="#" aria-label="返回经历首页" @click.prevent="changePage('journey')"><span v-if="!profile.avatarImage">你</span></a>
      </div>
      <nav class="profile-nav" aria-label="主导航">
        <button
          v-for="page in pages"
          :key="page.id"
          :class="{ active: activePage === page.id }"
          :aria-current="activePage === page.id ? 'page' : undefined"
          @click="changePage(page.id)"
        >
          <small>{{ page.index }}</small>{{ page.label }}
        </button>
      </nav>
    </header>

    <main>
      <p class="section-mark">{{ pages.find((page) => page.id === activePage)?.index }} / {{ activeLabel?.toUpperCase() }}</p>
      <Transition :name="direction === 'forward' ? 'slide-forward' : 'slide-back'" mode="out-in">
        <section :key="activePage" class="page-content">
          <template v-if="activePage === 'journey'">
            <div class="hero-copy">
              <p class="eyebrow">PERSONAL JOURNEY · 2026</p>
              <h1>把走过的路，<br />种成一座<em>花园。</em></h1>
              <p class="lead">这里收集我正在成为的模样，也为每一段值得回望的时光留下坐标。</p>
            </div>
            <div class="timeline" aria-label="人生经历时间轴">
              <article><span>2016</span><div><p>第一次写下代码</p><h2>好奇心，开始有了方向</h2></div></article>
              <article class="featured"><span>2020</span><div><p>大学 · 计算机科学</p><h2>把喜欢的事，变成可以创造的事</h2><b>正在阅读</b></div></article>
              <article><span>2024</span><div><p>工作与持续学习</p><h2>在真实的问题里继续生长</h2></div></article>
            </div>
          </template>

          <template v-else-if="activePage === 'interests'">
            <div class="hero-copy compact"><p class="eyebrow">THINGS I KEEP RETURNING TO</p><h1>让日子有光的，<br />是那些小小的<em>热爱。</em></h1></div>
            <div class="card-grid">
              <article v-for="item in [['跑步','用双脚重新认识城市','每周 3 次'], ['阅读','在别人的故事里旅行','今年 12 本'], ['摄影','记录光落下来的瞬间','持续练习中']]" :key="item[0]" class="soft-card">
                <i>✦</i><p>{{ item[2] }}</p><h2>{{ item[0] }}</h2><span>{{ item[1] }}</span>
              </article>
            </div>
          </template>

          <template v-else-if="activePage === 'notes'">
            <div class="hero-copy compact"><p class="eyebrow">NOTES FROM THE GARDEN</p><h1>一些思考，<br />一些还在发芽的<em>问题。</em></h1></div>
            <div class="note-list">
              <article v-for="note in [['设计不是装饰，是选择','产品 / 05 MIN'], ['如何与长期目标和平相处','生活 / 03 MIN'], ['写给开始学习前端的自己','学习 / 08 MIN']]" :key="note[0]"><span>{{ note[1] }}</span><h2>{{ note[0] }}</h2><b>↗</b></article>
            </div>
          </template>

          <template v-else-if="activePage === 'tools'">
            <div class="hero-copy compact"><p class="eyebrow">SMALL TOOLS, MADE FOR EVERYDAY</p><h1>把灵感变成<br />顺手好用的<em>小工具。</em></h1></div>
            <div class="tools-grid">
              <article class="tool-card">
                <p class="tool-label">01 · TEXT</p>
                <h2>文字计数</h2>
                <p class="tool-description">快速统计字数、字符和行数。</p>
                <textarea v-model="toolText" aria-label="输入要统计的文字" placeholder="在这里输入或粘贴文字……"></textarea>
                <div class="text-metrics"><span><strong>{{ toolText.length }}</strong> 字符</span><span><strong>{{ toolText.trim() ? toolText.trim().split(/\\s+/).length : 0 }}</strong> 词</span><span><strong>{{ toolText ? toolText.split('\\n').length : 0 }}</strong> 行</span></div>
                <button class="tool-button secondary" @click="toolText = ''">清空文字</button>
              </article>
              <article class="tool-card">
                <p class="tool-label">02 · JSON</p>
                <h2>JSON 格式化</h2>
                <p class="tool-description">整理缩进并检查 JSON 格式是否正确。</p>
                <textarea v-model="jsonText" aria-label="输入 JSON 文本" placeholder='例如：{"name":"Forest Bloom"}'></textarea>
                <p v-if="jsonMessage" class="json-message" :class="{ error: jsonError }" role="status">{{ jsonMessage }}</p>
                <div class="tool-actions"><button class="tool-button" @click="formatJson">格式化</button><button class="tool-button secondary" @click="jsonText = ''; jsonMessage = ''; jsonError = false">清空</button></div>
              </article>
              <article class="qr-tool-card">
                <div class="qr-tool-main"><div class="qr-tool-heading"><p class="eyebrow">03 · QR CODE</p><h2>网址转二维码</h2><p>在浏览器本地生成，网址不会上传。</p></div>
                  <label class="qr-label" for="qr-url">网址或文字</label><textarea id="qr-url" v-model="qrValue" placeholder="https://example.com" rows="3" maxlength="2500"></textarea>
                  <div class="qr-options"><label>容错<select v-model="qrErrorCorrection"><option value="L">低</option><option value="M">中</option><option value="Q">较高</option><option value="H">高</option></select></label></div>
                  <div class="qr-actions"><button type="button" class="qr-primary" :disabled="!qrReady" @click="downloadQrPng">下载 PNG</button><button type="button" :disabled="!qrValue.trim()" @click="copyQrValue">复制内容</button><button type="button" @click="qrValue = ''">清空</button></div><p v-if="qrError" class="qr-error" role="alert">{{ qrError }}</p>
                </div><div class="qr-preview" aria-live="polite"><canvas ref="qrCanvas" :class="{ empty: !qrValue.trim() }" aria-label="生成的二维码预览"></canvas><p>{{ qrValue.trim() ? (qrReady ? '扫码预览' : '正在生成…') : '输入内容后自动生成' }}</p></div>
              </article>
            </div>
          </template>

          <template v-else-if="activePage === 'diy'">
            <div class="hero-copy compact"><p class="eyebrow">CREATIVE TOOLS</p><h1>给想法一个<br />可以动手的<em>入口。</em></h1><p class="lead">这里收集更完整的创作工具，打开后将在独立页面中使用。</p></div>
            <div class="diy-grid">
              <RouterLink class="diy-card" to="/diy/bead-pattern">
                <span class="diy-card-index">01 / IMAGE</span>
                <span class="diy-card-icon" aria-hidden="true">▦</span>
                <h2>图片转拼豆图</h2>
                <p>把喜欢的图片转成拼豆创作参考图。</p>
                <span class="diy-card-link">打开功能 <b>↗</b></span>
              </RouterLink>
              <RouterLink class="diy-card" to="/diy/japanese-study">
                <span class="diy-card-index">02 / LANGUAGE</span>
                <span class="diy-card-icon" aria-hidden="true">あ</span>
                <h2>日语词汇与语法</h2>
                <p>按汉字、假名或中文意思查词，浏览词汇与语法并记录学习状态。</p>
                <span class="diy-card-link">开始学习 <b>↗</b></span>
              </RouterLink>
              <RouterLink class="diy-card" to="/diy/korean-study">
                <span class="diy-card-index">03 / LANGUAGE</span>
                <span class="diy-card-icon" aria-hidden="true">한</span>
                <h2>韩语入门</h2>
                <p>从韩文字母、发音到基础词汇，浏览学习并记录掌握进度。</p>
                <span class="diy-card-link">开始学习 <b>↗</b></span>
              </RouterLink>
              <RouterLink class="diy-card" to="/diy/christmas-tree-maker">
                <span class="diy-card-index">04 / SEASONAL</span>
                <span class="diy-card-icon" aria-hidden="true">🎄</span>
                <h2>圣诞树制作器</h2>
                <p>挂上照片、调整装饰，并制作一份可以分享的圣诞祝福。</p>
                <span class="diy-card-link">打开制作器 <b>↗</b></span>
              </RouterLink>
            </div>
          </template>

          <template v-else>
            <div class="hero-copy compact"><p class="eyebrow">PLACES, STORIES, WISHES</p><h1>把去过和想去的地方，<br />标成自己的<em>坐标。</em></h1></div>
            <div class="map-panel"><span class="pin pin-one">长春</span><span class="pin pin-two">上海</span><span class="pin pin-three">京都</span><div class="map-caption"><p>03 places collected</p><h2>脚步会记得，<em>心也会。</em></h2></div></div>
          </template>
        </section>
      </Transition>
    </main>

    <footer>
      <a class="mail" href="mailto:{{ profile.email}}">{{ profile.email}}</a>
      <p class="copyright">© 2026 BLOOM</p>
    </footer>
  </div>
</template>

<style scoped>
.app-shell { min-height: 100vh; overflow: hidden; position: relative; }
.site-header, main, footer { width: min(1160px, calc(100% - 48px)); margin: auto; position: relative; }
.site-header { width: 100%; overflow: hidden; border-bottom: 1px solid rgba(32,51,43,.16); background: #f8f5ef; }
.profile-hero { min-height: clamp(360px, 32vw, 440px); padding: 44px 5vw; position: relative; display: flex; justify-content: flex-end; align-items: center; gap: clamp(28px, 4vw, 64px); overflow: hidden; background-color: #6a90a6; background-image: linear-gradient(108deg, #6a90a6 0%, #88a7b5 42%, #f2b6b6 100%); background-position: center 42%; background-repeat: no-repeat; background-size: cover; }.hero-shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(15,27,35,.22) 0%, rgba(15,27,35,.03) 42%, rgba(15,27,35,.62) 100%); }.cover-orb { position: absolute; border-radius: 50%; filter: blur(2px); }.orb-blue { width: 300px; height: 300px; top: -100px; left: 16%; background: rgba(42,78,96,.38); }.orb-pink { width: 400px; height: 400px; right: 7%; top: -200px; border: 1px solid rgba(255,255,255,.34); background: rgba(255,222,214,.24); }
.profile-details { z-index: 1; width: min(520px, 54vw); margin-right: 0; color: white; text-align: right; }.profile-kicker, .handle { margin: 0; color: rgba(255,255,255,.72); font: 11px 'DM Mono', monospace; letter-spacing: .08em; }.name-line { display: flex; gap: 9px; align-items: center; justify-content: flex-end; margin-top: 0; }.name-line h1 { margin: 0; color: white; font: 600 clamp(32px, 3vw, 44px) 'Noto Serif SC', serif; text-shadow: 0 3px 18px rgba(0,0,0,.2); }.verified { width: 21px; height: 21px; display: grid; place-items: center; color: #fff; border-radius: 50%; background: #6a90a6; box-shadow: 0 2px 10px rgba(0,0,0,.24); font-size: 11px; }.profile-bio { margin: 15px 0 0 auto; max-width: 490px; color: rgba(255,255,255,.95); line-height: 1.75; font-size: 14px; }.profile-meta { display: flex; justify-content: flex-end; align-items: center; gap: 9px; margin-top: 13px; color: rgba(255,255,255,.78); font-size: 12px; }.profile-stats { display: flex; justify-content: flex-end; gap: 0; margin-top: 24px; }.profile-stats div { min-width: 92px; padding: 0 13px; border-left: 1px solid rgba(255,255,255,.3); }.profile-stats div:first-child { border-left: 0; }.profile-stats strong, .profile-stats span { display: block; }.profile-stats strong { font: 500 21px 'DM Mono', monospace; }.profile-stats span { margin-top: 4px; color: rgba(255,255,255,.7); font-size: 11px; }.profile-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }.profile-actions a { padding: 8px 12px; border: 1px solid rgba(255,255,255,.6); border-radius: 999px; color: white; font-size: 12px; transition: background .18s ease, color .18s ease; }.profile-actions a:hover { background: white; color: #263b47; }.profile-actions span { margin-left: 5px; }.avatar { position: relative; z-index: 1; flex: 0 0 clamp(118px, 10vw, 150px); width: clamp(118px, 10vw, 150px); aspect-ratio: 1; display: grid; place-items: center; border: 5px solid rgba(255,255,255,.94); border-radius: 50%; background: radial-gradient(circle at 33% 30%, #f4d7cb 0 8%, transparent 8.5%), linear-gradient(140deg, #2e4b5d, #6a90a6 50%, #f2b6b6); color: white; box-shadow: 0 10px 28px rgba(0,0,0,.3); font: 600 42px 'Noto Serif SC', serif; }.avatar.has-image { background-position: center; background-repeat: no-repeat; background-size: cover; }
.profile-nav { min-height: 65px; padding: 0 5vw; display: flex; align-items: center; gap: 5px; border-top: 1px solid var(--line); background: #fffaf8; } .profile-nav button { border: 0; background: transparent; color: #627078; padding: 10px 15px; border-radius: 999px; } .profile-nav button:hover, .profile-nav button.active { background: #6a90a6; color: white; } .profile-nav small { margin-right: 6px; opacity: .7; font: 10px 'DM Mono', monospace; }
h1 em, h2 em { font-family: 'Noto Serif SC', serif; font-style: normal; color: var(--moss); }
main { min-height: 650px; padding: 50px 0 72px; }.section-mark, .eyebrow, .copyright { color: #77877c; font: 11px 'DM Mono', monospace; letter-spacing: .09em; }.section-mark { margin: 0 0 42px; }
.page-content { min-height: 500px; }.hero-copy { max-width: 675px; }.hero-copy.compact { max-width: 800px; }.eyebrow { margin: 0 0 18px; }.hero-copy h1 { margin: 0; font: 600 clamp(42px, 6vw, 75px)/1.18 'Noto Serif SC', serif; letter-spacing: -.05em; }.lead { max-width: 425px; margin: 28px 0 0; color: #58675e; line-height: 1.9; font-size: 16px; }
.timeline { border-top: 1px solid var(--line); margin-top: 70px; display: grid; grid-template-columns: repeat(3, 1fr); }.timeline article { min-height: 230px; padding: 22px 26px 25px 0; border-right: 1px solid var(--line); }.timeline article + article { padding-left: 26px; }.timeline article:last-child { border-right: 0; }.timeline span, .note-list span, .soft-card p { color: var(--moss); font: 11px 'DM Mono', monospace; }.timeline p { margin: 30px 0 10px; color: #728077; font-size: 13px; }.timeline h2, .soft-card h2 { font: 600 23px/1.4 'Noto Serif SC', serif; margin: 0; }.featured { background: var(--mist); margin-top: -15px; border-radius: 20px; padding-top: 37px !important; }.featured b { display: inline-block; margin-top: 23px; background: var(--petal); padding: 5px 9px; border-radius: 20px; font: 10px 'DM Mono', monospace; }
.card-grid { margin-top: 55px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }.soft-card { min-height: 230px; padding: 28px; border-radius: 20px; background: var(--mist); transition: transform .18s ease; }.soft-card:hover { transform: translateY(-4px); }.soft-card i { color: var(--petal); font-style: normal; }.soft-card p { margin: 35px 0 7px; }.soft-card span { display: block; color: #6a786f; margin-top: 12px; }
.note-list { margin-top: 50px; border-top: 1px solid var(--line); }.note-list article { display: grid; grid-template-columns: 180px 1fr auto; align-items: center; min-height: 105px; border-bottom: 1px solid var(--line); }.note-list h2 { margin: 0; font: 600 24px 'Noto Serif SC', serif; }.note-list b { font-size: 23px; color: var(--moss); }
.map-panel { height: 350px; margin-top: 47px; border-radius: 24px; position: relative; overflow: hidden; background: linear-gradient(125deg, #dce5d3 0%, #c5d5bc 40%, #e4d9ad 100%); }.map-panel::before, .map-panel::after { content: ''; position: absolute; inset: 15% 8%; border: 2px solid rgba(79,114,93,.18); border-radius: 45% 55% 43% 57%; transform: rotate(-12deg); }.map-panel::after { inset: 32% 22%; transform: rotate(25deg); }.pin { position: absolute; z-index: 1; padding: 8px 12px; border-radius: 999px; background: var(--ink); color: white; font-size: 13px; box-shadow: 0 8px 16px rgba(32,51,43,.16); }.pin-one { left: 22%; top: 31%; }.pin-two { left: 51%; top: 55%; }.pin-three { right: 20%; top: 22%; }.map-caption { position: absolute; z-index: 2; left: 28px; bottom: 24px; }.map-caption p { font: 11px 'DM Mono', monospace; }.map-caption h2 { margin: 7px 0 0; font: 600 25px 'Noto Serif SC', serif; }
.tools-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; margin-top: 52px; }.tool-card { padding: 28px; border: 1px solid var(--line); border-radius: 20px; background: #fffdfb; }.tool-card-link { display: block; color: inherit; text-decoration: none; }.tool-card-link .tool-button { display: inline-block; text-decoration: none; }.tool-label { margin: 0; color: var(--moss); font: 11px 'DM Mono', monospace; letter-spacing: .08em; }.tool-card h2 { margin: 14px 0 0; font: 600 25px 'Noto Serif SC', serif; }.tool-description { margin: 8px 0 18px; color: #6a786f; font-size: 13px; }.tool-card textarea { display: block; width: 100%; min-height: 150px; resize: vertical; padding: 14px; border: 1px solid var(--line); border-radius: 12px; outline: none; background: var(--paper); color: var(--ink); font: 13px/1.7 'DM Mono', monospace; }.tool-card textarea:focus { border-color: var(--moss); box-shadow: 0 0 0 3px rgba(106,144,166,.12); }.text-metrics { display: flex; gap: 20px; padding: 15px 0; color: #6a786f; font-size: 12px; }.text-metrics strong { color: var(--ink); font: 600 17px 'DM Mono', monospace; }.tool-button { padding: 9px 15px; border: 1px solid var(--moss); border-radius: 999px; background: var(--moss); color: white; font-size: 12px; }.tool-button.secondary { background: transparent; color: var(--moss); }.tool-actions { display: flex; gap: 9px; margin-top: 15px; }.json-message { min-height: 18px; margin: 10px 0 0; color: var(--moss); font-size: 12px; }.json-message.error { color: #b65e5e; }
.qr-tool-card { display: grid; grid-column: 1 / -1; grid-template-columns: minmax(0, 1fr) 230px; gap: 22px; align-items: center; padding: 28px; border: 1px solid var(--line); border-radius: 20px; background: #fffdfb; color: var(--ink); }.qr-tool-heading .eyebrow { margin: 0; color: #87998d; font: 11px monospace; letter-spacing: .1em; }.qr-tool-heading h2 { margin: 12px 0 6px; font: 600 24px 'Noto Serif SC', serif; }.qr-tool-heading > p:last-child { margin: 0 0 18px; color: #6a786f; font-size: 13px; }.qr-label { display: block; margin-bottom: 7px; font-size: 12px; font-weight: 600; }.qr-tool-main textarea { display: block; width: 100%; min-height: 80px; resize: vertical; padding: 12px; border: 1px solid #dfe3da; border-radius: 11px; background: #fff; color: var(--ink); font: 13px/1.6 sans-serif; }.qr-options { display: flex; gap: 12px; margin-top: 12px; }.qr-options label { display: grid; gap: 6px; flex: 1; color: #6d7d73; font-size: 12px; }.qr-options select { height: 36px; padding: 0 9px; border: 1px solid #dfe3da; border-radius: 9px; background: #fff; color: var(--ink); }.qr-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }.qr-actions button { min-height: 36px; padding: 0 13px; border: 1px solid #dce2d9; border-radius: 999px; background: #fff; color: #52675c; cursor: pointer; font-size: 12px; }.qr-actions .qr-primary { border-color: var(--moss); background: var(--moss); color: #fff; }.qr-actions button:disabled { opacity: .45; cursor: not-allowed; }.qr-error { color: #a64242; font-size: 12px; }.qr-preview { min-height: 220px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 16px; border-radius: 14px; background: #f7f6f1; }.qr-preview canvas { width: min(100%, 190px); height: auto; image-rendering: pixelated; }.qr-preview canvas.empty { visibility: hidden; }.qr-preview p { margin: 0; color: #78857d; font-size: 11px; text-align: center; }
.diy-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; margin-top: 52px; }.diy-card { min-height: 260px; padding: 26px; position: relative; display: flex; flex-direction: column; align-items: flex-start; border: 1px solid var(--line); border-radius: 20px; background: linear-gradient(145deg, #fffdfb, var(--mist)); transition: transform .2s ease, box-shadow .2s ease; }.diy-card:hover { transform: translateY(-4px); box-shadow: 0 14px 30px rgba(38,59,71,.1); }.diy-card-index { color: var(--moss); font: 11px 'DM Mono', monospace; letter-spacing: .08em; }.diy-card-icon { width: 56px; height: 56px; margin-top: 28px; display: grid; place-items: center; border-radius: 16px; background: var(--petal); color: var(--ink); font-size: 30px; }.diy-card h2 { margin: 18px 0 0; font: 600 23px 'Noto Serif SC', serif; }.diy-card p { margin: 8px 0 20px; color: #6a786f; font-size: 13px; }.diy-card-link { margin-top: auto; color: var(--moss); font-size: 12px; }.diy-card-link b { margin-left: 6px; }
footer { width: 100%; margin: 0; padding: 28px max(24px, calc((100% - 1160px) / 2)); display: flex; justify-content: space-between; align-items: center; gap: 20px; border: 0; border-top: 3px solid var(--petal); border-radius: 0; background: var(--ink); } .mail { color: white; font: 15px 'DM Mono', monospace; border-bottom: 1px solid var(--leaf); padding-bottom: 6px; }.mail span { margin-left: 8px; color: var(--petal); }.copyright { margin: 0; color: rgba(255,255,255,.58); }
.slide-forward-enter-active, .slide-forward-leave-active, .slide-back-enter-active, .slide-back-leave-active { transition: all .42s cubic-bezier(.22, .61, .36, 1); }.slide-forward-enter-from, .slide-back-leave-to { opacity: 0; transform: translateX(52px); }.slide-forward-leave-to, .slide-back-enter-from { opacity: 0; transform: translateX(-52px); }
@media (max-width: 760px) { main { width: min(100% - 28px, 1160px); }.profile-hero { min-height: 415px; padding: 34px 22px 27px; align-items: flex-end; gap: 0; }.hero-shade { background: linear-gradient(180deg, rgba(15,27,35,.14), rgba(15,27,35,.72)); }.profile-details { width: 100%; margin-right: 0; padding-top: 112px; }.name-line h1 { font-size: 31px; }.profile-bio { font-size: 13px; }.profile-stats div { min-width: 0; flex: 1; padding: 0 8px; }.profile-actions { margin-top: 18px; }.avatar { position: absolute; right: 22px; bottom: auto; top: 27px; width: 94px; flex-basis: 94px; font-size: 29px; }.profile-nav { padding: 0 10px; overflow-x: auto; }.profile-nav button { white-space: nowrap; padding: 10px 11px; }.timeline, .card-grid, .tools-grid, .diy-grid { grid-template-columns: 1fr; }.timeline article { min-height: 155px; border-right: 0; border-bottom: 1px solid var(--line); padding: 22px 0 !important; }.featured { margin: 0 -14px; padding: 26px 14px !important; }.note-list article { grid-template-columns: 1fr auto; gap: 10px; padding: 22px 0; }.note-list span { grid-column: 1 / -1; }.note-list h2 { font-size: 20px; } footer { padding: 24px 22px; align-items: flex-start; flex-direction: column; gap: 14px; }.hero-copy h1 { font-size: clamp(38px, 11vw, 58px); }.qr-tool-card { grid-template-columns: 1fr; padding: 20px; }.qr-preview { order: -1; min-height: 200px; }.qr-preview canvas { width: min(100%, 170px); } }
@media (max-width: 520px) {
  .site-header { overflow: visible; }
  .profile-hero { min-height: 390px; padding: 30px 18px 22px; }
  .profile-details { padding-top: 108px; text-align: left; }
  .name-line { justify-content: flex-start; }
  .name-line h1 { font-size: clamp(27px, 8vw, 32px); }
  .profile-bio { margin-right: 0; font-size: 12px; }
  .profile-meta,.profile-stats,.profile-actions { justify-content: flex-start; }
  .profile-stats { margin-top: 18px; }
  .profile-stats div { padding: 0 9px; }
  .profile-stats div:first-child { padding-left: 0; }
  .profile-stats strong { font-size: 18px; }
  .profile-actions { flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .profile-actions a { min-height: 40px; display: inline-flex; align-items: center; padding: 8px 11px; }
  .avatar { top: 20px; right: 18px; width: 82px; flex-basis: 82px; border-width: 4px; }
  .profile-nav { min-height: 58px; gap: 2px; padding: 0 8px; scrollbar-width: thin; scroll-snap-type: x proximity; }
  .profile-nav button { min-height: 44px; flex: 0 0 auto; padding: 10px 10px; scroll-snap-align: start; font-size: 12px; }
  .profile-nav small { margin-right: 4px; font-size: 9px; }
  main { width: calc(100% - 32px); min-height: 0; padding: 32px 0 48px; }
  .section-mark { margin-bottom: 28px; font-size: 10px; }
  .page-content { min-height: 0; }
  .hero-copy h1 { font-size: clamp(34px, 10vw, 48px); line-height: 1.24; }
  .hero-copy .eyebrow { font-size: 9px; letter-spacing: .07em; }
  .lead { margin-top: 18px; font-size: 14px; }
  .timeline,.card-grid,.tools-grid,.diy-grid,.note-list { margin-top: 32px; }
  .timeline article { min-height: 0; padding: 18px 0 !important; }
  .timeline p { margin: 15px 0 7px; }
  .timeline h2,.soft-card h2 { font-size: 20px; }
  .featured { margin: 0 -8px; padding: 20px 12px !important; }
  .soft-card,.tool-card,.diy-card { padding: 20px; border-radius: 16px; }
  .soft-card { min-height: 190px; }
  .soft-card p { margin-top: 22px; }
  .note-list article { min-height: 88px; grid-template-columns: minmax(0,1fr) auto; }
  .note-list h2 { font-size: 18px; line-height: 1.45; }
  .map-panel { height: min(62vh, 330px); min-height: 250px; margin-top: 30px; border-radius: 18px; }
  .map-caption { left: 16px; bottom: 16px; }
  .map-caption h2 { font-size: 20px; }
  .pin { padding: 7px 10px; font-size: 11px; }
  .tool-card h2 { font-size: 22px; }
  .tool-card textarea { min-height: 130px; font-size: 15px; }
  .text-metrics { justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .diy-card { min-height: 230px; }
  footer { padding: 20px 16px; }
  .mail { max-width: 100%; overflow-wrap: anywhere; font-size: 13px; }
}
@media (max-width: 360px) {
  .profile-hero { min-height: 405px; padding-right: 14px; padding-left: 14px; }
  .profile-details { padding-top: 100px; }
  .profile-actions a { font-size: 11px; }
  .avatar { right: 14px; width: 74px; flex-basis: 74px; }
  .profile-nav { padding-right: 4px; padding-left: 4px; }
  .profile-nav button { padding-right: 8px; padding-left: 8px; font-size: 11px; }
  main { width: calc(100% - 24px); }
  .hero-copy h1 { font-size: 32px; }
  .tool-card,.diy-card { padding: 16px; }
  .map-caption h2 { font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; animation-duration: .01ms !important; } }
</style>
