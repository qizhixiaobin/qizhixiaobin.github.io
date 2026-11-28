<script setup lang="ts">

import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'



type Photo = {

  id: number

  name: string

  dataUrl: string

}




const route = useRoute()
const pageElement = ref<HTMLElement | null>(null)

const treeFrame = ref<HTMLIFrameElement | null>(null)

const fileInput = ref<HTMLInputElement | null>(null)

const photos = ref<Photo[]>([])
const photoLayouts = ref<Record<string, { angle: number; height: number; scale?: number }>>({})

const isImporting = ref(false)

const isExporting = ref(false)

const isFullscreen = ref(false)

const statusMessage = ref('把照片挂上树，再拖动照片调整挂点。')
const toastMessage = ref('')

const christmasParams = new URLSearchParams()
for (const key of ['family', 'from', 'to', 'name'] as const) {
  const value = route.query[key]
  if (typeof value === 'string') christmasParams.set(key, value)
}
const christmasQuery = christmasParams.toString()
const treeUrl = `${import.meta.env.BASE_URL}christmas-tree.html${christmasQuery ? `?${christmasQuery}` : ''}`

let nextPhotoId = 0
let toastTimer = 0
let frameDocument: Document | null = null
let tapCount = 0
let lastTapAt = 0
let pointerStart: { x: number; y: number; at: number } | null = null
let pullStartY: number | null = null
let pullTriggered = false



function syncPhotos() {

  treeFrame.value?.contentWindow?.postMessage(

    { type: 'christmas-photos', photos: photos.value.map((photo) => photo.dataUrl) },

    window.location.origin,

  )

}



function showToast(message: string, duration = 1800) {
  toastMessage.value = message
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toastMessage.value = ''
  }, duration)
}

function handleFramePointerDown(event: PointerEvent) {
  pointerStart = { x: event.clientX, y: event.clientY, at: Date.now() }
}

function handleFramePointerUp(event: PointerEvent) {
  if (!isFullscreen.value || !pointerStart) {
    pointerStart = null
    return
  }
  const start = pointerStart
  pointerStart = null
  if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 14 || Date.now() - start.at > 450) return

  const now = Date.now()
  tapCount = now - lastTapAt <= 1100 ? tapCount + 1 : 1
  lastTapAt = now
  if (tapCount >= 3) {
    tapCount = 0
    showToast('已连续点击三次，正在退出全屏')
    if (document.fullscreenElement) void document.exitFullscreen()
  }
}

function handleFrameTouchStart(event: TouchEvent) {
  if (isFullscreen.value || event.touches.length !== 1) return
  const touch = event.touches.item(0)
  if (!touch) return
  pullStartY = touch.clientY <= 56 ? touch.clientY : null
  pullTriggered = false
}

function handleFrameTouchMove(event: TouchEvent) {
  if (pullStartY === null || pullTriggered || event.touches.length !== 1) return
  const touch = event.touches.item(0)
  if (!touch) return
  if (touch.clientY - pullStartY > 110) {
    pullTriggered = true
    showToast('正在刷新页面…', 1000)
    window.setTimeout(() => window.location.reload(), 180)
  }
}

function handleFrameTouchEnd() {
  pullStartY = null
  pullTriggered = false
}

function bindFrameGestures() {
  const doc = treeFrame.value?.contentDocument
  if (!doc || frameDocument === doc) return
  unbindFrameGestures()
  frameDocument = doc
  frameDocument.addEventListener('pointerdown', handleFramePointerDown, true)
  frameDocument.addEventListener('pointerup', handleFramePointerUp, true)
  frameDocument.addEventListener('touchstart', handleFrameTouchStart, { passive: true, capture: true })
  frameDocument.addEventListener('touchmove', handleFrameTouchMove, { passive: true, capture: true })
  frameDocument.addEventListener('touchend', handleFrameTouchEnd, true)
  frameDocument.addEventListener('touchcancel', handleFrameTouchEnd, true)
}

function unbindFrameGestures() {
  if (!frameDocument) return
  frameDocument.removeEventListener('pointerdown', handleFramePointerDown, true)
  frameDocument.removeEventListener('pointerup', handleFramePointerUp, true)
  frameDocument.removeEventListener('touchstart', handleFrameTouchStart, true)
  frameDocument.removeEventListener('touchmove', handleFrameTouchMove, true)
  frameDocument.removeEventListener('touchend', handleFrameTouchEnd, true)
  frameDocument.removeEventListener('touchcancel', handleFrameTouchEnd, true)
  frameDocument = null
}

function handleFrameLoad() {
  syncPhotos()
  updateFullscreenState()
  bindFrameGestures()
}



function handleFrameMessage(event: MessageEvent) {

  if (event.source !== treeFrame.value?.contentWindow || event.origin !== window.location.origin) return

  if (event.data?.type === 'christmas-files-drop' && Array.isArray(event.data.files)) {

    void addFiles(event.data.files as File[])

    return

  }

  if (event.data?.type === 'christmas-photo-layout' && Array.isArray(event.data.layouts)) {
    for (const item of event.data.layouts) {
      const photo = photos.value[item.index]
      if (photo && Number.isFinite(item.angle) && Number.isFinite(item.height)) photoLayouts.value[photo.dataUrl] = { angle: item.angle, height: item.height, scale: Number.isFinite(item.scale) ? item.scale : 1 }
    }
    return
  }

  if (event.data?.type !== 'christmas-photo-remove' || !Number.isInteger(event.data.index)) return



  const index = event.data.index as number

  if (index < 0 || index >= photos.value.length) return

  photos.value.splice(index, 1)

  syncPhotos()

  statusMessage.value = `已移除照片，树上还有 ${photos.value.length} 张。`

}



function compressImage(file: File) {

  return new Promise<string>((resolve, reject) => {

    const reader = new FileReader()

    reader.onerror = () => reject(new Error(`${file.name}: 读取文件失败`))

    reader.onload = () => {

      if (typeof reader.result !== 'string') {

        reject(new Error(`${file.name}: 无法读取图片内容`))

        return

      }



      const image = new Image()

      image.onerror = () => reject(new Error(`${file.name}: 图片无法解码`))

      image.onload = () => {

        try {

          const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight))

          const canvas = document.createElement('canvas')

          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))

          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))

          const context = canvas.getContext('2d')

          if (!context) {

            reject(new Error(`${file.name}: 无法处理图片`))

            return

          }



          context.fillStyle = '#07100d'

          context.fillRect(0, 0, canvas.width, canvas.height)

          context.drawImage(image, 0, 0, canvas.width, canvas.height)

          let quality = 0.84

          let dataUrl = canvas.toDataURL('image/jpeg', quality)

          for (let attempt = 0; dataUrl.length > 720 * 1024 && attempt < 4; attempt += 1) {

            quality -= 0.13

            dataUrl = canvas.toDataURL('image/jpeg', quality)

          }

          resolve(dataUrl)

        } catch {

          reject(new Error(`${file.name}: 图片格式不受支持`))

        }

      }

      image.src = reader.result

    }

    reader.readAsDataURL(file)

  })

}



async function addFiles(fileList: FileList | File[]) {

  const files = Array.from(fileList)

  if (!files.length) return

  isImporting.value = true

  let added = 0

  const errors: string[] = []



  try {

    for (const file of files) {

      if (!(file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(file.name))) {

        errors.push(`${file.name}: 不是图片`)

        continue

      }

      if (file.size > 20 * 1024 * 1024) {

        errors.push(`${file.name}: 图片超过 20 MB`)

        continue

      }



      try {

        photos.value.push({

          id: nextPhotoId++,

          name: file.name,

          dataUrl: await compressImage(file),

        })

        added += 1

      } catch (error) {

        errors.push(error instanceof Error ? error.message : `${file.name}: 处理失败`)

      }

    }



    syncPhotos()

    statusMessage.value = errors.length

      ? `${added ? `已挂上 ${added} 张。` : ''}${errors.slice(0, 2).join('；')}${errors.length > 2 ? `；另有 ${errors.length - 2} 项未完成` : ''}`

      : `已挂上 ${added} 张照片；拖动可调整挂点，点击可查看大图。`

  } finally {

    isImporting.value = false

  }

}



function openPicker() {

  fileInput.value?.click()

}



function handleFileChange(event: Event) {

  const input = event.target as HTMLInputElement

  if (input.files) void addFiles(input.files)

  input.value = ''

}



function clearPhotos() {

  photos.value = []

  syncPhotos()

  statusMessage.value = '照片已清空，可以重新挂上新的回忆。'

}



function updateFullscreenState() {

  const wasFullscreen = isFullscreen.value
  isFullscreen.value = document.fullscreenElement === treeFrame.value
  if (wasFullscreen !== isFullscreen.value) showToast(isFullscreen.value ? '已进入全屏，连续点击三次可退出' : '已退出全屏')

  treeFrame.value?.contentWindow?.postMessage(

    { type: 'christmas-fullscreen', active: isFullscreen.value },

    window.location.origin,

  )

}



async function toggleFullscreen() {

  const frame = treeFrame.value

  if (!frame) return



  try {

    if (document.fullscreenElement === frame) {

      await document.exitFullscreen()

    } else {

      await frame.requestFullscreen()

    }

  } catch (error) {

    statusMessage.value = error instanceof Error ? `无法切换全屏：${error.message}` : '无法切换全屏。'

  }

}



function safeJson(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

function dataUrlToBytes(dataUrl: string) {
  const comma = dataUrl.indexOf(',')
  if (comma < 0) throw new Error('图片数据格式无效。')
  const binary = window.atob(dataUrl.slice(comma + 1))
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  // 复制到明确的 ArrayBuffer，避免新版 TypeScript 将 Uint8Array<ArrayBufferLike>
  // 判定为不兼容 BlobPart（其 buffer 也可能是 SharedArrayBuffer）。
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)
  return buffer
}

function createZipBlob(files: Array<{ name: string; data: Uint8Array }>) {
  const encoder = new TextEncoder()
  const localParts: Uint8Array[] = []
  const centralParts: Uint8Array[] = []
  let localOffset = 0

  const now = new Date()
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2)
  const dosDate = ((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()

  for (const file of files) {
    const nameBytes = encoder.encode(file.name)
    const checksum = crc32(file.data)

    const localHeader = new Uint8Array(30 + nameBytes.length)
    const localView = new DataView(localHeader.buffer)
    localView.setUint32(0, 0x04034b50, true)
    localView.setUint16(4, 20, true)
    localView.setUint16(6, 0x0800, true)
    localView.setUint16(8, 0, true)
    localView.setUint16(10, dosTime, true)
    localView.setUint16(12, dosDate, true)
    localView.setUint32(14, checksum, true)
    localView.setUint32(18, file.data.length, true)
    localView.setUint32(22, file.data.length, true)
    localView.setUint16(26, nameBytes.length, true)
    localView.setUint16(28, 0, true)
    localHeader.set(nameBytes, 30)
    localParts.push(localHeader, file.data)

    const centralHeader = new Uint8Array(46 + nameBytes.length)
    const centralView = new DataView(centralHeader.buffer)
    centralView.setUint32(0, 0x02014b50, true)
    centralView.setUint16(4, 20, true)
    centralView.setUint16(6, 20, true)
    centralView.setUint16(8, 0x0800, true)
    centralView.setUint16(10, 0, true)
    centralView.setUint16(12, dosTime, true)
    centralView.setUint16(14, dosDate, true)
    centralView.setUint32(16, checksum, true)
    centralView.setUint32(20, file.data.length, true)
    centralView.setUint32(24, file.data.length, true)
    centralView.setUint16(28, nameBytes.length, true)
    centralView.setUint16(30, 0, true)
    centralView.setUint16(32, 0, true)
    centralView.setUint16(34, 0, true)
    centralView.setUint16(36, 0, true)
    centralView.setUint32(38, 0, true)
    centralView.setUint32(42, localOffset, true)
    centralHeader.set(nameBytes, 46)
    centralParts.push(centralHeader)

    localOffset += localHeader.length + file.data.length
  }

  const centralSize = centralParts.reduce((total, part) => total + part.length, 0)
  const end = new Uint8Array(22)
  const endView = new DataView(end.buffer)
  endView.setUint32(0, 0x06054b50, true)
  endView.setUint16(4, 0, true)
  endView.setUint16(6, 0, true)
  endView.setUint16(8, files.length, true)
  endView.setUint16(10, files.length, true)
  endView.setUint32(12, centralSize, true)
  endView.setUint32(16, localOffset, true)
  endView.setUint16(20, 0, true)

  const blobParts = [...localParts, ...centralParts, end].map(toArrayBuffer)
  return new Blob(blobParts, { type: 'application/zip' })
}

async function exportPage() {
  isExporting.value = true
  try {
    const response = await fetch(treeUrl)
    if (!response.ok) throw new Error(`读取圣诞树页面失败（${response.status}）`)
    const originalHtml = await response.text()
    const bridgeTag = '<script id="christmas-photo-bridge">'
    if (!originalHtml.includes(bridgeTag)) throw new Error('圣诞树照片接口不存在，无法打包。')

    const packagedFiles: Array<{ name: string; data: Uint8Array }> = []
    const photoDataUrls = photos.value.map((photo) => photo.dataUrl)
    const layoutsByPath = Object.fromEntries(photos.value.map((photo) => [photo.dataUrl, photoLayouts.value[photo.dataUrl]]).filter((entry) => entry[1]))
    const exportParams = Object.fromEntries(['family', 'from', 'to', 'name'].flatMap((key) => christmasParams.has(key) ? [[key, christmasParams.get(key)]] : []))
    const bootstrap = `<script>window.__CHRISTMAS_PHOTOS__=${safeJson(photoDataUrls)};window.__CHRISTMAS_LAYOUTS__=${safeJson(layoutsByPath)};window.__CHRISTMAS_PARAMS__=${safeJson(exportParams)};window.__CHRISTMAS_PACKAGED__=true;document.body.classList.add('packaged');<\/script>\n`
    const html = originalHtml.replace(bridgeTag, `${bootstrap}${bridgeTag}`)
    packagedFiles.push({ name: 'index.html', data: new TextEncoder().encode(html) })

    photos.value.forEach((photo, index) => {
      const photoPath = `assets/photos/photo-${String(index + 1).padStart(2, '0')}.jpg`

      packagedFiles.push({
        name: photoPath,
        data: dataUrlToBytes(photo.dataUrl),
      })
    })

    const zip = createZipBlob(packagedFiles)
    const url = URL.createObjectURL(zip)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'merry-christmas.zip'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 30000)

    statusMessage.value = photos.value.length
      ? `网页和 ${photos.value.length} 张照片已打包为 ZIP。`
      : '网页已打包为 ZIP（当前没有照片）。'
  } catch (error) {
    statusMessage.value = error instanceof Error ? `打包失败：${error.message}` : '打包失败，请稍后重试。'
  } finally {
    isExporting.value = false
  }
}

onMounted(() => {

  window.addEventListener('message', handleFrameMessage)

  document.addEventListener('fullscreenchange', updateFullscreenState)

})



onBeforeUnmount(() => {
  window.removeEventListener('message', handleFrameMessage)
  document.removeEventListener('fullscreenchange', updateFullscreenState)
  unbindFrameGestures()
  window.clearTimeout(toastTimer)
  if (document.fullscreenElement) void document.exitFullscreen()
})

</script>



<template>

  <main ref="pageElement" class="christmas-page">

    <iframe ref="treeFrame" class="tree-frame" :src="treeUrl" title="圣诞树展示" @load="handleFrameLoad"></iframe>



    <input ref="fileInput" class="file-input" type="file" accept="image/*" multiple @change="handleFileChange" />



    <nav class="tree-tools" aria-label="圣诞树照片工具">

      <button type="button" :disabled="isImporting" @click="openPicker">

        {{ isImporting ? '正在处理…' : `＋ 挂照片 · ${photos.length}` }}

      </button>

      <button class="fullscreen-button" type="button" @click="toggleFullscreen">

        {{ isFullscreen ? '退出全屏' : '全屏' }}

      </button>

      <button type="button" :disabled="photos.length === 0" @click="clearPhotos">清空</button>

      <button class="export-button" type="button" :disabled="isExporting" @click="exportPage">

        {{ isExporting ? '正在打包…' : '打包网页' }}

      </button>

    </nav>



    <p class="tree-status" role="status" aria-live="polite">{{ statusMessage }}</p>
    <div v-if="toastMessage" class="tree-toast" role="status" aria-live="assertive">{{ toastMessage }}</div>

  </main>

</template>



<style scoped>
.christmas-page {

  position: fixed;

  z-index: 20;

  inset: 0;

  width: 100vw;

  height: 100vh;

  height: 100dvh;

  max-width: none;

  min-height: 0;

  margin: 0;

  padding: 0;

  overflow: hidden;

  background: #07100d;

}



.christmas-page:fullscreen {

  width: 100vw;

  height: 100vh;

  height: 100dvh;

}



.christmas-page:fullscreen .tree-tools,
.christmas-page:fullscreen .tree-status,
.christmas-page:has(.tree-frame:fullscreen) .tree-tools,
.christmas-page:has(.tree-frame:fullscreen) .tree-status {

  display: none;

}



.tree-frame {

  position: absolute;

  inset: 0;

  width: 100%;

  height: 100%;

  border: 0;

  background: #07100d;

}



.file-input {

  display: none;

}



.tree-tools {

  position: absolute;

  z-index: 4;

  right: max(16px, env(safe-area-inset-right));

  bottom: max(20px, env(safe-area-inset-bottom));

  display: flex;

  flex-wrap: wrap;

  justify-content: flex-end;

  gap: 7px;

  max-width: min(560px, 74vw);

}



.tree-tools button {

  min-height: 36px;

  padding: 0 13px;

  border: 1px solid rgba(241, 231, 208, 0.32);

  border-radius: 999px;

  background: rgba(7, 16, 13, 0.82);

  color: #f1e7d0;

  font: 11px "PingFang SC", "Microsoft YaHei", sans-serif;

  cursor: pointer;

  backdrop-filter: blur(8px);

}



.tree-tools button:hover:not(:disabled),

.tree-tools button:focus-visible {

  border-color: #d9b871;

  outline: none;

}



.tree-tools button:disabled {

  cursor: not-allowed;

  opacity: 0.45;

}



.tree-tools .export-button {

  border-color: rgba(217, 184, 113, 0.75);

  background: rgba(217, 184, 113, 0.93);

  color: #07100d;

}



.tree-status {

  position: absolute;

  z-index: 4;

  bottom: max(30px, env(safe-area-inset-bottom));

  left: max(18px, env(safe-area-inset-left));

  max-width: min(42vw, 540px);

  margin: 0;

  color: rgba(223, 226, 211, 0.7);

  font: 11px/1.5 "PingFang SC", "Microsoft YaHei", sans-serif;

  pointer-events: none;

  text-shadow: 0 1px 5px #07100d;

}



.tree-toast {
  position: absolute;
  z-index: 8;
  top: max(24px, env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  max-width: calc(100vw - 40px);
  padding: 10px 16px;
  border: 1px solid rgba(241, 231, 208, 0.24);
  border-radius: 999px;
  background: rgba(7, 16, 13, 0.88);
  color: #f1e7d0;
  font: 12px/1.4 "PingFang SC", "Microsoft YaHei", sans-serif;
  text-align: center;
  pointer-events: none;
  backdrop-filter: blur(10px);
}

@media (max-width: 700px) {

  .tree-tools {

    right: max(12px, env(safe-area-inset-right));

    bottom: max(12px, env(safe-area-inset-bottom));

    left: max(12px, env(safe-area-inset-left));

    max-width: none;

    gap: 6px;

  }



  .tree-tools button {

    min-height: 34px;

    padding: 0 10px;

    font-size: 10px;

  }



  .tree-status {

    right: max(18px, env(safe-area-inset-right));

    bottom: calc(max(12px, env(safe-area-inset-bottom)) + 48px);

    left: max(18px, env(safe-area-inset-left));

    max-width: none;

    text-align: center;

    font-size: 10px;

  }

}



@media (max-width: 480px) {

  .tree-tools {

    display: grid;

    grid-template-columns: repeat(3, minmax(0, 1fr));

  }



  .tree-tools button {

    width: 100%;

    min-height: 38px;

    padding: 0 6px;

    font-size: 10px;

  }



  .tree-tools button:first-child {

    grid-column: 1 / -1;

  }



  .tree-status {

    bottom: calc(max(12px, env(safe-area-inset-bottom)) + 92px);

  }

}



@media (max-height: 500px) and (orientation: landscape) {

  .tree-tools {

    top: max(10px, env(safe-area-inset-top));

    right: max(10px, env(safe-area-inset-right));

    bottom: auto;

    left: auto;

    max-width: 70vw;

  }



  .tree-status {

    display: none;

  }

}
</style>
