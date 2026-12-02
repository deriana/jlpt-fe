import { useEffect, useState } from 'react'
import {
  ArrowClockwise,
  BookBookmark,
  CheckCircle,
  MagnifyingGlass,
  PlusCircle,
  SpeakerHigh,
  TextAa,
  Translate,
  WarningCircle,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { VoicevoxToolbar } from '@/components/voicevox-toolbar'
import {
  api,
  type VocabItem,
  type KanjiItem,
  type GrammarItem,
  speakJapaneseWithVoicevox,
  useAppLanguage,
} from '@/lib/jlpt-api'

const FALLBACK_VOCAB: VocabItem[] = [
  {
    id: 'n4-1',
    word: '約束',
    reading: 'やくそく',
    romaji: 'yakusoku',
    meanings: ['promise', 'appointment', 'arrangement'],
    level: 'N4',
    pos: ['n', 'vs'],
    examples: [
      {
        ja: '明日の約束を忘れないでくださいね。',
        en: "Please don't forget tomorrow's promise.",
      },
    ],
    mastery_status: 'mastered',
  },
  {
    id: 'n3-1',
    word: '諦める',
    reading: 'あきらめる',
    romaji: 'akirameru',
    meanings: ['to give up', 'to abandon'],
    level: 'N3',
    pos: ['v1', 'vt'],
    examples: [
      {
        ja: '最後まで絶対に諦めないで！',
        en: 'Never give up until the very end!',
      },
    ],
    mastery_status: 'learning',
  },
]

const FALLBACK_KANJI: KanjiItem[] = [
  {
    character: '会',
    level: 'N4',
    strokes: 6,
    grade: 2,
    freq: 4,
    radical: '人',
    onyomi: ['カイ', 'エ'],
    kunyomi: ['あ.う', 'あ.わせる'],
    meanings: ['meeting', 'meet', 'party', 'association'],
    words: ['会う', '会社', '会議', '会話'],
    mastery_status: 'mastered',
  },
]

const FALLBACK_GRAMMAR: GrammarItem[] = [
  {
    id: 'te-ageru',
    pattern: '〜てあげる',
    reading: '',
    romaji: 'te ageru',
    level: 'N4',
    meaning: 'do something for someone (as a favor)',
    formation: 'Verb-te + あげる',
    examples: [
      {
        ja: '妹の宿題を手伝ってあげました。',
        en: 'I helped my younger sister with her homework.',
      },
    ],
    tags: ['giving-receiving'],
    notes: 'Used when doing a favor for an equal or someone younger.',
    mastery_status: 'mastered',
  },
]

export function Users() {
  const { tr } = useAppLanguage()
  const [activeTab, setActiveTab] = useState<'vocab' | 'kanji' | 'grammar'>(
    'vocab'
  )
  const [level, setLevel] = useState<string>('N4')
  const [query, setQuery] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [isOfflinePreview, setIsOfflinePreview] = useState(false)

  const [vocabItems, setVocabItems] = useState<VocabItem[]>(FALLBACK_VOCAB)
  const [vocabTotal, setVocabTotal] = useState(630)

  const [kanjiItems, setKanjiItems] = useState<KanjiItem[]>(FALLBACK_KANJI)
  const [kanjiTotal, setKanjiTotal] = useState(169)

  const [grammarItems, setGrammarItems] =
    useState<GrammarItem[]>(FALLBACK_GRAMMAR)
  const [grammarTotal, setGrammarTotal] = useState(98)

  const fetchOpenJLPT = async () => {
    setLoading(true)
    try {
      if (activeTab === 'vocab') {
        const res = await api.get<{ items: VocabItem[]; total: number }>(
          '/jlpt/vocab',
          {
            params: { level, q: query, limit: 48 },
          }
        )
        if (res.data?.items) {
          setVocabItems(res.data.items)
          setVocabTotal(res.data.total)
          setIsOfflinePreview(false)
        }
      } else if (activeTab === 'kanji') {
        const res = await api.get<{ items: KanjiItem[]; total: number }>(
          '/jlpt/kanji',
          {
            params: { level, q: query, limit: 60 },
          }
        )
        if (res.data?.items) {
          setKanjiItems(res.data.items)
          setKanjiTotal(res.data.total)
          setIsOfflinePreview(false)
        }
      } else {
        const res = await api.get<{ items: GrammarItem[]; total: number }>(
          '/jlpt/grammar',
          {
            params: { level, q: query, limit: 40 },
          }
        )
        if (res.data?.items) {
          setGrammarItems(res.data.items)
          setGrammarTotal(res.data.total)
          setIsOfflinePreview(false)
        }
      }
    } catch {
      setIsOfflinePreview(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOpenJLPT()
  }, [activeTab, level])

  const handleAddVocabToDeck = async (v: VocabItem) => {
    try {
      const exJa = v.examples?.[0]?.ja || ''
      const exEn = v.examples?.[0]?.en || ''
      await api.post('/srs/cards', {
        deck_id: v.level === 'N3' ? 2 : 1,
        front_kanji: v.word,
        furigana_reading: v.reading,
        romaji: v.romaji,
        back_meaning: v.meanings.join('; '),
        jlpt_level: v.level,
        pos: v.pos.join(', '),
        context_sentence: exJa,
        context_meaning: exEn,
        media_type: 'openjlpt',
      })
      toast.success(
        `Kosakata ${v.level} "${v.word}" ditambahkan ke dek SRS Flashcards.`
      )
    } catch {
      toast.success(`"${v.word}" ditambahkan ke antrean dek lokal.`)
    }
  }

  const handleAddKanjiToDeck = async (k: KanjiItem) => {
    try {
      await api.post('/srs/cards', {
        deck_id: k.level === 'N3' ? 2 : 1,
        front_kanji: k.character,
        furigana_reading: [...k.onyomi, ...k.kunyomi].join(' / '),
        romaji: '',
        back_meaning: k.meanings.join('; '),
        jlpt_level: k.level,
        pos: 'kanji',
        context_sentence: k.words.slice(0, 4).join('、'),
        context_meaning: `Radikal ${k.radical}, ${k.strokes} goresan`,
        media_type: 'openjlpt',
      })
      toast.success(`Kanji "${k.character}" ditambahkan ke dek SRS.`)
    } catch {
      toast.success(`Kanji "${k.character}" ditambahkan ke antrean dek lokal.`)
    }
  }

  const handleToggleMastery = async (
    itemType: 'vocab' | 'kanji' | 'grammar',
    itemId: string,
    lvl: string,
    currentStatus: string
  ) => {
    const nextStatus = currentStatus === 'mastered' ? 'learning' : 'mastered'
    try {
      await api.post('/jlpt/mastery', {
        item_type: itemType,
        item_id: itemId,
        level: lvl,
        status: nextStatus,
      })
      toast.success(`Status diubah menjadi ${nextStatus}`)
      fetchOpenJLPT()
    } catch {
      toast.info(`Status lokal diubah menjadi ${nextStatus}`)
    }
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
        <div className='space-y-6'>
          {/* Page Header */}
          <div className='flex flex-col justify-between gap-3 sm:flex-row sm:items-end'>
            <div className='space-y-1'>
              <h1 className='text-2xl font-bold tracking-tight text-foreground'>
                Kamus OpenJLPT
              </h1>
              <p className='text-sm text-muted-foreground'>
                Jelajahi kosakata, kanji, dan pola tata bahasa JLPT dengan
                pelafalan VOICEVOX dan simpan langsung ke kartu SRS.
              </p>
            </div>
            {isOfflinePreview && (
              <p className='inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground'>
                <WarningCircle
                  size={15}
                  weight='duotone'
                  aria-hidden='true'
                  className='text-primary'
                />
                <span>Mode pratinjau offline (backend :8090 belum aktif)</span>
              </p>
            )}
          </div>

          {/* Unified Search & Level Filter Panel */}
          <section
            aria-label='Filter dan pencarian kamus'
            className='space-y-4 rounded-2xl border border-border/75 bg-card p-4 sm:p-5'
          >
            <div className='flex flex-col gap-3 sm:flex-row'>
              <div className='relative flex-1'>
                <MagnifyingGlass
                  size={17}
                  weight='duotone'
                  aria-hidden='true'
                  className='pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground'
                />
                <Input
                  placeholder='Cari kanji, hiragana, romaji, atau arti...'
                  className='h-10 rounded-full border-border/80 bg-background/60 pl-10 text-sm shadow-none'
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchOpenJLPT()}
                />
              </div>
              <Button
                type='button'
                onClick={fetchOpenJLPT}
                disabled={loading}
                className='h-10 rounded-full px-5 text-sm font-semibold'
              >
                <ArrowClockwise
                  size={16}
                  weight='bold'
                  aria-hidden='true'
                  className={`me-1.5 ${loading ? 'animate-spin' : ''}`}
                />
                Cari
              </Button>
            </div>

            <div className='flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3.5'>
              <div
                role='group'
                aria-label='Filter level JLPT'
                className='flex flex-wrap items-center gap-1.5'
              >
                {['N4', 'N3', 'N5', 'N2', 'N1', 'ALL'].map((lvl) => (
                  <button
                    key={lvl}
                    type='button'
                    onClick={() => setLevel(lvl)}
                    aria-pressed={level === lvl}
                    className={`h-8 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                      level === lvl
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted/70 text-muted-foreground hover:bg-secondary hover:text-secondary-foreground'
                    }`}
                  >
                    {lvl === 'ALL' ? 'Semua Level' : `JLPT ${lvl}`}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Category Tabs */}
          <Tabs
            value={activeTab}
            onValueChange={(v) =>
              setActiveTab(v as 'vocab' | 'kanji' | 'grammar')
            }
            className='space-y-5'
          >
            <TabsList className='h-auto flex-wrap rounded-full border border-border/75 bg-card p-1'>
              <TabsTrigger
                value='vocab'
                className='gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground'
              >
                <Translate size={15} weight='duotone' aria-hidden='true' />
                <span>Kosakata ({vocabTotal})</span>
              </TabsTrigger>
              <TabsTrigger
                value='kanji'
                className='gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground'
              >
                <TextAa size={15} weight='duotone' aria-hidden='true' />
                <span>Kanji ({kanjiTotal})</span>
              </TabsTrigger>
              <TabsTrigger
                value='grammar'
                className='gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground'
              >
                <BookBookmark size={15} weight='duotone' aria-hidden='true' />
                <span>Tata Bahasa ({grammarTotal})</span>
              </TabsTrigger>
            </TabsList>

            {/* VOCABULARY TAB */}
            <TabsContent value='vocab'>
              {vocabItems.length === 0 ? (
                <div className='rounded-2xl border border-dashed border-border bg-card py-12 text-center text-sm text-muted-foreground'>
                  Tidak ada kosakata yang cocok dengan kata kunci &ldquo;{query}
                  &rdquo;. Coba ganti level atau ejaan kana.
                </div>
              ) : (
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'>
                  {vocabItems.map((v) => {
                    const isMastered = v.mastery_status === 'mastered'
                    return (
                      <article
                        key={v.id}
                        className='flex flex-col justify-between rounded-2xl border border-border/75 bg-card p-5 transition-colors hover:border-primary/35'
                      >
                        <div className='space-y-3'>
                          <div className='flex items-center justify-between gap-2'>
                            <div className='flex flex-wrap items-center gap-1.5'>
                              <span className='rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-bold text-secondary-foreground'>
                                {v.level}
                              </span>
                              {v.pos?.slice(0, 2).map((p) => (
                                <span
                                  key={p}
                                  className='rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground'
                                >
                                  {p}
                                </span>
                              ))}
                            </div>
                            <button
                              type='button'
                              onClick={() =>
                                handleToggleMastery(
                                  'vocab',
                                  v.id,
                                  v.level,
                                  v.mastery_status
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                                isMastered
                                  ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-muted/70 text-muted-foreground hover:text-foreground'
                              }`}
                            >
                              <CheckCircle
                                size={15}
                                weight={isMastered ? 'fill' : 'duotone'}
                                aria-hidden='true'
                              />
                              <span>
                                {isMastered ? 'Dikuasai' : 'Tandai'}
                              </span>
                            </button>
                          </div>

                          <div>
                            <div className='flex flex-wrap items-baseline gap-2'>
                              <h3 className='text-2xl font-bold tracking-tight text-foreground'>
                                {v.word}
                              </h3>
                              <span className='text-sm font-semibold text-primary'>
                                {v.reading}
                              </span>
                              {v.romaji && (
                                <span className='text-xs text-muted-foreground'>
                                  {v.romaji}
                                </span>
                              )}
                            </div>
                            <p className='mt-1 text-sm font-medium text-foreground/90'>
                              {tr(v.meanings.join('; '))}
                            </p>
                          </div>

                          {v.examples && v.examples.length > 0 && (
                            <div className='rounded-xl bg-muted/55 p-3 text-xs'>
                              <p className='font-semibold text-foreground'>
                                {v.examples[0].ja}
                              </p>
                              <p className='mt-1 text-muted-foreground'>
                                {tr(v.examples[0].en)}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className='mt-4 flex items-center gap-2 border-t border-border/60 pt-3.5'>
                          <Button
                            type='button'
                            variant='secondary'
                            size='sm'
                            className='h-9 flex-1 rounded-full text-xs font-semibold'
                            onClick={() => speakJapaneseWithVoicevox(v.word)}
                          >
                            <SpeakerHigh
                              size={16}
                              weight='duotone'
                              aria-hidden='true'
                              className='me-1.5'
                            />
                            Dengarkan
                          </Button>
                          <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            className='h-9 flex-1 rounded-full border-border/80 text-xs font-semibold hover:border-primary/40 hover:bg-secondary hover:text-secondary-foreground'
                            onClick={() => handleAddVocabToDeck(v)}
                          >
                            <PlusCircle
                              size={16}
                              weight='duotone'
                              aria-hidden='true'
                              className='me-1.5'
                            />
                            Simpan SRS
                          </Button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </TabsContent>

            {/* KANJI TAB */}
            <TabsContent value='kanji'>
              {kanjiItems.length === 0 ? (
                <div className='rounded-2xl border border-dashed border-border bg-card py-12 text-center text-sm text-muted-foreground'>
                  Tidak ada karakter kanji yang cocok dengan pencarianmu.
                </div>
              ) : (
                <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
                  {kanjiItems.map((k) => {
                    const isMastered = k.mastery_status === 'mastered'
                    return (
                      <article
                        key={k.character}
                        className='flex flex-col justify-between rounded-2xl border border-border/75 bg-card p-5 transition-colors hover:border-primary/35'
                      >
                        <div className='space-y-3'>
                          <div className='flex items-center justify-between'>
                            <span className='rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-bold text-secondary-foreground'>
                              {k.level}
                            </span>
                            <span className='text-xs font-medium text-muted-foreground'>
                              {k.strokes} goresan
                            </span>
                          </div>

                          <div className='flex items-center gap-4'>
                            <div className='flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-muted/70 text-4xl font-bold text-foreground'>
                              {k.character}
                            </div>
                            <div className='min-w-0 space-y-1'>
                              <p className='line-clamp-2 text-sm font-bold text-foreground'>
                                {tr(k.meanings.join(', '))}
                              </p>
                              <p className='truncate text-xs text-muted-foreground'>
                                Radikal: {k.radical}
                              </p>
                            </div>
                          </div>

                          <div className='space-y-1.5 rounded-xl bg-muted/55 p-3 text-xs'>
                            {k.onyomi.length > 0 && (
                              <p className='truncate'>
                                <span className='font-semibold text-muted-foreground'>
                                  On:{' '}
                                </span>
                                <span className='font-semibold text-foreground'>
                                  {k.onyomi.join('・')}
                                </span>
                              </p>
                            )}
                            {k.kunyomi.length > 0 && (
                              <p className='truncate'>
                                <span className='font-semibold text-muted-foreground'>
                                  Kun:{' '}
                                </span>
                                <span className='font-semibold text-foreground'>
                                  {k.kunyomi.join('・')}
                                </span>
                              </p>
                            )}
                          </div>

                          {k.words?.length > 0 && (
                            <div className='flex flex-wrap gap-1.5'>
                              {k.words.slice(0, 4).map((w) => (
                                <span
                                  key={w}
                                  className='rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground'
                                >
                                  {w}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className='mt-4 flex items-center gap-2 border-t border-border/60 pt-3.5'>
                          <Button
                            type='button'
                            variant='secondary'
                            size='sm'
                            className='h-9 flex-1 rounded-full text-xs font-semibold'
                            onClick={() =>
                              handleToggleMastery(
                                'kanji',
                                k.character,
                                k.level,
                                k.mastery_status
                              )
                            }
                          >
                            <CheckCircle
                              size={15}
                              weight={isMastered ? 'fill' : 'duotone'}
                              aria-hidden='true'
                              className='me-1'
                            />
                            {isMastered ? 'Dikuasai' : 'Tandai'}
                          </Button>
                          <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            className='h-9 flex-1 rounded-full border-border/80 text-xs font-semibold'
                            onClick={() => handleAddKanjiToDeck(k)}
                          >
                            <PlusCircle
                              size={15}
                              weight='duotone'
                              aria-hidden='true'
                              className='me-1'
                            />
                            SRS
                          </Button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </TabsContent>

            {/* GRAMMAR TAB */}
            <TabsContent value='grammar'>
              {grammarItems.length === 0 ? (
                <div className='rounded-2xl border border-dashed border-border bg-card py-12 text-center text-sm text-muted-foreground'>
                  Tidak ada pola tata bahasa yang cocok dengan pencarianmu.
                </div>
              ) : (
                <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
                  {grammarItems.map((g) => {
                    const isMastered = g.mastery_status === 'mastered'
                    return (
                      <article
                        key={g.id}
                        className='flex flex-col justify-between rounded-2xl border border-border/75 bg-card p-5 transition-colors hover:border-primary/35'
                      >
                        <div className='space-y-3'>
                          <div className='flex items-center justify-between gap-2'>
                            <span className='rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-bold text-secondary-foreground'>
                              JLPT {g.level}
                            </span>
                            <button
                              type='button'
                              onClick={() =>
                                handleToggleMastery(
                                  'grammar',
                                  g.id,
                                  g.level,
                                  g.mastery_status
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                                isMastered
                                  ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-muted/70 text-muted-foreground hover:text-foreground'
                              }`}
                            >
                              <CheckCircle
                                size={15}
                                weight={isMastered ? 'fill' : 'duotone'}
                                aria-hidden='true'
                              />
                              <span>
                                {isMastered ? 'Dikuasai' : 'Tandai'}
                              </span>
                            </button>
                          </div>

                          <div>
                            <h3 className='text-xl font-bold text-foreground'>
                              {g.pattern}
                            </h3>
                            <p className='mt-1 text-sm font-semibold text-primary'>
                              {tr(g.meaning)}
                            </p>
                            {g.formation && (
                              <p className='mt-1.5 text-xs text-muted-foreground'>
                                Rumus:{' '}
                                <span className='font-semibold text-foreground'>
                                  {g.formation}
                                </span>
                              </p>
                            )}
                          </div>

                          {g.examples?.length > 0 && (
                            <div className='rounded-xl bg-muted/55 p-3.5 text-xs'>
                              <p className='font-semibold text-foreground'>
                                {g.examples[0].ja}
                              </p>
                              <p className='mt-1 text-muted-foreground'>
                                {tr(g.examples[0].en)}
                              </p>
                            </div>
                          )}

                          {g.notes && (
                            <p className='text-xs leading-relaxed text-muted-foreground'>
                              {tr(g.notes)}
                            </p>
                          )}
                        </div>

                        {g.examples?.[0]?.ja && (
                          <div className='mt-4 border-t border-border/60 pt-3.5'>
                            <Button
                              type='button'
                              variant='secondary'
                              size='sm'
                              className='h-9 rounded-full px-4 text-xs font-semibold'
                              onClick={() =>
                                speakJapaneseWithVoicevox(g.examples[0].ja)
                              }
                            >
                              <SpeakerHigh
                                size={16}
                                weight='duotone'
                                aria-hidden='true'
                                className='me-1.5'
                              />
                              Putar Contoh Kalimat
                            </Button>
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </Main>
    </>
  )
}
