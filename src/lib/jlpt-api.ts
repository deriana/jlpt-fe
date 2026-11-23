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
// Windows VOICEVOX Audio & Lip-Sync Helper
// ==========================================

let activeAudio: HTMLAudioElement | null = null

export function getSelectedVoiceId(): string {
  return localStorage.getItem('jlptmaster_voice_id') || '3'
}

export function setSelectedVoiceId(speakerId: string) {
  localStorage.setItem('jlptmaster_voice_id', speakerId)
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
  if (!text || !text.trim()) return null

  if (activeAudio) {
    activeAudio.pause()
    activeAudio = null
  }

  const speakerId = options?.speakerId || getSelectedVoiceId()

  try {
    const { data } = await api.post<TTSSpeakResponse>('/tts/speak', {
      text: text.trim(),
      speaker_id: speakerId,
      emotion: options?.emotion || 'joy',
    })

    if (data && data.audio_url) {
      const audio = new Audio(data.audio_url)
      activeAudio = audio

      let lipTimer: number | null = null
      const volumes = data.volumes || []
      const chunkMs = data.chunk_ms || 20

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
      return data
    }
  } catch {
    // Fallback to browser Web Speech API Japanese synthesis if offline
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      utter.lang = 'ja-JP'
      utter.rate = 1.0
      utter.onend = () => {
        options?.onVolumeUpdate?.(0)
        options?.onFinish?.()
      }
      window.speechSynthesis.speak(utter)
    }
  }
  return null
}
