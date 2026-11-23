import {
  LayoutDashboard,
  Layers,
  Film,
  BookOpen,
  Bot,
  Settings,
  UserCog,
  Sparkles,
  GraduationCap,
  AudioWaveform,
  Database,
  Lock,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'deryana',
    email: 'derana765@gmail.com',
    avatar: '/avatars/01.png',
  },
  teams: [
    {
      name: 'JLPTMaster N4/N3',
      logo: GraduationCap,
      plan: 'Offline SQLite + Live2D',
    },
    {
      name: 'VOICEVOX Engine',
      logo: AudioWaveform,
      plan: 'Windows Host TTS',
    },
    {
      name: 'OpenJLPT Local',
      logo: Database,
      plan: '7,811 Vocab • 2,383 Kanji',
    },
  ],
  navGroups: [
    {
      title: 'JLPT N4 & N3 Study Core',
      items: [
        {
          title: 'Progress Dashboard',
          url: '/',
          icon: LayoutDashboard,
          badge: 'N4/N3',
        },
        {
          title: 'SRS Flashcards',
          url: '/tasks',
          icon: Layers,
          badge: 'SM-2',
        },
        {
          title: 'Anime & Music Miner',
          url: '/apps',
          icon: Film,
          badge: 'Sync',
        },
        {
          title: 'OpenJLPT Dictionary',
          url: '/users',
          icon: BookOpen,
          badge: '10.7k',
        },
      ],
    },
    {
      title: 'AI Companion & Voicevox',
      items: [
        {
          title: 'Live2D AI Sensei',
          url: '/chats',
          badge: 'LIVE2D',
          icon: Bot,
        },
      ],
    },
    {
      title: 'Offline System & Profile',
      items: [
        {
          title: 'Settings & Voicevox',
          icon: Settings,
          items: [
            {
              title: 'Profile & Windows TTS',
              url: '/settings',
              icon: UserCog,
            },
            {
              title: 'Appearance & Theme',
              url: '/settings/appearance',
              icon: Sparkles,
            },
          ],
        },
        {
          title: 'Sign In / Profile Auth',
          url: '/sign-in',
          icon: Lock,
        },
      ],
    },
  ],
}
