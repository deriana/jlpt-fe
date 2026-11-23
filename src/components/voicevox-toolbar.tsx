import { useEffect, useState } from 'react'
import { Volume2, Wifi, Database, Sparkles, Languages } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  api,
  DEFAULT_VOICEVOX_VOICES,
  type VoicevoxSpeaker,
  getSelectedVoiceId,
  setSelectedVoiceId,
  fetchVoicevoxStatus,
  speakJapaneseWithVoicevox,
  useAppLanguage,
} from '@/lib/jlpt-api'

export function VoicevoxToolbar() {
  const { lang, setLanguage } = useAppLanguage()
  const [voices, setVoices] = useState<VoicevoxSpeaker[]>(DEFAULT_VOICEVOX_VOICES)
  const [engineOnline, setEngineOnline] = useState<boolean>(false)
  const [engineUrl, setEngineUrl] = useState<string>('http://127.0.0.1:50021')
  const [voiceId, setVoiceId] = useState<string>(getSelectedVoiceId())
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    let mounted = true
    fetchVoicevoxStatus().then((res) => {
      if (!mounted) return
      setEngineOnline(res.online)
      setEngineUrl(res.baseUrl)
      if (res.voices?.length) {
        setVoices(res.voices)
      }
    })
    return () => {
      mounted = false
    }
  }, [])

  const handleVoiceChange = async (newId: string) => {
    setVoiceId(newId)
    setSelectedVoiceId(newId)
    const picked = voices.find((v) => v.id === newId)
    try {
      await api.post('/tts/voice', { speaker_id: newId })
    } catch {
      // Local preference saved
    }
    toast.success(
      lang === 'id'
        ? `Suara karakter diganti ke: ${picked?.name || newId}`
        : `Voice changed to: ${picked?.name || newId}`
    )
    // Automatically play a short greeting in the newly selected voice!
    await speakJapaneseWithVoicevox('よろしくお願いします！', {
      speakerId: newId,
      emotion: 'joy',
    })
  }

  const handleTestVoice = async () => {
    setSpeaking(true)
    await speakJapaneseWithVoicevox(
      'こんにちは！今日も一緒に日本語の勉強を頑張りましょう！',
      {
        speakerId: voiceId,
        emotion: 'joy',
        onFinish: () => setSpeaking(false),
      }
    )
    setSpeaking(false)
  }

  const toggleLanguage = () => {
    const next = lang === 'id' ? 'en' : 'id'
    setLanguage(next)
    toast.success(
      next === 'id'
        ? '🇮🇩 Bahasa Indonesia Aktif (Auto-Translate EN → ID)'
        : '🇺🇸 English Language Active'
    )
  }

  return (
    <div className='flex flex-wrap items-center gap-1.5'>
      {/* Global Bahasa Indonesia / English Auto-Translate Switcher */}
      <Button
        variant='outline'
        size='sm'
        onClick={toggleLanguage}
        className='h-7 gap-1.5 border-sky-500/40 bg-sky-500/10 px-2.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/20 dark:text-sky-300'
        title='Klik untuk Ganti Bahasa Arti & Penjelasan (Auto-Translate Bahasa Indonesia / English)'
      >
        <Languages className='h-3.5 w-3.5' />
        <span>{lang === 'id' ? '🇮🇩 ID (Auto)' : '🇺🇸 EN'}</span>
      </Button>

      <Badge
        variant='outline'
        className='hidden items-center gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-600 lg:flex dark:text-emerald-400'
        title='SQLite Local Offline Database Active (<1ms latency)'
      >
        <Database className='h-3 w-3' />
        <span>SQLite Offline</span>
      </Badge>

      <Badge
        variant='outline'
        className={
          engineOnline
            ? 'hidden items-center gap-1 border-violet-500/40 bg-violet-500/10 text-violet-600 md:flex dark:text-violet-300'
            : 'hidden items-center gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-600 md:flex dark:text-emerald-300'
        }
        title={
          engineOnline
            ? `Terhubung ke Windows VOICEVOX di ${engineUrl}`
            : `VOICEVOX Hybrid Synth Ready (${engineUrl})`
        }
      >
        <Wifi className='h-3 w-3' />
        <span>{engineOnline ? 'VOICEVOX Win: ON' : 'VOICEVOX Ready'}</span>
      </Badge>

      <div className='flex items-center gap-1 rounded-md border bg-background/80 px-2 py-0.5 text-xs shadow-xs'>
        <Sparkles className='h-3.5 w-3.5 shrink-0 text-violet-500' />
        <select
          aria-label='Pilih Karakter Suara VOICEVOX'
          value={voiceId}
          onChange={(e) => handleVoiceChange(e.target.value)}
          className='max-w-[165px] cursor-pointer truncate bg-transparent text-xs font-medium focus:outline-none'
        >
          {voices.map((v) => (
            <option
              key={v.id}
              value={v.id}
              className='bg-popover text-popover-foreground'
            >
              {v.name} [ID:{v.id}]
            </option>
          ))}
        </select>
        <Button
          variant='ghost'
          size='sm'
          onClick={handleTestVoice}
          disabled={speaking}
          className='h-6 px-1.5 text-xs'
          title='Tes Suara Karakter VOICEVOX'
        >
          <Volume2
            className={`h-3.5 w-3.5 ${
              speaking ? 'animate-pulse text-violet-500' : ''
            }`}
          />
        </Button>
      </div>
    </div>
  )
}
