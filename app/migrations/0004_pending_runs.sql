create table if not exists pending_runs (id text primary key, owner_id text, session_token_hash text, result text not null, intent text, policy_version integer, fallback_applied text, status text not null default 'pending', created_at text not null, expires_at text not null);
create index if not exists idx_pending_runs_owner on pending_runs(owner_id);
create index if not exists idx_pending_runs_session on pending_runs(session_token_hash);
create index if not exists idx_pending_runs_expiry on pending_runs(expires_at);
