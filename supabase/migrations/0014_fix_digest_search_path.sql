-- ============================================================================
-- Migration 0014: hotfix — digest() not found inside complete_sale
-- ----------------------------------------------------------------------------
-- Symptom (live, 2026-07-02): POS dispense failed with
--   "function digest(text, unknown) does not exist"
--
-- Cause: on Supabase, pgcrypto (which provides digest()) is pre-installed in
-- the `extensions` schema — 0001's `create extension if not exists pgcrypto`
-- was a no-op that left it there. complete_sale (0013) pins
-- `search_path = public` (SECURITY DEFINER hygiene, same as 0012), and that
-- pinned path is inherited by the audit_log hash-chain trigger it fires, so
-- the trigger's unqualified digest() call stopped resolving. Client-side
-- audit writes and the 0010 stock RPCs never hit this because they run with
-- the session search_path, which includes `extensions`.
--
-- Fix: include `extensions` in the pinned search_path of the trigger function
-- (root cause — covers any future SECURITY DEFINER caller too) and of
-- complete_sale. Both stay pinned; no untrusted schemas are added.
-- ============================================================================

alter function public.audit_hash_chain()
  set search_path = public, extensions;

alter function public.complete_sale(text, jsonb, text, text, numeric, text, boolean, text, text[])
  set search_path = public, extensions;
