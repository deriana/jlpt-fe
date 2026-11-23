import { useEffect, useRef, useState } from 'react'
import {
  Film,
  Music,
  Play,
  PlusCircle,
  Sparkles,
  Volume2,
  Clock,
  Upload,
  CheckCircle2,
  FileText,
  Video,
  Repeat,
  Download,
  Loader2,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { VoicevoxToolbar } from '@/components/voicevox-toolbar'
import {
  api,
  type MediaCue,
  type MediaPreset,
  type MinedSentence,
  type VideoExtractionResult,
  playOriginalMediaClip,
  speakJapaneseWithVoicevox,
  useAppLanguage,
} from '@/lib/jlpt-api'

const FALLBACK_PRESETS: MediaPreset[] = [
  {
    id: 'frieren-ep01',
    title: '葬送のフリーレン (Sousou no Frieren)',
    episode: "Episode 01 - The Journey's End (.srt)",
    media_type: 'anime',
    format: 'srt',
    cover_accent: 'from-emerald-500/20 to-teal-500/10',
    raw_content: '',
    cues: [
      {
        index: 1,
        start_time_ms: 14200,
        end_time_ms: 19800,
        timestamp_label: '00:14.20 - 00:19.80',
        sentence:
          '人間の寿命は短いってわかっていたのに、どうして私はもっと知ろうとしなかったんだろう。',
        translation:
          "Even though I knew human lifespans are short, why didn't I try to get to know him better?",
        matched_vocab: [
          {
            vocab_id: 'n3-1',
            surface: '人間',
            word: '人間',
            reading: 'にんげん',
            romaji: 'ningen',
            meanings: ['human being', 'person'],
            level: 'N3',
            pos: ['n'],
            start_idx: 0,
            end_idx: 2,
          },
          {
            vocab_id: 'n4-2',
            surface: '短い',
            word: '短い',
            reading: 'みじかい',
            romaji: 'mijikai',
            meanings: ['short', 'brief'],
            level: 'N4',
            pos: ['adj-i'],
            start_idx: 6,
            end_idx: 8,
          },
        ],
        n4_n3_count: 2,
        coverage_rate: 84.5,
      },
    ],
  },
]

export function Apps() {
  const { tr, isIndo } = useAppLanguage()
  const [activeTab, setActiveTab] = useState<string>('video-extractor')
  const [presets, setPresets] = useState<MediaPreset[]>(FALLBACK_PRESETS)
  const [selectedPreset, setSelectedPreset] = useState<MediaPreset>(FALLBACK_PRESETS[0])
  const [cues, setCues] = useState<MediaCue[]>(FALLBACK_PRESETS[0].cues)
  const [activeCueIndex, setActiveCueIndex] = useState<number>(0)
  const [minedHistory, setMinedHistory] = useState<MinedSentence[]>([])

  // Video Upload & Automatic Subtitle/Timestamp Extraction State
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoTitle, setVideoTitle] = useState<string>('')
  const [extractingVideo, setExtractingVideo] = useState<boolean>(false)
  const [uploadedMediaFilename, setUploadedMediaFilename] = useState<string>('')
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string>('')
  const [extractedSrt, setExtractedSrt] = useState<string>('')
  const [extractionMethod, setExtractionMethod] = useState<string>('')
  const [loopSentence, setLoopSentence] = useState<boolean>(false)

  const videoPlayerRef = useRef<HTMLVideoElement | null>(null)
  const segmentStopTimerRef = useRef<number | null>(null)

  // Custom Manual Parser State
  const [customTitle, setCustomTitle] = useState('Custom Anime / Song Script')
  const [customType, setCustomType] = useState<'anime' | 'music'>('anime')
  const [customRaw, setCustomRaw] = useState(
    `1\n00:00:12,500 --> 00:00:17,200\n諦めなければ、きっと私たちの音楽がみんなに届くはずだよ！\nIf we don't give up, our music will surely reach everyone!\n\n2\n00:00:19,000 --> 00:00:24,100\n明日の約束を忘れないうちに準備しよう。\nLet's prepare before we forget tomorrow's promise.`
  )

  const loadData = async () => {
    try {
      const [pRes, mRes] = await Promise.all([
        api.get<MediaPreset[]>('/mining/presets'),
        api.get<MinedSentence[]>('/mining/sentences'),
      ])
      if (pRes.data?.length) {
        setPresets(pRes.data)
        setSelectedPreset(pRes.data[0])
        setCues(pRes.data[0].cues)
      }
      if (mRes.data) {
        setMinedHistory(mRes.data)
      }
    } catch {
      // Offline starter presets ready
    }
  }

  useEffect(() => {
    loadData()
    return () => {
      if (segmentStopTimerRef.current) {
        window.clearInterval(segmentStopTimerRef.current)
      }
    }
  }, [])

  const handleSelectPreset = (p: MediaPreset) => {
    setSelectedPreset(p)
    setCues(p.cues)
    setUploadedMediaFilename('')
    setUploadedVideoUrl('')
    setActiveCueIndex(0)
    setActiveTab('miner')
  }

  // Upload Video -> Auto-Extract Timestamp per Sentence & Original Video Audio Clips
  const handleUploadAndExtractVideo = async () => {
    if (!videoFile) {
      toast.error(
        isIndo
          ? 'Pilih file video (.mp4 / .mkv / .webm) terlebih dahulu!'
          : 'Please select a video file first!'
      )
      return
    }

    // Also create a fast local blob URL for instant <video> playback in browser
    const localBlobUrl = URL.createObjectURL(videoFile)
    setUploadedVideoUrl(localBlobUrl)
    setExtractingVideo(true)

    try {
      const formData = new FormData()
      formData.append('video', videoFile)
      formData.append(
        'title',
        videoTitle.trim() || videoFile.name.replace(/\.[^/.]+$/, '')
      )

      const res = await api.post<VideoExtractionResult>(
        '/mining/extract-video',
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 180000, // Allow up to 3 mins for longer video Whisper ASR transcription
        }
      )

      if (res.data) {
        setUploadedMediaFilename(res.data.media_filename)
        setUploadedVideoUrl(localBlobUrl || res.data.media_url)
        setExtractedSrt(res.data.srt_content)
        setExtractionMethod(res.data.extraction_method)
        setCues(res.data.cues || [])
        setActiveCueIndex(0)
        setSelectedPreset({
          id: res.data.media_filename,
          title: res.data.media_title,
          episode: `Original Video Voice (${res.data.extraction_method})`,
          media_type: 'anime',
          format: 'srt',
          cover_accent: 'from-emerald-500/20 to-sky-500/10',
          raw_content: res.data.srt_content,
          cues: res.data.cues || [],
        })
        toast.success(
          isIndo
            ? `Berhasil mengekstrak ${res.data.cues.length} kalimat + timestamp & suara asli video!`
            : `Extracted ${res.data.cues.length} timestamped sentences with original video voice!`
        )
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Failed to extract video subtitles'
      toast.error(msg)
    } finally {
      setExtractingVideo(false)
    }
  }

  // Play the EXACT sentence timestamp on the Original Video Player (or original FFmpeg audio slice!)
  const handlePlayOriginalCueTimestamp = async (cue: MediaCue, idx: number) => {
    setActiveCueIndex(idx)

    if (segmentStopTimerRef.current) {
      window.clearInterval(segmentStopTimerRef.current)
      segmentStopTimerRef.current = null
    }

    // 1. If the original video player is active on page, seek to start_time_ms and play original video + voice!
    if (uploadedVideoUrl && videoPlayerRef.current) {
      const video = videoPlayerRef.current
      const startSec = Math.max(0, cue.start_time_ms / 1000)
      const endSec = Math.max(startSec + 1.2, cue.end_time_ms / 1000)

      video.currentTime = startSec
      await video.play()

      segmentStopTimerRef.current = window.setInterval(() => {
        if (!videoPlayerRef.current) return
        if (videoPlayerRef.current.currentTime >= endSec) {
          if (loopSentence) {
            videoPlayerRef.current.currentTime = startSec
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

    // 2. If cue has a direct FFmpeg-sliced original audio URL from the uploaded video, play that original voice clip!
    if (cue.clip_audio_url) {
      await playOriginalMediaClip(cue.clip_audio_url)
      return
    }

    // 3. Fallback only for text-only mock presets without a video file
    await speakJapaneseWithVoicevox(cue.sentence)
  }

  const handleMineToDeck = async (cue: MediaCue, targetWord?: string) => {
    try {
      const res = await api.post('/mining/sentences', {
        media_title: selectedPreset.title,
        media_type: selectedPreset.media_type,
        media_filename: uploadedMediaFilename,
        sentence: cue.sentence,
        translation: cue.translation || '',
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
        setCues(res.data.cues)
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
        setActiveTab('miner')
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
    a.download = `${selectedPreset.title || 'extracted'}.srt`
    a.click()
  }

  const activeCue = cues[activeCueIndex] || null

  return (
    <>
      <Header>
        <div className='me-auto flex items-center gap-2'>
          <Film className='h-5 w-5 text-violet-500' />
          <span className='font-bold'>
            Video Subtitle Extractor & Sentence Miner (Original Video Voice)
          </span>
        </div>
        <VoicevoxToolbar />
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>

      <Main>
        <div className='mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>
              {isIndo
                ? 'Upload Video → Auto-Extract Timestamp, Subtitle & Suara Asli Video'
                : 'Video Upload → Auto-Extract Sentence Timestamps, Subtitles & Original Voice'}
            </h1>
            <p className='text-sm text-muted-foreground'>
              {isIndo
                ? 'Ekstrak otomatis per kalimat dengan FFmpeg + Local Faster-Whisper, putar suara asli dari video, dan simpan potongan audio asli ke Flashcard SRS'
                : 'Automatically extract sentence timestamps via FFmpeg + Local Faster-Whisper and study with the original video voice'}
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className='space-y-4'>
          <TabsList>
            <TabsTrigger value='video-extractor' className='gap-1.5'>
              <Video className='h-3.5 w-3.5 text-emerald-500' />
              {isIndo
                ? '1. Upload Video & Ekstrak Subtitle (Suara Asli)'
                : '1. Upload Video & Auto-Extract (Original Voice)'}
            </TabsTrigger>
            <TabsTrigger value='miner'>
              {isIndo
                ? `2. Daftar Kalimat & Timestamp (${cues.length})`
                : `2. Timestamped Sentence Miner (${cues.length})`}
            </TabsTrigger>
            <TabsTrigger value='parser'>
              {isIndo ? '3. Input Manual .SRT / .LRC' : '3. Manual .SRT / .LRC Parser'}
            </TabsTrigger>
            <TabsTrigger value='saved'>
              {isIndo
                ? `4. Riwayat Kalimat Tersimpan (${minedHistory.length})`
                : `4. Saved Mined History (${minedHistory.length})`}
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: UPLOAD VIDEO -> AUTO EXTRACT SUBTITLE & ORIGINAL VOICE */}
          <TabsContent value='video-extractor' className='space-y-4'>
            <Card className='border-2 border-emerald-500/40 bg-gradient-to-br from-emerald-500/5 via-background to-sky-500/5'>
              <CardHeader>
                <CardTitle className='flex items-center gap-2 text-lg'>
                  <Video className='h-5 w-5 text-emerald-500' />
                  {isIndo
                    ? 'Upload Video Anime / Klip Belajar (.mp4, .mkv, .webm, .mov)'
                    : 'Upload Anime / Study Video (.mp4, .mkv, .webm, .mov)'}
                </CardTitle>
                <CardDescription>
                  {isIndo
                    ? 'Sistem akan mengekstrak subtitle bawaan (jika ada) atau melakukan transkripsi AI lokal (Faster-Whisper offline) menjadi timestamp per kalimat, lalu memotong SUARA ASLI dari video tersebut untuk setiap flashcard!'
                    : 'Extracts embedded softsubs or runs offline Faster-Whisper AI transcription, slicing the original video voice for every sentence!'}
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='grid gap-4 sm:grid-cols-3'>
                  <div className='space-y-1.5'>
                    <Label>
                      {isIndo ? 'Pilih File Video / Audio' : 'Select Video / Audio File'}
                    </Label>
                    <Input
                      type='file'
                      accept='video/*,audio/*,.mkv'
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null
                        setVideoFile(f)
                        if (f && !videoTitle) {
                          setVideoTitle(f.name.replace(/\.[^/.]+$/, ''))
                        }
                      }}
                    />
                  </div>
                  <div className='space-y-1.5'>
                    <Label>
                      {isIndo ? 'Judul Anime / Episode / Video' : 'Video / Episode Title'}
                    </Label>
                    <Input
                      placeholder='e.g., Sousou no Frieren Ep 02 Clip'
                      value={videoTitle}
                      onChange={(e) => setVideoTitle(e.target.value)}
                    />
                  </div>
                  <div className='flex items-end'>
                    <Button
                      onClick={handleUploadAndExtractVideo}
                      disabled={extractingVideo || !videoFile}
                      className='w-full bg-emerald-600 text-white hover:bg-emerald-700'
                    >
                      {extractingVideo ? (
                        <>
                          <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                          {isIndo
                            ? 'Mengekstrak Timestamp & Suara Asli...'
                            : 'Extracting Timestamps & Voice...'}
                        </>
                      ) : (
                        <>
                          <Upload className='mr-2 h-4 w-4' />
                          {isIndo
                            ? 'Ekstrak Video Jadi Timestamp Per Kalimat'
                            : 'Extract Video to Sentence Timestamps'}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Interactive Video Player + Synchronized Subtitle List */}
            {uploadedVideoUrl && (
              <div className='grid grid-cols-1 gap-4 lg:grid-cols-12'>
                {/* Left: Original Video Player with Live Subtitle Overlay */}
                <Card className='flex flex-col overflow-hidden lg:col-span-5'>
                  <CardHeader className='border-b bg-muted/30 p-3'>
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <div className='flex items-center gap-2'>
                        <Badge className='bg-emerald-600 text-white'>
                          ORIGINAL VIDEO VOICE
                        </Badge>
                        {extractionMethod && (
                          <Badge variant='outline' className='font-mono text-[11px]'>
                            {extractionMethod}
                          </Badge>
                        )}
                      </div>
                      <div className='flex items-center gap-1.5'>
                        <Button
                          variant={loopSentence ? 'default' : 'outline'}
                          size='sm'
                          className='h-7 text-xs'
                          onClick={() => setLoopSentence(!loopSentence)}
                          title='Ulangi kalimat yang sedang dipilih secara otomatis (Shadowing Mode)'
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
                      src={uploadedVideoUrl}
                      controls
                      className='max-h-[340px] w-full'
                      onTimeUpdate={(e) => {
                        const curMs = e.currentTarget.currentTime * 1000
                        const matchIdx = cues.findIndex(
                          (c) => curMs >= c.start_time_ms && curMs <= c.end_time_ms
                        )
                        if (matchIdx !== -1 && matchIdx !== activeCueIndex) {
                          setActiveCueIndex(matchIdx)
                        }
                      }}
                    />
                  </div>

                  {/* Live Subtitle Banner below Video */}
                  {activeCue && (
                    <CardContent className='space-y-1.5 border-t bg-muted/20 p-4'>
                      <div className='flex items-center justify-between text-xs text-muted-foreground'>
                        <span className='font-mono font-semibold text-emerald-600 dark:text-emerald-400'>
                          [{activeCue.timestamp_label}]
                        </span>
                        <span>
                          Kalimat #{activeCue.index} • {activeCue.n4_n3_count} Kosakata N4/N3
                        </span>
                      </div>
                      <p className='text-lg font-bold'>{activeCue.sentence}</p>
                      {activeCue.translation && (
                        <p className='text-xs text-muted-foreground'>
                          {tr(activeCue.translation)}
                        </p>
                      )}
                      <div className='flex gap-2 pt-2'>
                        <Button
                          size='sm'
                          variant='secondary'
                          className='flex-1'
                          onClick={() =>
                            handlePlayOriginalCueTimestamp(activeCue, activeCueIndex)
                          }
                        >
                          <Play className='mr-1.5 h-3.5 w-3.5 fill-current text-emerald-500' />
                          {isIndo ? 'Putar Segmen Video Asli' : 'Play Video Segment'}
                        </Button>
                        <Button
                          size='sm'
                          className='flex-1'
                          onClick={() => handleMineToDeck(activeCue)}
                        >
                          <PlusCircle className='mr-1.5 h-3.5 w-3.5' />
                          {isIndo
                            ? 'Simpan ke Flashcard (Suara Asli)'
                            : 'Mine with Original Voice'}
                        </Button>
                      </div>
                    </CardContent>
                  )}
                </Card>

                {/* Right: Extracted Timestamped Sentences List */}
                <Card className='flex flex-col lg:col-span-7'>
                  <CardHeader className='border-b p-4 pb-3'>
                    <CardTitle className='text-base'>
                      {isIndo
                        ? `Hasil Ekstraksi Timestamp Per Kalimat (${cues.length} Kalimat)`
                        : `Extracted Sentence Timestamps (${cues.length} Sentences)`}
                    </CardTitle>
                    <CardDescription>
                      {isIndo
                        ? 'Klik tombol timestamp untuk memutar suara asli video pada kalimat tersebut, atau klik kosakata N4/N3 untuk menyimpannya beserta potongan suara asli video ke SRS Flashcard'
                        : 'Click any timestamp to play the exact sentence in the original video voice'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className='max-h-[480px] space-y-2.5 overflow-y-auto p-3'>
                    {cues.map((cue, idx) => (
                      <div
                        key={`${cue.index}-${cue.start_time_ms}`}
                        className={`rounded-xl border p-3 transition-all ${
                          activeCueIndex === idx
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
                                onClick={() => handlePlayOriginalCueTimestamp(cue, idx)}
                              >
                                <Play className='h-3 w-3 fill-current' />
                                [{cue.timestamp_label}]
                              </Button>

                              {cue.clip_audio_url && (
                                <Button
                                  size='sm'
                                  variant='outline'
                                  className='h-7 gap-1 text-xs'
                                  onClick={() => playOriginalMediaClip(cue.clip_audio_url!)}
                                  title='Putar potongan file audio WAV asli dari video ini'
                                >
                                  <Volume2 className='h-3.5 w-3.5 text-emerald-500' />
                                  {isIndo ? 'Suara Asli (.wav)' : 'Original Clip'}
                                </Button>
                              )}

                              <Badge variant='outline' className='text-[11px]'>
                                {cue.n4_n3_count} N4/N3
                              </Badge>
                            </div>

                            <p className='text-base font-bold'>{cue.sentence}</p>
                            {cue.translation && (
                              <p className='text-xs text-muted-foreground'>
                                {tr(cue.translation)}
                              </p>
                            )}
                          </div>

                          <Button
                            size='sm'
                            className='shrink-0'
                            onClick={() => handleMineToDeck(cue)}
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
                                <Badge className='h-4 px-1 text-[10px]'>{tok.level}</Badge>
                                <span className='font-bold'>{tok.word}</span>
                                <span className='text-emerald-600 dark:text-emerald-400'>
                                  ({tok.reading})
                                </span>
                                <span className='text-muted-foreground'>
                                  {tr(tok.meanings.slice(0, 2).join(', '))}
                                </span>
                                <Button
                                  variant='ghost'
                                  size='icon'
                                  className='h-5 w-5 text-emerald-600'
                                  title={`Simpan "${tok.word}" dengan potongan suara asli video [${cue.timestamp_label}] ke SRS Flashcard`}
                                  onClick={() => handleMineToDeck(cue, tok.word)}
                                >
                                  <PlusCircle className='h-3.5 w-3.5' />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Starter Presets Section below Video Upload */}
            <div className='pt-2'>
              <h3 className='mb-2.5 text-sm font-semibold text-muted-foreground'>
                {isIndo
                  ? 'Atau Coba Preset Subtitle Anime & Lirik Lagu Bawaan:'
                  : 'Or Explore Built-in Anime Subtitle & Song Lyric Presets:'}
              </h3>
              <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                {presets.map((p) => (
                  <Card
                    key={p.id}
                    onClick={() => handleSelectPreset(p)}
                    className={`cursor-pointer bg-gradient-to-br ${p.cover_accent} transition-all hover:border-violet-500/60`}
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
            </div>
          </TabsContent>

          {/* TAB 2: SENTENCE MINER LIST */}
          <TabsContent value='miner' className='space-y-3'>
            {cues.map((cue, idx) => (
              <Card
                key={`${cue.index}-${cue.start_time_ms}`}
                className={`transition-all ${
                  activeCueIndex === idx
                    ? 'border-emerald-500 bg-emerald-500/5'
                    : 'hover:border-muted-foreground/30'
                }`}
              >
                <CardContent className='p-4'>
                  <div className='flex flex-col justify-between gap-3 sm:flex-row sm:items-start'>
                    <div className='space-y-2'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <Button
                          size='sm'
                          variant='secondary'
                          className='h-7 gap-1.5 bg-emerald-500/15 font-mono text-xs text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                          onClick={() => handlePlayOriginalCueTimestamp(cue, idx)}
                        >
                          <Play className='h-3 w-3 fill-current' />
                          [{cue.timestamp_label}]
                        </Button>

                        <Badge variant='outline' className='text-xs'>
                          <Sparkles className='mr-1 h-3 w-3 text-emerald-500' />
                          {cue.n4_n3_count} N4/N3 Terms Matched
                        </Badge>

                        <Badge
                          variant='outline'
                          className='border-emerald-500/40 text-xs text-emerald-600 dark:text-emerald-400'
                        >
                          OpenJLPT Coverage: {cue.coverage_rate.toFixed(0)}%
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
                      {cue.clip_audio_url ? (
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() => playOriginalMediaClip(cue.clip_audio_url!)}
                        >
                          <Volume2 className='mr-1.5 h-3.5 w-3.5 text-emerald-500' />
                          {isIndo ? 'Suara Asli Video' : 'Original Voice'}
                        </Button>
                      ) : (
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() => handlePlayOriginalCueTimestamp(cue, idx)}
                        >
                          <Volume2 className='mr-1.5 h-3.5 w-3.5 text-violet-500' />
                          {isIndo ? 'Putar Audio' : 'Play Audio'}
                        </Button>
                      )}
                      <Button size='sm' onClick={() => handleMineToDeck(cue)}>
                        <PlusCircle className='mr-1.5 h-3.5 w-3.5' />
                        Mine Sentence
                      </Button>
                    </div>
                  </div>

                  {cue.matched_vocab && cue.matched_vocab.length > 0 && (
                    <div className='mt-3 border-t pt-3'>
                      <div className='mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'>
                        Automated OpenJLPT Vocabulary Matches:
                      </div>
                      <div className='flex flex-wrap gap-2'>
                        {cue.matched_vocab.map((tok) => (
                          <div
                            key={`${tok.vocab_id}-${tok.start_idx}`}
                            className='flex items-center gap-2 rounded-lg border bg-background px-2.5 py-1.5 text-xs shadow-2xs'
                          >
                            <Badge
                              variant={
                                tok.level === 'N4' || tok.level === 'N3'
                                  ? 'default'
                                  : 'secondary'
                              }
                              className='h-4 px-1 text-[10px]'
                            >
                              {tok.level}
                            </Badge>
                            <div>
                              <span className='font-bold'>{tok.word}</span>{' '}
                              <span className='text-emerald-600 dark:text-emerald-400'>
                                ({tok.reading})
                              </span>
                              <span className='ml-1.5 text-muted-foreground'>
                                {tr(tok.meanings.slice(0, 2).join(', '))}
                              </span>
                            </div>
                            <Button
                              variant='ghost'
                              size='icon'
                              className='h-6 w-6 text-emerald-600'
                              title={`Mine "${tok.word}" with this sentence & original timestamp to SRS deck`}
                              onClick={() => handleMineToDeck(cue, tok.word)}
                            >
                              <PlusCircle className='h-3.5 w-3.5' />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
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
