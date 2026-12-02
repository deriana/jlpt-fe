import { useEffect, useRef, useState } from 'react'
import {
  ArrowsCounterClockwise,
  BookOpenText,
  ChatsCircle,
  Exam,
  GraduationCap,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  PaperPlaneTilt,
  SpeakerHigh,
  Trash,
  Waveform,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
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
  shortName: string
  name: string
  role: string
  path: string
  scale: number
  yOffset: number
}

const LIVE2D_MODELS: Live2DModelOption[] = [
  {
    id: 'mao_pro',
    shortName: 'Mao',
    name: 'Mao Pro',
    role: 'Tutor JLPT N4 & N3',
    path: '/live2d-models/mao_pro/runtime/mao_pro.model3.json',
    scale: 0.14,
    yOffset: 0.56,
  },
  {
    id: 'shiroko',
    shortName: 'Shiroko',
    name: 'Sunaookami Shiroko',
    role: 'Partner Kaiwa Harian',
    path: '/live2d-models/shiroko/shiroko.model3.json',
    scale: 0.18,
    yOffset: 0.56,
  },
  {
    id: 'shizuku',
    shortName: 'Shizuku',
    name: 'Shizuku',
    role: 'Tutor Tata Bahasa Klasik',
    path: '/live2d-models/shizuku/runtime/shizuku.model3.json',
    scale: 0.36,
    yOffset: 0.56,
  },
]

const EMOTION_MAP: Record<string, { label: string; expIdx: number }> = {
  joy: { label: 'Ceria', expIdx: 1 },
  neutral: { label: 'Tenang', expIdx: 0 },
  blush: { label: 'Tersipu', expIdx: 5 },
  surprise: { label: 'Kaget', expIdx: 3 },
  sadness: { label: 'Sedih', expIdx: 4 },
  anger: { label: 'Tegas', expIdx: 7 },
}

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

  const [selectedModel, setSelectedModel] = useState<Live2DModelOption>(
    LIVE2D_MODELS[0]
  )
  const [modelScale, setModelScale] = useState<number>(LIVE2D_MODELS[0].scale)
  const [currentEmotion, setCurrentEmotion] = useState<string>('joy')
  const [mouthLevel, setMouthLevel] = useState<number>(0)
  const [live2dStatus, setLive2dStatus] = useState<
    'loading' | 'ready' | 'fallback'
  >('loading')
  const [llmProviderLabel, setLlmProviderLabel] = useState<string>(
    'Ollama / OpenJLPT Offline'
  )

  const [mode, setMode] = useState<'sensei' | 'roleplay' | 'grammar' | 'quiz'>(
    'sensei'
  )
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      user_id: 1,
      role: 'assistant',
      content:
        '[joy] おかえりなさい！(Okaerinasai!) Selamat datang di ruang latihan JLPTMaster. Tanyakan pola tata bahasa, kosakata JLPT N4/N3, atau pilih mode percakapan untuk mulai berlatih bersama.',
      clean_text:
        'おかえりなさい！(Okaerinasai!) Selamat datang di ruang latihan JLPTMaster. Tanyakan pola tata bahasa, kosakata JLPT N4/N3, atau pilih mode percakapan untuk mulai berlatih bersama.',
      reading: 'おかえりなさい！今日も一緒に日本語を勉強しましょう！',
      emotion: 'joy',
      mode: 'sensei',
      created_at: '2026-11-23',
    },
  ])
  const [inputText, setInputText] = useState('')
  const [sending, setSending] = useState(false)
  const chatEndRef = useRef<HTMLDivElement | null>(null)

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

        localCanvas = document.createElement('canvas')
        localCanvas.style.width = '100%'
        localCanvas.style.height = '100%'
        localCanvas.style.display = 'block'

        const oldCanvases = container.querySelectorAll('canvas')
        oldCanvases.forEach((c) => c.remove())
        container.insertBefore(localCanvas, container.firstChild)

        const width = container.clientWidth || 520
        const height = container.clientHeight || 580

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
          if (!modelRef.current) return
          if (dragging) {
            modelRef.current.x = e.clientX - startX
            modelRef.current.y = e.clientY - startY
          } else if (typeof modelRef.current.focus === 'function') {
            const rect = localCanvas?.getBoundingClientRect()
            if (rect) {
              modelRef.current.focus(
                e.clientX - rect.left,
                e.clientY - rect.top
              )
            }
          }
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
        try {
          localCanvas?.remove()
        } catch {
          // ignore
        }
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

  const handleGreetVoice = async () => {
    triggerLive2DEmotion('joy')
    await speakJapaneseWithVoicevox(
      'こんにちは！今日も一緒に日本語を勉強しましょう！',
      {
        speakerId: getSelectedVoiceId(),
        emotion: 'joy',
        onVolumeUpdate: (vol) => setLive2DMouthOpen(Math.min(1.0, vol * 1.35)),
        onFinish: () => setLive2DMouthOpen(0),
      }
    )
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

  const handleSendMessage = async (
    overrideText?: string,
    overrideMode?: string
  ) => {
    const text = (overrideText ?? inputText).trim()
    if (!text || sending) return

    const activeMode = (overrideMode || mode) as
      | 'sensei'
      | 'roleplay'
      | 'grammar'
      | 'quiz'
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

        await speakJapaneseWithVoicevox(reply.reading || reply.clean_text, {
          speakerId: getSelectedVoiceId(),
          emotion: reply.emotion,
          onVolumeUpdate: (vol) =>
            setLive2DMouthOpen(Math.min(1.0, vol * 1.35)),
          onFinish: () => setLive2DMouthOpen(0),
        })
      }
    } catch {
      toast.error(
        isIndo
          ? 'Backend AI Sensei (:8090) belum aktif untuk membalas pesan.'
          : 'AI Sensei backend (:8090) is offline.'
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
          ? 'Riwayat percakapan dibersihkan'
          : 'Conversation memory cleared'
      )
    } catch {
      setMessages([])
    }
  }

  const studyModes = [
    {
      id: 'sensei',
      label: isIndo ? 'Sensei N4/N3' : 'Sensei',
      icon: GraduationCap,
    },
    {
      id: 'roleplay',
      label: isIndo ? 'Roleplay Kaiwa' : 'Roleplay',
      icon: ChatsCircle,
    },
    {
      id: 'grammar',
      label: isIndo ? 'Bedah Kalimat' : 'Grammar',
      icon: BookOpenText,
    },
    {
      id: 'quiz',
      label: isIndo ? 'Kuis Cepat' : 'Quiz',
      icon: Exam,
    },
  ] as const

  const quickPrompts = isIndo
    ? [
        {
          label: 'Jelaskan 〜てあげる',
          text: 'Jelaskan pola tata bahasa JLPT N4 〜てあげる beserta contohnya',
        },
        {
          label: 'Arti kata 諦める',
          text: 'Apa arti dan penggunaan kata 諦める di JLPT N3?',
        },
        {
          label: 'Kuis kosakata N3',
          text: 'Beri aku satu soal kuis kosakata JLPT N3',
          mode: 'quiz',
        },
        {
          label: 'Latihan pesan di kafe',
          text: 'Ayo latihan roleplay memesan minuman di kafe Tokyo',
          mode: 'roleplay',
        },
      ]
    : [
        {
          label: 'Explain 〜てあげる',
          text: 'Explain JLPT N4 grammar 〜てあげる with examples',
        },
        {
          label: 'Meaning of 諦める',
          text: 'What is the meaning and usage of 諦める?',
        },
        {
          label: 'N3 vocab quiz',
          text: 'Quiz me on a JLPT N3 vocabulary word',
          mode: 'quiz',
        },
        {
          label: 'Tokyo cafe roleplay',
          text: 'Let us practice ordering at a Tokyo cafe',
          mode: 'roleplay',
        },
      ]

  const waveBars = [0.45, 0.85, 1, 0.75, 0.5]

  return (
    <>
      <Header fixed>
        <Search placeholder='Cari kanji, kosakata, atau halaman...' />
        <div className='ms-auto flex shrink-0 items-center gap-2'>
          <div className='hidden lg:flex'>
            <VoicevoxToolbar />
          </div>
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='px-4 py-5 sm:px-6'>
        <div className='grid grid-cols-1 gap-5 md:grid-cols-12 md:items-stretch'>
          {/* LEFT: Grok-Style Interactive 3D / Live2D Companion Stage (Fuji Night Slate) */}
          <section
            aria-label='Panggung karakter Live2D interaktif'
            className='relative flex min-h-[520px] flex-col overflow-hidden rounded-3xl border border-border/75 bg-[#1B2838] text-white md:col-span-6 md:min-h-[calc(100svh-7.25rem)]'
          >
            {/* Subtle Kawaguchiko mist & warm autumn spotlight behind character */}
            <div
              aria-hidden='true'
              className='pointer-events-none absolute inset-0 bg-[radial-gradient(66%_54%_at_50%_38%,rgba(143,170,197,0.22)_0%,rgba(27,40,56,0)_72%)]'
            />

            {/* Top Floating Companion Header */}
            <div className='relative z-20 flex flex-wrap items-center justify-between gap-2.5 p-4'>
              <div className='min-w-0'>
                <div className='flex items-center gap-2'>
                  <h1 className='truncate text-base font-bold tracking-tight text-white'>
                    {selectedModel.name}
                  </h1>
                  <span className='rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold text-white/85'>
                    {live2dStatus === 'ready'
                      ? 'Live2D Aktif'
                      : live2dStatus === 'loading'
                        ? 'Memuat...'
                        : 'Mode 2D'}
                  </span>
                </div>
                <p className='text-xs text-white/65'>{selectedModel.role}</p>
              </div>

              {/* Character Pill Switcher */}
              <div
                role='group'
                aria-label='Pilih model karakter Live2D'
                className='flex items-center gap-1 rounded-full bg-white/10 p-1 backdrop-blur-md'
              >
                {LIVE2D_MODELS.map((m) => (
                  <button
                    key={m.id}
                    type='button'
                    onClick={() => setSelectedModel(m)}
                    aria-pressed={selectedModel.id === m.id}
                    className={`h-7 rounded-full px-3 text-xs font-semibold transition-colors ${
                      selectedModel.id === m.id
                        ? 'bg-white text-[#12141E]'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {m.shortName}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Live2D Canvas Container */}
            <div
              ref={stageBoxRef}
              className='relative flex flex-1 cursor-grab items-center justify-center overflow-hidden active:cursor-grabbing'
            >
              {live2dStatus === 'fallback' && (
                <div className='absolute inset-0 z-10 flex flex-col items-center justify-center px-12 text-center'>
                  <div
                    className='flex h-36 w-36 items-center justify-center rounded-full border border-white/15 bg-white/8 text-3xl font-bold tracking-tight text-white transition-transform duration-100'
                    style={{
                      transform: `scale(${1 + mouthLevel * 0.16})`,
                    }}
                  >
                    {selectedModel.shortName}
                  </div>
                  <p className='mt-4 text-sm font-semibold text-white'>
                    {selectedModel.name}
                  </p>
                  <p className='mt-1 max-w-xs text-xs text-white/65'>
                    WebGL Live2D tidak tersedia di browser ini. Audio VOICEVOX
                    dan indikator suara tetap aktif.
                  </p>
                </div>
              )}

              {/* Floating Camera Zoom / Reset Controls */}
              <div className='absolute top-2 right-4 z-20 flex flex-col gap-1.5'>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  onClick={() => handleZoom(1.15)}
                  aria-label='Perbesar karakter'
                  className='h-9 w-9 rounded-full bg-white/12 text-white hover:bg-white/22 hover:text-white'
                >
                  <MagnifyingGlassPlus
                    size={17}
                    weight='duotone'
                    aria-hidden='true'
                  />
                </Button>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  onClick={() => handleZoom(0.85)}
                  aria-label='Perkecil karakter'
                  className='h-9 w-9 rounded-full bg-white/12 text-white hover:bg-white/22 hover:text-white'
                >
                  <MagnifyingGlassMinus
                    size={17}
                    weight='duotone'
                    aria-hidden='true'
                  />
                </Button>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  onClick={handleResetTransform}
                  aria-label='Reset posisi karakter'
                  className='h-9 w-9 rounded-full bg-white/12 text-white hover:bg-white/22 hover:text-white'
                >
                  <ArrowsCounterClockwise
                    size={17}
                    weight='duotone'
                    aria-hidden='true'
                  />
                </Button>
              </div>
            </div>

            {/* Bottom Floating Expression & Voice Dock */}
            <div className='relative z-20 m-4 mt-0 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/12 bg-white/8 p-2.5 backdrop-blur-md'>
              <div
                role='group'
                aria-label='Ekspresi karakter'
                className='flex flex-wrap items-center gap-1'
              >
                {Object.entries(EMOTION_MAP).map(([key, info]) => (
                  <button
                    key={key}
                    type='button'
                    onClick={() => triggerLive2DEmotion(key)}
                    aria-pressed={currentEmotion === key}
                    className={`h-7 rounded-full px-2.5 text-xs font-semibold transition-colors ${
                      currentEmotion === key
                        ? 'bg-primary text-primary-foreground'
                        : 'text-white/75 hover:bg-white/12 hover:text-white'
                    }`}
                  >
                    {info.label}
                  </button>
                ))}
              </div>

              <div className='flex items-center gap-2.5'>
                {/* Live Audio Waveform Indicator */}
                <div
                  aria-label='Indikator lip-sync suara'
                  className='flex h-6 items-center gap-0.5 px-1'
                >
                  {waveBars.map((mult, idx) => (
                    <span
                      key={idx}
                      className='w-1 rounded-full bg-primary transition-all duration-75'
                      style={{
                        height: `${Math.max(4, Math.round((0.18 + mouthLevel * mult) * 20))}px`,
                      }}
                    />
                  ))}
                </div>

                <Button
                  type='button'
                  size='sm'
                  onClick={handleGreetVoice}
                  className='h-8 gap-1.5 rounded-full bg-white px-3 text-xs font-semibold text-[#12141E] hover:bg-white/90'
                >
                  <SpeakerHigh size={15} weight='duotone' aria-hidden='true' />
                  <span>Sapa</span>
                </Button>
              </div>
            </div>
          </section>

          {/* RIGHT: Clean Interactive Conversation Console */}
          <section
            aria-label='Ruang percakapan AI Sensei'
            className='flex min-h-[520px] flex-col overflow-hidden rounded-3xl border border-border/75 bg-card md:col-span-6 md:min-h-[calc(100svh-7.25rem)]'
          >
            {/* Chat Header & Study Mode Switcher */}
            <div className='space-y-3 border-b border-border/70 p-5 pb-4'>
              <div className='flex items-center justify-between gap-3'>
                <div className='min-w-0'>
                  <h2 className='truncate text-lg font-bold tracking-tight text-foreground'>
                    Ryza-sensei
                  </h2>
                  <p className='truncate text-xs text-muted-foreground'>
                    {llmProviderLabel}
                  </p>
                </div>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  onClick={handleClearChat}
                  className='h-8 gap-1.5 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground'
                >
                  <Trash size={15} weight='duotone' aria-hidden='true' />
                  <span>{isIndo ? 'Reset' : 'Clear'}</span>
                </Button>
              </div>

              <div
                role='group'
                aria-label='Mode latihan percakapan'
                className='flex flex-wrap gap-1.5'
              >
                {studyModes.map((m) => (
                  <button
                    key={m.id}
                    type='button'
                    onClick={() => setMode(m.id)}
                    aria-pressed={mode === m.id}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                      mode === m.id
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted/75 text-muted-foreground hover:bg-secondary hover:text-secondary-foreground'
                    }`}
                  >
                    <m.icon size={15} weight='duotone' aria-hidden='true' />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Messages */}
            <div className='flex-1 space-y-3.5 overflow-y-auto p-5'>
              {messages.length === 0 ? (
                <div className='flex h-full min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-border p-6 text-center'>
                  <Waveform
                    size={28}
                    weight='duotone'
                    aria-hidden='true'
                    className='text-muted-foreground'
                  />
                  <p className='mt-2.5 text-sm font-semibold text-foreground'>
                    Percakapan masih kosong
                  </p>
                  <p className='mt-1 max-w-xs text-xs text-muted-foreground'>
                    Pilih topik cepat di bawah atau ketik pertanyaan tentang
                    kanji, kosakata, atau tata bahasa Jepang.
                  </p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted/65 text-foreground'
                      }`}
                    >
                      {msg.role === 'assistant' && (
                        <div className='mb-2 flex items-center justify-between gap-3 border-b border-border/60 pb-1.5 text-xs'>
                          <span className='font-semibold text-primary'>
                            {selectedModel.shortName} ·{' '}
                            {EMOTION_MAP[msg.emotion]?.label || 'Tenang'}
                          </span>
                          <button
                            type='button'
                            onClick={() => {
                              triggerLive2DEmotion(msg.emotion || 'joy')
                              speakJapaneseWithVoicevox(
                                msg.reading || msg.clean_text,
                                {
                                  emotion: msg.emotion,
                                  onVolumeUpdate: (vol) =>
                                    setLive2DMouthOpen(
                                      Math.min(1.0, vol * 1.35)
                                    ),
                                  onFinish: () => setLive2DMouthOpen(0),
                                }
                              )
                            }}
                            className='inline-flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground'
                          >
                            <SpeakerHigh
                              size={13}
                              weight='duotone'
                              aria-hidden='true'
                            />
                            <span>Putar</span>
                          </button>
                        </div>
                      )}
                      <div className='whitespace-pre-wrap'>
                        {msg.clean_text || msg.content}
                      </div>
                    </div>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Bottom Quick Prompts & Grok-style Rounded Composer */}
            <div className='space-y-3 border-t border-border/70 p-4 sm:p-5'>
              <div className='flex flex-wrap gap-1.5'>
                {quickPrompts.map((qp) => (
                  <button
                    key={qp.label}
                    type='button'
                    disabled={sending}
                    onClick={() => handleSendMessage(qp.text, qp.mode)}
                    className='rounded-full border border-border/80 bg-background/70 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/45 hover:bg-secondary hover:text-secondary-foreground disabled:opacity-50'
                  >
                    {qp.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleSendMessage()
                }}
                className='flex items-center gap-2 rounded-full border border-border/85 bg-muted/45 py-1.5 ps-4 pe-1.5 focus-within:border-primary/50'
              >
                <input
                  type='text'
                  aria-label='Tulis pesan untuk AI Sensei'
                  placeholder={
                    isIndo
                      ? 'Tanya tata bahasa, kanji, atau ajak bicara bahasa Jepang...'
                      : 'Ask grammar, kanji, or start a Japanese conversation...'
                  }
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={sending}
                  className='min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none'
                />
                <Button
                  type='submit'
                  size='icon'
                  disabled={sending || !inputText.trim()}
                  aria-label={sending ? 'Mengirim pesan' : 'Kirim pesan'}
                  className='h-9 w-9 shrink-0 rounded-full'
                >
                  <PaperPlaneTilt
                    size={17}
                    weight='fill'
                    aria-hidden='true'
                  />
                </Button>
              </form>
            </div>
          </section>
        </div>
      </Main>
    </>
  )
}
