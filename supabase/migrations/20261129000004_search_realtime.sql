-- Conversation search across subject, customer name/email and (non-internal) message bodies.
-- SECURITY INVOKER: RLS limits results to the caller's workspaces.
create or replace function public.search_conversations(ws uuid, q text, max_results integer default 200)
returns setof uuid
language sql stable security invoker set search_path = '' as $$
  with term as (select '%' || replace(replace(replace(trim(q), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pattern)
  select c.id
    from public.conversations c
    join public.customers cu on cu.id = c.customer_id
   cross join term
   where c.workspace_id = ws
     and (
       c.subject ilike term.pattern
       or cu.name ilike term.pattern
       or cu.email ilike term.pattern
       or exists (
         select 1 from public.messages m
          where m.conversation_id = c.id and not m.is_internal and m.body ilike term.pattern
       )
     )
   order by c.last_message_at desc
   limit least(max_results, 500);
$$;

grant execute on function public.search_conversations(uuid, text, integer) to authenticated;

-- Live inbox updates. Realtime postgres_changes respects RLS for authenticated subscribers.
alter publication supabase_realtime add table public.messages, public.conversations;
