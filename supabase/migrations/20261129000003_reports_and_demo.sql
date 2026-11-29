-- Reporting functions (SECURITY INVOKER: RLS applies, so callers only see their own workspace).

create or replace function public.workspace_overview(ws uuid, from_ts timestamptz, to_ts timestamptz)
returns jsonb
language sql stable security invoker set search_path = '' as $$
  with in_range as (
    select * from public.conversations
     where workspace_id = ws and created_at >= from_ts and created_at < to_ts
  )
  select jsonb_build_object(
    'total', (select count(*) from in_range),
    'open', (select count(*) from public.conversations where workspace_id = ws and status = 'open'),
    'pending', (select count(*) from public.conversations where workspace_id = ws and status = 'pending'),
    'resolved', (select count(*) from in_range where status = 'resolved'),
    'unassigned', (select count(*) from public.conversations where workspace_id = ws and status <> 'resolved' and assignee_id is null),
    'awaiting_first_response', (select count(*) from public.conversations where workspace_id = ws and status <> 'resolved' and first_response_at is null),
    'avg_first_response_seconds', (select avg(extract(epoch from first_response_at - created_at)) from in_range where first_response_at is not null),
    'avg_resolution_seconds', (select avg(extract(epoch from resolved_at - created_at)) from in_range where resolved_at is not null),
    'csat_avg', (select avg(csat_score) from in_range where csat_score is not null),
    'csat_responses', (select count(*) from in_range where csat_score is not null),
    'csat_satisfied', (select count(*) from in_range where csat_score >= 4),
    'sentiment', jsonb_build_object(
      'positive', (select count(*) from in_range where sentiment = 'positive'),
      'neutral', (select count(*) from in_range where sentiment = 'neutral'),
      'negative', (select count(*) from in_range where sentiment = 'negative')
    )
  );
$$;

create or replace function public.conversation_volume(ws uuid, from_ts timestamptz, to_ts timestamptz)
returns table (day date, created bigint, resolved bigint)
language sql stable security invoker set search_path = '' as $$
  with days as (
    select generate_series(date_trunc('day', from_ts), date_trunc('day', to_ts - interval '1 second'), interval '1 day')::date as day
  )
  select d.day,
         (select count(*) from public.conversations c where c.workspace_id = ws and c.created_at::date = d.day),
         (select count(*) from public.conversations c where c.workspace_id = ws and c.resolved_at::date = d.day)
    from days d
   order by d.day;
$$;

create or replace function public.agent_performance(ws uuid, from_ts timestamptz, to_ts timestamptz)
returns table (
  user_id uuid, full_name text, email text, role public.member_role,
  assigned bigint, resolved bigint, avg_first_response_seconds double precision, csat_avg numeric
)
language sql stable security invoker set search_path = '' as $$
  select m.user_id, p.full_name, p.email, m.role,
         count(c.id),
         count(c.id) filter (where c.status = 'resolved'),
         avg(extract(epoch from c.first_response_at - c.created_at))::double precision,
         round(avg(c.csat_score), 2)
    from public.memberships m
    join public.profiles p on p.id = m.user_id
    left join public.conversations c
      on c.assignee_id = m.user_id and c.workspace_id = ws
     and c.created_at >= from_ts and c.created_at < to_ts
   where m.workspace_id = ws
   group by m.user_id, p.full_name, p.email, m.role
   order by count(c.id) desc;
$$;

create or replace function public.category_breakdown(ws uuid, from_ts timestamptz, to_ts timestamptz)
returns table (category text, total bigint)
language sql stable security invoker set search_path = '' as $$
  select coalesce(category, 'Uncategorised'), count(*)
    from public.conversations
   where workspace_id = ws and created_at >= from_ts and created_at < to_ts
   group by 1 order by 2 desc limit 8;
$$;

grant execute on function public.workspace_overview(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.conversation_volume(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.agent_performance(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.category_breakdown(uuid, timestamptz, timestamptz) to authenticated;

-- ─── Demo workspace seeder ──────────────────────────────────────────────────
-- Rebuilds the public demo workspace for a fictional business. Used by local seed.sql and by
-- the production reset cron (service role only). All names are fictional.
create or replace function public.seed_demo_workspace(p_owner uuid, p_agents uuid[] default '{}')
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  ws_id uuid;
  agent_ids uuid[];
  cust_ids uuid[] := '{}';
  cust_id uuid;
  conv_id uuid;
  i integer;
  s integer;
  started timestamptz;
  replied timestamptz;
  v_status public.conversation_status;
  first_names text[] := array['Maya','Liam','Priya','Noah','Sofia','Ethan','Aisha','Lucas','Hana','Oliver','Zara','Mateo','Chloe','Arjun','Isla','Kenji','Elena','Samuel','Leila','Finn','Ava','Tomás','Grace','Omar','Ruby','Daniel','Mei','Jonah','Nadia','Theo'];
  last_names text[] := array['Patel','Nguyen','Okafor','Schmidt','Rossi','Kim','Haddad','Silva','Murphy','Tanaka','Kowalski','Mensah','Dubois','Larsen','Reyes'];
  companies text[] := array['','','Brightside Cafe','Hollow Oak Bakery','','Fernway Studio','','Pine & Pour','','Copperline Hotels'];
  scenarios jsonb := '[
    {"s":"Order #4821 hasn''t arrived","c":"Hi, I ordered a 1kg bag of the Ethiopia Yirgacheffe 9 days ago and tracking hasn''t updated since it left the warehouse. Can you help?","a":"Sorry about the wait! I''ve checked with the courier and your parcel was held at the depot. It''s back on the truck today and should arrive within 2 business days. I''ve added a free 250g sample to say sorry.","cat":"Shipping","sent":"negative","tags":["shipping","delay"]},
    {"s":"How do I pause my subscription?","c":"I''m travelling for a month. Is there a way to pause my fortnightly subscription instead of cancelling?","a":"Absolutely. Go to Account → Subscriptions → Pause and pick a resume date. I''ve gone ahead and paused it until the 3rd of next month for you, so no action needed.","cat":"Subscriptions","sent":"neutral","tags":["subscription"]},
    {"s":"Charged twice this month","c":"My card statement shows two charges of $38.00 on the same day for my subscription. Please refund one of them.","a":"You''re right, a retry glitch created a duplicate charge. I''ve refunded $38.00 to your card; it usually appears within 3–5 business days. Really sorry for the hassle.","cat":"Billing","sent":"negative","tags":["billing","refund"]},
    {"s":"Grind size for AeroPress?","c":"Which grind setting should I choose for an AeroPress? Your site lists espresso, filter and plunger.","a":"Great question! Choose ''filter'' for AeroPress. It''s a medium-fine grind that works well with a 1–2 minute steep.","cat":"Product question","sent":"positive","tags":["product"]},
    {"s":"Wholesale pricing for our cafe","c":"We run a small cafe and go through about 15kg a week. Do you offer wholesale pricing?","a":"We do! For 10kg+ per week we offer tiered wholesale pricing and free delivery. I''ve sent our wholesale sheet to this email. Happy to set up a tasting call too.","cat":"Sales","sent":"positive","tags":["wholesale","sales"]},
    {"s":"Wrong beans in my box","c":"I ordered the decaf Colombia but received the Kenya AA. I can''t drink caffeine, so I need the right one please.","a":"So sorry about the mix-up! A replacement decaf Colombia ships today with express post, and there''s no need to return the Kenya AA. Enjoy it or share it with a friend.","cat":"Order issue","sent":"negative","tags":["wrong-item"]},
    {"s":"Can I change my delivery address?","c":"I just moved house. Can you update the address for my next subscription delivery?","a":"Done! Your next delivery will go to the new address. You can also update it anytime under Account → Addresses.","cat":"Account","sent":"neutral","tags":["account"]},
    {"s":"Love the new seasonal blend","c":"Just wanted to say the Winter Ember blend is amazing. Will it be around all season?","a":"That made our day, thank you! Winter Ember will be available until the end of February. We can add it to your subscription if you''d like.","cat":"Feedback","sent":"positive","tags":["feedback"]},
    {"s":"Promo code not working","c":"The code WELCOME15 says it''s invalid at checkout. I signed up for the newsletter yesterday.","a":"Thanks for flagging this. The code only works on first orders over $30. I''ve applied the 15% manually to your current cart. It''ll show when you refresh.","cat":"Billing","sent":"neutral","tags":["promo"]},
    {"s":"Grinder making a squeaking noise","c":"The burr grinder I bought from you 3 months ago has started squeaking loudly. Is that covered by warranty?","a":"Yes, it''s covered by the 12-month warranty. A squeak usually means the upper burr carrier needs replacing. I''ve emailed a prepaid return label, and a replacement ships as soon as it''s scanned.","cat":"Warranty","sent":"negative","tags":["warranty","equipment"]},
    {"s":"Do you ship to New Zealand?","c":"Hi! Do you ship internationally, specifically to Auckland?","a":"We do ship to New Zealand! Standard shipping is $14 and takes 5–8 business days. Orders over $90 ship free.","cat":"Shipping","sent":"neutral","tags":["shipping","international"]},
    {"s":"Cancel my account","c":"Please cancel my subscription and delete my account. Thanks.","a":"I''ve cancelled your subscription effective immediately and started the account deletion, which completes within 30 days. Sorry to see you go. If you have a moment, we''d love to know what we could have done better.","cat":"Account","sent":"neutral","tags":["cancellation","churn-risk"]},
    {"s":"Gift card balance","c":"How can I check the remaining balance on my gift card?","a":"Enter the code at checkout and the balance shows instantly. Your card currently has $42.50 remaining.","cat":"Billing","sent":"neutral","tags":["gift-card"]},
    {"s":"Beans tasted stale","c":"My last bag tasted flat and stale, even though it was within the best-before date. Roast date was 6 weeks ago.","a":"That shouldn''t happen. We aim to ship within 7 days of roasting. A fresh replacement is on its way at no cost, and I''ve flagged that batch with our roastery team.","cat":"Quality","sent":"negative","tags":["quality"]},
    {"s":"Team gift boxes for 40 people","c":"We''d like to send coffee gift boxes to 40 employees with a custom card. Is that possible before the 15th?","a":"Yes, we can do that! Corporate gift boxes start at $32 each with custom cards included. If you confirm by Friday, we can deliver before the 15th. I''ve attached a quote.","cat":"Sales","sent":"positive","tags":["corporate","sales"]},
    {"s":"App login not working","c":"I keep getting ''invalid credentials'' in the mobile app even though the password works on the website.","a":"Thanks for the details! This was a known issue with the app''s last update and is fixed in version 3.2.1. Please update from the App Store and it should work right away.","cat":"Technical","sent":"negative","tags":["app","login"]}
  ]';
  sc jsonb;
  n_scen integer;
begin
  perform setseed(0.42);
  delete from public.workspaces where slug = 'demo';

  insert into public.workspaces (name, slug, owner_id, plan, is_demo, ai_tone)
  values ('Northwind Coffee Co.', 'demo', p_owner, 'business', true,
          'Warm, upbeat and concise. Use the customer''s first name. Offer a concrete next step.')
  returning id into ws_id;

  insert into public.memberships (workspace_id, user_id, role) values (ws_id, p_owner, 'owner');
  foreach cust_id in array coalesce(p_agents, '{}') loop
    insert into public.memberships (workspace_id, user_id, role) values (ws_id, cust_id, 'agent');
  end loop;
  agent_ids := array_prepend(p_owner, coalesce(p_agents, '{}'));

  -- Customers
  for i in 1..36 loop
    insert into public.customers (workspace_id, name, email, company, tags)
    values (
      ws_id,
      first_names[1 + (i - 1) % array_length(first_names, 1)] || ' ' || last_names[1 + (i * 7) % array_length(last_names, 1)],
      lower(first_names[1 + (i - 1) % array_length(first_names, 1)]) || '.' ||
        lower(last_names[1 + (i * 7) % array_length(last_names, 1)]) || i || '@example.com',
      companies[1 + i % array_length(companies, 1)],
      case when i % 5 = 0 then array['vip'] when i % 7 = 0 then array['wholesale'] else '{}' end
    )
    returning id into cust_id;
    cust_ids := cust_ids || cust_id;
  end loop;

  -- Knowledge base
  insert into public.knowledge_articles (workspace_id, title, body, created_by) values
    (ws_id, 'Shipping times & costs', 'Domestic standard: 2–4 business days, free over $50, otherwise $7. Express: next business day, $14. New Zealand: $14, 5–8 days, free over $90. We roast Monday–Thursday and ship within 7 days of roasting.', p_owner),
    (ws_id, 'Subscriptions: pause, skip, cancel', 'Customers can pause for up to 3 months, skip a delivery, or cancel anytime under Account → Subscriptions. No cancellation fees. Agents may pause on a customer''s behalf.', p_owner),
    (ws_id, 'Refunds & replacements policy', 'Wrong, damaged or stale items: replace free with express post, no return needed. Duplicate charges: refund immediately. Change-of-mind on unopened bags within 30 days: refund minus shipping.', p_owner),
    (ws_id, 'Equipment warranty', 'All grinders and brewers carry a 12-month warranty. Send a prepaid return label; ship the replacement once the return is scanned.', p_owner),
    (ws_id, 'Wholesale & corporate', 'Wholesale tiers from 10kg/week with free delivery. Corporate gift boxes from $32 each with custom cards; 10 business days lead time.', p_owner);

  -- Conversations across the last 30 days
  n_scen := jsonb_array_length(scenarios);
  for i in 1..72 loop
    s := (i * 5) % n_scen;
    sc := scenarios -> s;
    started := now() - (random() * interval '30 days') - interval '20 minutes';
    v_status := case
      when i % 9 = 0 then 'pending'
      when i <= 10 or i % 11 = 0 then 'open'
      else 'resolved' end;

    insert into public.conversations (
      workspace_id, customer_id, subject, priority, channel, assignee_id, tags, category, sentiment, created_at
    ) values (
      ws_id,
      cust_ids[1 + (i * 3) % array_length(cust_ids, 1)],
      sc ->> 's',
      (array['low','normal','normal','normal','high','urgent'])[1 + i % 6]::public.conversation_priority,
      (array['email','email','chat'])[1 + i % 3]::public.conversation_channel,
      case when i % 8 = 0 then null else agent_ids[1 + i % array_length(agent_ids, 1)] end,
      array(select jsonb_array_elements_text(sc -> 'tags')),
      sc ->> 'cat',
      (sc ->> 'sent')::public.sentiment,
      started
    ) returning id into conv_id;

    insert into public.messages (workspace_id, conversation_id, author_type, body, created_at)
    values (ws_id, conv_id, 'customer', sc ->> 'c', started);

    -- Open conversations with i <= 6 have no reply yet (shows "awaiting first response").
    if not (v_status = 'open' and i <= 6) then
      replied := started + (interval '4 minutes' + random() * interval '5 hours');
      if replied > now() then replied := now() - interval '1 minute'; end if;
      if i % 4 = 0 then
        insert into public.messages (workspace_id, conversation_id, author_type, author_id, body, is_internal, created_at)
        values (ws_id, conv_id, 'agent', agent_ids[1 + i % array_length(agent_ids, 1)],
                'Checked order history. Second contact this month, so let''s go the extra mile.', true,
                replied - interval '2 minutes');
      end if;
      insert into public.messages (workspace_id, conversation_id, author_type, author_id, body, created_at, delivery_status)
      values (ws_id, conv_id, 'agent', agent_ids[1 + i % array_length(agent_ids, 1)], sc ->> 'a', replied,
              case when i % 3 = 2 then 'not_applicable' else 'sent' end::public.delivery_status);
    end if;

    if v_status = 'pending' then
      update public.conversations set status = 'pending' where id = conv_id;
    elsif v_status = 'resolved' then
      insert into public.messages (workspace_id, conversation_id, author_type, body, created_at)
      values (ws_id, conv_id, 'customer', 'Perfect, thank you so much!', least(replied + interval '40 minutes', now()));
      update public.conversations
         set status = 'resolved',
             resolved_at = least(replied + interval '45 minutes' + random() * interval '20 hours', now()),
             csat_score = case when i % 3 = 0 then null
                               when (sc ->> 'sent') = 'negative' then (array[3,4,5,4])[1 + i % 4]
                               else (array[5,5,4,5])[1 + i % 4] end,
             summary = 'Customer asked: ' || (sc ->> 's') || '. Resolved by agent.'
       where id = conv_id;
    end if;
  end loop;

  insert into public.subscriptions (workspace_id, status) values (ws_id, 'demo');
  return ws_id;
end;
$$;

revoke execute on function public.seed_demo_workspace(uuid, uuid[]) from public, anon, authenticated;
