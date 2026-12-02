import { useEffect, useState } from 'react'
import { SpeakerHigh, Translate, Waveform } from '@phosphor-icons/react'
import { toast } from 'sonner'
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
  const [voices, setVoices] = useState<VoicevoxSpeaker[]>(
    DEFAULT_VOICEVOX_VOICES
  )
  const [voiceId, setVoiceId] = useState<string>(getSelectedVoiceId())
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    let mounted = true
    fetchVoicevoxStatus().then((res) => {
      if (!mounted) return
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
        ? 'Bahasa Indonesia aktif untuk arti dan penjelasan'
        : 'English language active for meanings and notes'
    )
  }

  return (
    <div className='flex items-center gap-2'>
      <Button
        type='button'
        variant='outline'
        size='sm'
        onClick={toggleLanguage}
        aria-label='Ganti bahasa tampilan arti'
        className='h-9 gap-1.5 rounded-full border-border/80 bg-card px-3 text-xs font-semibold text-foreground shadow-none hover:border-primary/40 hover:bg-card'
      >
        <Translate
          size={16}
          weight='duotone'
          aria-hidden='true'
          className='text-muted-foreground'
        />
        <span>{lang === 'id' ? 'ID' : 'EN'}</span>
      </Button>

      <div className='flex h-9 items-center gap-1.5 rounded-full border border-border/80 bg-card ps-3 pe-1 text-xs'>
        <Waveform
          size={16}
          weight='duotone'
          aria-hidden='true'
          className='shrink-0 text-muted-foreground'
        />
        <select
          aria-label='Pilih Karakter Suara VOICEVOX'
          value={voiceId}
          onChange={(e) => handleVoiceChange(e.target.value)}
          className='max-w-[148px] cursor-pointer truncate bg-transparent text-xs font-medium text-foreground focus:outline-none'
        >
          {voices.map((v) => (
            <option
              key={v.id}
              value={v.id}
              className='bg-popover text-popover-foreground'
            >
              {v.name}
            </option>
          ))}
        </select>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          onClick={handleTestVoice}
          disabled={speaking}
          aria-label='Tes suara VOICEVOX'
          className='h-7 w-7 rounded-full text-muted-foreground hover:bg-secondary hover:text-secondary-foreground'
        >
          <SpeakerHigh
            size={15}
            weight='duotone'
            aria-hidden='true'
            className={speaking ? 'text-primary' : ''}
          />
        </Button>
      </div>
    </div>
  )
}
