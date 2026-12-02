import { Link } from '@tanstack/react-router'
import {
  Bell,
  CaretUpDown,
  SignOut,
  SlidersHorizontal,
  UserCircle,
} from '@phosphor-icons/react'
import useDialogState from '@/hooks/use-dialog-state'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { SignOutDialog } from '@/components/sign-out-dialog'

type NavUserProps = {
  user: {
    name: string
    email: string
    avatar: string
  }
}

export function NavUser({ user }: NavUserProps) {
  const { isMobile } = useSidebar()
  const [open, setOpen] = useDialogState()
  const initials = user.name.slice(0, 2).toUpperCase()

  return (
    <>
      <SidebarMenu className='group-data-[collapsible=icon]:items-center'>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size='lg'
                className='rounded-xl data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground group-data-[collapsible=icon]:justify-center'
              >
                <Avatar className='h-8 w-8 shrink-0 rounded-xl'>
                  <AvatarFallback className='rounded-xl bg-[#F79476]/22 text-xs font-bold text-[#F79476]'>
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className='grid flex-1 text-start text-sm leading-tight group-data-[collapsible=icon]:hidden'>
                  <span className='truncate font-semibold text-white'>
                    {user.name}
                  </span>
                  <span className='truncate text-xs text-[#CBD6E2]/75'>
                    {user.email}
                  </span>
                </div>
                <CaretUpDown
                  size={15}
                  weight='bold'
                  aria-hidden='true'
                  className='ms-auto text-[#CBD6E2]/70 group-data-[collapsible=icon]:hidden'
                />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className='w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-xl'
              side={isMobile ? 'bottom' : 'right'}
              align='end'
              sideOffset={6}
            >
              <DropdownMenuLabel className='p-0 font-normal'>
                <div className='flex items-center gap-2.5 px-2 py-2 text-start text-sm'>
                  <Avatar className='h-8 w-8 rounded-xl'>
                    <AvatarFallback className='rounded-xl bg-secondary text-xs font-bold text-secondary-foreground'>
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className='grid flex-1 text-start text-sm leading-tight'>
                    <span className='truncate font-semibold'>{user.name}</span>
                    <span className='truncate text-xs text-muted-foreground'>
                      {user.email}
                    </span>
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                  <Link to='/settings/account'>
                    <UserCircle size={17} weight='duotone' aria-hidden='true' />
                    Akun
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to='/settings'>
                    <SlidersHorizontal
                      size={17}
                      weight='duotone'
                      aria-hidden='true'
                    />
                    Pengaturan &amp; TTS
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to='/settings/notifications'>
                    <Bell size={17} weight='duotone' aria-hidden='true' />
                    Notifikasi
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant='destructive'
                onClick={() => setOpen(true)}
              >
                <SignOut size={17} weight='duotone' aria-hidden='true' />
                Keluar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <SignOutDialog open={!!open} onOpenChange={setOpen} />
    </>
  )
}
