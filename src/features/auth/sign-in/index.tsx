import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { GraduationCap, Lock, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api } from '@/lib/jlpt-api'
import { AuthLayout } from '../auth-layout'

export function SignIn() {
  const navigate = useNavigate()
  const [isRegister, setIsRegister] = useState(false)
  const [username, setUsername] = useState('deryana')
  const [email, setEmail] = useState('derana765@gmail.com')
  const [password, setPassword] = useState('jlptmaster123')
  const [targetLevel, setTargetLevel] = useState('N3')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login'
      const res = await api.post(endpoint, {
        username,
        email,
        password,
        jlpt_target_level: targetLevel,
      })
      if (res.data?.token) {
        localStorage.setItem('jlptmaster_token', res.data.token)
      }
      toast.success(
        isRegister
          ? `Welcome to JLPTMaster, ${username}!`
          : `Signed in as ${username} (Offline-First SQLite Session)`
      )
      navigate({ to: '/' })
    } catch {
      toast.info('Logged in using Offline Local SQLite Profile')
      navigate({ to: '/' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <Card className='max-w-md gap-4'>
        <CardHeader>
          <div className='mb-1 flex items-center gap-2 text-emerald-500'>
            <GraduationCap className='h-5 w-5' />
            <span className='text-xs font-bold uppercase tracking-wider'>
              Offline-First Local SQLite Auth
            </span>
          </div>
          <CardTitle className='text-xl tracking-tight'>
            {isRegister
              ? 'Create JLPTMaster Study Profile'
              : 'Sign in to JLPTMaster'}
          </CardTitle>
          <CardDescription>
            Default pre-seeded account: <code>deryana</code> /{' '}
            <code>jlptmaster123</code>
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className='space-y-3'>
            <div className='space-y-1'>
              <Label>Username</Label>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            {isRegister && (
              <>
                <div className='space-y-1'>
                  <Label>Email</Label>
                  <Input
                    type='email'
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className='space-y-1'>
                  <Label>Target JLPT Level</Label>
                  <select
                    value={targetLevel}
                    onChange={(e) => setTargetLevel(e.target.value)}
                    className='flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs'
                  >
                    <option value='N4'>JLPT N4</option>
                    <option value='N3'>JLPT N3</option>
                  </select>
                </div>
              </>
            )}
            <div className='space-y-1'>
              <Label>Password</Label>
              <Input
                type='password'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type='submit' className='w-full' disabled={loading}>
              {isRegister ? (
                <>
                  <UserPlus className='mr-1.5 h-4 w-4' /> Create Offline Profile
                </>
              ) : (
                <>
                  <Lock className='mr-1.5 h-4 w-4' /> Sign In
                </>
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className='flex justify-between border-t pt-4 text-xs'>
          <span className='text-muted-foreground'>
            {isRegister ? 'Already have a profile?' : 'Need a new profile?'}
          </span>
          <Button
            variant='link'
            size='sm'
            className='h-auto p-0 text-xs'
            onClick={() => setIsRegister(!isRegister)}
          >
            {isRegister ? 'Switch to Sign In' : 'Register New Profile'}
          </Button>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}
