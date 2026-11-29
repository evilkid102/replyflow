'use client'

import { Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { FormError } from '@/app/(auth)/form-parts'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/input'
import { useActionForm } from '@/lib/hooks/use-action-form'
import { newConversationSchema } from '@/lib/validation'
import { createConversation } from './actions'

export function ComposeDialog({
  slug,
  openInitially = false,
}: {
  slug: string
  openInitially?: boolean
}) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(openInitially)
  const { form, onSubmit, formError, isPending } = useActionForm({
    schema: newConversationSchema,
    defaultValues: {
      customerEmail: '',
      customerName: '',
      subject: '',
      body: '',
      priority: 'normal',
    },
    action: (values) => createConversation(slug, values),
    onSuccess: ({ number }) => {
      toast.success(`Conversation #${number} created`)
      setIsOpen(false)
      form.reset()
      router.push(`/w/${slug}/inbox/${number}?status=all`)
    },
  })
  const { errors } = form.formState

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          <Plus /> New
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader
          title="New conversation"
          description="Start an outbound conversation, e.g. to follow up after a call. It’s logged in the customer’s history."
        />
        <FormError message={formError} />
        <form onSubmit={onSubmit} noValidate className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Customer email"
              htmlFor="customerEmail"
              error={errors.customerEmail?.message}
            >
              <Input
                id="customerEmail"
                type="email"
                aria-invalid={!!errors.customerEmail}
                {...form.register('customerEmail')}
              />
            </Field>
            <Field label="Customer name" htmlFor="customerName" hint="Optional">
              <Input id="customerName" {...form.register('customerName')} />
            </Field>
          </div>
          <Field label="Subject" htmlFor="subject" error={errors.subject?.message}>
            <Input id="subject" aria-invalid={!!errors.subject} {...form.register('subject')} />
          </Field>
          <Field label="Message" htmlFor="body" error={errors.body?.message}>
            <Textarea id="body" rows={5} aria-invalid={!!errors.body} {...form.register('body')} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isPending}>
              Create conversation
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
