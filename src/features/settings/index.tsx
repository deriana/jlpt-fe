import { Outlet } from '@tanstack/react-router'
import { Palette, UserCog } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { VoicevoxToolbar } from '@/components/voicevox-toolbar'
import { SidebarNav } from './components/sidebar-nav'

const sidebarNavItems = [
  {
    title: 'Profile, VOICEVOX & Local AI',
    href: '/settings',
    icon: <UserCog size={18} />,
  },
  {
    title: 'Appearance & Theme',
    href: '/settings/appearance',
    icon: <Palette size={18} />,
  },
]

export function Settings() {
  return (
    <>
      <Header>
        <div className='me-auto font-bold'>
          JLPTMaster System, Windows VOICEVOX & Profile Settings
        </div>
        <VoicevoxToolbar />
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>

      <Main>
        <div className='space-y-0.5'>
          <h1 className='text-2xl font-bold tracking-tight md:text-3xl'>
            Profile, Windows VOICEVOX TTS, Local AI & OpenJLPT SQLite
          </h1>
          <p className='text-sm text-muted-foreground'>
            Configure your JLPT N4/N3 study profile, Windows host VOICEVOX connection from WSL2, Local Ollama AI tutor, and offline SQLite database backup.
          </p>
        </div>
        <Separator className='my-4 lg:my-6' />
        <div className='flex flex-1 flex-col space-y-4 lg:flex-row lg:space-y-0 lg:space-x-10'>
          <aside className='lg:w-1/5'>
            <SidebarNav items={sidebarNavItems} />
          </aside>
          <div className='flex-1 p-1'>
            <Outlet />
          </div>
        </div>
      </Main>
    </>
  )
}
