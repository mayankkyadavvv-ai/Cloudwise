CREATE TABLE IF NOT EXISTS public.scenarios (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  workload JSONB NOT NULL,
  result JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS scenarios_created_at_idx
  ON public.scenarios (created_at DESC);

ALTER TABLE public.scenarios ENABLE ROW LEVEL SECURITY;
