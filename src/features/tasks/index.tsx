import { useEffect, useRef, useState } from 'react'
import {
  ArrowCounterClockwise,
  ArrowsLeftRight,
  CaretLeft,
  CaretRight,
  Cards,
  CheckCircle,
  Clock,
  Eye,
  EyeSlash,
  FilmStrip,
  FolderPlus,
  MusicNotes,
  Plus,
  SpeakerHigh,
  WarningCircle,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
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
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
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
    name: 'JLPT N4 Core',
    description: 'Kosakata dan kanji inti JLPT N4 dari OpenJLPT',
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
    name: 'JLPT N3 Mastery',
    description: 'Ekspresi menengah dan pola kalimat JLPT N3',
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
    name: 'Anime & J-Pop',
    description: 'Kalimat kontekstual dari subtitle anime dan lirik lagu',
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
    context_sentence:
      '人間の寿命は短いってわかっていたのに、どうして私はもっと知ろうとしなかったんだろう。',
    context_reading:
      'にんげんのじゅみょうはみじかいってわかっていたのに、どうしてわたしはもっとしろうとしなかったんだろう。',
    context_meaning:
      "Even though I knew human lifespans are short, why didn't I try to get to know him better?",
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
  {
    id: 21,
    deck_id: 2,
    user_id: 1,
    front_kanji: '雰囲気',
    furigana_reading: 'ふんいき',
    romaji: 'funiki',
    back_meaning: 'atmosphere, mood, ambiance',
    jlpt_level: 'N3',
    pos: 'n',
    context_sentence: 'このカフェはとても落ち着いた雰囲気ですね。',
    context_reading: 'このかふぇはとてもおちついたふんいきですね。',
    context_meaning: 'This cafe has a very calm atmosphere.',
    media_type: 'textbook',
    start_time_ms: 0,
    end_time_ms: 0,
    timestamp_label: '',
    interval_days: 2,
    ease_factor: 2.35,
    repetitions: 2,
    lapses: 1,
    last_quality: 2,
    next_review_at: '2026-11-23',
    is_due: true,
  },
  {
    id: 28,
    deck_id: 2,
    user_id: 1,
    front_kanji: '諦める',
    furigana_reading: 'あきらめる',
    romaji: 'akirameru',
    back_meaning: 'to give up, to abandon',
    jlpt_level: 'N3',
    pos: 'v1, vt',
    context_sentence: '最後まで絶対に諦めないで！',
    context_reading: 'さいごまでぜったいにあきらめないで！',
    context_meaning: 'Never give up until the very end!',
    media_type: 'textbook',
    start_time_ms: 0,
    end_time_ms: 0,
    timestamp_label: '',
    interval_days: 3,
    ease_factor: 2.5,
    repetitions: 2,
    lapses: 0,
    last_quality: 3,
    next_review_at: '2026-11-23',
    is_due: true,
  },
]

export function Tasks() {
  const { tr, isIndo } = useAppLanguage()
  const [activeTab, setActiveTab] = useState<'review' | 'browse'>('review')
  const [decks, setDecks] = useState<Deck[]>(FALLBACK_DECKS)
  const [selectedDeckId, setSelectedDeckId] = useState<number>(0)
  const [cards, setCards] = useState<Flashcard[]>(FALLBACK_CARDS)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [showFurigana, setShowFurigana] = useState(true)
  const [onlyDue, setOnlyDue] = useState(false)
  const [sessionReviewed, setSessionReviewed] = useState(0)
  const [isOfflinePreview, setIsOfflinePreview] = useState(false)

  // Interactive Swipe / Swap Gesture State
  const [dragX, setDragX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(
    null
  )
  const pointerStartXRef = useRef<number | null>(null)
  const movedDuringPointerRef = useRef(false)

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

  const loadDecksAndCards = async (
    deckId = selectedDeckId,
    dueFilter = onlyDue
  ) => {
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
      setIsOfflinePreview(false)
    } catch {
      setIsOfflinePreview(true)
      const filtered = deckId
        ? FALLBACK_CARDS.filter((c) => c.deck_id === deckId)
        : FALLBACK_CARDS
      setCards(filtered.length ? filtered : FALLBACK_CARDS)
      setCurrentIndex(0)
      setIsFlipped(false)
    }
  }

  useEffect(() => {
    loadDecksAndCards(selectedDeckId, onlyDue)
  }, [selectedDeckId, onlyDue])

  const currentCard = cards[currentIndex] || null
  const nextCard1 =
    cards.length > 1 ? cards[(currentIndex + 1) % cards.length] : null
  const nextCard2 =
    cards.length > 2 ? cards[(currentIndex + 2) % cards.length] : null

  const animateSwapTo = (direction: 'left' | 'right', nextAction: () => void) => {
    if (exitDirection) return
    setExitDirection(direction)
    setDragX(0)
    window.setTimeout(() => {
      nextAction()
      setExitDirection(null)
    }, 180)
  }

  const handleSwapNext = () => {
    if (cards.length <= 1) return
    animateSwapTo('left', () => {
      setIsFlipped(false)
      setCurrentIndex((prev) => (prev + 1) % cards.length)
    })
  }

  const handleSwapPrev = () => {
    if (cards.length <= 1) return
    animateSwapTo('right', () => {
      setIsFlipped(false)
      setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length)
    })
  }

  const handleRateCard = async (quality: 1 | 2 | 3 | 4) => {
    if (!currentCard || exitDirection) return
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
      1: 'Ulangi (10m): dijadwalkan untuk penguatan cepat',
      2: 'Sulit (1h): masuk prioritas review berikutnya',
      3: 'Baik (3h): interval pengingat diperpanjang',
      4: 'Mudah (7h): progres penguasaan meningkat',
    }
    toast.success(labels[quality], { id: 'srs-rate', duration: 1400 })

    const dir: 'left' | 'right' = quality === 1 ? 'left' : 'right'
    animateSwapTo(dir, () => {
      setSessionReviewed((prev) => prev + 1)
      setIsFlipped(false)
      if (currentIndex + 1 < cards.length) {
        setCurrentIndex((prev) => prev + 1)
      } else {
        setCurrentIndex(0)
      }
    })
  }

  // Keyboard shortcuts for fast study (Space = flip, Arrows = swap, 1-4 = rate)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (deckDialogOpen || cardDialogOpen || activeTab !== 'review') return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return
      }
      if (e.code === 'Space') {
        e.preventDefault()
        setIsFlipped((prev) => !prev)
      } else if (e.key === 'ArrowRight') {
        handleSwapNext()
      } else if (e.key === 'ArrowLeft') {
        handleSwapPrev()
      } else if (isFlipped && ['1', '2', '3', '4'].includes(e.key)) {
        handleRateCard(Number(e.key) as 1 | 2 | 3 | 4)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    deckDialogOpen,
    cardDialogOpen,
    activeTab,
    isFlipped,
    currentIndex,
    cards.length,
    exitDirection,
  ])

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    pointerStartXRef.current = e.clientX
    movedDuringPointerRef.current = false
    setIsDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || pointerStartXRef.current === null) return
    const delta = e.clientX - pointerStartXRef.current
    if (Math.abs(delta) > 6) {
      movedDuringPointerRef.current = true
    }
    setDragX(delta)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return
    setIsDragging(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    if (dragX > 95) {
      handleRateCard(3)
    } else if (dragX < -95) {
      handleRateCard(1)
    } else {
      setDragX(0)
      if (!movedDuringPointerRef.current) {
        setIsFlipped((prev) => !prev)
      }
    }
    pointerStartXRef.current = null
  }

  const handleCreateDeck = async () => {
    if (!newDeckName.trim()) {
      toast.error('Masukkan nama dek terlebih dahulu')
      return
    }
    try {
      const res = await api.post<Deck>('/srs/decks', {
        name: newDeckName.trim(),
        description:
          newDeckDesc.trim() ||
          `Dek belajar JLPT ${newDeckLevel} dari OpenJLPT`,
        jlpt_level: newDeckLevel,
        category: 'vocabulary',
        auto_seed_count: Number(autoSeedCount) || 0,
      })
      toast.success(
        `Dek "${res.data.name}" dibuat dengan ${autoSeedCount} kartu JLPT ${newDeckLevel}`
      )
      setDeckDialogOpen(false)
      setNewDeckName('')
      setNewDeckDesc('')
      await loadDecksAndCards(res.data.id, false)
      setSelectedDeckId(res.data.id)
    } catch {
      toast.error('Gagal membuat dek baru (pastikan backend :8090 aktif)')
    }
  }

  const handleCreateCard = async () => {
    if (!newKanji.trim() || !newMeaning.trim()) {
      toast.error('Kanji/Kosakata dan Arti wajib diisi')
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
      toast.success(`Kartu "${newKanji}" ditambahkan ke dek`)
      setCardDialogOpen(false)
      setNewKanji('')
      setNewReading('')
      setNewMeaning('')
      setNewContextJa('')
      setNewContextEn('')
      loadDecksAndCards(selectedDeckId, onlyDue)
    } catch {
      toast.error('Gagal menambah kartu (pastikan backend :8090 aktif)')
    }
  }

  const totalCardsAll = decks.reduce((acc, d) => acc + d.total_cards, 0)
  const swipeHint =
    dragX > 45 ? 'good' : dragX < -45 ? 'again' : null

  const activeCardTransform =
    exitDirection === 'right'
      ? 'translateX(120%) rotate(12deg)'
      : exitDirection === 'left'
        ? 'translateX(-120%) rotate(-12deg)'
        : `translateX(${dragX}px) rotate(${dragX * 0.045}deg)`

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
        <div className='mx-auto max-w-5xl space-y-6'>
          {/* Clean Header + Actions */}
          <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
            <div className='space-y-1'>
              <h1 className='text-2xl font-bold tracking-tight text-foreground'>
                SRS Flashcards
              </h1>
              <p className='text-sm text-muted-foreground'>
                Geser kartu ke kiri untuk ulangi, ke kanan jika hafal, atau klik
                kartu untuk melihat arti dan contoh kalimat.
              </p>
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              <Dialog open={deckDialogOpen} onOpenChange={setDeckDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant='outline'
                    size='sm'
                    className='h-9 gap-1.5 rounded-full border-border/80 bg-card px-4 text-xs font-semibold shadow-none hover:border-primary/40 hover:bg-secondary hover:text-secondary-foreground'
                  >
                    <FolderPlus size={16} weight='duotone' aria-hidden='true' />
                    <span>Buat Dek</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className='rounded-2xl'>
                  <DialogHeader>
                    <DialogTitle>Buat Dek OpenJLPT Baru</DialogTitle>
                    <DialogDescription>
                      Isi otomatis kartu dari kamus OpenJLPT lokal sesuai level
                      yang dipilih.
                    </DialogDescription>
                  </DialogHeader>
                  <div className='space-y-3 py-2'>
                    <div className='space-y-1.5'>
                      <Label htmlFor='deck-name'>Nama Dek</Label>
                      <Input
                        id='deck-name'
                        placeholder='Contoh: Kata Kerja JLPT N4'
                        value={newDeckName}
                        onChange={(e) => setNewDeckName(e.target.value)}
                      />
                    </div>
                    <div className='space-y-1.5'>
                      <Label htmlFor='deck-desc'>Deskripsi</Label>
                      <Input
                        id='deck-desc'
                        placeholder='Catatan singkat isi dek...'
                        value={newDeckDesc}
                        onChange={(e) => setNewDeckDesc(e.target.value)}
                      />
                    </div>
                    <div className='grid grid-cols-2 gap-3'>
                      <div className='space-y-1.5'>
                        <Label htmlFor='deck-level'>Level JLPT</Label>
                        <select
                          id='deck-level'
                          value={newDeckLevel}
                          onChange={(e) => setNewDeckLevel(e.target.value)}
                          className='flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground'
                        >
                          <option value='N5'>JLPT N5</option>
                          <option value='N4'>JLPT N4</option>
                          <option value='N3'>JLPT N3</option>
                          <option value='N2'>JLPT N2</option>
                          <option value='N1'>JLPT N1</option>
                        </select>
                      </div>
                      <div className='space-y-1.5'>
                        <Label htmlFor='deck-seed'>Jumlah Kartu Awal</Label>
                        <Input
                          id='deck-seed'
                          type='number'
                          min={0}
                          max={50}
                          value={autoSeedCount}
                          onChange={(e) =>
                            setAutoSeedCount(Number(e.target.value))
                          }
                        />
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      type='button'
                      onClick={handleCreateDeck}
                      className='rounded-full px-5'
                    >
                      Simpan Dek
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={cardDialogOpen} onOpenChange={setCardDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    size='sm'
                    className='h-9 gap-1.5 rounded-full px-4 text-xs font-semibold'
                  >
                    <Plus size={15} weight='bold' aria-hidden='true' />
                    <span>Tambah Kartu</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className='rounded-2xl'>
                  <DialogHeader>
                    <DialogTitle>Tambah Kartu Flashcard</DialogTitle>
                    <DialogDescription>
                      Tambahkan kosakata atau kanji pilihanmu ke dek aktif.
                    </DialogDescription>
                  </DialogHeader>
                  <div className='space-y-3 py-2'>
                    <div className='grid grid-cols-2 gap-3'>
                      <div className='space-y-1.5'>
                        <Label htmlFor='card-kanji'>Kanji / Kosakata</Label>
                        <Input
                          id='card-kanji'
                          placeholder='例: 準備'
                          value={newKanji}
                          onChange={(e) => setNewKanji(e.target.value)}
                        />
                      </div>
                      <div className='space-y-1.5'>
                        <Label htmlFor='card-reading'>Bacaan (Furigana)</Label>
                        <Input
                          id='card-reading'
                          placeholder='例: じゅんび'
                          value={newReading}
                          onChange={(e) => setNewReading(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className='grid grid-cols-3 gap-3'>
                      <div className='col-span-2 space-y-1.5'>
                        <Label htmlFor='card-meaning'>Arti</Label>
                        <Input
                          id='card-meaning'
                          placeholder='persiapan, pengaturan'
                          value={newMeaning}
                          onChange={(e) => setNewMeaning(e.target.value)}
                        />
                      </div>
                      <div className='space-y-1.5'>
                        <Label htmlFor='card-level'>Level</Label>
                        <select
                          id='card-level'
                          value={newLevel}
                          onChange={(e) => setNewLevel(e.target.value)}
                          className='flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground'
                        >
                          <option value='N5'>N5</option>
                          <option value='N4'>N4</option>
                          <option value='N3'>N3</option>
                          <option value='N2'>N2</option>
                          <option value='N1'>N1</option>
                        </select>
                      </div>
                    </div>
                    <div className='space-y-1.5'>
                      <Label htmlFor='card-ja'>Contoh Kalimat (Opsional)</Label>
                      <Input
                        id='card-ja'
                        placeholder='旅行の準備をしています。'
                        value={newContextJa}
                        onChange={(e) => setNewContextJa(e.target.value)}
                      />
                    </div>
                    <div className='space-y-1.5'>
                      <Label htmlFor='card-en'>Arti Kalimat (Opsional)</Label>
                      <Input
                        id='card-en'
                        placeholder='Saya sedang mempersiapkan perjalanan.'
                        value={newContextEn}
                        onChange={(e) => setNewContextEn(e.target.value)}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      type='button'
                      onClick={handleCreateCard}
                      className='rounded-full px-5'
                    >
                      Simpan Kartu
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Compact Deck Selector Pills */}
          <div
            role='group'
            aria-label='Pilih dek flashcard'
            className='flex flex-wrap items-center gap-2'
          >
            <button
              type='button'
              onClick={() => setSelectedDeckId(0)}
              aria-pressed={selectedDeckId === 0}
              className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors ${
                selectedDeckId === 0
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border/80 bg-card text-foreground hover:border-primary/40'
              }`}
            >
              <span>Semua Dek</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                  selectedDeckId === 0
                    ? 'bg-white/20 text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {totalCardsAll}
              </span>
            </button>
            {decks.map((d) => {
              const active = selectedDeckId === d.id
              return (
                <button
                  key={d.id}
                  type='button'
                  onClick={() => setSelectedDeckId(d.id)}
                  aria-pressed={active}
                  className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border/80 bg-card text-foreground hover:border-primary/40'
                  }`}
                >
                  <span>{d.name}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                      active
                        ? 'bg-white/20 text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {d.due_cards} due
                  </span>
                </button>
              )
            })}
          </div>

          {/* Tabs + Study Controls */}
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as 'review' | 'browse')}
            className='space-y-6'
          >
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <TabsList className='h-auto flex-wrap rounded-full border border-border/75 bg-card p-1'>
                <TabsTrigger
                  value='review'
                  className='gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground'
                >
                  <ArrowsLeftRight
                    size={15}
                    weight='duotone'
                    aria-hidden='true'
                  />
                  <span>Sesi Swipe</span>
                </TabsTrigger>
                <TabsTrigger
                  value='browse'
                  className='gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground'
                >
                  <Cards size={15} weight='duotone' aria-hidden='true' />
                  <span>Daftar Kartu ({cards.length})</span>
                </TabsTrigger>
              </TabsList>

              <div className='flex flex-wrap items-center gap-2'>
                <button
                  type='button'
                  onClick={() => setShowFurigana((prev) => !prev)}
                  aria-pressed={showFurigana}
                  className='inline-flex h-9 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40'
                >
                  {showFurigana ? (
                    <Eye size={15} weight='duotone' aria-hidden='true' />
                  ) : (
                    <EyeSlash size={15} weight='duotone' aria-hidden='true' />
                  )}
                  <span>Furigana: {showFurigana ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  type='button'
                  onClick={() => setOnlyDue((prev) => !prev)}
                  aria-pressed={onlyDue}
                  className='inline-flex h-9 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40'
                >
                  <Clock size={15} weight='duotone' aria-hidden='true' />
                  <span>{onlyDue ? 'Hanya Jatuh Tempo' : 'Semua Kartu'}</span>
                </button>
              </div>
            </div>

            {/* TAB 1: INTERACTIVE TILTED SWIPABLE CARD STACK */}
            <TabsContent value='review' className='space-y-6'>
              {!currentCard ? (
                <div className='rounded-3xl border border-dashed border-border bg-card py-16 text-center'>
                  <CheckCircle
                    size={36}
                    weight='duotone'
                    aria-hidden='true'
                    className='mx-auto text-primary'
                  />
                  <h2 className='mt-3 text-lg font-bold text-foreground'>
                    Semua kartu sudah direview
                  </h2>
                  <p className='mt-1 text-sm text-muted-foreground'>
                    Pindah ke filter Semua Kartu atau buat dek OpenJLPT baru
                    untuk lanjut berlatih.
                  </p>
                  <Button
                    type='button'
                    onClick={() => setOnlyDue(false)}
                    className='mt-4 rounded-full px-5'
                  >
                    Tampilkan Semua Kartu
                  </Button>
                </div>
              ) : (
                <div className='mx-auto max-w-2xl space-y-6'>
                  {/* Minimal Progress Strip */}
                  <div className='flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground'>
                    <div className='flex items-center gap-3'>
                      <span className='font-semibold text-foreground'>
                        Kartu {currentIndex + 1} / {cards.length}
                      </span>
                      <span>Sesi direview: {sessionReviewed}</span>
                      {isOfflinePreview && (
                        <span className='inline-flex items-center gap-1 text-primary'>
                          <WarningCircle
                            size={14}
                            weight='duotone'
                            aria-hidden='true'
                          />
                          Pratinjau offline
                        </span>
                      )}
                    </div>
                    <span>
                      Interval {currentCard.interval_days}h · Ease{' '}
                      {currentCard.ease_factor.toFixed(2)}
                    </span>
                  </div>

                  {/* Interactive Tilted & Swipable Card Stack */}
                  <div className='relative mx-auto flex min-h-[390px] items-center justify-center py-4 select-none sm:min-h-[420px]'>
                    {/* Back Card #2 (Tilted Right, Fuji Mist Slate) */}
                    {nextCard2 && (
                      <div
                        aria-hidden='true'
                        className='pointer-events-none absolute inset-x-6 top-6 bottom-2 rounded-3xl border border-[#8FAAC5]/45 bg-[#CBD6E2]/55 transition-transform duration-200 dark:border-[#8FAAC5]/22 dark:bg-[#38506B]/32'
                        style={{
                          transform:
                            'translateX(18px) translateY(8px) rotate(4deg) scale(0.94)',
                        }}
                      />
                    )}

                    {/* Back Card #1 (Tilted Left, Next Up) */}
                    {nextCard1 && (
                      <div
                        aria-hidden='true'
                        className='pointer-events-none absolute inset-x-3 top-4 bottom-3 flex flex-col justify-between rounded-3xl border border-primary/25 bg-secondary/85 p-6 transition-transform duration-200'
                        style={{
                          transform:
                            'translateX(-14px) translateY(4px) rotate(-3deg) scale(0.97)',
                        }}
                      >
                        <span className='w-fit rounded-full bg-card/80 px-2.5 py-0.5 text-[11px] font-bold text-secondary-foreground'>
                          Berikutnya · {nextCard1.jlpt_level}
                        </span>
                        <p className='text-center text-4xl font-bold text-secondary-foreground/35'>
                          {nextCard1.front_kanji}
                        </p>
                        <div className='h-4' />
                      </div>
                    )}

                    {/* Active Front Card (Draggable & Flippable) */}
                    <div
                      role='region'
                      aria-label={`Kartu flashcard ${currentCard.front_kanji}`}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={() => {
                        setIsDragging(false)
                        setDragX(0)
                      }}
                      style={{
                        transform: activeCardTransform,
                        opacity: exitDirection ? 0 : 1,
                        touchAction: 'pan-y',
                      }}
                      className={`relative z-10 flex min-h-[360px] w-full flex-col justify-between rounded-3xl border border-border/85 bg-card p-6 shadow-sm sm:min-h-[390px] sm:p-8 ${
                        isDragging
                          ? 'cursor-grabbing'
                          : 'cursor-grab transition-all duration-200'
                      }`}
                    >
                      {/* Swipe Direction Stamps */}
                      {swipeHint === 'good' && (
                        <span className='pointer-events-none absolute top-5 left-5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white'>
                          Hafal · Baik
                        </span>
                      )}
                      {swipeHint === 'again' && (
                        <span className='pointer-events-none absolute top-5 right-5 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white'>
                          Ulangi
                        </span>
                      )}

                      {/* Card Top Bar */}
                      <div className='flex items-center justify-between gap-2'>
                        <div className='flex flex-wrap items-center gap-1.5'>
                          <span className='rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground'>
                            JLPT {currentCard.jlpt_level}
                          </span>
                          {currentCard.pos && (
                            <span className='rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground'>
                              {currentCard.pos}
                            </span>
                          )}
                          {currentCard.media_title && (
                            <span className='inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground'>
                              {currentCard.media_type === 'music' ? (
                                <MusicNotes
                                  size={13}
                                  weight='duotone'
                                  aria-hidden='true'
                                />
                              ) : (
                                <FilmStrip
                                  size={13}
                                  weight='duotone'
                                  aria-hidden='true'
                                />
                              )}
                              <span className='max-w-[160px] truncate'>
                                {currentCard.media_title}
                              </span>
                            </span>
                          )}
                        </div>

                        <Button
                          type='button'
                          variant='secondary'
                          size='sm'
                          onClick={() =>
                            speakJapaneseWithVoicevox(currentCard.front_kanji)
                          }
                          className='h-8 gap-1.5 rounded-full px-3 text-xs font-semibold'
                        >
                          <SpeakerHigh
                            size={15}
                            weight='duotone'
                            aria-hidden='true'
                          />
                          <span>Audio</span>
                        </Button>
                      </div>

                      {/* Card Center Content */}
                      <div className='my-6 flex flex-col items-center text-center'>
                        {showFurigana && (
                          <p className='mb-1.5 text-sm font-semibold text-primary'>
                            {currentCard.furigana_reading}
                            {currentCard.romaji
                              ? ` (${currentCard.romaji})`
                              : ''}
                          </p>
                        )}
                        <h2 className='text-5xl font-extrabold tracking-tight text-foreground sm:text-6xl'>
                          {currentCard.front_kanji}
                        </h2>

                        {!isFlipped ? (
                          <p className='mt-6 text-xs font-medium text-muted-foreground'>
                            Klik kartu atau tekan Spasi untuk melihat arti ·
                            Geser kiri/kanan untuk swap
                          </p>
                        ) : (
                          <div className='mt-6 w-full space-y-4 border-t border-border/70 pt-5 text-center'>
                            <p className='text-xl font-bold text-foreground'>
                              {tr(currentCard.back_meaning)}
                            </p>

                            {currentCard.context_sentence && (
                              <div className='rounded-2xl bg-muted/60 p-4 text-start'>
                                <p className='text-sm leading-relaxed font-semibold text-foreground'>
                                  {currentCard.context_sentence}
                                </p>
                                {showFurigana && currentCard.context_reading && (
                                  <p className='mt-1 text-xs text-muted-foreground'>
                                    {currentCard.context_reading}
                                  </p>
                                )}
                                {currentCard.context_meaning && (
                                  <p className='mt-1.5 text-xs text-muted-foreground'>
                                    {tr(currentCard.context_meaning)}
                                  </p>
                                )}

                                <div className='mt-3 flex flex-wrap gap-2'>
                                  <Button
                                    type='button'
                                    variant='outline'
                                    size='sm'
                                    className='h-7 gap-1 rounded-full bg-card px-3 text-xs'
                                    onClick={() =>
                                      speakJapaneseWithVoicevox(
                                        currentCard.context_sentence || ''
                                      )
                                    }
                                  >
                                    <SpeakerHigh
                                      size={14}
                                      weight='duotone'
                                      aria-hidden='true'
                                    />
                                    <span>Putar Kalimat</span>
                                  </Button>
                                  {currentCard.media_audio_url && (
                                      <Button
                                        type='button'
                                        variant='secondary'
                                        size='sm'
                                        className='h-7 gap-1 rounded-full px-3 text-xs'
                                        onClick={() =>
                                          playOriginalMediaClip(
                                            currentCard.media_audio_url || ''
                                          )
                                        }
                                      >
                                        <FilmStrip
                                          size={14}
                                          weight='duotone'
                                          aria-hidden='true'
                                        />
                                        <span>
                                          Klip Asli ({currentCard.timestamp_label})
                                        </span>
                                      </Button>
                                    )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Card Footer Swap Navigation */}
                      <div className='flex items-center justify-between border-t border-border/60 pt-3'>
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          onClick={handleSwapPrev}
                          disabled={cards.length <= 1}
                          className='h-8 gap-1 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground'
                        >
                          <CaretLeft
                            size={15}
                            weight='bold'
                            aria-hidden='true'
                          />
                          <span>Sebelumnya</span>
                        </Button>

                        <button
                          type='button'
                          onClick={() => setIsFlipped((prev) => !prev)}
                          className='inline-flex h-8 items-center gap-1.5 rounded-full bg-muted/75 px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground'
                        >
                          <ArrowCounterClockwise
                            size={14}
                            weight='bold'
                            aria-hidden='true'
                          />
                          <span>
                            {isFlipped ? 'Sembunyikan Arti' : 'Lihat Arti'}
                          </span>
                        </button>

                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          onClick={handleSwapNext}
                          disabled={cards.length <= 1}
                          className='h-8 gap-1 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground'
                        >
                          <span>Swap</span>
                          <CaretRight
                            size={15}
                            weight='bold'
                            aria-hidden='true'
                          />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* SM-2 Rating Pills */}
                  <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-4'>
                    {[
                      {
                        q: 1 as const,
                        label: isIndo ? 'Ulangi' : 'Again',
                        sub: '10 mnt',
                        tone: 'hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300',
                      },
                      {
                        q: 2 as const,
                        label: isIndo ? 'Sulit' : 'Hard',
                        sub: '1 hari',
                        tone: 'hover:border-amber-500/50 hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-300',
                      },
                      {
                        q: 3 as const,
                        label: isIndo ? 'Baik' : 'Good',
                        sub: '3 hari',
                        tone: 'hover:border-primary/50 hover:bg-secondary hover:text-secondary-foreground',
                      },
                      {
                        q: 4 as const,
                        label: isIndo ? 'Mudah' : 'Easy',
                        sub: '7 hari',
                        tone: 'hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300',
                      },
                    ].map((btn) => (
                      <button
                        key={btn.q}
                        type='button'
                        onClick={() => handleRateCard(btn.q)}
                        className={`flex flex-col items-center justify-center rounded-2xl border border-border/80 bg-card px-3 py-3 text-center transition-colors ${btn.tone}`}
                      >
                        <span className='text-sm font-bold'>{btn.label}</span>
                        <span className='text-[11px] text-muted-foreground'>
                          {btn.sub}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            {/* TAB 2: CLEAN DECK CARD BROWSER */}
            <TabsContent value='browse'>
              <div className='grid grid-cols-1 gap-3.5 md:grid-cols-2'>
                {cards.map((card, idx) => (
                  <article
                    key={card.id}
                    className='flex items-center justify-between gap-3 rounded-2xl border border-border/75 bg-card p-4 transition-colors hover:border-primary/40'
                  >
                    <button
                      type='button'
                      onClick={() => {
                        setCurrentIndex(idx)
                        setIsFlipped(false)
                        setActiveTab('review')
                      }}
                      className='min-w-0 flex-1 text-start'
                    >
                      <div className='flex items-baseline gap-2'>
                        <span className='text-xl font-bold text-foreground'>
                          {card.front_kanji}
                        </span>
                        <span className='text-xs font-semibold text-primary'>
                          {card.furigana_reading}
                        </span>
                        <span className='rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-secondary-foreground'>
                          {card.jlpt_level}
                        </span>
                      </div>
                      <p className='mt-1 truncate text-xs text-muted-foreground'>
                        {tr(card.back_meaning)}
                      </p>
                    </button>

                    <Button
                      type='button'
                      variant='outline'
                      size='icon'
                      aria-label={`Putar audio ${card.front_kanji}`}
                      onClick={() =>
                        speakJapaneseWithVoicevox(card.front_kanji)
                      }
                      className='h-9 w-9 shrink-0 rounded-full border-border/80 hover:border-primary/40 hover:bg-secondary hover:text-secondary-foreground'
                    >
                      <SpeakerHigh
                        size={16}
                        weight='duotone'
                        aria-hidden='true'
                      />
                    </Button>
                  </article>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </Main>
    </>
  )
}
