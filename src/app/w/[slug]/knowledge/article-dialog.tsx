'use client'

import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { FormError } from '@/app/(auth)/form-parts'
import { Button } from '@/components/ui/button'
import {
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/input'
import { useActionForm } from '@/lib/hooks/use-action-form'
import { knowledgeSchema } from '@/lib/validation'
import { deleteArticle, saveArticle } from './actions'

interface Article {
  id: string
  title: string
  body: string
}

export function ArticleDialog({
  slug,
  article,
  trigger,
}: {
  slug: string
  article?: Article
  trigger?: React.ReactNode
}) {
  const [isOpen, setIsOpen] = useState(false)
  const { form, onSubmit, formError, isPending } = useActionForm({
    schema: knowledgeSchema,
    defaultValues: { title: article?.title ?? '', body: article?.body ?? '' },
    action: (values) => saveArticle(slug, article?.id ?? null, values),
    onSuccess: () => {
      toast.success(article ? 'Article updated' : 'Article added')
      setIsOpen(false)
      if (!article) form.reset()
    },
  })
  const { errors } = form.formState

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus /> New article
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader
          title={article ? 'Edit article' : 'New article'}
          description="Write it the way you’d explain it to a new teammate."
        />
        <FormError message={formError} />
        <form onSubmit={onSubmit} noValidate className="grid gap-4">
          <Field label="Title" htmlFor="kb-title" error={errors.title?.message}>
            <Input
              id="kb-title"
              placeholder="Refunds & replacements"
              aria-invalid={!!errors.title}
              {...form.register('title')}
            />
          </Field>
          <Field label="Content" htmlFor="kb-body" error={errors.body?.message}>
            <Textarea
              id="kb-body"
              rows={10}
              aria-invalid={!!errors.body}
              {...form.register('body')}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isPending}>
              Save article
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ArticleActions({ slug, article }: { slug: string; article: Article }) {
  const [isPending, startTransition] = useTransition()
  return (
    <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
      <ArticleDialog
        slug={slug}
        article={article}
        trigger={
          <Button size="icon-sm" variant="ghost" aria-label={`Edit ${article.title}`}>
            <Pencil />
          </Button>
        }
      />
      <ConfirmDialog
        trigger={
          <Button size="icon-sm" variant="ghost" aria-label={`Delete ${article.title}`}>
            <Trash2 />
          </Button>
        }
        title={`Delete “${article.title}”?`}
        description="The AI will no longer use this article when drafting replies."
        confirmLabel="Delete"
        isPending={isPending}
        onConfirm={() =>
          startTransition(async () => {
            const r = await deleteArticle(slug, article.id)
            if (r.ok) toast.success('Article deleted')
            else toast.error(r.error)
          })
        }
      />
    </div>
  )
}
