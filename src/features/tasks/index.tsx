import { useEffect, useState } from 'react'
import {
  Layers,
  Plus,
  Volume2,
  RotateCcw,
  Eye,
  EyeOff,
  Clock,
  Film,
  Music,
  BookOpen,
  Sparkles,
  CheckCircle2,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { VoicevoxToolbar } from '@/components/voicevox-toolbar'
import {
  api,
  type Deck,
  type Flashcard,
  playOriginalMediaClip,
  speakJapaneseWithVoicevox,
  useAppLanguage,
} from '@/lib/jlpt-api'

const FALLBACK_DECKS: Deck[] = [
  {
    id: 1,
    user_id: 1,
    name: 'JLPT N4 Core Vocabulary & Kanji',
    description: 'Essential N4 verbs, adjectives, and daily life kanji from OpenJLPT',
    jlpt_level: 'N4',
    category: 'vocabulary',
    total_cards: 8,
    due_cards: 6,
    mastered_cards: 2,
    created_at: '2026-11-23',
  },
  {
    id: 2,
    user_id: 1,
    name: 'JLPT N3 Mastery & Grammar Context',
    description: 'Intermediate N3 expressions, abstract nouns, and conversational patterns',
    jlpt_level: 'N3',
    category: 'vocabulary',
    total_cards: 6,
    due_cards: 5,
    mastered_cards: 1,
    created_at: '2026-11-23',
  },
  {
    id: 3,
    user_id: 1,
    name: 'Anime & J-Pop Sentence Mining Deck',
    description: 'Real-world contextual sentences mined from anime subtitles (.srt) and song lyrics (.lrc) with timestamp audio',
    jlpt_level: 'Mixed',
    category: 'media-mining',
    total_cards: 4,
    due_cards: 4,
    mastered_cards: 0,
    created_at: '2026-11-23',
  },
]

const FALLBACK_CARDS: Flashcard[] = [
  {
    id: 1,
    deck_id: 1,
    user_id: 1,
    front_kanji: '約束',
    furigana_reading: 'やくそく',
    romaji: 'yakusoku',
    back_meaning: 'promise, appointment, arrangement',
    jlpt_level: 'N4',
    pos: 'n, vs',
    context_sentence: '明日の約束を忘れないでくださいね。',
    context_reading: 'あしたのやくそくをわすれないでくださいね。',
    context_meaning: "Please don't forget tomorrow's promise.",
    media_type: 'textbook',
    start_time_ms: 0,
    end_time_ms: 0,
    timestamp_label: '',
    interval_days: 4,
    ease_factor: 2.5,
    repetitions: 3,
    lapses: 0,
    last_quality: 3,
    next_review_at: '2026-11-23',
    is_due: true,
  },
  {
    id: 15,
    deck_id: 3,
    user_id: 1,
    front_kanji: '短い',
    furigana_reading: 'みじかい',
    romaji: 'mijikai',
    back_meaning: 'short, brief',
    jlpt_level: 'N4',
    pos: 'adj-i',
    context_sentence: '人間の寿命は短いってわかっていたのに、どうして私はもっと知ろうとしなかったんだろう。',
    context_reading: 'にんげんのじゅみょうはみじかいってわかっていたのに、どうしてわたしはもっとしろうとしなかったんだろう。',
    context_meaning: "Even though I knew human lifespans are short, why didn't I try to get to know him better?",
    media_title: 'Sousou no Frieren - Ep 01',
    media_type: 'anime',
    start_time_ms: 14200,
    end_time_ms: 19800,
    timestamp_label: '00:14.20 - 00:19.80',
    interval_days: 1,
    ease_factor: 2.5,
    repetitions: 1,
    lapses: 0,
    last_quality: 3,
    next_review_at: '2026-11-23',
    is_due: true,
  },
]

export function Tasks() {
  const { tr, isIndo } = useAppLanguage()
  const [decks, setDecks] = useState<Deck[]>(FALLBACK_DECKS)
  const [selectedDeckId, setSelectedDeckId] = useState<number>(0)
  const [cards, setCards] = useState<Flashcard[]>(FALLBACK_CARDS)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [showFurigana, setShowFurigana] = useState(true)
  const [onlyDue, setOnlyDue] = useState(false)
  const [sessionReviewed, setSessionReviewed] = useState(0)

  // New Deck Dialog State
  const [deckDialogOpen, setDeckDialogOpen] = useState(false)
  const [newDeckName, setNewDeckName] = useState('')
  const [newDeckDesc, setNewDeckDesc] = useState('')
  const [newDeckLevel, setNewDeckLevel] = useState('N4')
  const [autoSeedCount, setAutoSeedCount] = useState(15)

  // New Card Dialog State
  const [cardDialogOpen, setCardDialogOpen] = useState(false)
  const [newKanji, setNewKanji] = useState('')
  const [newReading, setNewReading] = useState('')
  const [newMeaning, setNewMeaning] = useState('')
  const [newLevel, setNewLevel] = useState('N4')
  const [newContextJa, setNewContextJa] = useState('')
  const [newContextEn, setNewContextEn] = useState('')

  const loadDecksAndCards = async (deckId = selectedDeckId, dueFilter = onlyDue) => {
    try {
      const [dRes, cRes] = await Promise.all([
        api.get<Deck[]>('/srs/decks'),
        api.get<Flashcard[]>('/srs/cards', {
          params: {
            deck_id: deckId || undefined,
            due_only: dueFilter ? 'true' : undefined,
          },
        }),
      ])
      if (dRes.data?.length) setDecks(dRes.data)
      if (cRes.data) {
        setCards(cRes.data)
        setCurrentIndex(0)
        setIsFlipped(false)
      }
    } catch {
      // Offline local fallback
    }
  }

  useEffect(() => {
    loadDecksAndCards(selectedDeckId, onlyDue)
  }, [selectedDeckId, onlyDue])

  const currentCard = cards[currentIndex] || null

  const handleRateCard = async (quality: 1 | 2 | 3 | 4) => {
    if (!currentCard) return
    try {
      await api.post('/srs/review', {
        card_id: currentCard.id,
        quality,
        duration_secs: 6,
        is_offline: true,
      })
    } catch {
      // Offline optimistic update
    }

    const labels = {
      1: 'Again (10m) — Scheduled for quick reinforcement',
      2: 'Hard (1d) — Added to priority review queue',
      3: 'Good (3d) — Recall interval expanded',
      4: 'Easy (7d) — Marked towards JLPT mastery!',
    }
    toast.success(labels[quality])
    setSessionReviewed((prev) => prev + 1)
    setIsFlipped(false)

    if (currentIndex + 1 < cards.length) {
      setCurrentIndex((prev) => prev + 1)
    } else {
      loadDecksAndCards(selectedDeckId, onlyDue)
    }
  }

  const handleCreateDeck = async () => {
    if (!newDeckName.trim()) {
      toast.error('Please enter a deck name')
      return
    }
    try {
      const res = await api.post<Deck>('/srs/decks', {
        name: newDeckName.trim(),
        description:
          newDeckDesc.trim() ||
          `Custom JLPT ${newDeckLevel} study deck backed by OpenJLPT SQLite`,
        jlpt_level: newDeckLevel,
        category: 'vocabulary',
        auto_seed_count: Number(autoSeedCount) || 0,
      })
      toast.success(
        `Created deck "${res.data.name}" with ${autoSeedCount} OpenJLPT ${newDeckLevel} cards!`
      )
      setDeckDialogOpen(false)
      setNewDeckName('')
      setNewDeckDesc('')
      await loadDecksAndCards(res.data.id, false)
      setSelectedDeckId(res.data.id)
    } catch {
      toast.error('Failed to create deck')
    }
  }

  const handleCreateCard = async () => {
    if (!newKanji.trim() || !newMeaning.trim()) {
      toast.error('Kanji/Word and Meaning are required')
      return
    }
    try {
      await api.post('/srs/cards', {
        deck_id: selectedDeckId || decks[0]?.id || 1,
        front_kanji: newKanji.trim(),
        furigana_reading: newReading.trim() || newKanji.trim(),
        back_meaning: newMeaning.trim(),
        jlpt_level: newLevel,
        context_sentence: newContextJa.trim(),
        context_meaning: newContextEn.trim(),
        media_type: 'custom',
      })
      toast.success(`Added "${newKanji}" to your flashcard deck!`)
      setCardDialogOpen(false)
      setNewKanji('')
      setNewReading('')
      setNewMeaning('')
      setNewContextJa('')
      setNewContextEn('')
      loadDecksAndCards(selectedDeckId, onlyDue)
    } catch {
      toast.error('Could not add card')
    }
  }

  return (
    <>
      <Header>
        <div className='me-auto flex items-center gap-2'>
          <Layers className='h-5 w-5 text-emerald-500' />
          <span className='font-bold'>Interactive SRS Flashcards (SM-2)</span>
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
              JLPT N4 & N3 Spaced-Repetition Flashcard Studio
            </h1>
            <p className='text-sm text-muted-foreground'>
              Customize decks from OpenJLPT, listen with Windows VOICEVOX, and replay exact anime/music timestamps
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <Dialog open={deckDialogOpen} onOpenChange={setDeckDialogOpen}>
              <DialogTrigger asChild>
                <Button variant='outline' size='sm'>
                  <Sparkles className='mr-1.5 h-3.5 w-3.5 text-violet-500' />
                  New OpenJLPT Deck
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create & Customize JLPT N4/N3 Deck</DialogTitle>
                  <DialogDescription>
                    Build a custom deck and optionally auto-populate vocabulary directly from the local OpenJLPT SQLite database.
                  </DialogDescription>
                </DialogHeader>
                <div className='space-y-3 py-2'>
                  <div className='space-y-1'>
                    <Label>Deck Name</Label>
                    <Input
                      placeholder='e.g., JLPT N3 Verbs & Anime Expressions'
                      value={newDeckName}
                      onChange={(e) => setNewDeckName(e.target.value)}
                    />
                  </div>
                  <div className='space-y-1'>
                    <Label>Description</Label>
                    <Input
                      placeholder='Focus area or study notes...'
                      value={newDeckDesc}
                      onChange={(e) => setNewDeckDesc(e.target.value)}
                    />
                  </div>
                  <div className='grid grid-cols-2 gap-3'>
                    <div className='space-y-1'>
                      <Label>Target JLPT Level</Label>
                      <select
                        value={newDeckLevel}
                        onChange={(e) => setNewDeckLevel(e.target.value)}
                        className='flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs'
                      >
                        <option value='N4'>JLPT N4</option>
                        <option value='N3'>JLPT N3</option>
                        <option value='N5'>JLPT N5</option>
                        <option value='N2'>JLPT N2</option>
                      </select>
                    </div>
                    <div className='space-y-1'>
                      <Label>Auto-Seed from OpenJLPT</Label>
                      <Input
                        type='number'
                        min={0}
                        max={50}
                        value={autoSeedCount}
                        onChange={(e) => setAutoSeedCount(Number(e.target.value))}
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleCreateDeck}>Create & Seed Deck</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={cardDialogOpen} onOpenChange={setCardDialogOpen}>
              <DialogTrigger asChild>
                <Button size='sm'>
                  <Plus className='mr-1.5 h-4 w-4' />
                  Add Custom Flashcard
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Custom Flashcard to Deck</DialogTitle>
                  <DialogDescription>
                    Create a personalized vocabulary, kanji, or sentence card.
                  </DialogDescription>
                </DialogHeader>
                <div className='space-y-3 py-2'>
                  <div className='grid grid-cols-2 gap-3'>
                    <div className='space-y-1'>
                      <Label>Kanji / Word</Label>
                      <Input
                        placeholder='e.g., 諦める'
                        value={newKanji}
                        onChange={(e) => setNewKanji(e.target.value)}
                      />
                    </div>
                    <div className='space-y-1'>
                      <Label>Furigana Reading</Label>
                      <Input
                        placeholder='e.g., あきらめる'
                        value={newReading}
                        onChange={(e) => setNewReading(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className='grid grid-cols-3 gap-3'>
                    <div className='col-span-2 space-y-1'>
                      <Label>English Meaning</Label>
                      <Input
                        placeholder='to give up, to abandon'
                        value={newMeaning}
                        onChange={(e) => setNewMeaning(e.target.value)}
                      />
                    </div>
                    <div className='space-y-1'>
                      <Label>JLPT Level</Label>
                      <select
                        value={newLevel}
                        onChange={(e) => setNewLevel(e.target.value)}
                        className='flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs'
                      >
                        <option value='N4'>N4</option>
                        <option value='N3'>N3</option>
                        <option value='N5'>N5</option>
                      </select>
                    </div>
                  </div>
                  <div className='space-y-1'>
                    <Label>Context Example Sentence (Japanese)</Label>
                    <Input
                      placeholder='最後まで絶対に諦めないで！'
                      value={newContextJa}
                      onChange={(e) => setNewContextJa(e.target.value)}
                    />
                  </div>
                  <div className='space-y-1'>
                    <Label>Sentence Translation</Label>
                    <Input
                      placeholder='Never give up until the very end!'
                      value={newContextEn}
                      onChange={(e) => setNewContextEn(e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleCreateCard}>Save Flashcard</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Deck Selector Cards */}
        <div className='mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
          <Card
            onClick={() => setSelectedDeckId(0)}
            className={`cursor-pointer transition-all hover:border-emerald-500/60 ${
              selectedDeckId === 0 ? 'border-2 border-emerald-500 bg-emerald-500/5' : ''
            }`}
          >
            <CardHeader className='p-4 pb-2'>
              <div className='flex items-center justify-between'>
                <Badge variant='outline'>All Decks</Badge>
                <span className='text-xs font-semibold text-emerald-600'>
                  {decks.reduce((acc, d) => acc + d.due_cards, 0)} Due
                </span>
              </div>
              <CardTitle className='mt-1 text-base'>Combined N4/N3 & Media Queue</CardTitle>
            </CardHeader>
            <CardContent className='p-4 pt-0 text-xs text-muted-foreground'>
              {decks.reduce((acc, d) => acc + d.total_cards, 0)} total flashcards across all decks
            </CardContent>
          </Card>

          {decks.map((d) => (
            <Card
              key={d.id}
              onClick={() => setSelectedDeckId(d.id)}
              className={`cursor-pointer transition-all hover:border-emerald-500/60 ${
                selectedDeckId === d.id ? 'border-2 border-emerald-500 bg-emerald-500/5' : ''
              }`}
            >
              <CardHeader className='p-4 pb-2'>
                <div className='flex items-center justify-between'>
                  <Badge variant={d.jlpt_level === 'N4' ? 'default' : 'secondary'}>
                    {d.jlpt_level}
                  </Badge>
                  <span className='text-xs font-semibold text-amber-600 dark:text-amber-400'>
                    {d.due_cards} Due • {d.total_cards} Total
                  </span>
                </div>
                <CardTitle className='mt-1 line-clamp-1 text-base'>{d.name}</CardTitle>
              </CardHeader>
              <CardContent className='line-clamp-1 p-4 pt-0 text-xs text-muted-foreground'>
                {d.description}
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue='study' className='space-y-4'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <TabsList>
              <TabsTrigger value='study'>Interactive Review Session</TabsTrigger>
              <TabsTrigger value='browser'>Deck Card Browser ({cards.length})</TabsTrigger>
            </TabsList>

            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                onClick={() => setShowFurigana(!showFurigana)}
              >
                {showFurigana ? (
                  <>
                    <Eye className='mr-1.5 h-3.5 w-3.5' /> Furigana: ON
                  </>
                ) : (
                  <>
                    <EyeOff className='mr-1.5 h-3.5 w-3.5' /> Furigana: OFF
                  </>
                )}
              </Button>
              <Button
                variant={onlyDue ? 'default' : 'outline'}
                size='sm'
                onClick={() => setOnlyDue(!onlyDue)}
              >
                <Clock className='mr-1.5 h-3.5 w-3.5' />
                {onlyDue ? 'Showing Due Only' : 'All Deck Cards'}
              </Button>
            </div>
          </div>

          <TabsContent value='study'>
            {currentCard ? (
              <div className='mx-auto max-w-3xl space-y-4'>
                <div className='flex items-center justify-between text-xs text-muted-foreground'>
                  <span>
                    Card <strong className='text-foreground'>{currentIndex + 1}</strong> of{' '}
                    <strong className='text-foreground'>{cards.length}</strong> • Session
                    Reviewed: <strong className='text-emerald-500'>{sessionReviewed}</strong>
                  </span>
                  <span>
                    SM-2 Interval: <strong>{currentCard.interval_days}d</strong> • Ease:{' '}
                    <strong>{currentCard.ease_factor.toFixed(2)}</strong> • Lapses:{' '}
                    <strong>{currentCard.lapses}</strong>
                  </span>
                </div>

                <Card className='relative overflow-hidden border-2 shadow-md transition-all'>
                  <CardHeader className='flex flex-row items-center justify-between border-b bg-muted/30 px-6 py-3'>
                    <div className='flex items-center gap-2'>
                      <Badge className='font-bold'>JLPT {currentCard.jlpt_level}</Badge>
                      {currentCard.pos && (
                        <Badge variant='outline' className='font-mono text-xs'>
                          {currentCard.pos}
                        </Badge>
                      )}
                      {currentCard.media_title && (
                        <Badge
                          variant='secondary'
                          className='flex items-center gap-1 bg-violet-500/15 text-violet-600 dark:text-violet-300'
                        >
                          {currentCard.media_type === 'music' ? (
                            <Music className='h-3 w-3' />
                          ) : (
                            <Film className='h-3 w-3' />
                          )}
                          {currentCard.media_title}
                        </Badge>
                      )}
                    </div>

                    <div className='flex items-center gap-2'>
                      {currentCard.timestamp_label && (
                        <Button
                          variant='secondary'
                          size='sm'
                          className='h-7 gap-1.5 bg-emerald-500/15 text-xs text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                          onClick={(e) => {
                            e.stopPropagation()
                            if (currentCard.media_audio_url) {
                              playOriginalMediaClip(currentCard.media_audio_url)
                              toast.info(
                                `Playing original video voice [${currentCard.timestamp_label}]`
                              )
                            } else {
                              speakJapaneseWithVoicevox(
                                currentCard.context_sentence || currentCard.front_kanji
                              )
                              toast.info(
                                `Playing synced media timestamp [${currentCard.timestamp_label}]`
                              )
                            }
                          }}
                        >
                          <Clock className='h-3 w-3' />
                          {currentCard.media_audio_url
                            ? `Suara Asli Video [${currentCard.timestamp_label}]`
                            : `Play Timestamp [${currentCard.timestamp_label}]`}
                        </Button>
                      )}
                      <Button
                        variant='outline'
                        size='sm'
                        className='h-7 gap-1'
                        onClick={(e) => {
                          e.stopPropagation()
                          if (currentCard.media_audio_url) {
                            playOriginalMediaClip(currentCard.media_audio_url)
                          } else {
                            speakJapaneseWithVoicevox(currentCard.front_kanji)
                          }
                        }}
                      >
                        <Volume2 className='h-3.5 w-3.5 text-violet-500' />
                        {currentCard.media_audio_url ? 'Suara Asli' : 'Audio Word'}
                      </Button>
                    </div>
                  </CardHeader>

                  <CardContent
                    onClick={() => setIsFlipped(!isFlipped)}
                    className='flex min-h-[290px] cursor-pointer flex-col items-center justify-center p-8 text-center select-none'
                  >
                    {showFurigana && (
                      <div className='mb-1 text-lg font-medium text-emerald-600 dark:text-emerald-400'>
                        {currentCard.furigana_reading}{' '}
                        {currentCard.romaji && (
                          <span className='text-xs text-muted-foreground'>
                            ({currentCard.romaji})
                          </span>
                        )}
                      </div>
                    )}

                    <div className='my-2 text-5xl font-extrabold tracking-wide sm:text-6xl'>
                      {currentCard.front_kanji}
                    </div>

                    {!isFlipped ? (
                      <p className='mt-6 text-xs text-muted-foreground'>
                        Click anywhere on the card to reveal meaning, contextual sentence &
                        timestamp audio
                      </p>
                    ) : (
                      <div className='mt-6 w-full max-w-xl space-y-4 border-t pt-5 text-center'>
                        <div>
                          <div className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
                            {isIndo ? 'Arti (Bahasa Indonesia Auto-Translate)' : 'Meaning / Definition'}
                          </div>
                          <div className='mt-1 text-xl font-bold text-foreground'>
                            {tr(currentCard.back_meaning)}
                          </div>
                        </div>

                        {currentCard.context_sentence && (
                          <div className='rounded-xl border bg-muted/40 p-4 text-left'>
                            <div className='flex items-center justify-between'>
                              <span className='text-xs font-semibold text-violet-600 dark:text-violet-400'>
                                {currentCard.media_title
                                  ? `Mined Context (${currentCard.media_title})`
                                  : isIndo
                                    ? 'Contoh Kalimat Kontekstual'
                                    : 'Contextual Example Sentence'}
                              </span>
                              <Button
                                variant='ghost'
                                size='sm'
                                className='h-6 px-2 text-xs'
                                onClick={(e) => {
                                  e.stopPropagation()
                                  if (currentCard.media_audio_url) {
                                    playOriginalMediaClip(currentCard.media_audio_url)
                                  } else {
                                    speakJapaneseWithVoicevox(currentCard.context_sentence)
                                  }
                                }}
                              >
                                <Volume2 className='mr-1 h-3.5 w-3.5 text-violet-500' />
                                {currentCard.media_audio_url
                                  ? isIndo
                                    ? 'Putar Suara Asli Video'
                                    : 'Play Original Video Voice'
                                  : isIndo
                                    ? 'Putar Suara Kalimat'
                                    : 'Play Sentence Audio'}
                              </Button>
                            </div>
                            <p className='mt-1.5 text-base font-semibold'>
                              {currentCard.context_sentence}
                            </p>
                            {showFurigana && currentCard.context_reading && (
                              <p className='mt-0.5 text-xs text-emerald-600 dark:text-emerald-400'>
                                {currentCard.context_reading}
                              </p>
                            )}
                            {currentCard.context_meaning && (
                              <p className='mt-1 text-xs text-muted-foreground'>
                                {tr(currentCard.context_meaning)}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* SM-2 Rating Controls */}
                <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                  <Button
                    variant='outline'
                    className='h-14 flex-col border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-500'
                    onClick={() => handleRateCard(1)}
                  >
                    <span className='font-bold'>1 • Again</span>
                    <span className='text-[11px] text-muted-foreground'>Reset (10m)</span>
                  </Button>
                  <Button
                    variant='outline'
                    className='h-14 flex-col border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-500'
                    onClick={() => handleRateCard(2)}
                  >
                    <span className='font-bold'>2 • Hard</span>
                    <span className='text-[11px] text-muted-foreground'>
                      {Math.max(1, Math.round(currentCard.interval_days * 1.2))}d interval
                    </span>
                  </Button>
                  <Button
                    variant='outline'
                    className='h-14 flex-col border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-500'
                    onClick={() => handleRateCard(3)}
                  >
                    <span className='font-bold'>3 • Good</span>
                    <span className='text-[11px] text-muted-foreground'>
                      {currentCard.interval_days === 0
                        ? 3
                        : Math.round(currentCard.interval_days * currentCard.ease_factor)}
                      d interval
                    </span>
                  </Button>
                  <Button
                    variant='outline'
                    className='h-14 flex-col border-sky-500/40 hover:bg-sky-500/10 hover:text-sky-500'
                    onClick={() => handleRateCard(4)}
                  >
                    <span className='font-bold'>4 • Easy</span>
                    <span className='text-[11px] text-muted-foreground'>
                      {currentCard.interval_days === 0
                        ? 7
                        : Math.round(currentCard.interval_days * currentCard.ease_factor * 1.3)}
                      d interval
                    </span>
                  </Button>
                </div>
              </div>
            ) : (
              <Card className='p-12 text-center'>
                <CheckCircle2 className='mx-auto h-12 w-12 text-emerald-500' />
                <h3 className='mt-3 text-lg font-bold'>All Due Reviews Completed!</h3>
                <p className='mt-1 text-sm text-muted-foreground'>
                  Switch to &ldquo;All Deck Cards&rdquo; or mine new sentences from Anime & Music to keep practicing.
                </p>
                <Button
                  className='mt-4'
                  variant='outline'
                  onClick={() => setOnlyDue(false)}
                >
                  <RotateCcw className='mr-1.5 h-4 w-4' />
                  Practice All Deck Cards
                </Button>
              </Card>
            )}
          </TabsContent>

          <TabsContent value='browser'>
            <Card>
              <CardHeader>
                <CardTitle>Flashcard Deck Browser</CardTitle>
                <CardDescription>
                  All cards in the selected deck with one-click Windows VOICEVOX pronunciation and timestamp links
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-2.5'>
                {cards.map((c, idx) => (
                  <div
                    key={c.id}
                    className='flex flex-col justify-between gap-3 rounded-lg border p-3 sm:flex-row sm:items-center'
                  >
                    <div className='flex items-start gap-3'>
                      <Button
                        variant='secondary'
                        size='icon'
                        className='h-9 w-9 shrink-0'
                        onClick={() => speakJapaneseWithVoicevox(c.front_kanji)}
                      >
                        <Volume2 className='h-4 w-4 text-violet-500' />
                      </Button>
                      <div>
                        <div className='flex flex-wrap items-center gap-2'>
                          <span className='text-lg font-bold'>{c.front_kanji}</span>
                          <span className='text-sm text-emerald-600 dark:text-emerald-400'>
                            {c.furigana_reading}
                          </span>
                          <Badge variant='outline'>{c.jlpt_level}</Badge>
                          {c.timestamp_label && (
                            <Badge variant='secondary' className='text-xs'>
                              <Clock className='mr-1 h-3 w-3' />
                              {c.media_title} [{c.timestamp_label}]
                            </Badge>
                          )}
                        </div>
                        <p className='text-sm font-medium'>{tr(c.back_meaning)}</p>
                        {c.context_sentence && (
                          <p className='mt-0.5 text-xs text-muted-foreground'>
                            例: {c.context_sentence} — {tr(c.context_meaning)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className='flex items-center gap-2 self-end sm:self-center'>
                      <span className='text-xs text-muted-foreground'>
                        Interval: <strong>{c.interval_days}d</strong>
                      </span>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => {
                          setCurrentIndex(idx)
                          setIsFlipped(false)
                        }}
                      >
                        <BookOpen className='mr-1 h-3.5 w-3.5' />
                        Study Card
                      </Button>
                    </div>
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
