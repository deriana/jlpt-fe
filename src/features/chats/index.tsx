import { useEffect, useRef, useState } from 'react'
import {
  Bot,
  Send,
  Volume2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Trash2,
  Sparkles,
  Smile,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { VoicevoxToolbar } from '@/components/voicevox-toolbar'
import {
  api,
  type ChatMessage,
  getSelectedVoiceId,
  speakJapaneseWithVoicevox,
  useAppLanguage,
} from '@/lib/jlpt-api'

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    PIXI?: any
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Live2DCubismCore?: any
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Live2D?: any
  }
}

interface Live2DModelOption {
  id: 'mao_pro' | 'shiroko' | 'shizuku'
  name: string
  path: string
  scale: number
  yOffset: number
}

const LIVE2D_MODELS: Live2DModelOption[] = [
  {
    id: 'mao_pro',
    name: 'Mao Pro (JLPT Sensei)',
    path: '/live2d-models/mao_pro/runtime/mao_pro.model3.json',
    scale: 0.12,
    yOffset: 0.55,
  },
  {
    id: 'shiroko',
    name: 'Sunaookami Shiroko',
    path: '/live2d-models/shiroko/shiroko.model3.json',
    scale: 0.16,
    yOffset: 0.55,
  },
  {
    id: 'shizuku',
    name: 'Shizuku (Classic Tutor)',
    path: '/live2d-models/shizuku/runtime/shizuku.model3.json',
    scale: 0.34,
    yOffset: 0.55,
  },
]

const EMOTION_MAP: Record<string, { label: string; emoji: string; expIdx: number }> = {
  joy: { label: 'Ceria / Joy', emoji: '✨', expIdx: 1 },
  blush: { label: 'Tersipu / Blush', emoji: '😳', expIdx: 5 },
  surprise: { label: 'Kaget / Surprise', emoji: '😲', expIdx: 3 },
  sadness: { label: 'Sedih / Sadness', emoji: '🥺', expIdx: 4 },
  anger: { label: 'Tsundere / Pout', emoji: '💢', expIdx: 7 },
  neutral: { label: 'Tenang / Neutral', emoji: '🙂', expIdx: 0 },
}

// Dynamically ensures Live2D & Pixi scripts are loaded in order even if index.html was cached
let scriptsPromise: Promise<boolean> | null = null
function loadScriptTag(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`)
    if (existing) {
      resolve()
      return
    }
    const s = document.createElement('script')
    s.src = src
    s.async = false
    s.onload = () => resolve()
    s.onerror = () => reject(new Error(`Failed to load ${src}`))
    document.head.appendChild(s)
  })
}

async function ensureLive2DScriptsLoaded(): Promise<boolean> {
  if (window.PIXI && window.PIXI.live2d) return true
  if (scriptsPromise) return scriptsPromise

  scriptsPromise = (async () => {
    try {
      if (!window.Live2DCubismCore) {
        await loadScriptTag('/libs/live2dcubismcore.min.js')
      }
      if (!window.Live2D) {
        await loadScriptTag('/libs/live2d.min.js')
      }
      if (!window.PIXI) {
        await loadScriptTag('/libs/pixi.min.js')
      }
      if (!window.PIXI?.live2d) {
        await loadScriptTag('/libs/cubism4.min.js')
      }
      return Boolean(window.PIXI && window.PIXI.live2d)
    } catch (err) {
      console.warn('Live2D runtime load warning:', err)
      return false
    }
  })()

  return scriptsPromise
}

export function Chats() {
  const { lang, isIndo } = useAppLanguage()
  const stageBoxRef = useRef<HTMLDivElement | null>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pixiAppRef = useRef<any>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const modelRef = useRef<any>(null)

  const [selectedModel, setSelectedModel] = useState<Live2DModelOption>(LIVE2D_MODELS[0])
  const [modelScale, setModelScale] = useState<number>(LIVE2D_MODELS[0].scale)
  const [currentEmotion, setCurrentEmotion] = useState<string>('joy')
  const [mouthLevel, setMouthLevel] = useState<number>(0)
  const [live2dStatus, setLive2dStatus] = useState<'loading' | 'ready' | 'fallback'>('loading')
  const [llmProviderLabel, setLlmProviderLabel] = useState<string>(
    'Local AI (Ollama / Offline OpenJLPT Sensei)'
  )

  const [mode, setMode] = useState<'sensei' | 'roleplay' | 'grammar' | 'quiz'>('sensei')
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      user_id: 1,
      role: 'assistant',
      content:
        '[joy] おかえりなさい！ (Okaerinasai!) Selamat datang kembali di JLPTMaster! Aku Ryza-sensei, tutor bahasa Jepang Live2D kamu. Tanyakan pola grammar atau kosakata JLPT N4/N3 apa saja, atau klik tombol VOICEVOX untuk latihan mendengar!',
      clean_text:
        'おかえりなさい！ (Okaerinasai!) Selamat datang kembali di JLPTMaster! Aku Ryza-sensei, tutor bahasa Jepang Live2D kamu. Tanyakan pola grammar atau kosakata JLPT N4/N3 apa saja, atau klik tombol VOICEVOX untuk latihan mendengar!',
      reading: 'おかえりなさい！今日も一緒に日本語を勉強しましょう！',
      emotion: 'joy',
      mode: 'sensei',
      created_at: '2026-11-23',
    },
  ])
  const [inputText, setInputText] = useState('')
  const [sending, setSending] = useState(false)
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  // Crash-Proof Combined Pixi.js + Live2D Loader (StrictMode safe)
  useEffect(() => {
    let cancelled = false
    let localCanvas: HTMLCanvasElement | null = null
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let localApp: any = null
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let localModel: any = null

    const initStageAndModel = async () => {
      setLive2dStatus('loading')
      try {
        const ok = await ensureLive2DScriptsLoaded()
        if (cancelled) return
        const PIXI = window.PIXI
        const container = stageBoxRef.current
        if (!ok || !PIXI || !PIXI.live2d || !container) {
          setLive2dStatus('fallback')
          return
        }

        // Create a dedicated fresh canvas per effect run so React 19 StrictMode never collides WebGL contexts
        localCanvas = document.createElement('canvas')
        localCanvas.style.width = '100%'
        localCanvas.style.height = '100%'
        localCanvas.style.display = 'block'

        // Clear any leftover canvas inside container
        const oldCanvases = container.querySelectorAll('canvas')
        oldCanvases.forEach((c) => c.remove())
        container.insertBefore(localCanvas, container.firstChild)

        const width = container.clientWidth || 420
        const height = container.clientHeight || 470

        localApp = new PIXI.Application({
          view: localCanvas,
          backgroundAlpha: 0,
          width,
          height,
          antialias: true,
          autoDensity: true,
        })
        pixiAppRef.current = localApp

        localModel = await PIXI.live2d.Live2DModel.from(selectedModel.path, {
          autoInteract: false,
        })

        if (cancelled || !localApp || !localApp.stage) {
          try {
            localModel?.destroy()
          } catch {
            // ignore
          }
          return
        }

        modelRef.current = localModel
        localApp.stage.addChild(localModel)

        localModel.anchor.set(0.5, 0.5)
        localModel.scale.set(selectedModel.scale)
        localModel.x = width / 2
        localModel.y = height * selectedModel.yOffset
        setModelScale(selectedModel.scale)

        // Safe pointer drag panning on the container DOM node
        let dragging = false
        let startX = 0
        let startY = 0
        const onDown = (e: PointerEvent) => {
          if (!modelRef.current) return
          dragging = true
          startX = e.clientX - modelRef.current.x
          startY = e.clientY - modelRef.current.y
        }
        const onMove = (e: PointerEvent) => {
          if (!dragging || !modelRef.current) return
          modelRef.current.x = e.clientX - startX
          modelRef.current.y = e.clientY - startY
        }
        const onUp = () => {
          dragging = false
        }
        localCanvas.addEventListener('pointerdown', onDown)
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)

        setLive2dStatus('ready')
      } catch (err) {
        console.warn('Live2D stage fallback activated:', err)
        if (!cancelled) {
          setLive2dStatus('fallback')
        }
      }
    }

    initStageAndModel()

    return () => {
      cancelled = true
      modelRef.current = null
      pixiAppRef.current = null
      try {
        if (localModel && localApp?.stage) {
          localApp.stage.removeChild(localModel)
          localModel.destroy()
        }
      } catch {
        // ignore cleanup error
      }
      try {
        if (localApp) {
          localApp.destroy(true)
        }
      } catch {
        // ignore cleanup error
      }
      try {
        localCanvas?.remove()
      } catch {
        // ignore
      }
    }
  }, [selectedModel])

  // Drive Live2D Mouth Parameter for VOICEVOX Lip-Sync
  const setLive2DMouthOpen = (value: number) => {
    setMouthLevel(value)
    const model = modelRef.current
    if (!model || !model.internalModel || !model.internalModel.coreModel) return
    const core = model.internalModel.coreModel
    try {
      if (typeof core.setParameterValueById === 'function') {
        core.setParameterValueById('ParamMouthOpenY', value)
      } else if (typeof core.setParamFloat === 'function') {
        core.setParamFloat('PARAM_MOUTH_OPEN_Y', value)
      }
    } catch {
      // ignore parameter difference
    }
  }

  // Trigger Live2D Expression by Emotion Name
  const triggerLive2DEmotion = (emotion: string) => {
    setCurrentEmotion(emotion)
    const model = modelRef.current
    if (!model) return
    const expInfo = EMOTION_MAP[emotion] || EMOTION_MAP.joy
    try {
      if (typeof model.expression === 'function') {
        model.expression(expInfo.expIdx)
      }
    } catch {
      // ignore
    }
  }

  const handleZoom = (factor: number) => {
    const model = modelRef.current
    const nextScale = Math.max(0.05, Math.min(1.2, modelScale * factor))
    setModelScale(nextScale)
    if (!model) return
    try {
      model.scale.set(nextScale)
    } catch {
      // ignore
    }
  }

  const handleResetTransform = () => {
    const model = modelRef.current
    const app = pixiAppRef.current
    setModelScale(selectedModel.scale)
    if (!model || !app || !app.renderer) return
    try {
      model.scale.set(selectedModel.scale)
      model.x = app.renderer.width / 2
      model.y = app.renderer.height * selectedModel.yOffset
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    api
      .get<ChatMessage[]>('/tutor/history')
      .then((res) => {
        if (res.data?.length) setMessages(res.data)
      })
      .catch(() => {
        // Offline default history active
      })
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSendMessage = async (overrideText?: string, overrideMode?: string) => {
    const text = (overrideText ?? inputText).trim()
    if (!text || sending) return

    const activeMode = (overrideMode || mode) as 'sensei' | 'roleplay' | 'grammar' | 'quiz'
    if (overrideMode) setMode(activeMode)
    if (!overrideText) setInputText('')

    const optimisticUser: ChatMessage = {
      id: Date.now(),
      user_id: 1,
      role: 'user',
      content: text,
      clean_text: text,
      emotion: 'neutral',
      mode: activeMode,
      created_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, optimisticUser])
    setSending(true)

    try {
      const res = await api.post<{
        reply: ChatMessage
        llm_provider: string
        resolved_llm_ip: string
      }>('/tutor/chat', {
        message: text,
        mode: activeMode,
        lang,
        speaker_id: getSelectedVoiceId(),
        with_tts: true,
      })

      if (res.data?.reply) {
        const reply = res.data.reply
        setMessages((prev) => [...prev, reply])
        setLlmProviderLabel(res.data.llm_provider)
        triggerLive2DEmotion(reply.emotion || 'joy')

        // Play VOICEVOX Speech & Drive Live2D Lip-Sync
        await speakJapaneseWithVoicevox(reply.reading || reply.clean_text, {
          speakerId: getSelectedVoiceId(),
          emotion: reply.emotion,
          onVolumeUpdate: (vol) => setLive2DMouthOpen(Math.min(1.0, vol * 1.35)),
          onFinish: () => setLive2DMouthOpen(0),
        })
      }
    } catch {
      toast.error(
        isIndo
          ? 'Gagal mengirim pesan ke Sensei'
          : 'Failed to send message to Sensei'
      )
    } finally {
      setSending(false)
    }
  }

  const handleClearChat = async () => {
    try {
      await api.delete('/tutor/history')
      setMessages([])
      toast.success(
        isIndo
          ? 'Riwayat percakapan Sensei dibersihkan'
          : 'Cleared Sensei conversation memory'
      )
    } catch {
      setMessages([])
    }
  }

  const emotionBadge = EMOTION_MAP[currentEmotion] || EMOTION_MAP.joy

  const quickPrompts = isIndo
    ? [
        { label: 'Jelaskan Grammar N4 〜てあげる', text: 'Jelaskan grammar 〜てあげる' },
        { label: 'Apa Arti Kata N3 諦める?', text: 'Apa arti 諦める?' },
        { label: 'Beri Aku Kuis Kosakata N3!', text: 'Beri aku kuis kosakata JLPT N3!', mode: 'quiz' },
        { label: 'Roleplay Kafe Anime Tokyo', text: 'Ayo latihan roleplay memesan di kafe anime Tokyo!', mode: 'roleplay' },
      ]
    : [
        { label: 'Explain N4 Grammar 〜てあげる', text: 'Explain grammar 〜てあげる' },
        { label: 'Explain N3 Word 諦める', text: 'What is the meaning of 諦める?' },
        { label: 'Give me an N3 Vocab Quiz!', text: 'Quiz me on a JLPT N3 vocabulary word!', mode: 'quiz' },
        { label: 'Roleplay Tokyo Anime Cafe', text: 'Let us roleplay ordering at an anime cafe in Tokyo!', mode: 'roleplay' },
      ]

  return (
    <>
      <Header>
        <div className='me-auto flex items-center gap-2'>
          <Bot className='h-5 w-5 text-violet-500' />
          <span className='font-bold'>
            Live2D AI Sensei Companion (Local AI + Windows VOICEVOX)
          </span>
        </div>
        <VoicevoxToolbar />
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>

      <Main>
        <div className='grid grid-cols-1 gap-4 lg:grid-cols-12'>
          {/* LEFT COLUMN: Interactive Live2D Canvas Stage */}
          <Card className='relative flex flex-col overflow-hidden lg:col-span-5'>
            <CardHeader className='border-b bg-muted/30 p-3'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div className='flex items-center gap-2'>
                  <Badge className='bg-violet-600 text-white'>
                    {live2dStatus === 'ready'
                      ? 'LIVE2D ACTIVE'
                      : live2dStatus === 'loading'
                        ? 'LOADING LIVE2D...'
                        : '2D AVATAR STAGE'}
                  </Badge>
                  <Badge variant='outline' className='gap-1 text-xs'>
                    <span>{emotionBadge.emoji}</span>
                    <span>{emotionBadge.label}</span>
                  </Badge>
                </div>

                {/* Live2D Model Switcher */}
                <select
                  aria-label='Select Live2D Avatar Model'
                  value={selectedModel.id}
                  onChange={(e) => {
                    const found = LIVE2D_MODELS.find((m) => m.id === e.target.value)
                    if (found) setSelectedModel(found)
                  }}
                  className='rounded-md border bg-background px-2 py-1 text-xs font-medium'
                >
                  {LIVE2D_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </CardHeader>

            <div
              ref={stageBoxRef}
              className='relative flex h-[470px] w-full items-center justify-center overflow-hidden bg-gradient-to-b from-violet-950/35 via-slate-900/45 to-emerald-950/35'
            >
              {/* Fallback 2D Visual Avatar if WebGL is disabled in browser */}
              {live2dStatus === 'fallback' && (
                <div className='flex flex-col items-center justify-center p-6 text-center'>
                  <div
                    className='flex h-36 w-36 items-center justify-center rounded-full border-4 border-violet-500/50 bg-violet-500/15 text-6xl shadow-xl transition-transform duration-100'
                    style={{
                      transform: `scale(${1 + mouthLevel * 0.18})`,
                    }}
                  >
                    {emotionBadge.emoji}
                  </div>
                  <h3 className='mt-3 text-lg font-bold'>{selectedModel.name}</h3>
                  <p className='text-xs text-muted-foreground'>
                    {isIndo
                      ? 'Mode Avatar Interaktif • Lip-Sync VOICEVOX Aktif'
                      : 'Interactive Sensei Avatar • VOICEVOX Lip-Sync Active'}
                  </p>
                </div>
              )}

              {/* Floating Zoom & Pan Controls */}
              <div className='absolute top-3 right-3 z-10 flex flex-col gap-1.5'>
                <Button
                  variant='secondary'
                  size='icon'
                  className='h-8 w-8 rounded-full opacity-85 hover:opacity-100'
                  title='Zoom In Avatar'
                  onClick={() => handleZoom(1.15)}
                >
                  <ZoomIn className='h-4 w-4' />
                </Button>
                <Button
                  variant='secondary'
                  size='icon'
                  className='h-8 w-8 rounded-full opacity-85 hover:opacity-100'
                  title='Zoom Out Avatar'
                  onClick={() => handleZoom(0.85)}
                >
                  <ZoomOut className='h-4 w-4' />
                </Button>
                <Button
                  variant='secondary'
                  size='icon'
                  className='h-8 w-8 rounded-full opacity-85 hover:opacity-100'
                  title='Reset Avatar Position'
                  onClick={handleResetTransform}
                >
                  <RotateCcw className='h-4 w-4' />
                </Button>
              </div>

              {/* Quick Emotion Expression Triggers + Lip-Sync Meter */}
              <div className='absolute right-3 bottom-3 left-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-background/85 p-2 backdrop-blur-md'>
                <div className='flex flex-wrap items-center gap-1'>
                  <Smile className='mr-1 h-3.5 w-3.5 text-muted-foreground' />
                  {Object.entries(EMOTION_MAP).map(([key, info]) => (
                    <Button
                      key={key}
                      variant={currentEmotion === key ? 'default' : 'ghost'}
                      size='sm'
                      className='h-6 px-2 text-xs'
                      onClick={() => triggerLive2DEmotion(key)}
                    >
                      {info.emoji} {key}
                    </Button>
                  ))}
                </div>

                <div className='flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                  <span>Lip-Sync</span>
                  <div className='h-2 w-14 overflow-hidden rounded-full bg-secondary'>
                    <div
                      className='h-full bg-violet-500 transition-all duration-75'
                      style={{ width: `${Math.min(100, mouthLevel * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* RIGHT COLUMN: Local AI Sensei Chat & Study Modes */}
          <Card className='flex flex-col lg:col-span-7'>
            <CardHeader className='border-b p-4 pb-3'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div>
                  <CardTitle className='flex items-center gap-2 text-lg'>
                    <span>Ryza-sensei — Tutor AI Bahasa Jepang</span>
                    <Badge variant='outline' className='font-mono text-[11px]'>
                      {llmProviderLabel}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    {isIndo
                      ? 'Penjelasan dalam Bahasa Indonesia + Kalimat Jepang dengan suara karakter Windows VOICEVOX'
                      : 'Connected to Local LLM (Ollama) + Offline OpenJLPT SQLite Sensei Engine'}
                  </CardDescription>
                </div>
                <Button variant='ghost' size='sm' onClick={handleClearChat}>
                  <Trash2 className='mr-1 h-3.5 w-3.5' />
                  {isIndo ? 'Hapus Chat' : 'Reset Memory'}
                </Button>
              </div>

              {/* Study Mode Selector Pills */}
              <div className='mt-2 flex flex-wrap gap-1.5'>
                {[
                  {
                    id: 'sensei',
                    label: isIndo
                      ? '🎓 Sensei Grammar & Kosakata N4/N3'
                      : '🎓 N4/N3 Grammar & Vocab Sensei',
                  },
                  {
                    id: 'roleplay',
                    label: isIndo
                      ? '☕ Roleplay Percakapan Kafe Anime'
                      : '☕ Anime Cafe Conversation Roleplay',
                  },
                  {
                    id: 'grammar',
                    label: isIndo
                      ? '🔍 Bedah Kalimat & Partikel'
                      : '🔍 Sentence Nuance Breakdown',
                  },
                  {
                    id: 'quiz',
                    label: isIndo
                      ? '⚡ Kuis Interaktif JLPT'
                      : '⚡ Interactive JLPT Quiz Partner',
                  },
                ].map((m) => (
                  <Button
                    key={m.id}
                    size='sm'
                    variant={mode === m.id ? 'default' : 'outline'}
                    className='h-7 text-xs'
                    onClick={() =>
                      setMode(m.id as 'sensei' | 'roleplay' | 'grammar' | 'quiz')
                    }
                  >
                    {m.label}
                  </Button>
                ))}
              </div>
            </CardHeader>

            <CardContent className='flex flex-1 flex-col justify-between p-4'>
              {/* Messages Scroll Area */}
              <div className='mb-3 max-h-[370px] min-h-[320px] space-y-3 overflow-y-auto pr-1'>
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm shadow-2xs ${
                        msg.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'border bg-muted/50 text-foreground'
                      }`}
                    >
                      {msg.role === 'assistant' && (
                        <div className='mb-1 flex items-center justify-between gap-3 border-b pb-1 text-xs text-muted-foreground'>
                          <span className='font-semibold text-violet-600 dark:text-violet-400'>
                            {EMOTION_MAP[msg.emotion]?.emoji || '✨'} Ryza-sensei [{msg.emotion}]
                          </span>
                          <Button
                            variant='ghost'
                            size='sm'
                            className='h-5 px-1.5 text-[11px]'
                            onClick={() => {
                              triggerLive2DEmotion(msg.emotion || 'joy')
                              speakJapaneseWithVoicevox(
                                msg.reading || msg.clean_text,
                                {
                                  emotion: msg.emotion,
                                  onVolumeUpdate: (vol) =>
                                    setLive2DMouthOpen(Math.min(1.0, vol * 1.35)),
                                  onFinish: () => setLive2DMouthOpen(0),
                                }
                              )
                            }}
                          >
                            <Volume2 className='mr-1 h-3 w-3 text-violet-500' />
                            VOICEVOX
                          </Button>
                        </div>
                      )}
                      <div className='whitespace-pre-wrap leading-relaxed'>
                        {msg.clean_text || msg.content}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              {/* Quick Study Prompts */}
              <div className='mb-3 flex flex-wrap gap-1.5'>
                {quickPrompts.map((qp) => (
                  <Button
                    key={qp.label}
                    variant='secondary'
                    size='sm'
                    className='h-7 text-xs'
                    disabled={sending}
                    onClick={() => handleSendMessage(qp.text, qp.mode)}
                  >
                    <Sparkles className='mr-1 h-3 w-3 text-violet-500' />
                    {qp.label}
                  </Button>
                ))}
              </div>

              {/* Chat Input Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleSendMessage()
                }}
                className='flex items-center gap-2'
              >
                <Input
                  placeholder={
                    isIndo
                      ? 'Tanya Ryza-sensei tentang kosakata/grammar JLPT N4/N3 (misal: 諦める, 約束, 〜てあげる)...'
                      : 'Ask Ryza-sensei any JLPT N4/N3 grammar or word (e.g. 諦める, 約束, 〜てあげる)...'
                  }
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={sending}
                />
                <Button type='submit' disabled={sending}>
                  <Send className='mr-1.5 h-4 w-4' />
                  {sending
                    ? isIndo
                      ? 'Berpikir...'
                      : 'Thinking...'
                    : isIndo
                      ? 'Kirim'
                      : 'Send'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </Main>
    </>
  )
}
