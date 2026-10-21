-- The original material-registration RPC accepted an integer file size.
-- 20261327000000 replaced it with a bigint signature but did not remove the
-- integer overload. PostgREST receives p_file_size_bytes as a JSON number and
-- can no longer unambiguously select which same-named RPC to call.
--
-- Keep the bigint version, which is the current implementation, and remove the
-- obsolete overload so new uploads can register their material row reliably.
drop function if exists public.academy_register_material_file(
  uuid,
  uuid,
  text,
  text,
  text,
  integer,
  boolean,
  uuid
);

notify pgrst, 'reload schema';
