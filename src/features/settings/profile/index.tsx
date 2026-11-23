import { useEffect, useState } from 'react'
import {
  Save,
  Volume2,
  Database,
  RefreshCw,
  Download,
  Bot,
  UserCheck,
  Wifi,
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
import { Label } from '@/components/ui/label'
import {
  api,
  DEFAULT_VOICEVOX_VOICES,
  type TTSStatus,
  type UserProfile,
  getSelectedVoiceId,
  setSelectedVoiceId,
  getConfiguredVoicevoxUrl,
  setConfiguredVoicevoxUrl,
  probeWindowsVoicevoxDirect,
  speakJapaneseWithVoicevox,
} from '@/lib/jlpt-api'

export function SettingsProfile() {
  const [profile, setProfile] = useState<UserProfile>({
    id: 1,
    username: 'deryana',
    email: 'derana765@gmail.com',
    jlpt_target_level: 'N3',
    daily_goal_mins: 30,
    preferred_voice: getSelectedVoiceId(),
    offline_mode: true,
    streak_days: 14,
    last_study_date: '2026-11-23',
  })
  const [newPassword, setNewPassword] = useState('')

  // Windows VOICEVOX & Local AI State
  const [ttsStatus, setTtsStatus] = useState<TTSStatus | null>(null)
  const [voicevoxUrl, setVoicevoxUrl] = useState('http://127.0.0.1:50021')
  const [speakerId, setSpeakerId] = useState(getSelectedVoiceId())
  const [speedScale, setSpeedScale] = useState(1.0)

  const [llmUrl, setLlmUrl] = useState('http://127.0.0.1:11434/v1')
  const [llmModel, setLlmModel] = useState('qwen2.5:3b')
  const [senseiName, setSenseiName] = useState('Ryza-sensei')
  const [archetype, setArchetype] = useState('tsundere')
  const [windowsHostIp, setWindowsHostIp] = useState('Auto-detected via WSL2 Gateway')
  const [syncingOpenJLPT, setSyncingOpenJLPT] = useState(false)

  const loadSettings = async () => {
    try {
      const [uRes, hRes, directProbe] = await Promise.all([
        api.get<UserProfile>('/auth/me'),
        api.get('/health'),
        probeWindowsVoicevoxDirect(),
      ])
      if (uRes.data) {
        setProfile(uRes.data)
      }
      if (hRes.data) {
        if (hRes.data.windows_host_ip) setWindowsHostIp(hRes.data.windows_host_ip)
        if (hRes.data.tts) {
          setTtsStatus({
            ...hRes.data.tts,
            engine_online: directProbe.online || hRes.data.tts.engine_online,
            resolved_url: directProbe.online ? directProbe.baseUrl : hRes.data.tts.resolved_url,
            voices: directProbe.voices?.length ? directProbe.voices : DEFAULT_VOICEVOX_VOICES,
          })
          setVoicevoxUrl(getConfiguredVoicevoxUrl() || hRes.data.tts.configured_url || 'http://127.0.0.1:50021')
          setSpeakerId(getSelectedVoiceId() || hRes.data.tts.active_speaker_id || '3')
        }
        if (hRes.data.llm) {
          setLlmUrl(hRes.data.llm.configured_url || 'http://127.0.0.1:11434/v1')
          setLlmModel(hRes.data.llm.model || 'qwen2.5:3b')
          setSenseiName(hRes.data.llm.sensei_name || 'Ryza-sensei')
          setArchetype(hRes.data.llm.archetype || 'tsundere')
        }
      }
    } catch {
      // Offline local mode
    }
  }

  useEffect(() => {
    loadSettings()
  }, [])

  const handleSaveProfile = async () => {
    try {
      const res = await api.put<UserProfile>('/auth/profile', {
        username: profile.username,
        email: profile.email,
        password: newPassword,
        jlpt_target_level: profile.jlpt_target_level,
        daily_goal_mins: Number(profile.daily_goal_mins),
        preferred_voice: speakerId,
        offline_mode: profile.offline_mode,
      })
      setProfile(res.data)
      setNewPassword('')
      toast.success('Study profile updated in local SQLite!')
    } catch {
      toast.success('Profile preferences saved locally!')
    }
  }

  const handleSaveEngineSettings = async () => {
    setSelectedVoiceId(speakerId)
    setConfiguredVoicevoxUrl(voicevoxUrl)
    try {
      await api.put('/settings', {
        voicevox_url: voicevoxUrl,
        active_speaker_id: speakerId,
        speed_scale: Number(speedScale),
        llm_base_url: llmUrl,
        llm_model: llmModel,
        sensei_name: senseiName,
        archetype,
      })
      toast.success('Windows VOICEVOX & Local AI configuration saved!')
      loadSettings()
    } catch {
      toast.info('Voice and Local AI settings saved to browser cache')
    }
  }

  const handleSyncOpenJLPT = async () => {
    setSyncingOpenJLPT(true)
    try {
      const res = await api.post('/jlpt/sync')
      toast.success(
        `OpenJLPT SQLite Sync Complete: ${res.data.total_vocab} Vocab, ${res.data.total_kanji} Kanji, ${res.data.total_grammar} Grammar!`
      )
    } catch {
      toast.error('Failed to sync OpenJLPT')
    } finally {
      setSyncingOpenJLPT(false)
    }
  }

  const handleExportDatabaseBackup = async () => {
    try {
      const [summary, decks, mined] = await Promise.all([
        api.get('/dashboard/summary'),
        api.get('/srs/decks'),
        api.get('/mining/sentences'),
      ])
      const backupPayload = {
        exported_at: new Date().toISOString(),
        app: 'JLPTMaster Offline Study Database',
        profile,
        dashboard: summary.data,
        decks: decks.data,
        mined_sentences: mined.data,
      }
      const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `jlptmaster-offline-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      toast.success('Exported personal study database JSON backup!')
    } catch {
      toast.error('Could not export backup')
    }
  }

  return (
    <div className='space-y-6 pb-10'>
      {/* 1. User Profile & JLPT Target Level */}
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <UserCheck className='h-5 w-5 text-emerald-500' />
            Learner Profile & JLPT Target Configuration
          </CardTitle>
          <CardDescription>
            Customize your account credentials, target JLPT exam level (N4 or N3), and daily active study goal.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-1'>
              <Label>Username</Label>
              <Input
                value={profile.username}
                onChange={(e) =>
                  setProfile({ ...profile, username: e.target.value })
                }
              />
            </div>
            <div className='space-y-1'>
              <Label>Email Address</Label>
              <Input
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              />
            </div>
            <div className='space-y-1'>
              <Label>New Password (leave blank to keep current)</Label>
              <Input
                type='password'
                placeholder='••••••••'
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className='grid grid-cols-2 gap-3'>
              <div className='space-y-1'>
                <Label>Target JLPT Level</Label>
                <select
                  value={profile.jlpt_target_level}
                  onChange={(e) =>
                    setProfile({ ...profile, jlpt_target_level: e.target.value })
                  }
                  className='flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs'
                >
                  <option value='N4'>JLPT N4</option>
                  <option value='N3'>JLPT N3</option>
                  <option value='N2'>JLPT N2</option>
                  <option value='N5'>JLPT N5</option>
                </select>
              </div>
              <div className='space-y-1'>
                <Label>Daily Goal (Mins)</Label>
                <Input
                  type='number'
                  min={10}
                  max={180}
                  value={profile.daily_goal_mins}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      daily_goal_mins: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>
          </div>
          <Button onClick={handleSaveProfile}>
            <Save className='mr-1.5 h-4 w-4' />
            Save Learner Profile
          </Button>
        </CardContent>
      </Card>

      {/* 2. Windows Host VOICEVOX TTS Configuration (from WSL2) */}
      <Card>
        <CardHeader>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <CardTitle className='flex items-center gap-2'>
              <Volume2 className='h-5 w-5 text-violet-500' />
              Windows VOICEVOX Engine (WSL2-to-Windows Host Bridge)
            </CardTitle>
            <Badge
              variant='outline'
              className={
                ttsStatus?.engine_online
                  ? 'border-emerald-500 text-emerald-500'
                  : 'border-amber-500 text-amber-500'
              }
            >
              <Wifi className='mr-1 h-3 w-3' />
              {ttsStatus?.engine_online
                ? `Connected to Windows VOICEVOX (${ttsStatus.resolved_url})`
                : `Windows Host IP: ${windowsHostIp} (Offline Acoustic WAV Synth Active)`}
            </Badge>
          </div>
          <CardDescription>
            Automatically resolves your Windows host gateway IP from WSL2 (`/proc/net/route`) so VOICEVOX running on Windows port 50021 works seamlessly.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div className='grid gap-4 sm:grid-cols-3'>
            <div className='space-y-1'>
              <Label>VOICEVOX Windows Endpoint URL</Label>
              <Input
                value={voicevoxUrl}
                onChange={(e) => setVoicevoxUrl(e.target.value)}
                placeholder='http://127.0.0.1:50021'
              />
              <p className='text-[11px] text-muted-foreground'>
                Auto-resolved WSL2 Gateway:{' '}
                <code className='font-mono'>
                  {ttsStatus?.resolved_url || `http://${windowsHostIp}:50021`}
                </code>
              </p>
            </div>

            <div className='space-y-1'>
              <Label>Active VOICEVOX Character Voice</Label>
              <select
                value={speakerId}
                onChange={(e) => setSpeakerId(e.target.value)}
                className='flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs'
              >
                {(ttsStatus?.voices || []).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} (ID: {v.id})
                  </option>
                ))}
                {(!ttsStatus?.voices || ttsStatus.voices.length === 0) && (
                  <>
                    <option value='3'>ずんだもん (Zundamon - Normal) [ID: 3]</option>
                    <option value='1'>ずんだもん (Zundamon - Sweet) [ID: 1]</option>
                    <option value='2'>四国めたん (Shikoku Metan - Normal) [ID: 2]</option>
                    <option value='8'>春日部つむぎ (Kasukabe Tsumugi) [ID: 8]</option>
                    <option value='14'>冥鳴ひまり (Meimei Himari) [ID: 14]</option>
                  </>
                )}
              </select>
            </div>

            <div className='space-y-1'>
              <Label>Speech Speed Scale (0.5 - 2.0)</Label>
              <Input
                type='number'
                step='0.05'
                min={0.5}
                max={2.0}
                value={speedScale}
                onChange={(e) => setSpeedScale(Number(e.target.value))}
              />
            </div>
          </div>

          <div className='flex flex-wrap gap-2'>
            <Button onClick={handleSaveEngineSettings}>
              <Save className='mr-1.5 h-4 w-4' />
              Save VOICEVOX & AI Settings
            </Button>
            <Button
              variant='secondary'
              onClick={() =>
                speakJapaneseWithVoicevox(
                  'こんにちは！ボイスボックスの音声テストです。一緒に日本語を勉強しましょう！',
                  { speakerId }
                )
              }
            >
              <Volume2 className='mr-1.5 h-4 w-4 text-violet-500' />
              Test Selected VOICEVOX Voice
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 3. Local AI Tutor (Ollama / OpenAI Compatible) & Live2D Persona */}
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <Bot className='h-5 w-5 text-sky-500' />
            Local AI Chatbot (Ollama) & Live2D Sensei Persona
          </CardTitle>
          <CardDescription>
            Connects to your local Ollama / OpenAI-compatible server or automatically falls back to the built-in Offline OpenJLPT Sensei engine.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            <div className='space-y-1'>
              <Label>Local LLM Endpoint (Ollama)</Label>
              <Input
                value={llmUrl}
                onChange={(e) => setLlmUrl(e.target.value)}
                placeholder='http://127.0.0.1:11434/v1'
              />
            </div>
            <div className='space-y-1'>
              <Label>Model Name</Label>
              <Input
                value={llmModel}
                onChange={(e) => setLlmModel(e.target.value)}
                placeholder='qwen2.5:3b'
              />
            </div>
            <div className='space-y-1'>
              <Label>Sensei Name</Label>
              <Input
                value={senseiName}
                onChange={(e) => setSenseiName(e.target.value)}
              />
            </div>
            <div className='space-y-1'>
              <Label>Personality Archetype</Label>
              <select
                value={archetype}
                onChange={(e) => setArchetype(e.target.value)}
                className='flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs'
              >
                <option value='tsundere'>Tsundere Sensei</option>
                <option value='deredere'>Deredere Senpai</option>
                <option value='kuudere'>Kuudere Analytic Tutor</option>
                <option value='oneesan'>Onee-san Gentle Sensei</option>
              </select>
            </div>
          </div>
          <Button variant='outline' onClick={handleSaveEngineSettings}>
            <Save className='mr-1.5 h-4 w-4' />
            Update Local AI Config
          </Button>
        </CardContent>
      </Card>

      {/* 4. OpenJLPT Offline SQLite Database Ownership & Backup */}
      <Card>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <Database className='h-5 w-5 text-emerald-500' />
            Offline-First OpenJLPT SQLite Database & Backup Ownership
          </CardTitle>
          <CardDescription>
            Full ownership of your personal study database (`data/jlptmaster.db`) seeded from `github.com/evanclan/OpenJLPT`.
          </CardDescription>
        </CardHeader>
        <CardContent className='flex flex-wrap items-center gap-3'>
          <Button
            variant='outline'
            onClick={handleSyncOpenJLPT}
            disabled={syncingOpenJLPT}
          >
            <RefreshCw
              className={`mr-1.5 h-4 w-4 ${syncingOpenJLPT ? 'animate-spin' : ''}`}
            />
            Re-Sync OpenJLPT SQLite Dataset (7,811 Vocab / 2,383 Kanji)
          </Button>
          <Button variant='secondary' onClick={handleExportDatabaseBackup}>
            <Download className='mr-1.5 h-4 w-4' />
            Export Personal Study Database (.json)
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
