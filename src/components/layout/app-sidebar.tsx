import { Link } from '@tanstack/react-router'
import { GraduationCap, Moon, Sun } from '@phosphor-icons/react'
import { useLayout } from '@/context/layout-provider'
import { useTheme } from '@/context/theme-provider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { sidebarData } from './data/sidebar-data'
import { NavGroup } from './nav-group'
import { NavUser } from './nav-user'

function SidebarThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const { state } = useSidebar()

  if (state === 'collapsed') {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark'
    return (
      <button
        type='button'
        onClick={() => setTheme(nextTheme)}
        aria-label={
          resolvedTheme === 'dark'
            ? 'Switch to light mode'
            : 'Switch to dark mode'
        }
        className='mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-muted text-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground'
      >
        {resolvedTheme === 'dark' ? (
          <Sun size={18} weight='duotone' aria-hidden='true' />
        ) : (
          <Moon size={18} weight='duotone' aria-hidden='true' />
        )}
      </button>
    )
  }

  return (
    <div
      role='group'
      aria-label='Theme mode'
      className='grid grid-cols-2 gap-1 rounded-full bg-muted p-1'
    >
      <button
        type='button'
        onClick={() => setTheme('light')}
        aria-pressed={resolvedTheme === 'light'}
        className={`flex h-8 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors ${
          resolvedTheme === 'light'
            ? 'bg-foreground text-background shadow-xs'
            : 'text-muted-foreground hover:text-foreground'
        }`}
      >
        <Sun size={15} weight='duotone' aria-hidden='true' />
        <span>Light</span>
      </button>
      <button
        type='button'
        onClick={() => setTheme('dark')}
        aria-pressed={resolvedTheme === 'dark'}
        className={`flex h-8 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors ${
          resolvedTheme === 'dark'
            ? 'bg-foreground text-background shadow-xs'
            : 'text-muted-foreground hover:text-foreground'
        }`}
      >
        <Moon size={15} weight='duotone' aria-hidden='true' />
        <span>Dark</span>
      </button>
    </div>
  )
}

export function AppSidebar() {
  const { collapsible, variant } = useLayout()
  return (
    <Sidebar collapsible={collapsible} variant={variant}>
      <SidebarHeader className='px-4 pt-5 pb-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0'>
        <Link
          to='/'
          className='flex items-center gap-3 rounded-xl px-1 py-1 transition-opacity hover:opacity-90 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0'
        >
          <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:w-8'>
            <GraduationCap size={19} weight='duotone' aria-hidden='true' />
          </span>
          <div className='grid flex-1 text-start leading-tight group-data-[collapsible=icon]:hidden'>
            <span className='truncate text-[15px] font-bold tracking-tight text-foreground'>
              JLPTMaster
            </span>
            <span className='truncate text-[11px] font-medium text-muted-foreground'>
              日本語 N4 &amp; N3 Studio
            </span>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent className='gap-1'>
        {sidebarData.navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter className='gap-3 px-3 pb-4 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-2'>
        <SidebarThemeToggle />
        <NavUser user={sidebarData.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
