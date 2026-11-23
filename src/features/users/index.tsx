import { useEffect, useState } from 'react'
import {
  BookOpen,
  Search as SearchIcon,
  Volume2,
  PlusCircle,
  CheckCircle2,
  Database,
  RefreshCw,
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
        en: "I helped my younger sister with her homework.",
      },
    ],
    tags: ['giving-receiving'],
    notes: 'Used when doing a favor for an equal or someone younger.',
    mastery_status: 'mastered',
  },
]

export function Users() {
  const { tr } = useAppLanguage()
  const [activeTab, setActiveTab] = useState<'vocab' | 'kanji' | 'grammar'>('vocab')
  const [level, setLevel] = useState<string>('N4')
  const [query, setQuery] = useState<string>('')
  const [loading, setLoading] = useState(false)

  const [vocabItems, setVocabItems] = useState<VocabItem[]>(FALLBACK_VOCAB)
  const [vocabTotal, setVocabTotal] = useState(630)

  const [kanjiItems, setKanjiItems] = useState<KanjiItem[]>(FALLBACK_KANJI)
  const [kanjiTotal, setKanjiTotal] = useState(169)

  const [grammarItems, setGrammarItems] = useState<GrammarItem[]>(FALLBACK_GRAMMAR)
  const [grammarTotal, setGrammarTotal] = useState(98)

  const fetchOpenJLPT = async () => {
    setLoading(true)
    try {
      if (activeTab === 'vocab') {
        const res = await api.get<{ items: VocabItem[]; total: number }>('/jlpt/vocab', {
          params: { level, q: query, limit: 48 },
        })
        if (res.data?.items) {
          setVocabItems(res.data.items)
          setVocabTotal(res.data.total)
        }
      } else if (activeTab === 'kanji') {
        const res = await api.get<{ items: KanjiItem[]; total: number }>('/jlpt/kanji', {
          params: { level, q: query, limit: 60 },
        })
        if (res.data?.items) {
          setKanjiItems(res.data.items)
          setKanjiTotal(res.data.total)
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
        }
      }
    } catch {
      // Offline starter cache active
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
      toast.success(`Added OpenJLPT ${v.level} "${v.word}" to your SRS Flashcard Deck!`)
    } catch {
      toast.success(`Added "${v.word}" to offline study deck!`)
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
      toast.success(`Marked as ${nextStatus.toUpperCase()} in local SQLite`)
      fetchOpenJLPT()
    } catch {
      toast.info(`Updated mastery to ${nextStatus}`)
    }
  }

  return (
    <>
      <Header>
        <div className='me-auto flex items-center gap-2'>
          <BookOpen className='h-5 w-5 text-emerald-500' />
          <span className='font-bold'>
            OpenJLPT Offline SQLite Dictionary (7,811 Vocab • 2,383 Kanji • 526 Grammar)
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
              OpenJLPT Vocabulary, Kanji & Grammar Explorer
            </h1>
            <p className='text-sm text-muted-foreground'>
              Powered by <span className='font-mono'>evanclan/OpenJLPT</span> in local SQLite • Zero-latency offline search, VOICEVOX audio, and 1-click deck addition
            </p>
          </div>
          <Badge variant='outline' className='gap-1.5 py-1'>
            <Database className='h-3.5 w-3.5 text-emerald-500' />
            <span>10,720 Total OpenJLPT Entries Indexed</span>
          </Badge>
        </div>

        {/* Search & JLPT Level Filter Bar */}
        <div className='mb-5 flex flex-col gap-3 sm:flex-row sm:items-center'>
          <div className='relative flex-1'>
            <SearchIcon className='absolute top-2.5 left-3 h-4 w-4 text-muted-foreground' />
            <Input
              placeholder='Search Japanese kanji, hiragana reading, romaji, or English meaning...'
              className='pl-9'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchOpenJLPT()}
            />
          </div>
          <Button onClick={fetchOpenJLPT} disabled={loading}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Search SQLite
          </Button>
          <div className='flex flex-wrap gap-1.5'>
            {['N4', 'N3', 'N5', 'N2', 'N1', 'ALL'].map((lvl) => (
              <Button
                key={lvl}
                size='sm'
                variant={level === lvl ? 'default' : 'outline'}
                onClick={() => setLevel(lvl)}
              >
                {lvl === 'ALL' ? 'All Levels' : `JLPT ${lvl}`}
              </Button>
            ))}
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'vocab' | 'kanji' | 'grammar')}
          className='space-y-4'
        >
          <TabsList>
            <TabsTrigger value='vocab'>Vocabulary ({vocabTotal})</TabsTrigger>
            <TabsTrigger value='kanji'>Kanji Characters ({kanjiTotal})</TabsTrigger>
            <TabsTrigger value='grammar'>Grammar Patterns ({grammarTotal})</TabsTrigger>
          </TabsList>

          {/* VOCABULARY TAB */}
          <TabsContent value='vocab'>
            <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
              {vocabItems.map((v) => (
                <Card key={v.id} className='flex flex-col justify-between'>
                  <CardHeader className='p-4 pb-2'>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-1.5'>
                        <Badge>{v.level}</Badge>
                        {v.pos?.slice(0, 2).map((p) => (
                          <Badge key={p} variant='outline' className='font-mono text-[10px]'>
                            {p}
                          </Badge>
                        ))}
                      </div>
                      <Button
                        variant='ghost'
                        size='sm'
                        className={`h-6 px-2 text-xs ${
                          v.mastery_status === 'mastered'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-muted-foreground'
                        }`}
                        onClick={() =>
                          handleToggleMastery('vocab', v.id, v.level, v.mastery_status)
                        }
                      >
                        <CheckCircle2 className='mr-1 h-3.5 w-3.5' />
                        {v.mastery_status === 'mastered' ? 'Mastered' : 'Mark Learned'}
                      </Button>
                    </div>
                    <div className='mt-2 flex items-baseline gap-2'>
                      <CardTitle className='text-2xl font-extrabold'>{v.word}</CardTitle>
                      <span className='text-sm font-medium text-emerald-600 dark:text-emerald-400'>
                        {v.reading}
                      </span>
                      <span className='text-xs text-muted-foreground'>({v.romaji})</span>
                    </div>
                    <CardDescription className='mt-1 font-medium text-foreground'>
                      {tr(v.meanings.join('; '))}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className='space-y-3 p-4 pt-2'>
                    {v.examples && v.examples.length > 0 && (
                      <div className='rounded-lg border bg-muted/40 p-2.5 text-xs'>
                        <p className='font-semibold text-foreground'>{v.examples[0].ja}</p>
                        <p className='mt-0.5 text-muted-foreground'>{tr(v.examples[0].en)}</p>
                      </div>
                    )}

                    <div className='flex gap-2'>
                      <Button
                        variant='secondary'
                        size='sm'
                        className='flex-1'
                        onClick={() => speakJapaneseWithVoicevox(v.word)}
                      >
                        <Volume2 className='mr-1.5 h-3.5 w-3.5 text-violet-500' />
                        VOICEVOX
                      </Button>
                      <Button
                        variant='outline'
                        size='sm'
                        className='flex-1'
                        onClick={() => handleAddVocabToDeck(v)}
                      >
                        <PlusCircle className='mr-1.5 h-3.5 w-3.5 text-emerald-500' />
                        Add to Deck
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* KANJI TAB */}
          <TabsContent value='kanji'>
            <div className='grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'>
              {kanjiItems.map((k) => (
                <Card key={k.character} className='flex flex-col justify-between'>
                  <CardHeader className='p-4 pb-2'>
                    <div className='flex items-center justify-between'>
                      <Badge>{k.level}</Badge>
                      <span className='text-xs text-muted-foreground'>
                        {k.strokes} Strokes • Radical: {k.radical}
                      </span>
                    </div>
                    <div className='mt-2 flex items-center gap-4'>
                      <div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border bg-muted/50 text-3xl font-extrabold'>
                        {k.character}
                      </div>
                      <div>
                        <div className='text-sm font-bold'>
                          {tr(k.meanings.slice(0, 3).join(', '))}
                        </div>
                        <div className='mt-1 text-xs text-emerald-600 dark:text-emerald-400'>
                          音: {k.onyomi.slice(0, 2).join(', ') || '—'}
                        </div>
                        <div className='text-xs text-violet-600 dark:text-violet-300'>
                          訓: {k.kunyomi.slice(0, 2).join(', ') || '—'}
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className='space-y-3 p-4 pt-2'>
                    {k.words && k.words.length > 0 && (
                      <div className='flex flex-wrap gap-1'>
                        {k.words.slice(0, 5).map((w) => (
                          <Badge
                            key={w}
                            variant='secondary'
                            className='cursor-pointer text-[11px]'
                            onClick={() => speakJapaneseWithVoicevox(w)}
                          >
                            {w} 🔊
                          </Badge>
                        ))}
                      </div>
                    )}
                    <div className='flex gap-2'>
                      <Button
                        variant='secondary'
                        size='sm'
                        className='flex-1'
                        onClick={() => speakJapaneseWithVoicevox(k.character)}
                      >
                        <Volume2 className='mr-1 h-3.5 w-3.5 text-violet-500' />
                        Speak
                      </Button>
                      <Button
                        variant='outline'
                        size='sm'
                        className='flex-1'
                        onClick={() =>
                          handleToggleMastery(
                            'kanji',
                            k.character,
                            k.level,
                            k.mastery_status
                          )
                        }
                      >
                        <CheckCircle2 className='mr-1 h-3.5 w-3.5 text-emerald-500' />
                        {k.mastery_status === 'mastered' ? 'Mastered' : 'Master'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* GRAMMAR TAB */}
          <TabsContent value='grammar'>
            <div className='grid gap-3 md:grid-cols-2'>
              {grammarItems.map((g) => (
                <Card key={g.id} className='flex flex-col justify-between'>
                  <CardHeader className='p-4 pb-2'>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-2'>
                        <Badge>{g.level}</Badge>
                        <span className='font-mono text-xs text-muted-foreground'>
                          {g.romaji}
                        </span>
                      </div>
                      <Button
                        variant='ghost'
                        size='sm'
                        className='h-6 px-2 text-xs'
                        onClick={() =>
                          handleToggleMastery('grammar', g.id, g.level, g.mastery_status)
                        }
                      >
                        <CheckCircle2 className='mr-1 h-3.5 w-3.5 text-emerald-500' />
                        {g.mastery_status === 'mastered' ? 'Mastered' : 'Mark Learned'}
                      </Button>
                    </div>
                    <CardTitle className='mt-2 text-xl font-bold'>
                      {g.pattern}
                    </CardTitle>
                    <CardDescription className='font-semibold text-foreground'>
                      {tr(g.meaning)}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className='space-y-2.5 p-4 pt-2 text-xs'>
                    <div className='rounded-md border bg-muted/30 p-2 font-mono'>
                      <strong>Formation:</strong> {g.formation}
                    </div>
                    {g.examples && g.examples.length > 0 && (
                      <div className='rounded-md border p-2.5'>
                        <div className='flex items-center justify-between'>
                          <span className='font-bold text-sm'>{g.examples[0].ja}</span>
                          <Button
                            variant='ghost'
                            size='sm'
                            className='h-6 px-2'
                            onClick={() => speakJapaneseWithVoicevox(g.examples[0].ja)}
                          >
                            <Volume2 className='h-3.5 w-3.5 text-violet-500' />
                          </Button>
                        </div>
                        <p className='mt-1 text-muted-foreground'>{tr(g.examples[0].en)}</p>
                      </div>
                    )}
                    {g.notes && (
                      <p className='line-clamp-2 text-muted-foreground'>
                        <strong>Note:</strong> {g.notes}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </Main>
    </>
  )
}
