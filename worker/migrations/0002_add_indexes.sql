-- Il tetto per utente conta le righe per uid; la pulizia notturna cerca per updated_at.
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_uid
  ON push_subscriptions (uid);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_updated_at
  ON push_subscriptions (updated_at);
