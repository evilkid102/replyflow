'use client'

import { Pencil, Plus } from 'lucide-react'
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
import { customerSchema } from '@/lib/validation'
import { createCustomer, updateCustomer } from './actions'

interface CustomerValues {
  name: string
  email: string
  company: string
  phone: string
  notes: string
  tags: string[]
}

type Props = { slug: string } & (
  { mode: 'create' } | { mode: 'edit'; customerId: string; initial: CustomerValues }
)

export function CustomerFormDialog(props: Props) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const initial: CustomerValues =
    props.mode === 'edit'
      ? props.initial
      : { name: '', email: '', company: '', phone: '', notes: '', tags: [] }
  const [tagText, setTagText] = useState(initial.tags.join(', '))

  const { form, onSubmit, formError, isPending } = useActionForm({
    schema: customerSchema,
    defaultValues: initial,
    action: (values) =>
      props.mode === 'edit'
        ? updateCustomer(props.slug, props.customerId, values)
        : createCustomer(props.slug, values),
    onSuccess: ({ id }) => {
      toast.success(props.mode === 'edit' ? 'Customer updated' : 'Customer added')
      setIsOpen(false)
      if (props.mode === 'create') router.push(`/w/${props.slug}/customers/${id}`)
      else router.refresh()
    },
  })
  const { errors } = form.formState

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {props.mode === 'edit' ? (
          <Button size="sm" variant="secondary">
            <Pencil /> Edit
          </Button>
        ) : (
          <Button>
            <Plus /> Add customer
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader title={props.mode === 'edit' ? 'Edit customer' : 'Add customer'} />
        <FormError message={formError} />
        <form onSubmit={onSubmit} noValidate className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="c-name" error={errors.name?.message}>
              <Input id="c-name" {...form.register('name')} />
            </Field>
            <Field label="Email" htmlFor="c-email" error={errors.email?.message}>
              <Input
                id="c-email"
                type="email"
                aria-invalid={!!errors.email}
                {...form.register('email')}
              />
            </Field>
            <Field label="Company" htmlFor="c-company" error={errors.company?.message}>
              <Input id="c-company" {...form.register('company')} />
            </Field>
            <Field label="Phone" htmlFor="c-phone" error={errors.phone?.message}>
              <Input id="c-phone" type="tel" {...form.register('phone')} />
            </Field>
          </div>
          <Field
            label="Tags"
            htmlFor="c-tags"
            hint="Comma separated, e.g. vip, wholesale"
            error={
              errors.tags?.message ??
              (Array.isArray(errors.tags) ? errors.tags.find(Boolean)?.message : undefined)
            }
          >
            <Input
              id="c-tags"
              value={tagText}
              onChange={(e) => {
                setTagText(e.target.value)
                form.setValue(
                  'tags',
                  e.target.value
                    .split(',')
                    .map((t) => t.trim().toLowerCase())
                    .filter(Boolean),
                  { shouldValidate: form.formState.isSubmitted },
                )
              }}
            />
          </Field>
          <Field
            label="Notes"
            htmlFor="c-notes"
            hint="Private to your team."
            error={errors.notes?.message}
          >
            <Textarea id="c-notes" rows={4} {...form.register('notes')} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isPending}>
              {props.mode === 'edit' ? 'Save changes' : 'Add customer'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
