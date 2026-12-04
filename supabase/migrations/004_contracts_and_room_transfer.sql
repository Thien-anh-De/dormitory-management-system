-- 004_contracts_and_room_transfer.sql
-- Adds whole-room transfer RPC, contract templates (HTML & DOCX), and student dormitory contracts

-- 1. Atomic Whole-Room Transfer RPC
CREATE OR REPLACE FUNCTION public.admin_transfer_room(
  p_source_room_id UUID,
  p_target_room_id UUID,
  p_include_pending BOOLEAN DEFAULT FALSE,
  p_allow_override BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_src_room RECORD;
  v_dst_room RECORD;
  v_first_id UUID;
  v_second_id UUID;
  v_actor TEXT;
  v_move_count INTEGER;
  v_distinct_genders INTEGER;
  v_move_gender TEXT;
  v_moved_codes TEXT[];
BEGIN
  v_actor := COALESCE(auth.jwt() ->> 'email', 'ADMIN');

  IF p_source_room_id = p_target_room_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'SAME_ROOM');
  END IF;

  -- Lock both rooms in ascending UUID order to prevent deadlocks
  IF p_source_room_id < p_target_room_id THEN
    v_first_id := p_source_room_id;
    v_second_id := p_target_room_id;
  ELSE
    v_first_id := p_target_room_id;
    v_second_id := p_source_room_id;
  END IF;

  PERFORM 1 FROM public.rooms WHERE id = v_first_id FOR UPDATE;
  PERFORM 1 FROM public.rooms WHERE id = v_second_id FOR UPDATE;

  SELECT * INTO v_src_room FROM public.rooms WHERE id = p_source_room_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'SOURCE_ROOM_NOT_FOUND');
  END IF;

  SELECT * INTO v_dst_room FROM public.rooms WHERE id = p_target_room_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'TARGET_ROOM_NOT_FOUND');
  END IF;

  -- Count matching registrations in source room
  SELECT
    COUNT(*)::INTEGER,
    COUNT(DISTINCT gender)::INTEGER,
    MIN(gender),
    ARRAY_AGG(student_code ORDER BY student_code)
  INTO v_move_count, v_distinct_genders, v_move_gender, v_moved_codes
  FROM public.registrations
  WHERE room_id = p_source_room_id
    AND (
      (p_include_pending AND status IN ('APPROVED', 'PENDING'))
      OR (NOT p_include_pending AND status = 'APPROVED')
    );

  IF COALESCE(v_move_count, 0) = 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'SOURCE_ROOM_EMPTY');
  END IF;

  IF NOT p_allow_override THEN
    IF v_dst_room.current_count + v_move_count > v_dst_room.capacity THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'TARGET_ROOM_INSUFFICIENT_CAPACITY',
        'needed', v_move_count,
        'available', GREATEST(v_dst_room.capacity - v_dst_room.current_count, 0)
      );
    END IF;

    IF v_distinct_genders = 1 THEN
      IF (v_dst_room.fixed_gender IS NOT NULL AND v_dst_room.fixed_gender <> v_move_gender)
         OR (v_dst_room.gender_type <> 'EMPTY' AND v_dst_room.gender_type <> v_move_gender) THEN
        RETURN jsonb_build_object('success', false, 'error', 'GENDER_MISMATCH');
      END IF;
    END IF;
  END IF;

  -- Move registrations atomically
  UPDATE public.registrations
  SET room_id = p_target_room_id, updated_at = NOW()
  WHERE room_id = p_source_room_id
    AND (
      (p_include_pending AND status IN ('APPROVED', 'PENDING'))
      OR (NOT p_include_pending AND status = 'APPROVED')
    );

  -- Recalculate room counts & gender_type accurately
  PERFORM public.recalculate_room_counts();

  INSERT INTO public.audit_logs (actor, action, target_type, target_id, details)
  VALUES (
    v_actor,
    CASE WHEN p_allow_override THEN 'TRANSFER_WHOLE_ROOM_OVERRIDE' ELSE 'TRANSFER_WHOLE_ROOM' END,
    'room',
    p_source_room_id,
    jsonb_build_object(
      'from_room', v_src_room.room_code,
      'to_room', v_dst_room.room_code,
      'moved_count', v_move_count,
      'include_pending', p_include_pending,
      'override', p_allow_override,
      'student_codes', v_moved_codes
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'moved_count', v_move_count,
    'from_room', v_src_room.room_code,
    'to_room', v_dst_room.room_code
  );
END;
$$;

-- 2. Contract Templates Table (supports built-in HTML and imported Word .docx templates)
CREATE TABLE IF NOT EXISTS public.contract_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  file_type TEXT NOT NULL DEFAULT 'HTML' CHECK (file_type IN ('HTML', 'DOCX')),
  content_html TEXT NOT NULL DEFAULT '',
  docx_base64 TEXT,
  original_filename TEXT,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Dormitory Contracts Table
CREATE TABLE IF NOT EXISTS public.contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_code TEXT NOT NULL UNIQUE,
  registration_id UUID NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  template_id UUID REFERENCES public.contract_templates(id) ON DELETE SET NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  monthly_fee NUMERIC(12, 0) NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0),
  deposit_amount NUMERIC(12, 0) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED')),
  signed_at DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contracts_registration ON public.contracts (registration_id);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON public.contracts (status);

-- 4. Grants & RLS Policies
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.contract_templates, public.contracts
TO authenticated, service_role;

ALTER TABLE public.contract_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_all_contract_templates" ON public.contract_templates;
CREATE POLICY "admin_all_contract_templates" ON public.contract_templates
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admin_all_contracts" ON public.contracts;
CREATE POLICY "admin_all_contracts" ON public.contracts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

REVOKE EXECUTE ON FUNCTION public.admin_transfer_room(UUID, UUID, BOOLEAN, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_transfer_room(UUID, UUID, BOOLEAN, BOOLEAN) TO authenticated, service_role;
