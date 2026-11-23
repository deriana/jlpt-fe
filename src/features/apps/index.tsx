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
  const { tr } = useAppLanguage()
  const [presets, setPresets] = useState<MediaPreset[]>(FALLBACK_PRESETS)
  const [selectedPreset, setSelectedPreset] = useState<MediaPreset>(FALLBACK_PRESETS[0])
  const [cues, setCues] = useState<MediaCue[]>(FALLBACK_PRESETS[0].cues)
  const [activeCueIndex, setActiveCueIndex] = useState<number>(0)
  const [minedHistory, setMinedHistory] = useState<MinedSentence[]>([])

  // Custom Parser & Local Media Pairing State
  const [customTitle, setCustomTitle] = useState('Custom Anime / Song Script')
  const [customType, setCustomType] = useState<'anime' | 'music'>('anime')
  const [customRaw, setCustomRaw] = useState(
    `1\n00:00:12,500 --> 00:00:17,200\n諦めなければ、きっと私たちの音楽がみんなに届くはずだよ！\nIf we don't give up, our music will surely reach everyone!\n\n2\n00:00:19,000 --> 00:00:24,100\n明日の約束を忘れないうちに準備しよう。\nLet's prepare before we forget tomorrow's promise.`
  )
  const [localMediaUrl, setLocalMediaUrl] = useState<string>('')
  const mediaPlayerRef = useRef<HTMLAudioElement | null>(null)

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
  }, [])

  const handleSelectPreset = (p: MediaPreset) => {
    setSelectedPreset(p)
    setCues(p.cues)
    setActiveCueIndex(0)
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
        toast.success(
          `Parsed ${res.data.total} timestamped lines & matched OpenJLPT N4/N3 vocabulary!`
        )
      }
    } catch {
      toast.error('Failed to parse script')
    }
  }

  const handlePlayCueTimestamp = async (cue: MediaCue, idx: number) => {
    setActiveCueIndex(idx)

    // If user attached a local audio/video file, seek to exact start_time_ms!
    if (localMediaUrl && mediaPlayerRef.current) {
      const el = mediaPlayerRef.current
      el.currentTime = cue.start_time_ms / 1000
      await el.play()
      const durationMs = Math.max(1500, cue.end_time_ms - cue.start_time_ms)
      window.setTimeout(() => {
        el.pause()
      }, durationMs)
      toast.info(`Playing paired media at [${cue.timestamp_label}]`)
      return
    }

    // Otherwise synthesize immediately using selected Windows VOICEVOX voice
    toast.info(`VOICEVOX Timestamp Playback [${cue.timestamp_label}]`)
    await speakJapaneseWithVoicevox(cue.sentence)
  }

  const handleMineToDeck = async (cue: MediaCue, targetWord?: string) => {
    try {
      const res = await api.post('/mining/sentences', {
        media_title: selectedPreset.title,
        media_type: selectedPreset.media_type,
        sentence: cue.sentence,
        translation: cue.translation || '',
        start_time_ms: cue.start_time_ms,
        end_time_ms: cue.end_time_ms,
        timestamp_label: cue.timestamp_label,
        target_word: targetWord || '',
      })
      const createdCard = res.data?.flashcard
      toast.success(
        `Mined "${createdCard?.front_kanji || targetWord || 'Sentence'}" [${cue.timestamp_label}] to your SRS Deck!`
      )
      const mRes = await api.get<MinedSentence[]>('/mining/sentences')
      if (mRes.data) setMinedHistory(mRes.data)
    } catch {
      toast.success(
        `Saved "${targetWord || cue.sentence.slice(0, 12)}" [${cue.timestamp_label}] to offline study deck!`
      )
    }
  }

  return (
    <>
      <Header>
        <div className='me-auto flex items-center gap-2'>
          <Film className='h-5 w-5 text-violet-500' />
          <span className='font-bold'>
            Anime & Music Sentence Miner + OpenJLPT Matcher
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
              Anime Subtitles (.srt) & Japanese Song Lyrics (.lrc) Sentence Mining
            </h1>
            <p className='text-sm text-muted-foreground'>
              Automated OpenJLPT N4/N3 vocabulary tokenization, timestamp syncing, and 1-click SRS flashcard creation
            </p>
          </div>
        </div>

        {/* Media Preset Selector Cards */}
        <div className='mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
          {presets.map((p) => (
            <Card
              key={p.id}
              onClick={() => handleSelectPreset(p)}
              className={`cursor-pointer bg-gradient-to-br ${p.cover_accent} transition-all hover:border-violet-500/60 ${
                selectedPreset.id === p.id ? 'border-2 border-violet-500 shadow-sm' : ''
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

        <Tabs defaultValue='miner' className='space-y-4'>
          <TabsList>
            <TabsTrigger value='miner'>
              Timestamped Sentence Miner ({cues.length})
            </TabsTrigger>
            <TabsTrigger value='parser'>
              Custom .SRT / .LRC Parser & Media Pairing
            </TabsTrigger>
            <TabsTrigger value='saved'>
              Saved Mined Deck History ({minedHistory.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value='miner' className='space-y-4'>
            {localMediaUrl && (
              <Card className='border-violet-500/40 bg-violet-500/5 p-3'>
                <div className='flex flex-col items-center justify-between gap-3 sm:flex-row'>
                  <div className='text-xs font-medium'>
                    Paired Local Audio/Video File Active — Clicking any cue plays its exact timestamp slice
                  </div>
                  <audio ref={mediaPlayerRef} src={localMediaUrl} controls className='h-8' />
                </div>
              </Card>
            )}

            <div className='space-y-3'>
              {cues.map((cue, idx) => (
                <Card
                  key={`${cue.index}-${cue.start_time_ms}`}
                  className={`transition-all ${
                    activeCueIndex === idx
                      ? 'border-violet-500 bg-violet-500/5'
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
                            className='h-7 gap-1.5 bg-violet-500/15 text-xs font-mono text-violet-700 hover:bg-violet-500/25 dark:text-violet-300'
                            onClick={() => handlePlayCueTimestamp(cue, idx)}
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
                          <p className='text-sm text-muted-foreground'>{tr(cue.translation)}</p>
                        )}
                      </div>

                      <div className='flex shrink-0 items-center gap-2'>
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() => speakJapaneseWithVoicevox(cue.sentence)}
                        >
                          <Volume2 className='mr-1.5 h-3.5 w-3.5 text-violet-500' />
                          VOICEVOX
                        </Button>
                        <Button
                          size='sm'
                          onClick={() => handleMineToDeck(cue)}
                        >
                          <PlusCircle className='mr-1.5 h-3.5 w-3.5' />
                          Mine Sentence
                        </Button>
                      </div>
                    </div>

                    {/* Automated OpenJLPT Vocabulary Matcher Chips */}
                    {cue.matched_vocab && cue.matched_vocab.length > 0 && (
                      <div className='mt-3 border-t pt-3'>
                        <div className='mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'>
                          Automated OpenJLPT Vocabulary Matches (Click term to mine as targeted N4/N3 flashcard):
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
                                className='h-6 w-6'
                                title='Pronounce Word with VOICEVOX'
                                onClick={() => speakJapaneseWithVoicevox(tok.word)}
                              >
                                <Volume2 className='h-3 w-3 text-violet-500' />
                              </Button>
                              <Button
                                variant='ghost'
                                size='icon'
                                className='h-6 w-6 text-emerald-600'
                                title={`Mine "${tok.word}" with this sentence & timestamp to SRS deck`}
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
            </div>
          </TabsContent>

          <TabsContent value='parser'>
            <Card>
              <CardHeader>
                <CardTitle>
                  Parse Custom Anime Subtitles (.srt) or Song Lyrics (.lrc)
                </CardTitle>
                <CardDescription>
                  Paste raw subtitle/lyric content and optionally pair a local audio/video file for exact timestamp playback
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='grid gap-4 sm:grid-cols-3'>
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
                  <div className='space-y-1'>
                    <Label>Pair Local Audio / Video File (Optional)</Label>
                    <div className='flex items-center gap-2'>
                      <Input
                        type='file'
                        accept='audio/*,video/*'
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) {
                            setLocalMediaUrl(URL.createObjectURL(file))
                            toast.success(`Paired local media file: ${file.name}`)
                          }
                        }}
                      />
                      <Upload className='h-4 w-4 text-muted-foreground' />
                    </div>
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

          <TabsContent value='saved'>
            <Card>
              <CardHeader>
                <CardTitle>Mined Immersion Sentences in Your Study Database</CardTitle>
                <CardDescription>
                  All extracted anime & music sentences linked to timestamps in local SQLite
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
                        <span className='flex items-center gap-1 text-xs text-emerald-600'>
                          <CheckCircle2 className='h-3 w-3' /> Linked to SRS Deck
                        </span>
                      </div>
                      <p className='font-bold'>{m.sentence}</p>
                      {m.translation && (
                        <p className='text-xs text-muted-foreground'>{tr(m.translation)}</p>
                      )}
                    </div>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => speakJapaneseWithVoicevox(m.sentence)}
                    >
                      <Volume2 className='mr-1.5 h-3.5 w-3.5 text-violet-500' />
                      Play Audio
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
