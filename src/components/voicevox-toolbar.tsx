import { useEffect, useState } from 'react'
import { Volume2, Wifi, Database, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  api,
  type TTSStatus,
  getSelectedVoiceId,
  setSelectedVoiceId,
  speakJapaneseWithVoicevox,
} from '@/lib/jlpt-api'

const FALLBACK_VOICES = [
  { id: '3', name: 'ずんだもん (Zundamon - Normal)', character: 'ずんだもん', style: 'ノーマル', lang: 'ja-JP' },
  { id: '1', name: 'ずんだもん (Zundamon - Sweet)', character: 'ずんだもん', style: 'あまあま', lang: 'ja-JP' },
  { id: '7', name: 'ずんだもん (Zundamon - Tsundere)', character: 'ずんだもん', style: 'ツンツン', lang: 'ja-JP' },
  { id: '2', name: '四国めたん (Shikoku Metan - Normal)', character: '四国めたん', style: 'ノーマル', lang: 'ja-JP' },
  { id: '0', name: '四国めたん (Shikoku Metan - Sweet)', character: '四国めたん', style: 'あまあま', lang: 'ja-JP' },
  { id: '8', name: '春日部つむぎ (Kasukabe Tsumugi)', character: '春日部つむぎ', style: 'ノーマル', lang: 'ja-JP' },
  { id: '14', name: '冥鳴ひまり (Meimei Himari)', character: '冥鳴ひまり', style: 'ノーマル', lang: 'ja-JP' },
  { id: '10', name: '雨晴はう (Amehare Hau)', character: '雨晴はう', style: 'ノーマル', lang: 'ja-JP' },
  { id: '11', name: '玄野武宏 (Kurono Takehiro)', character: '玄野武宏', style: 'ノーマル', lang: 'ja-JP' },
]

export function VoicevoxToolbar() {
  const [status, setStatus] = useState<TTSStatus | null>(null)
  const [voiceId, setVoiceId] = useState<string>(getSelectedVoiceId())
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    api
      .get<TTSStatus>('/tts/status')
      .then((res) => {
        setStatus(res.data)
        if (res.data.active_speaker_id) {
          setVoiceId(res.data.active_speaker_id)
          setSelectedVoiceId(res.data.active_speaker_id)
        }
      })
      .catch(() => {
        // Offline local fallback
      })
  }, [])

  const voices = status?.voices?.length ? status.voices : FALLBACK_VOICES

  const handleVoiceChange = async (newId: string) => {
    setVoiceId(newId)
    setSelectedVoiceId(newId)
    try {
      await api.post('/tts/voice', { speaker_id: newId })
      const picked = voices.find((v) => v.id === newId)
      toast.success(`VOICEVOX Voice changed to ${picked?.name || newId}`)
    } catch {
      toast.info(`Offline Voice switched to ID #${newId}`)
    }
  }

  const handleTestVoice = async () => {
    setSpeaking(true)
    await speakJapaneseWithVoicevox(
      'こんにちは！今日も一緒にJLPTの勉強を頑張りましょう！',
      {
        speakerId: voiceId,
        emotion: 'joy',
        onFinish: () => setSpeaking(false),
      }
    )
    setSpeaking(false)
  }

  return (
    <div className='flex flex-wrap items-center gap-2'>
      <Badge
        variant='outline'
        className='hidden items-center gap-1.5 border-emerald-500/40 bg-emerald-500/10 text-emerald-600 md:flex dark:text-emerald-400'
        title='SQLite Local Offline Database Active (<1ms latency)'
      >
        <Database className='h-3 w-3' />
        <span>SQLite Offline-First</span>
      </Badge>

      <Badge
        variant='outline'
        className={
          status?.engine_online
            ? 'hidden items-center gap-1.5 border-violet-500/40 bg-violet-500/10 text-violet-600 sm:flex dark:text-violet-300'
            : 'hidden items-center gap-1.5 border-amber-500/40 bg-amber-500/10 text-amber-600 sm:flex dark:text-amber-300'
        }
        title={
          status?.engine_online
            ? `Connected to Windows VOICEVOX at ${status.resolved_url}`
            : `Windows Host IP: ${status?.windows_host_ip || '127.0.0.1'} (Using Offline Acoustic WAV Synth)`
        }
      >
        <Wifi className='h-3 w-3' />
        <span>
          {status?.engine_online
            ? `VOICEVOX Win (${status.windows_host_ip})`
            : 'VOICEVOX Offline Synth'}
        </span>
      </Badge>

      <div className='flex items-center gap-1 rounded-md border bg-background/80 px-2 py-1 text-xs shadow-xs'>
        <Sparkles className='h-3.5 w-3.5 text-violet-500' />
        <select
          aria-label='Select VOICEVOX Voice'
          value={voiceId}
          onChange={(e) => handleVoiceChange(e.target.value)}
          className='max-w-[165px] cursor-pointer truncate bg-transparent text-xs font-medium focus:outline-none'
        >
          {voices.map((v) => (
            <option key={v.id} value={v.id} className='bg-popover text-popover-foreground'>
              {v.name}
            </option>
          ))}
        </select>
        <Button
          variant='ghost'
          size='sm'
          onClick={handleTestVoice}
          disabled={speaking}
          className='h-6 px-1.5 text-xs'
          title='Test Selected VOICEVOX Speaker'
        >
          <Volume2 className={`h-3.5 w-3.5 ${speaking ? 'animate-pulse text-violet-500' : ''}`} />
        </Button>
      </div>
    </div>
  )
}
