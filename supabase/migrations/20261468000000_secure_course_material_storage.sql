-- Storage authorization must not be broader than the material rows exposed by
-- the Academy. Table RLS does not protect storage.objects requests.
drop policy if exists academy_course_materials_read on storage.objects;
create policy academy_course_materials_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'course-materials'
    and (
      public.academy_is_teacher()
      or exists (
        select 1
        from public.academy_materials material
        where material.storage_path = storage.objects.name
          and material.storage_kind = 'storage'
          and material.published
      )
    )
  );
