import { useEffect, useRef, useState } from 'react'
import {
  FilmStrip as Film,
  MusicNotes as Music,
  Play,
  PlusCircle,
  Translate as Sparkles,
  SpeakerHigh as Volume2,
  Clock,
  UploadSimple as Upload,
  CheckCircle as CheckCircle2,
  FileText,
  VideoCamera as Video,
  Repeat,
  DownloadSimple as Download,
  CircleNotch as Loader2,
  Stop as Square,
  Waveform as Radio,
  Crosshair,
  Warning as AlertTriangle,
  PencilSimple as Pencil,
  Check,
  X,
} from '@phosphor-icons/react'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { VoicevoxToolbar } from '@/components/voicevox-toolbar'
import {
  api,
  type MatchedVocabToken,
  type MediaCue,
  type MediaPreset,
  type MinedSentence,
  playOriginalMediaClip,
  speakJapaneseWithVoicevox,
  useAppLanguage,
} from '@/lib/jlpt-api'

interface UploadedVideoInfo {
  media_filename: string
  media_title: string
  media_url: string
  size_bytes: number
  uploaded_at: string
}

export function Apps() {
  const { tr, isIndo } = useAppLanguage()
  const [activeTab, setActiveTab] = useState<string>('video-extractor')

  // Built-in Presets State (Strictly separate from Video Extractor state!)
  const [presets, setPresets] = useState<MediaPreset[]>([])
  const [selectedPreset, setSelectedPreset] = useState<MediaPreset | null>(null)
  const [presetCues, setPresetCues] = useState<MediaCue[]>([])
  const [minedHistory, setMinedHistory] = useState<MinedSentence[]>([])

  // Video Upload & Real-Time SSE Japanese Extraction State (Starts 100% Empty!)
  const [uploadedVideos, setUploadedVideos] = useState<UploadedVideoInfo[]>([])
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoTitle, setVideoTitle] = useState<string>('')
  const [activeMediaFilename, setActiveMediaFilename] = useState<string>('')
  const [activeVideoUrl, setActiveVideoUrl] = useState<string>('')
  const [videoCues, setVideoCues] = useState<MediaCue[]>([])
  const [activeVideoCueIdx, setActiveVideoCueIdx] = useState<number>(0)
  const [extractedSrt, setExtractedSrt] = useState<string>('')
  const [loopSentence, setLoopSentence] = useState<boolean>(false)

  // Inline Quick-Edit State for Dialogue Cards
  const [editingCueIdx, setEditingCueIdx] = useState<number | null>(null)
  const [editSentenceText, setEditSentenceText] = useState<string>('')
  const [editTranslationIdText, setEditTranslationIdText] = useState<string>('')
  const [savingCueEdit, setSavingCueEdit] = useState<boolean>(false)

  // SSE Progress & Range Controls
  const [startSec, setStartSec] = useState<number>(0)
  const [durationSec, setDurationSec] = useState<number>(0) // Default 0 = Full Video (entire 24-min episode!)
  const [sseRunning, setSseRunning] = useState<boolean>(false)
  const [sseProgress, setSseProgress] = useState<number>(0)
  const [sseStage, setSseStage] = useState<string>('')
  const [sseMessage, setSseMessage] = useState<string>('')

  const eventSourceRef = useRef<EventSource | null>(null)
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null)
  const segmentStopTimerRef = useRef<number | null>(null)

  // Manual SRT/LRC Parser State
  const [customTitle, setCustomTitle] = useState('Custom Anime / Song Script')
  const [customType, setCustomType] = useState<'anime' | 'music'>('anime')
  const [customRaw, setCustomRaw] = useState(
    `1\n00:00:12,500 --> 00:00:17,200\n諦めなければ、きっと私たちの音楽がみんなに届くはずだよ！\nIf we don't give up, our music will surely reach everyone!\n\n2\n00:00:19,000 --> 00:00:24,100\n明日の約束を忘れないうちに準備しよう。\nLet's prepare before we forget tomorrow's promise.`
  )

  const loadInitialData = async () => {
    try {
      const [pRes, mRes, vRes] = await Promise.all([
        api.get<MediaPreset[]>('/mining/presets'),
        api.get<MinedSentence[]>('/mining/sentences'),
        api.get<UploadedVideoInfo[]>('/mining/uploaded-videos'),
      ])
      if (pRes.data?.length) {
        setPresets(pRes.data)
        setSelectedPreset(pRes.data[0])
        setPresetCues(pRes.data[0].cues)
      }
      if (mRes.data) {
        setMinedHistory(mRes.data)
      }
      if (vRes.data?.length) {
        setUploadedVideos(vRes.data)
        // Auto-select most recent uploaded video for player preview, with empty videoCues until SSE runs
        const latest = vRes.data[0]
        setActiveMediaFilename(latest.media_filename)
        setActiveVideoUrl(latest.media_url)
        setVideoTitle(latest.media_title)
      }
    } catch {
      // Offline mode
    }
  }

  useEffect(() => {
    loadInitialData()
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
      }
      if (segmentStopTimerRef.current) {
        window.clearInterval(segmentStopTimerRef.current)
      }
    }
  }, [])

  // Start Real-Time SSE Japanese Audio Extraction for a saved media_filename
  const startSSEExtraction = (mediaFilename: string, title: string, start: number, dur: number) => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }

    // Clear previous extracted cues immediately so old sentences NEVER show up!
    setVideoCues([])
    setExtractedSrt('')
    setActiveVideoCueIdx(0)
    setSseRunning(true)
    setSseProgress(3)
    setSseStage('init')
    setSseMessage(
      isIndo
        ? `Menghubungkan SSE Stream untuk mengekstrak Bahasa Jepang dari "${title}"...`
        : `Connecting SSE Stream for Japanese speech extraction from "${title}"...`
    )

    const sseUrl = `/api/v1/mining/extract-sse?media=${encodeURIComponent(
      mediaFilename
    )}&start_sec=${start}&duration_sec=${dur}`

    const es = new EventSource(sseUrl)
    eventSourceRef.current = es

    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data)
        if (typeof data.progress === 'number') {
          setSseProgress(data.progress)
        }
        if (data.stage) {
          setSseStage(data.stage)
        }
        if (data.message) {
          setSseMessage(data.message)
        }

        if (data.type === 'segment' && data.cue) {
          setVideoCues((prev) => [...prev, data.cue as MediaCue])
          if (data.srt_block) {
            setExtractedSrt((prev) => (prev ? `${prev}\n\n${data.srt_block}` : data.srt_block))
          }
        } else if (data.type === 'done') {
          setSseProgress(100)
          setSseRunning(false)
          if (data.srt) {
            setExtractedSrt(data.srt)
          }
          es.close()
          eventSourceRef.current = null
          if (data.no_speech) {
            toast.warning(
              data.message ||
                (isIndo
                  ? 'Tidak ditemukan suara Bahasa Jepang pada rentang detik ini. Ekstraksi dihentikan otomatis.'
                  : 'No Japanese speech detected in this time range. Stopped automatically.')
            )
          } else {
            toast.success(
              data.message ||
                (isIndo
                  ? 'Ekstraksi kalimat Bahasa Jepang selesai!'
                  : 'Japanese sentence extraction complete!')
            )
          }
        } else if (data.type === 'error') {
          setSseRunning(false)
          es.close()
          eventSourceRef.current = null
          toast.error(data.message || 'Extraction error')
        }
      } catch {
        // ignore malformed line
      }
    }

    es.onerror = () => {
      setSseRunning(false)
      es.close()
      eventSourceRef.current = null
    }
  }

  const handleStopSSE = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }
    setSseRunning(false)
    setSseMessage(
      isIndo
        ? `Dihentikan oleh pengguna. ${videoCues.length} kalimat Bahasa Jepang siap dipelajari.`
        : `Stopped by user. ${videoCues.length} Japanese sentences ready to study.`
    )
    toast.info(
      isIndo
        ? `Ekstraksi SSE dihentikan (${videoCues.length} kalimat tersimpan di layar)`
        : `SSE Extraction stopped (${videoCues.length} sentences kept)`
    )
  }

  // Upload New Video OR Use Existing Selected Video -> Start Live SSE Stream
  const handleUploadAndStartSSE = async () => {
    // Case A: User selected a new file in the file input -> upload first, then open SSE stream
    if (videoFile) {
      setVideoCues([])
      setExtractedSrt('')
      setSseRunning(true)
      setSseProgress(2)
      setSseStage('upload')
      setSseMessage(
        isIndo
          ? `Mengunggah file video "${videoFile.name}" ke server lokal...`
          : `Uploading video "${videoFile.name}"...`
      )

      try {
        const formData = new FormData()
        formData.append('video', videoFile)
        const cleanTitle =
          videoTitle.trim() || videoFile.name.replace(/\.[^/.]+$/, '')
        formData.append('title', cleanTitle)

        const res = await api.post<{
          media_filename: string
          media_title: string
          media_url: string
        }>('/mining/upload-video', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 120000,
        })

        if (res.data) {
          setActiveMediaFilename(res.data.media_filename)
          setActiveVideoUrl(res.data.media_url)
          setVideoTitle(res.data.media_title)
          setVideoFile(null)

          // Refresh uploaded videos list
          api
            .get<UploadedVideoInfo[]>('/mining/uploaded-videos')
            .then((vRes) => {
              if (vRes.data) setUploadedVideos(vRes.data)
            })
            .catch(() => {})

          // Immediately start real-time SSE stream for Japanese audio transcription!
          startSSEExtraction(
            res.data.media_filename,
            res.data.media_title,
            startSec,
            durationSec
          )
        }
      } catch {
        setSseRunning(false)
        toast.error(
          isIndo ? 'Gagal mengunggah file video' : 'Failed to upload video'
        )
      }
      return
    }

    // Case B: User already has an uploaded video selected (e.g. Alqanime_StKana_02_1080p) -> start SSE directly!
    if (activeMediaFilename) {
      startSSEExtraction(
        activeMediaFilename,
        videoTitle || activeMediaFilename,
        startSec,
        durationSec
      )
      return
    }

    toast.error(
      isIndo
        ? 'Pilih file video untuk diupload atau klik video yang sudah ada!'
        : 'Please select a video file first!'
    )
  }

  // Grab current <video> player timestamp as startSec so user can scrub to any scene (e.g. 11:49) and extract from there!
  const handleUseCurrentVideoTime = () => {
    if (!videoPlayerRef.current) return
    const cur = Math.floor(videoPlayerRef.current.currentTime)
    setStartSec(cur)
    const mm = String(Math.floor(cur / 60)).padStart(2, '0')
    const ss = String(cur % 60).padStart(2, '0')
    toast.success(
      isIndo
        ? `Waktu mulai ekstraksi diset ke posisi video saat ini (${mm}:${ss})`
        : `Extraction start time set to current video position (${mm}:${ss})`
    )
  }

  // Play the EXACT sentence timestamp on the Original Video Player (or original FFmpeg audio slice!)
  const handlePlayOriginalVideoCue = async (cue: MediaCue, idx: number) => {
    setActiveVideoCueIdx(idx)

    if (segmentStopTimerRef.current) {
      window.clearInterval(segmentStopTimerRef.current)
      segmentStopTimerRef.current = null
    }

    if (activeVideoUrl && videoPlayerRef.current) {
      const video = videoPlayerRef.current
      const startS = Math.max(0, cue.start_time_ms / 1000)
      const endS = Math.max(startS + 1.0, cue.end_time_ms / 1000)

      video.currentTime = startS
      await video.play()

      segmentStopTimerRef.current = window.setInterval(() => {
        if (!videoPlayerRef.current) return
        if (videoPlayerRef.current.currentTime >= endS) {
          if (loopSentence) {
            videoPlayerRef.current.currentTime = startS
            videoPlayerRef.current.play()
          } else {
            videoPlayerRef.current.pause()
            if (segmentStopTimerRef.current) {
              window.clearInterval(segmentStopTimerRef.current)
              segmentStopTimerRef.current = null
            }
          }
        }
      }, 60)
      return
    }

    if (cue.clip_audio_url) {
      await playOriginalMediaClip(cue.clip_audio_url)
    }
  }

  const handleMineToDeck = async (
    cue: MediaCue,
    sourceTitle: string,
    mediaFilename: string,
    targetWord?: string
  ) => {
    try {
      const res = await api.post('/mining/sentences', {
        media_title: sourceTitle || 'Anime Video Clip',
        media_type: 'anime',
        media_filename: mediaFilename,
        sentence: cue.sentence,
        translation: cue.translation_id || cue.translation || '',
        source_type: cue.source_type || 'softsub',
        is_edited: Boolean(cue.is_edited),
        start_time_ms: cue.start_time_ms,
        end_time_ms: cue.end_time_ms,
        timestamp_label: cue.timestamp_label,
        audio_url: cue.clip_audio_url || '',
        target_word: targetWord || '',
      })
      const createdCard = res.data?.flashcard
      toast.success(
        isIndo
          ? `Disimpan ke SRS Flashcard: "${createdCard?.front_kanji || targetWord || 'Kalimat'}" [${cue.timestamp_label}] dengan SUARA ASLI VIDEO!`
          : `Mined "${createdCard?.front_kanji || targetWord || 'Sentence'}" [${cue.timestamp_label}] with ORIGINAL VIDEO VOICE!`
      )
      const mRes = await api.get<MinedSentence[]>('/mining/sentences')
      if (mRes.data) setMinedHistory(mRes.data)
    } catch {
      toast.error('Gagal menyimpan kalimat ke deck')
    }
  }

  const handleStartQuickEdit = (cue: MediaCue, idx: number) => {
    setEditingCueIdx(idx)
    setEditSentenceText(cue.sentence)
    setEditTranslationIdText(cue.translation_id || cue.translation || '')
  }

  const handleCancelQuickEdit = () => {
    setEditingCueIdx(null)
    setEditSentenceText('')
    setEditTranslationIdText('')
  }

  const handleSaveQuickEdit = async (idx: number) => {
    const targetCue = videoCues[idx]
    if (!targetCue || !editSentenceText.trim()) return

    setSavingCueEdit(true)
    try {
      const res = await api.put<{
        sentence: string
        translation: string
        translation_id: string
        translation_en: string
        source_type: 'softsub' | 'hardsub'
        is_edited: boolean
        matched_vocab: MatchedVocabToken[]
        n4_n3_count: number
        coverage_rate: number
      }>('/mining/cue-edit', {
        sentence: editSentenceText.trim(),
        translation_id: editTranslationIdText.trim(),
        translation_en: targetCue.translation_en || '',
        source_type: targetCue.source_type || 'hardsub',
      })

      if (res.data) {
        setVideoCues((prev) =>
          prev.map((c, i) =>
            i === idx
              ? {
                  ...c,
                  sentence: res.data.sentence,
                  translation: res.data.translation,
                  translation_id: res.data.translation_id,
                  translation_en: res.data.translation_en || c.translation_en,
                  is_edited: true,
                  matched_vocab: res.data.matched_vocab,
                  n4_n3_count: res.data.n4_n3_count,
                  coverage_rate: res.data.coverage_rate,
                }
              : c
          )
        )
        toast.success(
          isIndo
            ? 'Teks diperbarui & kosakata ditokenisasi ulang otomatis!'
            : 'Sentence updated & vocabulary re-tokenized!'
        )
      }
      setEditingCueIdx(null)
    } catch {
      toast.error(
        isIndo ? 'Gagal memperbarui teks kalimat' : 'Failed to update sentence'
      )
    } finally {
      setSavingCueEdit(false)
    }
  }

  const handleParseCustom = async () => {
    if (!customRaw.trim()) {
      toast.error('Paste an .srt subtitle, .lrc lyric, or Japanese lines first')
      return
    }
    try {
      const res = await api.post<{ cues: MediaCue[]; total: number }>(
        '/mining/parse',
        {
          raw_content: customRaw,
          format: 'auto',
        }
      )
      if (res.data?.cues) {
        setPresetCues(res.data.cues)
        setSelectedPreset({
          id: 'custom',
          title: customTitle || 'Custom Media Script',
          episode: 'Parsed with Automated OpenJLPT Matcher',
          media_type: customType,
          format: 'srt',
          cover_accent: 'from-violet-500/20 to-indigo-500/10',
          raw_content: customRaw,
          cues: res.data.cues,
        })
        setActiveTab('presets')
        toast.success(
          `Parsed ${res.data.total} timestamped lines & matched OpenJLPT N4/N3 vocabulary!`
        )
      }
    } catch {
      toast.error('Failed to parse script')
    }
  }

  const handleDownloadSrt = () => {
    if (!extractedSrt) return
    const blob = new Blob([extractedSrt], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${videoTitle || 'japanese_extracted'}.srt`
    a.click()
  }

  const activeVideoCue = videoCues[activeVideoCueIdx] || null
  const formatMMSS = (secs: number) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0')
    const s = String(secs % 60).padStart(2, '0')
    return `${m}:${s}`
  }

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

      <Main className='px-4 py-6 sm:px-6'>
        <div className='mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end'>
          <div className='space-y-1'>
            <h1 className='text-2xl font-bold tracking-tight text-foreground'>
              {isIndo
                ? 'Sentence Miner & Ekstraktor Audio Jepang'
                : 'Sentence Miner & Japanese Audio Extractor'}
            </h1>
            <p className='text-sm text-muted-foreground'>
              {isIndo
                ? 'Ekstrak dialog Bahasa Jepang dari video via SSE, cocokkan subtitle SRT/LRC dengan kosakata JLPT, dan simpan ke dek SRS.'
                : 'Transcribe Japanese dialogue from video via live SSE, parse SRT/LRC files, and mine sentences directly into your SRS deck.'}
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className='space-y-5'>
          <TabsList className='h-auto flex-wrap rounded-full border border-border/75 bg-card p-1'>
            <TabsTrigger
              value='video-extractor'
              className='gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground'
            >
              <Video size={15} weight='duotone' aria-hidden='true' />
              <span>
                {isIndo
                  ? `Ekstrak Video (${videoCues.length})`
                  : `Video Extractor (${videoCues.length})`}
              </span>
            </TabsTrigger>
            <TabsTrigger
              value='presets'
              className='gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground'
            >
              <Film size={15} weight='duotone' aria-hidden='true' />
              <span>
                {isIndo
                  ? `Preset Media (${presetCues.length})`
                  : `Media Presets (${presetCues.length})`}
              </span>
            </TabsTrigger>
            <TabsTrigger
              value='parser'
              className='gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground'
            >
              <FileText size={15} weight='duotone' aria-hidden='true' />
              <span>{isIndo ? 'Parser SRT / LRC' : 'SRT / LRC Parser'}</span>
            </TabsTrigger>
            <TabsTrigger
              value='saved'
              className='gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground'
            >
              <CheckCircle2 size={15} weight='duotone' aria-hidden='true' />
              <span>
                {isIndo
                  ? `Tersimpan (${minedHistory.length})`
                  : `Saved (${minedHistory.length})`}
              </span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: UPLOAD VIDEO + REAL-TIME SSE JAPANESE AUDIO EXTRACTOR */}
          <TabsContent value='video-extractor' className='space-y-5'>
            <Card className='rounded-2xl border-border/75 bg-card shadow-none'>
              <CardHeader className='pb-3'>
                <CardTitle className='flex items-center gap-2.5 text-base font-bold'>
                  <span className='flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-secondary-foreground'>
                    <Radio size={19} weight='duotone' aria-hidden='true' />
                  </span>
                  <span>
                    {isIndo
                      ? 'Ekstraktor Suara Bahasa Jepang (Faster-Whisper JA)'
                      : 'Japanese Speech Extractor (Faster-Whisper JA)'}
                  </span>
                </CardTitle>
                <CardDescription className='text-xs'>
                  {isIndo
                    ? 'Memindai suara percakapan Bahasa Jepang asli dari video secara real-time (SSE) tanpa bergantung pada softsub.'
                    : 'Transcribes Japanese dialogue directly from the video audio track via real-time SSE.'}
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                {/* Previously Uploaded Videos Quick Selector */}
                {uploadedVideos.length > 0 && (
                  <div className='rounded-lg border bg-muted/30 p-3'>
                    <div className='mb-2 text-xs font-semibold text-muted-foreground'>
                      {isIndo
                        ? 'Video yang Sudah Tersimpan di Server Lokal (Klik untuk pilih tanpa perlu upload ulang):'
                        : 'Saved Videos on Local Server (Click to select without re-uploading):'}
                    </div>
                    <div className='flex flex-wrap gap-2'>
                      {uploadedVideos.map((v) => (
                        <Button
                          key={v.media_filename}
                          size='sm'
                          variant={
                            activeMediaFilename === v.media_filename && !videoFile
                              ? 'default'
                              : 'outline'
                          }
                          className='h-8 text-xs'
                          onClick={() => {
                            setVideoFile(null)
                            setActiveMediaFilename(v.media_filename)
                            setActiveVideoUrl(v.media_url)
                            setVideoTitle(v.media_title)
                          }}
                        >
                          <Video className='mr-1.5 h-3.5 w-3.5' />
                          {v.media_title} ({(v.size_bytes / (1024 * 1024)).toFixed(0)} MB)
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-5'>
                  <div className='space-y-1.5 lg:col-span-2'>
                    <Label>
                      {isIndo
                        ? 'Upload Video Baru (Atau gunakan video terpilih di atas)'
                        : 'Upload New Video (Or use selected video above)'}
                    </Label>
                    <Input
                      type='file'
                      accept='video/*,audio/*,.mkv'
                      disabled={sseRunning}
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null
                        setVideoFile(f)
                        if (f) {
                          setVideoTitle(f.name.replace(/\.[^/.]+$/, ''))
                          setActiveVideoUrl(URL.createObjectURL(f))
                          setVideoCues([])
                        }
                      }}
                    />
                  </div>

                  <div className='space-y-1.5'>
                    <Label>{isIndo ? 'Judul Video / Episode' : 'Video Title'}</Label>
                    <Input
                      value={videoTitle}
                      disabled={sseRunning}
                      onChange={(e) => setVideoTitle(e.target.value)}
                      placeholder='e.g., Alqanime_StKana_02'
                    />
                  </div>

                  <div className='space-y-1.5'>
                    <div className='flex items-center justify-between'>
                      <Label>
                        {isIndo
                          ? `Mulai Detik (${formatMMSS(startSec)})`
                          : `Start Sec (${formatMMSS(startSec)})`}
                      </Label>
                      <button
                        type='button'
                        onClick={handleUseCurrentVideoTime}
                        className='flex items-center gap-1 text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400'
                        title='Ambil detik dari posisi player video di bawah saat ini'
                      >
                        <Crosshair className='h-3 w-3' />
                        {isIndo ? 'Posisi Video' : 'From Player'}
                      </button>
                    </div>
                    <Input
                      type='number'
                      min={0}
                      step={10}
                      value={startSec}
                      disabled={sseRunning}
                      onChange={(e) => setStartSec(Math.max(0, Number(e.target.value)))}
                    />
                  </div>

                  <div className='space-y-1.5'>
                    <Label>{isIndo ? 'Rentang Durasi Scraping' : 'Extraction Duration'}</Label>
                    <select
                      value={durationSec}
                      disabled={sseRunning}
                      onChange={(e) => setDurationSec(Number(e.target.value))}
                      className='flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40'
                    >
                      <option value={0}>Full Video (Seluruh Episode Penuh)</option>
                      <option value={600}>10 Menit dari titik mulai</option>
                      <option value={300}>5 Menit dari titik mulai</option>
                      <option value={180}>3 Menit dari titik mulai (Cepat)</option>
                      <option value={60}>1 Menit dari titik mulai (Tes Cepat)</option>
                    </select>
                  </div>
                </div>

                {/* Start / Stop SSE Action Buttons */}
                <div className='flex flex-wrap items-center gap-3'>
                  <Button
                    onClick={handleUploadAndStartSSE}
                    disabled={sseRunning || (!videoFile && !activeMediaFilename)}
                    className='bg-emerald-600 text-white hover:bg-emerald-700'
                  >
                    {sseRunning ? (
                      <>
                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                        {isIndo
                          ? `Sedang Scraping Bahasa Jepang via SSE (${sseProgress}%)...`
                          : `Streaming Japanese Extraction via SSE (${sseProgress}%)...`}
                      </>
                    ) : (
                      <>
                        <Upload className='mr-2 h-4 w-4' />
                        {isIndo
                          ? `Mulai Scraping Bahasa Jepang via SSE (Mulai ${formatMMSS(startSec)})`
                          : `Start Japanese SSE Extraction (From ${formatMMSS(startSec)})`}
                      </>
                    )}
                  </Button>

                  {sseRunning && (
                    <Button
                      variant='destructive'
                      onClick={handleStopSSE}
                    >
                      <Square className='mr-1.5 h-3.5 w-3.5 fill-current' />
                      {isIndo
                        ? `Hentikan & Gunakan ${videoCues.length} Kalimat`
                        : `Stop & Keep ${videoCues.length} Sentences`}
                    </Button>
                  )}
                </div>

                {/* LIVE SSE PROGRESS BAR & STATUS MONITOR */}
                {(sseRunning || sseProgress > 0 || sseMessage) && (
                  <div className='rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3.5'>
                    <div className='mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs'>
                      <div className='flex items-center gap-2 font-semibold'>
                        <span
                          className={`inline-block h-2.5 w-2.5 rounded-full ${
                            sseRunning
                              ? 'animate-ping bg-emerald-500'
                              : 'bg-emerald-500'
                          }`}
                        />
                        <span>
                          {sseRunning
                            ? 'SSE STREAMING AKTIF (Target: Bahasa Jepang / ja)'
                            : 'SSE STREAMING SELESAI'}
                        </span>
                        {sseStage && (
                          <Badge variant='outline' className='font-mono text-[10px]'>
                            Stage: {sseStage}
                          </Badge>
                        )}
                      </div>
                      <span className='font-mono font-bold text-emerald-600 dark:text-emerald-400'>
                        {sseProgress}% • {videoCues.length} Kalimat Jepang Masuk
                      </span>
                    </div>

                    <div className='h-2.5 w-full overflow-hidden rounded-full bg-secondary'>
                      <div
                        className='h-full bg-emerald-500 transition-all duration-300'
                        style={{ width: `${Math.min(100, sseProgress)}%` }}
                      />
                    </div>

                    <p className='mt-1.5 font-mono text-xs text-muted-foreground'>
                      {sseMessage}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Interactive Video Player + Live SSE Extracted Japanese Sentences */}
            {activeVideoUrl && (
              <div className='grid grid-cols-1 gap-4 lg:grid-cols-12'>
                {/* Left: Original Video Player */}
                <Card className='flex flex-col overflow-hidden lg:col-span-5'>
                  <CardHeader className='border-b bg-muted/30 p-3'>
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <div className='flex items-center gap-2'>
                        <Badge className='bg-emerald-600 text-white'>
                          ORIGINAL VIDEO VOICE
                        </Badge>
                        <span className='line-clamp-1 text-xs font-semibold'>
                          {videoTitle}
                        </span>
                      </div>
                      <div className='flex items-center gap-1.5'>
                        <Button
                          variant={loopSentence ? 'default' : 'outline'}
                          size='sm'
                          className='h-7 text-xs'
                          onClick={() => setLoopSentence(!loopSentence)}
                        >
                          <Repeat className='mr-1 h-3 w-3' />
                          {loopSentence ? 'Loop: ON' : 'Loop: OFF'}
                        </Button>
                        {extractedSrt && (
                          <Button
                            variant='outline'
                            size='sm'
                            className='h-7 text-xs'
                            onClick={handleDownloadSrt}
                          >
                            <Download className='mr-1 h-3 w-3' />
                            .SRT
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>

                  <div className='relative bg-black'>
                    <video
                      ref={videoPlayerRef}
                      src={activeVideoUrl}
                      controls
                      className='max-h-[340px] w-full'
                      onTimeUpdate={(e) => {
                        const curMs = e.currentTarget.currentTime * 1000
                        const matchIdx = videoCues.findIndex(
                          (c) => curMs >= c.start_time_ms && curMs <= c.end_time_ms
                        )
                        if (matchIdx !== -1 && matchIdx !== activeVideoCueIdx) {
                          setActiveVideoCueIdx(matchIdx)
                        }
                      }}
                    />
                  </div>

                  <CardContent className='space-y-2 border-t bg-muted/20 p-4'>
                    <div className='flex items-center justify-between'>
                      <span className='text-xs text-muted-foreground'>
                        {isIndo
                          ? 'Tips: Geser video ke adegan mana saja lalu klik tombol di kanan:'
                          : 'Tip: Scrub video to any scene and click:'}
                      </span>
                      <Button
                        size='sm'
                        variant='outline'
                        className='h-7 text-xs'
                        onClick={handleUseCurrentVideoTime}
                      >
                        <Crosshair className='mr-1 h-3 w-3 text-emerald-500' />
                        {isIndo
                          ? 'Set Mulai SSE dari Detik Video Ini'
                          : 'Set SSE Start from Current Time'}
                      </Button>
                    </div>

                    {activeVideoCue ? (
                      <div className='mt-2 rounded-lg border bg-background p-3'>
                        <div className='flex items-center justify-between text-xs text-muted-foreground'>
                          <span className='font-mono font-semibold text-emerald-600 dark:text-emerald-400'>
                            [{activeVideoCue.timestamp_label}]
                          </span>
                          <span>
                            Kalimat #{activeVideoCue.index} • {activeVideoCue.n4_n3_count}{' '}
                            Kosakata N4/N3
                          </span>
                        </div>
                        <p className='mt-1 text-lg font-bold'>{activeVideoCue.sentence}</p>
                        {(activeVideoCue.translation_id || activeVideoCue.translation) && (
                          <p className='mt-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400'>
                            🇮🇩 {activeVideoCue.translation_id || activeVideoCue.translation}
                          </p>
                        )}
                        {activeVideoCue.translation_en && (
                          <p className='text-xs font-medium text-sky-600 dark:text-sky-400'>
                            🇺🇸 {activeVideoCue.translation_en}
                          </p>
                        )}
                        <div className='mt-2 flex gap-2'>
                          <Button
                            size='sm'
                            variant='secondary'
                            className='flex-1'
                            onClick={() =>
                              handlePlayOriginalVideoCue(
                                activeVideoCue,
                                activeVideoCueIdx
                              )
                            }
                          >
                            <Play className='mr-1.5 h-3.5 w-3.5 fill-current text-emerald-500' />
                            {isIndo ? 'Putar Segmen Video Asli' : 'Play Video Segment'}
                          </Button>
                          <Button
                            size='sm'
                            className='flex-1'
                            onClick={() =>
                              handleMineToDeck(
                                activeVideoCue,
                                videoTitle,
                                activeMediaFilename
                              )
                            }
                          >
                            <PlusCircle className='mr-1.5 h-3.5 w-3.5' />
                            {isIndo ? 'Simpan + Suara Asli' : 'Mine + Original Voice'}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className='text-xs text-muted-foreground'>
                        {sseRunning
                          ? 'Menunggu kalimat Bahasa Jepang pertama masuk dari stream SSE...'
                          : 'Klik tombol "Mulai Scraping Bahasa Jepang via SSE" di atas untuk mulai mengekstrak kalimat Jepang dari video ini.'}
                      </p>
                    )}
                  </CardContent>
                </Card>

                {/* Right: Live SSE Extracted Japanese Sentences List */}
                <Card className='flex flex-col lg:col-span-7'>
                  <CardHeader className='border-b p-4 pb-3'>
                    <div className='flex items-center justify-between'>
                      <div>
                        <CardTitle className='text-base'>
                          {isIndo
                            ? `Kalimat Bahasa Jepang Hasil Scraping SSE (${videoCues.length} Kalimat)`
                            : `Live SSE Extracted Japanese Sentences (${videoCues.length})`}
                        </CardTitle>
                        <CardDescription>
                          {isIndo
                            ? 'Kalimat muncul satu per satu secara real-time saat AI Faster-Whisper mendeteksi dialog Bahasa Jepang di video kamu'
                            : 'Sentences appear one by one in real time via SSE as Faster-Whisper transcribes Japanese dialogue'}
                        </CardDescription>
                      </div>
                      {sseRunning && (
                        <Badge className='animate-pulse bg-emerald-600 text-white'>
                          LIVE SSE...
                        </Badge>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className='max-h-[480px] space-y-2.5 overflow-y-auto p-3'>
                    {videoCues.length === 0 ? (
                      <div className='flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center'>
                        {sseRunning ? (
                          <>
                            <Loader2 className='h-9 w-9 animate-spin text-emerald-500' />
                            <h4 className='mt-3 font-bold'>
                              {isIndo
                                ? 'Sedang Memindai Dialog Bahasa Jepang via SSE...'
                                : 'Scanning Japanese Dialogue via SSE...'}
                            </h4>
                            <p className='mt-1 max-w-md text-xs text-muted-foreground'>
                              {sseMessage}
                            </p>
                          </>
                        ) : (
                          <>
                            <Radio className='h-9 w-9 text-muted-foreground' />
                            <h4 className='mt-3 font-bold'>
                              {isIndo
                                ? 'Belum Ada Kalimat yang Diekstrak dari Video Ini'
                                : 'No Sentences Extracted Yet'}
                            </h4>
                            <p className='mt-1 max-w-md text-xs text-muted-foreground'>
                              {isIndo
                                ? 'Pilih detik mulai (atau geser video ke adegan percakapan lalu klik "Posisi Video") dan klik tombol hijau "Mulai Scraping Bahasa Jepang via SSE" di atas.'
                                : 'Click "Start Japanese SSE Extraction" above to begin real-time Japanese speech extraction.'}
                            </p>
                          </>
                        )}
                      </div>
                    ) : (
                      videoCues.map((cue, idx) => (
                        <div
                          key={`${cue.index}-${cue.start_time_ms}`}
                          className={`rounded-xl border p-3 transition-all ${
                            activeVideoCueIdx === idx
                              ? 'border-2 border-emerald-500 bg-emerald-500/5'
                              : 'hover:border-muted-foreground/40'
                          }`}
                        >
                          <div className='flex flex-col justify-between gap-2 sm:flex-row sm:items-start'>
                            <div className='space-y-1'>
                              <div className='flex flex-wrap items-center gap-2'>
                                <Button
                                  size='sm'
                                  variant='secondary'
                                  className='h-7 gap-1.5 bg-emerald-500/15 font-mono text-xs text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                                  onClick={() => handlePlayOriginalVideoCue(cue, idx)}
                                >
                                  <Play className='h-3 w-3 fill-current' />
                                  [{cue.timestamp_label}]
                                </Button>

                                {cue.clip_audio_url && (
                                  <Button
                                    size='sm'
                                    variant='outline'
                                    className='h-7 gap-1 text-xs'
                                    onClick={() =>
                                      playOriginalMediaClip(cue.clip_audio_url!)
                                    }
                                    title='Putar potongan file audio WAV asli dari video ini'
                                  >
                                    <Volume2 className='h-3.5 w-3.5 text-emerald-500' />
                                    {isIndo ? 'Suara Asli (.wav)' : 'Original Clip'}
                                  </Button>
                                )}

                                <Badge variant='outline' className='text-[11px]'>
                                  {cue.n4_n3_count} N4/N3
                                </Badge>

                                {/* Source Indicator Badge: Softsub vs Hardsub */}
                                {cue.source_type === 'softsub' ? (
                                  <Badge
                                    variant='outline'
                                    className='gap-1 border-emerald-500/40 bg-emerald-500/10 text-[11px] font-medium text-emerald-700 dark:text-emerald-300'
                                  >
                                    <CheckCircle2 className='h-3 w-3' />
                                    Softsub
                                  </Badge>
                                ) : (
                                  <Badge
                                    variant='outline'
                                    className='gap-1 border-amber-500/40 bg-amber-500/10 text-[11px] font-medium text-amber-700 dark:text-amber-300'
                                  >
                                    <AlertTriangle className='h-3 w-3' />
                                    {isIndo ? 'Hardsub • Cek Teks' : 'Hardsub • Verify'}
                                  </Badge>
                                )}

                                {cue.is_edited && (
                                  <Badge
                                    variant='outline'
                                    className='gap-1 border-sky-500/40 bg-sky-500/10 text-[11px] font-medium text-sky-700 dark:text-sky-300'
                                  >
                                    <CheckCircle2 className='h-3 w-3' />
                                    {isIndo ? 'Dikoreksi' : 'Edited'}
                                  </Badge>
                                )}

                                {cue.translation_provider && (
                                  <Badge
                                    variant='secondary'
                                    className='text-[10px] font-mono text-sky-600 dark:text-sky-400'
                                  >
                                    {cue.translation_provider}
                                  </Badge>
                                )}
                              </div>

                              {editingCueIdx === idx ? (
                                <div className='mt-2 space-y-2 rounded-lg border border-emerald-500/40 bg-background p-2.5'>
                                  <div className='space-y-1'>
                                    <Label className='text-[11px] text-muted-foreground'>
                                      {isIndo
                                        ? 'Edit Teks Bahasa Jepang (Enter untuk simpan & tokenisasi ulang):'
                                        : 'Edit Japanese Text (Press Enter to save & re-tokenize):'}
                                    </Label>
                                    <Input
                                      value={editSentenceText}
                                      onChange={(e) =>
                                        setEditSentenceText(e.target.value)
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault()
                                          handleSaveQuickEdit(idx)
                                        } else if (e.key === 'Escape') {
                                          handleCancelQuickEdit()
                                        }
                                      }}
                                      className='h-8 font-bold'
                                      autoFocus
                                    />
                                  </div>
                                  <div className='space-y-1'>
                                    <Label className='text-[11px] text-muted-foreground'>
                                      {isIndo
                                        ? 'Edit Terjemahan Bahasa Indonesia:'
                                        : 'Edit Indonesian Translation:'}
                                    </Label>
                                    <Input
                                      value={editTranslationIdText}
                                      onChange={(e) =>
                                        setEditTranslationIdText(e.target.value)
                                      }
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault()
                                          handleSaveQuickEdit(idx)
                                        } else if (e.key === 'Escape') {
                                          handleCancelQuickEdit()
                                        }
                                      }}
                                      className='h-8 text-xs'
                                    />
                                  </div>
                                  <div className='flex items-center gap-2 pt-1'>
                                    <Button
                                      size='sm'
                                      className='h-7 gap-1 bg-emerald-600 text-xs text-white hover:bg-emerald-700'
                                      disabled={savingCueEdit}
                                      onClick={() => handleSaveQuickEdit(idx)}
                                    >
                                      <Check className='h-3.5 w-3.5' />
                                      {isIndo
                                        ? 'Simpan & Tokenisasi Ulang'
                                        : 'Save & Re-tokenize'}
                                    </Button>
                                    <Button
                                      size='sm'
                                      variant='ghost'
                                      className='h-7 gap-1 text-xs'
                                      onClick={handleCancelQuickEdit}
                                    >
                                      <X className='h-3.5 w-3.5' />
                                      {isIndo ? 'Batal' : 'Cancel'}
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className='flex items-center gap-1.5'>
                                    <p className='text-base font-bold'>
                                      {cue.sentence}
                                    </p>
                                    <Button
                                      variant='ghost'
                                      size='icon'
                                      className='h-6 w-6 text-muted-foreground hover:text-foreground'
                                      title={
                                        isIndo
                                          ? 'Quick-Edit teks Jepang & terjemahan'
                                          : 'Quick-Edit Japanese text & translation'
                                      }
                                      onClick={() =>
                                        handleStartQuickEdit(cue, idx)
                                      }
                                    >
                                      <Pencil className='h-3.5 w-3.5' />
                                    </Button>
                                  </div>
                                  {(cue.translation_id || cue.translation) && (
                                    <div className='flex items-center gap-1.5'>
                                      <p className='text-xs font-medium text-emerald-600 dark:text-emerald-400'>
                                        ID: {cue.translation_id || cue.translation}
                                      </p>
                                      <Button
                                        variant='ghost'
                                        size='icon'
                                        className='h-5 w-5 text-muted-foreground hover:text-foreground'
                                        title={
                                          isIndo
                                            ? 'Edit terjemahan'
                                            : 'Edit translation'
                                        }
                                        onClick={() =>
                                          handleStartQuickEdit(cue, idx)
                                        }
                                      >
                                        <Pencil className='h-3 w-3' />
                                      </Button>
                                    </div>
                                  )}
                                  {cue.translation_en && (
                                    <p className='text-xs font-medium text-sky-600 dark:text-sky-400'>
                                      EN: {cue.translation_en}
                                    </p>
                                  )}
                                </>
                              )}
                            </div>

                            <Button
                              size='sm'
                              className='shrink-0'
                              onClick={() =>
                                handleMineToDeck(
                                  cue,
                                  videoTitle,
                                  activeMediaFilename
                                )
                              }
                            >
                              <PlusCircle className='mr-1.5 h-3.5 w-3.5' />
                              {isIndo ? 'Mine + Suara Asli' : 'Mine Original Voice'}
                            </Button>
                          </div>

                          {cue.matched_vocab && cue.matched_vocab.length > 0 && (
                            <div className='mt-2 flex flex-wrap gap-1.5 border-t pt-2'>
                              {cue.matched_vocab.map((tok) => (
                                <div
                                  key={`${tok.vocab_id}-${tok.start_idx}`}
                                  className='flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs'
                                >
                                  <Badge className='h-4 px-1 text-[10px]'>
                                    {tok.level}
                                  </Badge>
                                  <span className='font-bold'>
                                    {tok.surface && tok.surface !== tok.word
                                      ? `${tok.surface} (${tok.word})`
                                      : tok.word}
                                  </span>
                                  <span className='text-emerald-600 dark:text-emerald-400'>
                                    [{tok.reading}]
                                  </span>
                                  <span className='text-muted-foreground'>
                                    {tr(tok.meanings.slice(0, 3).join('; '))}
                                  </span>
                                  <Button
                                    variant='ghost'
                                    size='icon'
                                    className='h-5 w-5 text-emerald-600'
                                    title={`Simpan "${tok.word}" dengan potongan suara asli video [${cue.timestamp_label}] ke SRS Flashcard`}
                                    onClick={() =>
                                      handleMineToDeck(
                                        cue,
                                        videoTitle,
                                        activeMediaFilename,
                                        tok.word
                                      )
                                    }
                                  >
                                    <PlusCircle className='h-3.5 w-3.5' />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          {/* TAB 2: SAMPLE ANIME & SONG PRESETS */}
          <TabsContent value='presets' className='space-y-4'>
            <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
              {presets.map((p) => (
                <Card
                  key={p.id}
                  onClick={() => {
                    setSelectedPreset(p)
                    setPresetCues(p.cues)
                  }}
                  className={`cursor-pointer bg-gradient-to-br ${p.cover_accent} transition-all hover:border-violet-500/60 ${
                    selectedPreset?.id === p.id
                      ? 'border-2 border-violet-500 shadow-sm'
                      : ''
                  }`}
                >
                  <CardHeader className='p-4 pb-2'>
                    <div className='flex items-center justify-between'>
                      <Badge variant='secondary' className='gap-1 text-xs'>
                        {p.media_type === 'music' ? (
                          <Music className='h-3 w-3 text-pink-500' />
                        ) : (
                          <Film className='h-3 w-3 text-violet-500' />
                        )}
                        {p.format.toUpperCase()}
                      </Badge>
                      <span className='text-xs font-medium text-muted-foreground'>
                        {p.cues.length} Cues
                      </span>
                    </div>
                    <CardTitle className='mt-1.5 line-clamp-1 text-base'>
                      {p.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className='p-4 pt-0 text-xs text-muted-foreground'>
                    {p.episode}
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className='space-y-3'>
              {presetCues.map((cue) => (
                <Card key={`${cue.index}-${cue.start_time_ms}`}>
                  <CardContent className='p-4'>
                    <div className='flex flex-col justify-between gap-3 sm:flex-row sm:items-start'>
                      <div className='space-y-2'>
                        <div className='flex flex-wrap items-center gap-2'>
                          <Badge variant='secondary' className='font-mono text-xs'>
                            [{cue.timestamp_label}]
                          </Badge>
                          <Badge variant='outline' className='text-xs'>
                            <Sparkles className='mr-1 h-3 w-3 text-emerald-500' />
                            {cue.n4_n3_count} N4/N3 Terms Matched
                          </Badge>
                        </div>
                        <p className='text-lg font-bold tracking-wide'>{cue.sentence}</p>
                        {cue.translation && (
                          <p className='text-sm text-muted-foreground'>
                            {tr(cue.translation)}
                          </p>
                        )}
                      </div>

                      <div className='flex shrink-0 items-center gap-2'>
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() => speakJapaneseWithVoicevox(cue.sentence)}
                        >
                          <Volume2 className='mr-1.5 h-3.5 w-3.5 text-violet-500' />
                          Play Audio
                        </Button>
                        <Button
                          size='sm'
                          onClick={() =>
                            handleMineToDeck(
                              cue,
                              selectedPreset?.title || 'Anime Preset',
                              ''
                            )
                          }
                        >
                          <PlusCircle className='mr-1.5 h-3.5 w-3.5' />
                          Mine Sentence
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* TAB 3: MANUAL PARSER */}
          <TabsContent value='parser'>
            <Card>
              <CardHeader>
                <CardTitle>
                  Parse Custom Anime Subtitles (.srt) or Song Lyrics (.lrc)
                </CardTitle>
                <CardDescription>
                  Paste raw subtitle/lyric content to extract timestamps and match OpenJLPT N4/N3 vocabulary
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <div className='space-y-1'>
                    <Label>Media Title / Anime Episode / Song</Label>
                    <Input
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder='e.g., Attack on Titan Ep 01'
                    />
                  </div>
                  <div className='space-y-1'>
                    <Label>Media Type</Label>
                    <select
                      value={customType}
                      onChange={(e) =>
                        setCustomType(e.target.value as 'anime' | 'music')
                      }
                      className='flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs'
                    >
                      <option value='anime'>Anime Subtitle (.srt / .ass)</option>
                      <option value='music'>Japanese Song Lyrics (.lrc)</option>
                    </select>
                  </div>
                </div>

                <div className='space-y-1'>
                  <Label>Subtitle (.srt) or Lyric (.lrc) Content</Label>
                  <Textarea
                    rows={8}
                    className='font-mono text-xs'
                    value={customRaw}
                    onChange={(e) => setCustomRaw(e.target.value)}
                  />
                </div>

                <Button onClick={handleParseCustom}>
                  <FileText className='mr-1.5 h-4 w-4' />
                  Parse Timestamps & Run OpenJLPT Vocabulary Matcher
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: SAVED MINED HISTORY */}
          <TabsContent value='saved'>
            <Card>
              <CardHeader>
                <CardTitle>Mined Immersion Sentences in Your Study Database</CardTitle>
                <CardDescription>
                  All extracted anime & video sentences linked to original audio timestamps in local SQLite
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-3'>
                {minedHistory.map((m) => (
                  <div
                    key={m.id}
                    className='flex flex-col justify-between gap-3 rounded-lg border p-3 sm:flex-row sm:items-center'
                  >
                    <div className='space-y-1'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <Badge variant='secondary'>{m.media_title}</Badge>
                        <Badge variant='outline' className='font-mono text-xs'>
                          <Clock className='mr-1 h-3 w-3' />
                          {m.timestamp_label}
                        </Badge>
                        <Badge>{m.target_level}</Badge>
                        {m.audio_url && (
                          <Badge className='bg-emerald-600 text-white'>
                            Suara Asli Video (.wav)
                          </Badge>
                        )}
                        <span className='flex items-center gap-1 text-xs text-emerald-600'>
                          <CheckCircle2 className='h-3 w-3' /> Linked to SRS Deck
                        </span>
                      </div>
                      <p className='font-bold'>{m.sentence}</p>
                      {m.translation && (
                        <p className='text-xs text-muted-foreground'>
                          {tr(m.translation)}
                        </p>
                      )}
                    </div>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => {
                        if (m.audio_url) {
                          playOriginalMediaClip(m.audio_url)
                        } else {
                          speakJapaneseWithVoicevox(m.sentence)
                        }
                      }}
                    >
                      <Volume2 className='mr-1.5 h-3.5 w-3.5 text-emerald-500' />
                      {m.audio_url
                        ? isIndo
                          ? 'Putar Suara Asli Video'
                          : 'Play Original Video Voice'
                        : 'Play Audio'}
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </Main>
    </>
  )
}
