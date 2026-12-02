import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowClockwise,
  ArrowRight,
  BookBookmark,
  BookOpenText,
  Cards,
  ChatsCircle,
  FilmStrip,
  Fire,
  SpeakerHigh,
  TextAa,
  Translate,
  WarningCircle,
} from '@phosphor-icons/react'
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { VoicevoxToolbar } from '@/components/voicevox-toolbar'
import {
  api,
  type DashboardSummary,
  speakJapaneseWithVoicevox,
} from '@/lib/jlpt-api'

const FALLBACK_SUMMARY: DashboardSummary = {
  streak_days: 14,
  today_study_minutes: 34,
  daily_goal_minutes: 30,
  due_cards_count: 14,
  total_reviews_count: 369,
  mined_sentences_count: 39,
  media_deck_ratio_pct: 64.5,
  offline_session_ratio: 78.4,
  n4_n3_combined_coverage: 66.4,
  target_coverage_goal_pct: 90.0,
  six_month_projection_pct: 91.2,
  n4_mastery: {
    level: 'N4',
    vocab_total: 630,
    vocab_learned: 492,
    vocab_coverage: 78.1,
    kanji_total: 169,
    kanji_learned: 138,
    kanji_coverage: 81.7,
    grammar_total: 98,
    grammar_learned: 81,
    grammar_coverage: 82.7,
  },
  n3_mastery: {
    level: 'N3',
    vocab_total: 1659,
    vocab_learned: 1028,
    vocab_coverage: 62.0,
    kanji_total: 387,
    kanji_learned: 248,
    kanji_coverage: 64.1,
    grammar_total: 101,
    grammar_learned: 66,
    grammar_coverage: 65.3,
  },
  weak_spots: [
    {
      term: '複雑',
      reading: 'ふくざつ',
      meaning: 'complex, complicated',
      level: 'N4',
      item_type: 'vocab',
      lapses: 3,
      accuracy_rate: 69.2,
    },
    {
      term: '雰囲気',
      reading: 'ふんいき',
      meaning: 'atmosphere, mood, ambiance',
      level: 'N3',
      item_type: 'vocab',
      lapses: 3,
      accuracy_rate: 69.2,
    },
    {
      term: '相談',
      reading: 'そうだん',
      meaning: 'consultation, discussion',
      level: 'N4',
      item_type: 'vocab',
      lapses: 2,
      accuracy_rate: 78.2,
    },
    {
      term: '準備',
      reading: 'じゅんび',
      meaning: 'preparation, arrangements',
      level: 'N4',
      item_type: 'vocab',
      lapses: 1,
      accuracy_rate: 87.2,
    },
    {
      term: '偶然',
      reading: 'ぐうぜん',
      meaning: 'by chance, coincidence',
      level: 'N3',
      item_type: 'vocab',
      lapses: 1,
      accuracy_rate: 87.2,
    },
  ],
  weekly_activity: [
    {
      date: 'Sen',
      cards_reviewed: 42,
      minutes_studied: 32,
      sentences_mined: 4,
      offline_sessions: 1,
      accuracy_pct: 86,
    },
    {
      date: 'Sel',
      cards_reviewed: 55,
      minutes_studied: 38,
      sentences_mined: 6,
      offline_sessions: 2,
      accuracy_pct: 89,
    },
    {
      date: 'Rab',
      cards_reviewed: 38,
      minutes_studied: 30,
      sentences_mined: 3,
      offline_sessions: 1,
      accuracy_pct: 85,
    },
    {
      date: 'Kam',
      cards_reviewed: 64,
      minutes_studied: 45,
      sentences_mined: 8,
      offline_sessions: 2,
      accuracy_pct: 91,
    },
    {
      date: 'Jum',
      cards_reviewed: 50,
      minutes_studied: 35,
      sentences_mined: 5,
      offline_sessions: 1,
      accuracy_pct: 90,
    },
    {
      date: 'Sab',
      cards_reviewed: 72,
      minutes_studied: 48,
      sentences_mined: 9,
      offline_sessions: 2,
      accuracy_pct: 93,
    },
    {
      date: 'Hari ini',
      cards_reviewed: 48,
      minutes_studied: 34,
      sentences_mined: 4,
      offline_sessions: 1,
      accuracy_pct: 92,
    },
  ],
  sqlite_query_latency_ms: 0.42,
}

export function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary>(FALLBACK_SUMMARY)
  const [loading, setLoading] = useState(false)
  const [isOfflinePreview, setIsOfflinePreview] = useState(false)
  const [speakingTerm, setSpeakingTerm] = useState<string | null>(null)

  const fetchSummary = async () => {
    setLoading(true)
    try {
      const res = await api.get<DashboardSummary>('/dashboard/summary')
      if (res.data) {
        setSummary(res.data)
        setIsOfflinePreview(false)
      }
    } catch {
      setIsOfflinePreview(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSummary()
  }, [])

  const handleSpeak = async (term: string) => {
    setSpeakingTerm(term)
    try {
      await speakJapaneseWithVoicevox(term)
    } finally {
      setSpeakingTerm(null)
    }
  }

  const vocabLearned =
    summary.n4_mastery.vocab_learned + summary.n3_mastery.vocab_learned
  const vocabTotal =
    summary.n4_mastery.vocab_total + summary.n3_mastery.vocab_total
  const kanjiLearned =
    summary.n4_mastery.kanji_learned + summary.n3_mastery.kanji_learned
  const kanjiTotal =
    summary.n4_mastery.kanji_total + summary.n3_mastery.kanji_total
  const grammarLearned =
    summary.n4_mastery.grammar_learned + summary.n3_mastery.grammar_learned
  const grammarTotal =
    summary.n4_mastery.grammar_total + summary.n3_mastery.grammar_total

  const dailyGoalPct = Math.min(
    100,
    Math.round(
      (summary.today_study_minutes / Math.max(1, summary.daily_goal_minutes)) *
        100
    )
  )
  const ringRadius = 46
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset =
    ringCircumference - (dailyGoalPct / 100) * ringCircumference

  const subjectPills = [
    {
      label: 'Kosakata',
      progress: `${vocabLearned}/${vocabTotal}`,
      pct: Math.round((vocabLearned / Math.max(1, vocabTotal)) * 100),
      icon: Translate,
      iconBg: 'bg-secondary text-secondary-foreground',
      url: '/users',
    },
    {
      label: 'Kanji',
      progress: `${kanjiLearned}/${kanjiTotal}`,
      pct: Math.round((kanjiLearned / Math.max(1, kanjiTotal)) * 100),
      icon: TextAa,
      iconBg: 'bg-[#CBD6E2]/55 text-[#38506B] dark:bg-[#8FAAC5]/18 dark:text-[#CBD6E2]',
      url: '/tasks',
    },
    {
      label: 'Tata Bahasa',
      progress: `${grammarLearned}/${grammarTotal}`,
      pct: Math.round((grammarLearned / Math.max(1, grammarTotal)) * 100),
      icon: BookBookmark,
      iconBg: 'bg-[#F79476]/24 text-[#8E1F1A] dark:bg-[#F79476]/16 dark:text-[#F79476]',
      url: '/users',
    },
  ]

  const studyModules = [
    {
      category: 'SRS SM-2',
      title: 'Review Kartu Harian',
      meta: `${summary.due_cards_count} kartu menunggu`,
      description: 'Latih ingatan kanji dan kosakata sesuai jadwal interval.',
      url: '/tasks',
      icon: Cards,
      tint: 'bg-secondary text-secondary-foreground',
    },
    {
      category: 'Sentence Miner',
      title: 'Ekstrak Kalimat Anime & Lagu',
      meta: `${summary.mined_sentences_count} kalimat tersimpan`,
      description: 'Cocokkan subtitle SRT atau lirik LRC dengan kosakata JLPT.',
      url: '/apps',
      icon: FilmStrip,
      tint: 'bg-[#CBD6E2]/55 text-[#38506B] dark:bg-[#8FAAC5]/18 dark:text-[#CBD6E2]',
    },
    {
      category: 'Kamus Lokal',
      title: 'Kamus OpenJLPT N4 & N3',
      meta: `${vocabTotal.toLocaleString()} entri aktif`,
      description: 'Cari arti, bacaan kana, dan contoh pola kalimat secara offline.',
      url: '/users',
      icon: BookOpenText,
      tint: 'bg-[#F79476]/24 text-[#8E1F1A] dark:bg-[#F79476]/16 dark:text-[#F79476]',
    },
  ]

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
        <div className='grid grid-cols-1 gap-6 xl:grid-cols-12'>
          {/* Left Main Study Column */}
          <div className='space-y-6 xl:col-span-8'>
            {/* Study Focus Hero Banner: Momiji Maple Crimson canopy framing Mount Fuji */}
            <section
              aria-label='Fokus belajar hari ini'
              className='relative overflow-hidden rounded-2xl bg-[linear-gradient(125deg,#8E1F1A_0%,#B82B3C_58%,#C83244_100%)] p-6 text-white sm:p-7 dark:bg-[linear-gradient(125deg,#7A1A17_0%,#A42435_60%,#B82B3C_100%)]'
            >
              {/* Subtle Mount Fuji silhouette & warm persimmon sun linework, purely decorative */}
              <svg
                aria-hidden='true'
                viewBox='0 0 360 200'
                fill='none'
                className='pointer-events-none absolute -end-4 -bottom-2 h-44 w-72 text-white/18'
              >
                <path
                  d='M40 190L178 44C185 37 195 37 202 44L340 190'
                  stroke='currentColor'
                  strokeWidth='2'
                  strokeLinecap='round'
                />
                <path
                  d='M138 86L164 98L190 80L214 96L242 86'
                  stroke='currentColor'
                  strokeWidth='1.75'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
                <circle
                  cx='286'
                  cy='48'
                  r='22'
                  stroke='#F79476'
                  strokeOpacity='0.55'
                  strokeWidth='2'
                />
              </svg>

              <div className='relative z-10 flex flex-col gap-5'>
                <div className='max-w-xl space-y-2.5'>
                  <p className='text-xs font-semibold tracking-wider text-[#FFD5C7] uppercase'>
                    Target JLPT N4 &amp; N3
                  </p>
                  <h1 className='text-2xl leading-tight font-bold tracking-tight text-white sm:text-[28px]'>
                    Lanjutkan Penguasaan Kanji dan Kosakata Harian
                  </h1>
                  <p className='text-sm leading-relaxed text-white/88'>
                    Cakupan materi gabungan saat ini{' '}
                    <strong className='font-bold text-white'>
                      {summary.n4_n3_combined_coverage}%
                    </strong>{' '}
                    dari target {summary.target_coverage_goal_pct}%. Proyeksi 6
                    bulan berada di {summary.six_month_projection_pct}%.
                  </p>
                </div>

                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <div className='flex shrink-0 items-center gap-2.5'>
                    <Button
                      asChild
                      className='h-10 rounded-full bg-white px-5 text-sm font-semibold text-[#1D2D3E] shadow-xs hover:bg-[#F3F6FA]'
                    >
                      <Link to='/tasks'>
                        <span>Review {summary.due_cards_count} Kartu</span>
                        <ArrowRight
                          size={15}
                          weight='bold'
                          aria-hidden='true'
                          className='ms-1.5'
                        />
                      </Link>
                    </Button>
                    <Button
                      type='button'
                      variant='ghost'
                      onClick={fetchSummary}
                      disabled={loading}
                      aria-label='Muat ulang data dashboard'
                      className='h-10 gap-1.5 rounded-full bg-white/16 px-3.5 text-xs font-semibold text-white hover:bg-white/24 hover:text-white'
                    >
                      <ArrowClockwise
                        size={15}
                        weight='bold'
                        aria-hidden='true'
                        className={loading ? 'animate-spin' : ''}
                      />
                      <span>Muat ulang</span>
                    </Button>
                  </div>

                  {isOfflinePreview && (
                    <p className='inline-flex items-center gap-1.5 rounded-full bg-black/18 px-3 py-1.5 text-xs font-medium text-white/92'>
                      <WarningCircle
                        size={14}
                        weight='duotone'
                        aria-hidden='true'
                      />
                      <span>Pratinjau offline</span>
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* 3 Subject Progress Pills */}
            <section
              aria-label='Ringkasan cakupan materi'
              className='grid grid-cols-1 gap-3.5 sm:grid-cols-3'
            >
              {subjectPills.map((item) => (
                <Link
                  key={item.label}
                  to={item.url}
                  className='group flex items-center gap-3.5 rounded-2xl border border-border/75 bg-card p-4 transition-colors hover:border-primary/40'
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}
                  >
                    <item.icon size={22} weight='duotone' aria-hidden='true' />
                  </span>
                  <div className='min-w-0 flex-1'>
                    <p className='text-xs font-medium text-muted-foreground'>
                      {item.progress} dikuasai
                    </p>
                    <p className='truncate text-[15px] font-bold text-foreground'>
                      {item.label}
                    </p>
                  </div>
                  <span className='text-sm font-bold text-primary'>
                    {item.pct}%
                  </span>
                </Link>
              ))}
            </section>

            {/* Main Content Tabs */}
            <Tabs defaultValue='modules' className='space-y-5'>
              <div className='flex flex-wrap items-center justify-between gap-3'>
                <h2 className='text-lg font-bold tracking-tight text-foreground'>
                  Ruang Belajar
                </h2>
                <TabsList className='h-auto flex-wrap rounded-full bg-card p-1 border border-border/75'>
                  <TabsTrigger
                    value='modules'
                    className='rounded-full px-4 py-1.5 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground'
                  >
                    Modul &amp; Perlu Dilatih
                  </TabsTrigger>
                  <TabsTrigger
                    value='breakdown'
                    className='rounded-full px-4 py-1.5 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground'
                  >
                    Detail N4 vs N3
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value='modules' className='space-y-6'>
                {/* Study Module Cards */}
                <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
                  {studyModules.map((mod) => (
                    <Link
                      key={mod.title}
                      to={mod.url}
                      className='group flex flex-col justify-between rounded-2xl border border-border/75 bg-card p-5 transition-colors hover:border-primary/45'
                    >
                      <div className='space-y-3.5'>
                        <div className='flex items-center justify-between gap-2'>
                          <span
                            className={`flex h-10 w-10 items-center justify-center rounded-xl ${mod.tint}`}
                          >
                            <mod.icon
                              size={21}
                              weight='duotone'
                              aria-hidden='true'
                            />
                          </span>
                          <span className='rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground'>
                            {mod.category}
                          </span>
                        </div>
                        <div className='space-y-1'>
                          <h3 className='text-[15px] font-bold text-foreground group-hover:text-primary'>
                            {mod.title}
                          </h3>
                          <p className='text-xs leading-relaxed text-muted-foreground'>
                            {mod.description}
                          </p>
                        </div>
                      </div>
                      <div className='mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs font-semibold text-foreground'>
                        <span>{mod.meta}</span>
                        <ArrowRight
                          size={15}
                          weight='bold'
                          aria-hidden='true'
                          className='text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary'
                        />
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Weak-Spot Vocabulary Table */}
                <Card className='rounded-2xl border-border/75 bg-card shadow-none'>
                  <CardHeader className='flex flex-row items-center justify-between gap-3 pb-3'>
                    <div>
                      <CardTitle className='text-base font-bold'>
                        Kosakata Perlu Diulang
                      </CardTitle>
                      <CardDescription className='text-xs'>
                        Diurutkan berdasarkan frekuensi lupa tertinggi pada sesi
                        SRS
                      </CardDescription>
                    </div>
                    <Button
                      asChild
                      variant='ghost'
                      size='sm'
                      className='rounded-full text-xs font-semibold text-primary hover:bg-secondary'
                    >
                      <Link to='/tasks'>Latih semua</Link>
                    </Button>
                  </CardHeader>
                  <CardContent className='px-4 pb-4 sm:px-6'>
                    {summary.weak_spots.length === 0 ? (
                      <div className='rounded-xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground'>
                        Belum ada kosakata bermasalah. Mulai sesi review SRS
                        untuk merekam akurasi belajarmu.
                      </div>
                    ) : (
                      <div className='divide-y divide-border/65'>
                        {summary.weak_spots.map((spot) => (
                          <div
                            key={`${spot.term}-${spot.level}`}
                            className='flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1'
                          >
                            <div className='flex min-w-0 items-center gap-3'>
                              <span className='flex h-10 min-w-10 items-center justify-center rounded-xl bg-secondary px-2 text-sm font-bold text-secondary-foreground'>
                                {spot.level}
                              </span>
                              <div className='min-w-0'>
                                <div className='flex items-baseline gap-2'>
                                  <span className='text-base font-bold text-foreground'>
                                    {spot.term}
                                  </span>
                                  <span className='text-xs text-muted-foreground'>
                                    {spot.reading}
                                  </span>
                                </div>
                                <p className='truncate text-xs text-muted-foreground'>
                                  {spot.meaning}
                                </p>
                              </div>
                            </div>

                            <div className='flex items-center gap-3'>
                              <div className='text-end'>
                                <p className='text-xs font-bold text-foreground'>
                                  {spot.accuracy_rate}%
                                </p>
                                <p className='text-[11px] text-muted-foreground'>
                                  {spot.lapses}x lupa
                                </p>
                              </div>
                              <Button
                                type='button'
                                variant='outline'
                                size='icon'
                                onClick={() => handleSpeak(spot.term)}
                                disabled={speakingTerm === spot.term}
                                aria-label={`Putar pelafalan ${spot.term}`}
                                className='h-9 w-9 rounded-full border-border/80 hover:border-primary/40 hover:bg-secondary hover:text-secondary-foreground'
                              >
                                <SpeakerHigh
                                  size={17}
                                  weight='duotone'
                                  aria-hidden='true'
                                />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value='breakdown'>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                  {[summary.n4_mastery, summary.n3_mastery].map((lvl) => (
                    <Card
                      key={lvl.level}
                      className='rounded-2xl border-border/75 bg-card shadow-none'
                    >
                      <CardHeader className='pb-3'>
                        <CardTitle className='text-base font-bold'>
                          Penguasaan JLPT {lvl.level}
                        </CardTitle>
                        <CardDescription className='text-xs'>
                          Rincian kosakata, kanji, dan tata bahasa OpenJLPT
                        </CardDescription>
                      </CardHeader>
                      <CardContent className='space-y-4'>
                        {[
                          {
                            name: 'Kosakata',
                            learned: lvl.vocab_learned,
                            total: lvl.vocab_total,
                            pct: lvl.vocab_coverage,
                          },
                          {
                            name: 'Kanji',
                            learned: lvl.kanji_learned,
                            total: lvl.kanji_total,
                            pct: lvl.kanji_coverage,
                          },
                          {
                            name: 'Tata Bahasa',
                            learned: lvl.grammar_learned,
                            total: lvl.grammar_total,
                            pct: lvl.grammar_coverage,
                          },
                        ].map((row) => (
                          <div key={row.name} className='space-y-1.5'>
                            <div className='flex items-center justify-between text-xs'>
                              <span className='font-semibold text-foreground'>
                                {row.name}
                              </span>
                              <span className='text-muted-foreground'>
                                {row.learned}/{row.total} ({row.pct}%)
                              </span>
                            </div>
                            <div className='h-2 w-full overflow-hidden rounded-full bg-muted'>
                              <div
                                className='h-full rounded-full bg-primary transition-all'
                                style={{
                                  width: `${Math.min(100, row.pct)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Right Statistics & Companion Rail */}
          <aside
            aria-label='Statistik belajar dan pendamping AI'
            className='space-y-6 xl:col-span-4'
          >
            {/* Daily Study Ring Card */}
            <Card className='rounded-2xl border-border/75 bg-card shadow-none'>
              <CardHeader className='pb-2'>
                <CardTitle className='text-base font-bold'>
                  Statistik Hari Ini
                </CardTitle>
              </CardHeader>
              <CardContent className='flex flex-col items-center text-center'>
                <div className='relative my-2 flex h-32 w-32 items-center justify-center'>
                  <svg
                    viewBox='0 0 112 112'
                    className='h-full w-full -rotate-90'
                    aria-hidden='true'
                  >
                    <circle
                      cx='56'
                      cy='56'
                      r={ringRadius}
                      fill='none'
                      stroke='currentColor'
                      strokeWidth='9'
                      className='text-muted'
                    />
                    <circle
                      cx='56'
                      cy='56'
                      r={ringRadius}
                      fill='none'
                      stroke='currentColor'
                      strokeWidth='9'
                      strokeLinecap='round'
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className='text-primary transition-all duration-300'
                    />
                  </svg>
                  <div className='absolute inset-0 flex flex-col items-center justify-center'>
                    <span className='text-2xl font-extrabold tracking-tight text-foreground'>
                      {dailyGoalPct}%
                    </span>
                    <span className='text-[11px] font-medium text-muted-foreground'>
                      {summary.today_study_minutes}/{summary.daily_goal_minutes}{' '}
                      mnt
                    </span>
                  </div>
                </div>

                <h3 className='mt-2 text-base font-bold text-foreground'>
                  Target Harian Tercapai
                </h3>
                <p className='mt-1 text-xs text-muted-foreground'>
                  Pertahankan ritme belajarmu agar retensi kanji tetap tinggi.
                </p>

                <div className='mt-4 grid w-full grid-cols-2 gap-2.5'>
                  <div className='rounded-xl bg-muted/65 p-3 text-start'>
                    <div className='flex items-center gap-1.5 text-xs font-medium text-muted-foreground'>
                      <Fire
                        size={15}
                        weight='duotone'
                        aria-hidden='true'
                        className='text-primary'
                      />
                      <span>Streak</span>
                    </div>
                    <p className='mt-1 text-lg font-bold text-foreground'>
                      {summary.streak_days} hari
                    </p>
                  </div>
                  <div className='rounded-xl bg-muted/65 p-3 text-start'>
                    <p className='text-xs font-medium text-muted-foreground'>
                      Total Review
                    </p>
                    <p className='mt-1 text-lg font-bold text-foreground'>
                      {summary.total_reviews_count}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Weekly Activity Chart */}
            <Card className='rounded-2xl border-border/75 bg-card shadow-none'>
              <CardHeader className='pb-2'>
                <CardTitle className='text-sm font-bold'>
                  Kartu Direview per Hari (7 Hari Terakhir)
                </CardTitle>
                <CardDescription className='text-xs'>
                  Bar gelap menandai sesi belajar hari ini
                </CardDescription>
              </CardHeader>
              <CardContent className='pt-2'>
                <div className='h-44 w-full'>
                  <ResponsiveContainer width='100%' height='100%'>
                    <BarChart
                      data={summary.weekly_activity}
                      margin={{ top: 8, right: 4, left: -24, bottom: 0 }}
                    >
                      <XAxis
                        dataKey='date'
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      />
                      <Tooltip
                        cursor={{ fill: 'var(--muted)', opacity: 0.45 }}
                        contentStyle={{
                          backgroundColor: 'var(--foreground)',
                          color: 'var(--background)',
                          borderRadius: '10px',
                          border: 'none',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}
                        itemStyle={{ color: 'var(--background)' }}
                        labelStyle={{ color: 'var(--background)' }}
                      />
                      <Bar dataKey='cards_reviewed' radius={[8, 8, 8, 8]} barSize={22}>
                        {summary.weekly_activity.map((entry, idx) => (
                          <Cell
                            key={entry.date}
                            fill={
                              idx === summary.weekly_activity.length - 1
                                ? 'var(--primary)'
                                : 'var(--chart-2)'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Sensei Companion Card */}
            <Card className='rounded-2xl border-border/75 bg-card shadow-none'>
              <CardHeader className='pb-3'>
                <CardTitle className='text-base font-bold'>
                  Pendamping Belajar
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='flex items-center gap-3.5'>
                  <span className='flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground'>
                    <ChatsCircle size={24} weight='duotone' aria-hidden='true' />
                  </span>
                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-sm font-bold text-foreground'>
                      Ryza-sensei
                    </p>
                    <p className='truncate text-xs text-muted-foreground'>
                      Live2D AI Tutor &amp; VOICEVOX
                    </p>
                  </div>
                </div>
                <Button
                  asChild
                  variant='secondary'
                  className='h-10 w-full rounded-full font-semibold text-secondary-foreground hover:bg-primary hover:text-primary-foreground'
                >
                  <Link to='/chats'>Mulai Percakapan Latihan</Link>
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </Main>
    </>
  )
}
