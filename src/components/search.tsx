import { MagnifyingGlass } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { useSearch } from '@/context/search-provider'
import { Button } from './ui/button'

export function Search({
  className = '',
  placeholder = 'Cari kanji, kosakata, atau halaman...',
  ...props
}: React.ComponentProps<'button'> & { placeholder?: string }) {
  const { setOpen } = useSearch()
  return (
    <Button
      {...props}
      variant='outline'
      className={cn(
        'group relative h-10 w-full min-w-0 flex-1 justify-start rounded-full border-border/80 bg-card px-4 text-sm font-normal text-muted-foreground shadow-none hover:bg-card hover:border-primary/40 sm:max-w-sm sm:pe-14 lg:max-w-md',
        className
      )}
      aria-keyshortcuts='Meta+K Control+K'
      onClick={() => setOpen(true)}
    >
      <MagnifyingGlass
        aria-hidden='true'
        weight='duotone'
        className='shrink-0 text-muted-foreground'
        size={17}
      />
      <span className='ms-2.5 truncate'>{placeholder}</span>
      <kbd className='pointer-events-none absolute inset-e-2.5 top-1/2 hidden h-6 -translate-y-1/2 items-center gap-0.5 rounded-full border border-border bg-muted px-2 font-sans text-[11px] font-medium text-muted-foreground select-none sm:flex'>
        <span>⌘</span>K
      </kbd>
    </Button>
  )
}
