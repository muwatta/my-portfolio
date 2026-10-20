create or replace function public.academy_direct_message_contacts()
returns table (
  contact_id uuid,
  display_name text,
  email text,
  school_name text,
  is_superadmin boolean,
  unread_count bigint,
  last_message_at timestamptz
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  caller_role public.academy_role;
begin
  select profile.role
    into caller_role
    from public.academy_profiles profile
   where profile.id = auth.uid();

  if auth.uid() is null or caller_role is null then
    raise exception 'Authentication required';
  end if;

  if caller_role = 'student'
     and not public.academy_is_admin()
     and not public.academy_is_school_admin()
  then
    return query
      with contacts as (
        select profile.id, profile.display_name, profile.email,
               school.name as school_name, true as is_superadmin
          from public.academy_admins global_admin
          join public.academy_profiles profile
            on profile.id = global_admin.user_id
          left join public.academy_schools school
            on school.id = profile.school_id
         where exists (
           select 1 from public.academy_profiles student
            where student.id = auth.uid() and student.role = 'student'
         )
        union
        select profile.id, profile.display_name, profile.email,
               school.name as school_name, false as is_superadmin
          from public.academy_school_admins school_admin
          join public.academy_profiles student
            on student.id = auth.uid()
           and student.role = 'student'
           and student.school_id = school_admin.school_id
          join public.academy_profiles profile
            on profile.id = school_admin.user_id
          left join public.academy_schools school
            on school.id = school_admin.school_id
         where not exists (
           select 1 from public.academy_admins global_admin
            where global_admin.user_id = school_admin.user_id
         )
      )
      select contact.id,
             coalesce(nullif(btrim(contact.display_name), ''), contact.email, 'Academy administrator'),
             contact.email,
             contact.school_name,
             contact.is_superadmin,
             count(message.id) filter (
               where message.recipient_id = auth.uid()
                 and message.read_at is null
             )::bigint,
             max(message.created_at)
        from contacts contact
        left join public.academy_direct_messages message
          on (message.sender_id = auth.uid() and message.recipient_id = contact.id)
          or (message.recipient_id = auth.uid() and message.sender_id = contact.id)
       group by contact.id, contact.display_name, contact.email,
                contact.school_name, contact.is_superadmin
       order by contact.is_superadmin desc,
                coalesce(nullif(btrim(contact.display_name), ''), contact.email);
    return;
  end if;

  if not public.academy_is_admin() and not public.academy_is_school_admin() then
    raise exception 'Administrator access required';
  end if;

  return query
    select student.id,
           coalesce(nullif(btrim(student.display_name), ''), student.email, 'Student'),
           student.email,
           school.name,
           false,
           count(message.id) filter (
             where message.recipient_id = auth.uid()
               and message.read_at is null
           )::bigint,
           max(message.created_at)
      from public.academy_profiles student
      left join public.academy_schools school
        on school.id = student.school_id
      left join public.academy_direct_messages message
        on (message.sender_id = auth.uid() and message.recipient_id = student.id)
        or (message.recipient_id = auth.uid() and message.sender_id = student.id)
     where student.role = 'student'
       and public.academy_can_direct_message(student.id)
     group by student.id, student.display_name, student.email, school.name
     order by max(message.created_at) desc nulls last,
              coalesce(nullif(btrim(student.display_name), ''), student.email);
end;
$$;

revoke execute on function public.academy_direct_message_contacts()
  from public, anon;
grant execute on function public.academy_direct_message_contacts()
  to authenticated;
