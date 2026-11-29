'use client'

import { ArrowRight, PlayCircle } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { useActionForm } from '@/lib/hooks/use-action-form'
import { signInSchema } from '@/lib/validation'
import { signIn, signInToDemo } from '../actions'
import { AuthHeading, FormError } from '../form-parts'

interface LoginFormProps {
  next?: string
  notice: string | null
  isDemoAvailable: boolean
}

export function LoginForm({ next, notice, isDemoAvailable }: LoginFormProps) {
  const router = useRouter()
  const [isDemoPending, startDemo] = useTransition()
  const { form, onSubmit, formError, isPending } = useActionForm({
    schema: signInSchema,
    defaultValues: { email: '', password: '' },
    action: (values) => signIn(values, next),
    onSuccess: ({ redirectTo }) => {
      router.replace(redirectTo)
      router.refresh()
    },
  })
  const { errors } = form.formState

  function openDemo() {
    startDemo(async () => {
      const result = await signInToDemo()
      if (result && !result.ok) toast.error(result.error)
    })
  }

  return (
    <>
      <AuthHeading
        title="Welcome back"
        subtitle={
          <>
            New to ReplyFlow?{' '}
            <Link href="/signup" className="font-medium text-accent hover:underline">
              Create an account
            </Link>
          </>
        }
      />
      {notice && (
        <p role="status" className="mb-4 rounded-md border border-border bg-surface-muted px-3 py-2.5 text-[13px]">
          {notice}
        </p>
      )}
      <FormError message={formError} />
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" autoFocus aria-invalid={!!errors.email} {...form.register('email')} />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <Input id="password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...form.register('password')} />
        </Field>
        <div className="-mt-1 text-right">
          <Link href="/forgot-password" className="text-[13px] text-muted-foreground hover:text-foreground">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" isLoading={isPending}>
          Sign in <ArrowRight />
        </Button>
      </form>
      {isDemoAvailable && (
        <>
          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
          </div>
          <Button variant="secondary" size="lg" className="w-full" onClick={openDemo} isLoading={isDemoPending}>
            <PlayCircle /> Explore the live demo
          </Button>
        </>
      )}
    </>
  )
}
