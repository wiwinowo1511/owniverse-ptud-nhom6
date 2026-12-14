BEGIN;
CREATE TABLE IF NOT EXISTS public.order_confirmation_mail (
    orderid integer PRIMARY KEY REFERENCES public.orders(orderid) ON DELETE CASCADE,
    recipient text NOT NULL,
    method text NOT NULL CHECK (method IN ('cod','bank_transfer','unknown')),
    state text NOT NULL DEFAULT 'pending'
        CHECK (state IN ('pending','sending','sent','failed','skipped','review')),
    attempts integer NOT NULL DEFAULT 0,
    dueat timestamptz NOT NULL DEFAULT now(),
    createdat timestamptz NOT NULL DEFAULT now(),
    sentat timestamptz,
    gmailid text,
    errorcode text
);
CREATE INDEX IF NOT EXISTS ix_order_mail_due ON public.order_confirmation_mail(dueat)
    WHERE state = 'pending';
COMMIT;
