BEGIN;
CREATE TABLE IF NOT EXISTS public.support_requests (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  requestid uuid NOT NULL UNIQUE,
  ticketcode text NOT NULL UNIQUE,
  fullname varchar(100) NOT NULL,
  email varchar(254) NOT NULL,
  subject varchar(160) NOT NULL,
  message varchar(3000) NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','resolved')),
  createdat timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_support_email_time ON public.support_requests(email,createdat DESC);
CREATE TABLE IF NOT EXISTS public.support_mail (
  ticketid bigint NOT NULL REFERENCES public.support_requests(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK(kind IN ('customer','staff')),
  state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','sent','review','failed')),
  attempts integer NOT NULL DEFAULT 0,
  dueat timestamptz NOT NULL DEFAULT now(),
  sentat timestamptz,
  gmailid text,
  errorcode text,
  PRIMARY KEY(ticketid,kind)
);
CREATE INDEX IF NOT EXISTS ix_support_mail_due ON public.support_mail(dueat) WHERE state='pending';
COMMIT;
