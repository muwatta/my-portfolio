-- Use a unique RPC name for material registration so PostgREST can never
-- confuse it with legacy overloads of academy_register_material_file.
create or replace function public.academy_register_material_file_v2(
  p_course_id uuid,
  p_lesson_id uuid,
  p_title text,
  p_storage_path text,
  p_mime_type text,
  p_file_size_bytes bigint,
  p_published boolean,
  p_material_id uuid default null
)
returns public.academy_materials
language sql
security invoker
set search_path = public
as $$
  select public.academy_register_material_file(
    p_course_id,
    p_lesson_id,
    p_title,
    p_storage_path,
    p_mime_type,
    p_file_size_bytes::bigint,
    p_published,
    p_material_id
  );
$$;

revoke execute on function public.academy_register_material_file_v2(
  uuid, uuid, text, text, text, bigint, boolean, uuid
) from public, anon;
grant execute on function public.academy_register_material_file_v2(
  uuid, uuid, text, text, text, bigint, boolean, uuid
) to authenticated;

notify pgrst, 'reload schema';
