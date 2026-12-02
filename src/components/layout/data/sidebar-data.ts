import {
  BookOpenText,
  Cards,
  ChatsCircle,
  Database,
  FilmStrip,
  GraduationCap,
  Palette,
  SignIn,
  SlidersHorizontal,
  SpeakerHigh,
  SquaresFour,
  UserCircle,
} from '@phosphor-icons/react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'deryana',
    email: 'derana765@gmail.com',
    avatar: '/avatars/01.png',
  },
  teams: [
    {
      name: 'JLPTMaster',
      logo: GraduationCap,
      plan: 'JLPT N4 / N3 Study',
    },
    {
      name: 'VOICEVOX Engine',
      logo: SpeakerHigh,
      plan: 'Windows Host TTS',
    },
    {
      name: 'OpenJLPT Local',
      logo: Database,
      plan: 'Offline SQLite',
    },
  ],
  navGroups: [
    {
      title: 'Study',
      items: [
        {
          title: 'Dashboard',
          url: '/',
          icon: SquaresFour,
        },
        {
          title: 'SRS Flashcards',
          url: '/tasks',
          icon: Cards,
        },
        {
          title: 'Sentence Miner',
          url: '/apps',
          icon: FilmStrip,
        },
        {
          title: 'Dictionary',
          url: '/users',
          icon: BookOpenText,
        },
      ],
    },
    {
      title: 'Companion',
      items: [
        {
          title: 'AI Sensei',
          url: '/chats',
          icon: ChatsCircle,
        },
      ],
    },
    {
      title: 'System',
      items: [
        {
          title: 'Settings',
          icon: SlidersHorizontal,
          items: [
            {
              title: 'Profile & TTS',
              url: '/settings',
              icon: UserCircle,
            },
            {
              title: 'Appearance',
              url: '/settings/appearance',
              icon: Palette,
            },
          ],
        },
        {
          title: 'Account Auth',
          url: '/sign-in',
          icon: SignIn,
        },
      ],
    },
  ],
}
