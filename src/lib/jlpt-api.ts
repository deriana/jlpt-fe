import { useEffect, useState } from 'react'
import axios from 'axios'

export const api = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('jlptmaster_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ==========================================
// Domain Types
// ==========================================

export interface UserProfile {
  id: number
  username: string
  email: string
  jlpt_target_level: 'N4' | 'N3' | string
  daily_goal_mins: number
  preferred_voice: string
  offline_mode: boolean
  streak_days: number
  last_study_date: string
}

export interface LevelMasteryMetric {
  level: string
  vocab_total: number
  vocab_learned: number
  vocab_coverage: number
  kanji_total: number
  kanji_learned: number
  kanji_coverage: number
  grammar_total: number
  grammar_learned: number
  grammar_coverage: number
}

export interface WeakSpotItem {
  term: string
  reading: string
  meaning: string
  level: string
  item_type: string
  lapses: number
  accuracy_rate: number
}

export interface DailyActivityPoint {
  date: string
  cards_reviewed: number
  minutes_studied: number
  sentences_mined: number
  offline_sessions: number
  accuracy_pct: number
}

export interface DashboardSummary {
  streak_days: number
  today_study_minutes: number
  daily_goal_minutes: number
  due_cards_count: number
  total_reviews_count: number
  mined_sentences_count: number
  media_deck_ratio_pct: number
  offline_session_ratio: number
  n4_n3_combined_coverage: number
  target_coverage_goal_pct: number
  six_month_projection_pct: number
  n4_mastery: LevelMasteryMetric
  n3_mastery: LevelMasteryMetric
  weak_spots: WeakSpotItem[]
  weekly_activity: DailyActivityPoint[]
  sqlite_query_latency_ms: number
}

export interface Deck {
  id: number
  user_id: number
  name: string
  description: string
  jlpt_level: string
  category: string
  total_cards: number
  due_cards: number
  mastered_cards: number
  created_at: string
}

export interface Flashcard {
  id: number
  deck_id: number
  user_id: number
  front_kanji: string
  furigana_reading: string
  romaji: string
  back_meaning: string
  jlpt_level: string
  pos: string
  context_sentence: string
  context_reading: string
  context_meaning: string
  media_source_id?: number
  media_title?: string
  media_type?: string
  media_audio_url?: string
  start_time_ms: number
  end_time_ms: number
  timestamp_label: string
  interval_days: number
  ease_factor: number
  repetitions: number
  lapses: number
  last_quality: number
  next_review_at: string
  is_due: boolean
}

export interface MatchedVocabToken {
  vocab_id: string
  surface: string
  word: string
  reading: string
  romaji: string
  meanings: string[]
  level: string
  pos: string[]
  start_idx: number
  end_idx: number
}

export interface MediaCue {
  index: number
  start_time_ms: number
  end_time_ms: number
  timestamp_label: string
  sentence: string
  translation?: string
  matched_vocab: MatchedVocabToken[]
  n4_n3_count: number
  coverage_rate: number
}

export interface MediaPreset {
  id: string
  title: string
  episode: string
  media_type: 'anime' | 'music'
  format: 'srt' | 'lrc'
  cover_accent: string
  raw_content: string
  cues: MediaCue[]
}

export interface MinedSentence {
  id: number
  user_id: number
  media_title: string
  media_type: string
  sentence: string
  reading: string
  translation: string
  start_time_ms: number
  end_time_ms: number
  timestamp_label: string
  audio_url: string
  matched_vocab: MatchedVocabToken[]
  target_level: string
  saved_to_deck_id: number
  created_at: string
}

export interface ExampleSentence {
  ja: string
  reading?: string
  romaji?: string
  en: string
}

export interface VocabItem {
  id: string
  word: string
  reading: string
  romaji: string
  meanings: string[]
  level: string
  pos: string[]
  examples: ExampleSentence[]
  mastery_status: 'unseen' | 'learning' | 'mastered' | 'weak'
}

export interface KanjiItem {
  character: string
  level: string
  strokes: number
  grade: number
  freq: number
  radical: string
  onyomi: string[]
  kunyomi: string[]
  meanings: string[]
  words: string[]
  mastery_status: string
}

export interface GrammarItem {
  id: string
  pattern: string
  reading: string
  romaji: string
  level: string
  meaning: string
  formation: string
  examples: ExampleSentence[]
  tags: string[]
  notes: string
  mastery_status: string
}

export interface VoicevoxSpeaker {
  id: string
  name: string
  character: string
  style: string
  lang: string
}

export interface TTSStatus {
  provider: string
  configured_url: string
  resolved_url: string
  windows_host_ip: string
  engine_online: boolean
  active_speaker_id: string
  fallback_mode: string
  voices: VoicevoxSpeaker[]
}

export interface TTSSpeakResponse {
  audio_url: string
  speaker_id: string
  engine_used: string
  volumes: number[]
  chunk_ms: number
  duration_ms: number
}

export interface ChatMessage {
  id: number
  user_id: number
  role: 'user' | 'assistant'
  content: string
  clean_text: string
  reading?: string
  emotion: 'joy' | 'blush' | 'surprise' | 'sadness' | 'anger' | 'neutral'
  mode: string
  audio_url?: string
  volumes?: number[]
  created_at: string
}

// ==========================================
// 1. Complete Default VOICEVOX Speaker Catalog
// ==========================================

export const DEFAULT_VOICEVOX_VOICES: VoicevoxSpeaker[] = [
  { id: '3', name: 'ずんだもん - ノーマル (Zundamon Normal)', character: 'ずんだもん', style: 'ノーマル', lang: 'ja-JP' },
  { id: '1', name: 'ずんだもん - あまあま (Zundamon Sweet)', character: 'ずんだもん', style: 'あまあま', lang: 'ja-JP' },
  { id: '7', name: 'ずんだもん - ツンツン (Zundamon Tsundere)', character: 'ずんだもん', style: 'ツンツン', lang: 'ja-JP' },
  { id: '5', name: 'ずんだもん - セクシー (Zundamon Sexy)', character: 'ずんだもん', style: 'セクシー', lang: 'ja-JP' },
  { id: '22', name: 'ずんだもん - ささやき (Zundamon Whisper)', character: 'ずんだもん', style: 'ささやき', lang: 'ja-JP' },
  { id: '2', name: '四国めたん - ノーマル (Shikoku Metan Normal)', character: '四国めたん', style: 'ノーマル', lang: 'ja-JP' },
  { id: '0', name: '四国めたん - あまあま (Shikoku Metan Sweet)', character: '四国めたん', style: 'あまあま', lang: 'ja-JP' },
  { id: '6', name: '四国めたん - ツンツン (Shikoku Metan Tsundere)', character: '四国めたん', style: 'ツンツン', lang: 'ja-JP' },
  { id: '4', name: '四国めたん - セクシー (Shikoku Metan Sexy)', character: '四国めたん', style: 'セクシー', lang: 'ja-JP' },
  { id: '8', name: '春日部つむぎ - ノーマル (Kasukabe Tsumugi)', character: '春日部つむぎ', style: 'ノーマル', lang: 'ja-JP' },
  { id: '14', name: '冥鳴ひまり - ノーマル (Meimei Himari)', character: '冥鳴ひまり', style: 'ノーマル', lang: 'ja-JP' },
  { id: '10', name: '雨晴はう - ノーマル (Amehare Hau)', character: '雨晴はう', style: 'ノーマル', lang: 'ja-JP' },
  { id: '9', name: '波音リツ - ノーマル (Namine Ritsu)', character: '波音リツ', style: 'ノーマル', lang: 'ja-JP' },
  { id: '11', name: '玄野武宏 - ノーマル (Kurono Takehiro)', character: '玄野武宏', style: 'ノーマル', lang: 'ja-JP' },
  { id: '12', name: '白上虎太郎 - ふつう (Shirakami Kotarou)', character: '白上虎太郎', style: 'ふつう', lang: 'ja-JP' },
  { id: '13', name: '青山龍星 - ノーマル (Aoyama Ryuusei)', character: '青山龍星', style: 'ノーマル', lang: 'ja-JP' },
  { id: '16', name: '九州そら - ノーマル (Kyuushuu Sora)', character: '九州そら', style: 'ノーマル', lang: 'ja-JP' },
  { id: '20', name: 'もち子さん - ノーマル (Mochiko-san)', character: 'もち子さん', style: 'ノーマル', lang: 'ja-JP' },
  { id: '21', name: '剣崎雌雄 - ノーマル (Kenzaki Mesuo)', character: '剣崎雌雄', style: 'ノーマル', lang: 'ja-JP' },
  { id: '23', name: 'WhiteCUL - ノーマル (WhiteCUL)', character: 'WhiteCUL', style: 'ノーマル', lang: 'ja-JP' },
  { id: '29', name: 'No.7 - ノーマル (No.7)', character: 'No.7', style: 'ノーマル', lang: 'ja-JP' },
  { id: '43', name: '櫻歌ミコ - ノーマル (Ouka Miko)', character: '櫻歌ミコ', style: 'ノーマル', lang: 'ja-JP' },
  { id: '46', name: '小夜/SAYO - ノーマル (SAYO)', character: '小夜/SAYO', style: 'ノーマル', lang: 'ja-JP' },
  { id: '47', name: 'ナースロボ＿タイプＴ - ノーマル (NurseRobo Type-T)', character: 'ナースロボ＿タイプＴ', style: 'ノーマル', lang: 'ja-JP' },
  { id: '54', name: '春歌ナナ - ノーマル (Haruka Nana)', character: '春歌ナナ', style: 'ノーマル', lang: 'ja-JP' },
  { id: '55', name: '猫使アル - ノーマル (Nekotsukai Aru)', character: '猫使アル', style: 'ノーマル', lang: 'ja-JP' },
  { id: '58', name: '猫使ビィ - ノーマル (Nekotsukai Bii)', character: '猫使ビィ', style: 'ノーマル', lang: 'ja-JP' },
]

// ==========================================
// 2. Direct Browser-to-Windows VOICEVOX + Backend TTS Engine
// ==========================================

let activeAudio: HTMLAudioElement | null = null
let detectedDirectVoicevoxUrl: string | null = null

export function getSelectedVoiceId(): string {
  return localStorage.getItem('jlptmaster_voice_id') || '3'
}

export function setSelectedVoiceId(speakerId: string) {
  localStorage.setItem('jlptmaster_voice_id', speakerId)
  window.dispatchEvent(new CustomEvent('jlptmaster:voicechange', { detail: speakerId }))
}

export function getConfiguredVoicevoxUrl(): string {
  return localStorage.getItem('jlptmaster_voicevox_url') || 'http://127.0.0.1:50021'
}

export function setConfiguredVoicevoxUrl(url: string) {
  localStorage.setItem('jlptmaster_voicevox_url', url.replace(/\/+$/, ''))
  detectedDirectVoicevoxUrl = null
}

// Probes Windows VOICEVOX directly from the browser (which runs on Windows host!)
// so http://127.0.0.1:50021 works out of the box even when WSL2 is isolated by Windows Firewall.
export async function probeWindowsVoicevoxDirect(): Promise<{
  online: boolean
  baseUrl: string
  voices: VoicevoxSpeaker[]
}> {
  const candidates = Array.from(
    new Set([
      getConfiguredVoicevoxUrl(),
      'http://127.0.0.1:50021',
      'http://localhost:50021',
    ])
  )

  for (const base of candidates) {
    try {
      const controller = new AbortController()
      const timer = window.setTimeout(() => controller.abort(), 1400)
      const res = await fetch(`${base}/speakers`, { signal: controller.signal })
      window.clearTimeout(timer)
      if (res.ok) {
        const rawSpeakers = await res.json()
        const voices: VoicevoxSpeaker[] = []
        if (Array.isArray(rawSpeakers)) {
          for (const sp of rawSpeakers) {
            const charName = sp.name || 'Speaker'
            for (const st of sp.styles || []) {
              voices.push({
                id: String(st.id),
                name: `${charName} - ${st.name}`,
                character: charName,
                style: st.name,
                lang: 'ja-JP',
              })
            }
          }
        }
        detectedDirectVoicevoxUrl = base
        return {
          online: true,
          baseUrl: base,
          voices: voices.length > 0 ? voices : DEFAULT_VOICEVOX_VOICES,
        }
      }
    } catch {
      // Try next candidate
    }
  }

  // Fallback to backend status probe
  try {
    const { data } = await api.get<TTSStatus>('/tts/status')
    if (data.engine_online) {
      return {
        online: true,
        baseUrl: data.resolved_url,
        voices: data.voices?.length ? data.voices : DEFAULT_VOICEVOX_VOICES,
      }
    }
  } catch {
    // Offline fallback
  }

  return {
    online: false,
    baseUrl: getConfiguredVoicevoxUrl(),
    voices: DEFAULT_VOICEVOX_VOICES,
  }
}

// Extract clean Japanese / Katakana phonetics for VOICEVOX synthesis
export function prepareTextForVoicevox(text: string): string {
  if (!text) return 'こんにちは'
  // Strip markdown symbols and parenthetical romaji/translations
  let clean = text
    .replace(/\[(joy|blush|surprise|sadness|anger|neutral)\]/gi, '')
    .replace(/\*\*|`|•/g, '')
    .trim()

  // If multiline, take first line containing Japanese characters
  const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean)
  const jpRegex = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/
  const jpLine = lines.find((l) => jpRegex.test(l)) || lines[0] || clean
  clean = jpLine.replace(/\([^)]*[a-zA-Z]{3,}[^)]*\)/g, '').trim()
  return clean || text.trim()
}

// Extract 20ms RMS volume chunks from a WAV ArrayBuffer in browser for Live2D lip-sync
function extractVolumesFromWavBuffer(buffer: ArrayBuffer, chunkMs = 20): number[] {
  if (buffer.byteLength <= 44) return [0.3, 0.7, 0.8, 0.4, 0]
  const view = new DataView(buffer)
  let sampleRate = 24000
  try {
    const sr = view.getUint32(24, true)
    if (sr >= 8000 && sr <= 96000) sampleRate = sr
  } catch {
    sampleRate = 24000
  }
  const samplesPerChunk = Math.max(120, Math.floor((sampleRate * chunkMs) / 1000))
  const volumes: number[] = []
  let offset = 44
  while (offset + 2 <= buffer.byteLength) {
    const end = Math.min(buffer.byteLength, offset + samplesPerChunk * 2)
    let sumSq = 0
    let count = 0
    for (let i = offset; i + 2 <= end; i += 2) {
      const sample = view.getInt16(i, true) / 32768.0
      sumSq += sample * sample
      count++
    }
    if (count > 0) {
      const rms = Math.sqrt(sumSq / count)
      volumes.push(Math.min(1.0, Math.round(rms * 420) / 100))
    }
    offset = end
  }
  return volumes
}

async function playAudioWithLipSync(
  audioSrc: string,
  volumes: number[],
  chunkMs: number,
  options?: {
    onVolumeUpdate?: (volume: number) => void
    onFinish?: () => void
  }
) {
  if (activeAudio) {
    activeAudio.pause()
    activeAudio = null
  }
  const audio = new Audio(audioSrc)
  activeAudio = audio
  let lipTimer: number | null = null

  audio.onplay = () => {
    if (options?.onVolumeUpdate && volumes.length > 0) {
      let idx = 0
      lipTimer = window.setInterval(() => {
        if (idx < volumes.length) {
          options.onVolumeUpdate?.(volumes[idx])
          idx++
        } else {
          options.onVolumeUpdate?.(0)
        }
      }, chunkMs)
    }
  }

  const cleanup = () => {
    if (lipTimer) window.clearInterval(lipTimer)
    options?.onVolumeUpdate?.(0)
    options?.onFinish?.()
  }

  audio.onended = cleanup
  audio.onerror = cleanup
  await audio.play()
}

export async function speakJapaneseWithVoicevox(
  text: string,
  options?: {
    speakerId?: string
    emotion?: string
    onVolumeUpdate?: (volume: number) => void
    onFinish?: () => void
  }
): Promise<TTSSpeakResponse | null> {
  const synthText = prepareTextForVoicevox(text)
  if (!synthText) return null

  const speakerId = options?.speakerId || getSelectedVoiceId() || '3'

  // 1. Try Direct Browser -> Windows VOICEVOX Engine (http://127.0.0.1:50021) first!
  const directCandidates = Array.from(
    new Set([
      detectedDirectVoicevoxUrl || getConfiguredVoicevoxUrl(),
      'http://127.0.0.1:50021',
      'http://localhost:50021',
    ])
  )

  for (const baseUrl of directCandidates) {
    try {
      const qController = new AbortController()
      const qTimer = window.setTimeout(() => qController.abort(), 2500)
      const qRes = await fetch(
        `${baseUrl}/audio_query?text=${encodeURIComponent(synthText)}&speaker=${encodeURIComponent(speakerId)}`,
        {
          method: 'POST',
          signal: qController.signal,
        }
      )
      window.clearTimeout(qTimer)

      if (qRes.ok) {
        const queryData = await qRes.json()
        const emotion = (options?.emotion || 'joy').toLowerCase()
        if (emotion === 'joy' || emotion === 'blush') {
          queryData.pitchScale = (queryData.pitchScale || 0) + 0.03
          queryData.intonationScale = (queryData.intonationScale || 1.0) * 1.15
        } else if (emotion === 'sadness') {
          queryData.pitchScale = (queryData.pitchScale || 0) - 0.03
          queryData.speedScale = (queryData.speedScale || 1.0) * 0.92
        }

        const sRes = await fetch(
          `${baseUrl}/synthesis?speaker=${encodeURIComponent(speakerId)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(queryData),
          }
        )
        if (sRes.ok) {
          detectedDirectVoicevoxUrl = baseUrl
          const wavBuffer = await sRes.arrayBuffer()
          const volumes = extractVolumesFromWavBuffer(wavBuffer, 20)
          const blob = new Blob([wavBuffer], { type: 'audio/wav' })
          const blobUrl = URL.createObjectURL(blob)

          await playAudioWithLipSync(blobUrl, volumes, 20, options)
          return {
            audio_url: blobUrl,
            speaker_id: speakerId,
            engine_used: 'voicevox-windows-direct',
            volumes,
            chunk_ms: 20,
            duration_ms: volumes.length * 20,
          }
        }
      }
    } catch {
      // Proceed to next candidate or backend fallback
    }
  }

  // 2. Fallback to Go Backend (/api/v1/tts/speak -> Windows Gateway or Offline Acoustic WAV Synth)
  try {
    const { data } = await api.post<TTSSpeakResponse>('/tts/speak', {
      text: synthText,
      speaker_id: speakerId,
      emotion: options?.emotion || 'joy',
    })
    if (data && data.audio_url) {
      await playAudioWithLipSync(
        data.audio_url,
        data.volumes || [],
        data.chunk_ms || 20,
        options
      )
      return data
    }
  } catch {
    // Fallback to Web Speech API
  }

  // 3. Final fallback: Browser Web Speech API (ja-JP) with simulated mouth lip-sync
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(synthText)
    utter.lang = 'ja-JP'
    let simTimer: number | null = null
    utter.onstart = () => {
      if (options?.onVolumeUpdate) {
        simTimer = window.setInterval(() => {
          options.onVolumeUpdate?.(0.25 + Math.random() * 0.55)
        }, 60)
      }
    }
    const done = () => {
      if (simTimer) window.clearInterval(simTimer)
      options?.onVolumeUpdate?.(0)
      options?.onFinish?.()
    }
    utter.onend = done
    utter.onerror = done
    window.speechSynthesis.speak(utter)
  }

  return null
}

// ==========================================
// 3. Bahasa Indonesia (ID) / English (EN) Auto-Translation System
// ==========================================

export type AppLanguage = 'id' | 'en'

const OFFLINE_EN_ID_MAP: Record<string, string> = {
  'promise, appointment, arrangement': 'janji, janji temu, kesepakatan',
  promise: 'janji',
  appointment: 'janji temu',
  arrangement: 'pengaturan, kesepakatan',
  'preparation, arrangements, getting ready': 'persiapan, pengaturan, bersiap-siap',
  'preparation, arrangements': 'persiapan, pengaturan',
  preparation: 'persiapan',
  experience: 'pengalaman',
  'consultation, discussion': 'konsultasi, diskusi',
  consultation: 'konsultasi',
  discussion: 'diskusi',
  'polite, courteous, careful': 'sopan, santun, teliti',
  polite: 'sopan',
  'custom, habit, practice': 'kebiasaan, adat, praktik',
  habit: 'kebiasaan',
  'complex, complicated': 'rumit, kompleks',
  complex: 'kompleks, rumit',
  complicated: 'rumit',
  'limited express (train)': 'kereta ekspres terbatas (tokkyuu)',
  'to give up, to abandon': 'menyerah, mengurungkan, meninggalkan',
  'to give up': 'menyerah',
  'to abandon': 'meninggalkan',
  'being deeply moved emotionally, excitement': 'sangat terharu, tersentuh secara emosional',
  'atmosphere, mood, ambiance': 'suasana, atmosfer, nuansa',
  atmosphere: 'suasana, atmosfer',
  'by chance, unexpectedly, coincidence': 'secara kebetulan, tanpa diduga',
  'by chance, coincidence': 'secara kebetulan, kebetulan',
  'by chance': 'secara kebetulan',
  'influence, effect': 'pengaruh, dampak, efek',
  influence: 'pengaruh',
  'dear, desired, missed, nostalgic': 'rindu, penuh kenangan, nostalgik',
  'short, brief': 'pendek, singkat',
  short: 'pendek, singkat',
  brief: 'singkat',
  'to reach, to arrive, to be delivered': 'sampai, tiba, tersampaikan',
  'to reach': 'mencapai, sampai',
  'to arrive': 'tiba, sampai',
  'to spread out, to extend, to stretch': 'meluas, membentang, menyebar',
  'to spread out': 'membentang, meluas',
  'to extend': 'memperluas',
  'absolutely, unconditionally': 'mutlak, pasti, sama sekali',
  absolutely: 'pasti, mutlak',
  definitely: 'pasti',
  'human being': 'manusia',
  person: 'orang',
  more: 'lebih',
  'even more': 'lebih banyak lagi',
  surely: 'pasti, tentu saja',
  undoubtedly: 'tidak diragukan lagi',
  'to sink': 'tenggelam, terbenam',
  'to feel depressed': 'merasa murung',
  'to melt': 'meleleh, larut',
  'to dissolve': 'larut',
  important: 'penting',
  valuable: 'berharga',
  meeting: 'pertemuan, rapat',
  meet: 'bertemu',
  party: 'pesta, perkumpulan',
  association: 'asosiasi, perkumpulan',
  'do something for someone (as a favor)': 'melakukan sesuatu untuk seseorang (sebagai bantuan)',
  "please don't forget tomorrow's promise.": 'tolong jangan lupakan janji besok ya.',
  'have you finished preparing for the trip already?': 'apakah persiapan liburannya sudah selesai?',
  'working in japan will be a good experience.': 'bekerja di Jepang akan menjadi pengalaman yang baik.',
  'i consulted with my teacher about my future.': 'saya berkonsultasi dengan guru mengenai masa depan saya.',
  'she always speaks polite japanese.': 'dia selalu berbicara bahasa Jepang yang sopan.',
  'i have a habit of studying japanese for 30 minutes every morning.': 'saya punya kebiasaan belajar bahasa Jepang 30 menit setiap pagi.',
  'the story of this anime is a little complicated.': 'cerita anime ini sedikit rumit.',
  "let's go to kyoto by limited express train.": 'mari pergi ke Kyoto naik kereta ekspres terbatas.',
  'never give up until the very end!': 'jangan pernah menyerah sampai akhir!',
  'i was truly moved by the final scene of that movie.': 'saya benar-benar terharu melihat adegan terakhir film itu.',
  "this cafe has a very calm atmosphere, doesn't it?": 'kafe ini memiliki suasana yang sangat tenang ya.',
  'i ran into an old friend by chance at the station.': 'saya tidak sengaja bertemu teman lama di stasiun.',
  'japanese anime has a huge influence all over the world.': 'anime Jepang memberikan pengaruh besar di seluruh dunia.',
  'listening to this song makes me nostalgic for my high school days.': 'mendengarkan lagu ini membuat saya rindu masa SMA.',
  "even though i knew human lifespans are short, why didn't i try to get to know him better?": 'meskipun aku tahu umur manusia itu singkat, kenapa aku tidak berusaha lebih mengenalnya?',
  'from now on, i am setting out on a journey to understand humans better.': 'mulai sekarang, aku akan melakukan perjalanan untuk lebih memahami manusia.',
  "collecting magic is my hobby, so it's alright even if we take a small detour.": 'mengumpulkan sihir adalah hobiku, jadi tidak masalah meski kita sedikit memutar jalan.',
  "while i still remember our old promise, let's return to that place once more.": 'selagi aku masih mengingat janji lama kita, ayo kembali ke tempat itu sekali lagi.',
  "today's live show might have fewer guests because of the typhoon's influence.": 'konser hari ini mungkin penontonnya sedikit karena pengaruh topan.',
  "if we don't give up, our music will surely reach everyone!": 'jika kita tidak menyerah, musik kita pasti akan sampai ke semua orang!',
  "but if we don't give up, our music will surely reach everyone!": 'tapi jika kita tidak menyerah, musik kita pasti akan sampai ke semua orang!',
  'because the experience of practicing with all our might every day never lies.': 'karena pengalaman berlatih sekuat tenaga setiap hari tidak akan pernah berbohong.',
  'like sinking, like melting away, into the night where a sky just for the two of us spreads out.': 'seperti tenggelam, seperti meleleh, ke dalam malam di mana langit hanya untuk kita berdua membentang.',
  'it was just "goodbye", with that single word i understood everything.': 'hanya kata "selamat tinggal", dengan satu kata itu aku mengerti segalanya.',
  'the sky where the sun began to set and your figure overlapped beyond the fence.': 'langit saat matahari mulai terbenam dan sosokmu berpadu di balik pagar.',
  'from the day we first met, you stole all of my heart.': 'sejak hari pertama kita bertemu, kamu telah mencuri seluruh hatiku.',
  "so we don't forget even after waking up, let's write each other's names.": 'agar kita tidak lupa meski setelah terbangun, ayo tulis nama kita masing-masing.',
  "what's important is not forgetting. i never want to forget your name!": 'yang terpenting adalah tidak melupakan. aku tidak ingin pernah melupakan namamu!',
  "let's prepare before we forget tomorrow's promise.": 'ayo bersiap-siap sebelum kita lupa janji besok.',
  'i helped my younger sister with her homework.': 'saya membantu adik perempuan mengerjakan PR-nya.',
}

const dynamicIdCache: Record<string, string> = (() => {
  try {
    const raw = localStorage.getItem('jlptmaster_id_cache')
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
})()

const pendingTexts = new Set<string>()
let batchTimer: number | null = null

function saveDynamicIdCache() {
  try {
    localStorage.setItem('jlptmaster_id_cache', JSON.stringify(dynamicIdCache))
  } catch {
    // ignore storage quota
  }
}

function queueAutoTranslateENtoID(text: string) {
  const clean = text.trim()
  const lower = clean.toLowerCase()
  if (!clean || OFFLINE_EN_ID_MAP[lower] || dynamicIdCache[lower] || pendingTexts.has(clean)) {
    return
  }
  pendingTexts.add(clean)

  if (batchTimer) window.clearTimeout(batchTimer)
  batchTimer = window.setTimeout(async () => {
    const batch = Array.from(pendingTexts).slice(0, 35)
    batch.forEach((t) => pendingTexts.delete(t))
    if (batch.length === 0) return

    try {
      const res = await api.post<{ translations: Record<string, string> }>('/translate', {
        texts: batch,
        allow_online: true,
      })
      if (res.data?.translations) {
        let updated = false
        for (const [src, dst] of Object.entries(res.data.translations)) {
          if (dst && dst.toLowerCase() !== src.toLowerCase()) {
            dynamicIdCache[src.toLowerCase()] = dst
            updated = true
          }
        }
        if (updated) {
          saveDynamicIdCache()
          window.dispatchEvent(new CustomEvent('jlptmaster:translationready'))
        }
      }
    } catch {
      // Offline mode keeps local dictionary matches
    }
  }, 180)
}

export function getAppLanguage(): AppLanguage {
  const stored = localStorage.getItem('jlptmaster_lang')
  return stored === 'en' ? 'en' : 'id'
}

export function setAppLanguage(lang: AppLanguage) {
  localStorage.setItem('jlptmaster_lang', lang)
  window.dispatchEvent(new CustomEvent('jlptmaster:langchange', { detail: lang }))
}

export function useAppLanguage() {
  const [lang, setLang] = useState<AppLanguage>(getAppLanguage())
  const [, setTick] = useState(0)

  useEffect(() => {
    const onLang = () => setLang(getAppLanguage())
    const onTrans = () => setTick((t) => t + 1)
    window.addEventListener('jlptmaster:langchange', onLang)
    window.addEventListener('jlptmaster:translationready', onTrans)
    return () => {
      window.removeEventListener('jlptmaster:langchange', onLang)
      window.removeEventListener('jlptmaster:translationready', onTrans)
    }
  }, [])

  const tr = (englishText?: string): string => {
    if (!englishText) return ''
    if (lang === 'en') return englishText
    const clean = englishText.trim()
    const lower = clean.toLowerCase()
    if (OFFLINE_EN_ID_MAP[lower]) return OFFLINE_EN_ID_MAP[lower]
    if (dynamicIdCache[lower]) return dynamicIdCache[lower]

    // Try splitting semicolon or comma separated glosses
    const sep = clean.includes('; ') ? '; ' : clean.includes(', ') ? ', ' : null
    if (sep) {
      const parts = clean.split(sep)
      const mapped = parts.map((p) => {
        const pl = p.trim().toLowerCase()
        return OFFLINE_EN_ID_MAP[pl] || dynamicIdCache[pl] || null
      })
      if (mapped.every(Boolean)) {
        return mapped.join(sep)
      }
    }

    // Queue background auto-translation (EN -> ID) and return current text until resolved
    queueAutoTranslateENtoID(clean)
    return englishText
  }

  return {
    lang,
    isIndo: lang === 'id',
    setLanguage: setAppLanguage,
    tr,
  }
}
