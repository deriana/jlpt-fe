import { useEffect } from 'react'
import { Check, Moon, Sun } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { useTheme } from '@/context/theme-provider'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme()

  useEffect(() => {
    const themeColor = theme === 'dark' ? '#101218' : '#f4f5fa'
    const metaThemeColor = document.querySelector("meta[name='theme-color']")
    if (metaThemeColor) metaThemeColor.setAttribute('content', themeColor)
  }, [theme])

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant='outline'
          size='icon'
          className='h-9 w-9 rounded-full border-border/80 bg-card shadow-none hover:border-primary/40 hover:bg-card'
        >
          <Sun
            size={17}
            weight='duotone'
            aria-hidden='true'
            className='scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90'
          />
          <Moon
            size={17}
            weight='duotone'
            aria-hidden='true'
            className='absolute scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0'
          />
          <span className='sr-only'>Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='rounded-xl'>
        <DropdownMenuItem onClick={() => setTheme('light')}>
          Light
          <Check
            size={14}
            weight='bold'
            aria-hidden='true'
            className={cn('ms-auto', theme !== 'light' && 'hidden')}
          />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')}>
          Dark
          <Check
            size={14}
            weight='bold'
            aria-hidden='true'
            className={cn('ms-auto', theme !== 'dark' && 'hidden')}
          />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')}>
          System
          <Check
            size={14}
            weight='bold'
            aria-hidden='true'
            className={cn('ms-auto', theme !== 'system' && 'hidden')}
          />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
