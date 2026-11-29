'use client'

import { Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { deleteCustomer } from '../actions'

export function DeleteCustomerButton({
  slug,
  customerId,
  name,
}: {
  slug: string
  customerId: string
  name: string
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  return (
    <ConfirmDialog
      trigger={
        <Button size="sm" variant="ghost" aria-label="Delete customer">
          <Trash2 />
        </Button>
      }
      title={`Delete ${name}?`}
      description="This permanently deletes the customer and all of their conversations and messages. This can’t be undone."
      confirmLabel="Delete customer"
      isPending={isPending}
      onConfirm={() =>
        startTransition(async () => {
          const result = await deleteCustomer(slug, customerId)
          if (!result.ok) {
            toast.error(result.error)
            return
          }
          toast.success('Customer deleted')
          router.replace(`/w/${slug}/customers`)
        })
      }
    />
  )
}
