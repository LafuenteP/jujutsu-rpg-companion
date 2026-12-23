-- Jujutsu: Antes do Gojo — esquema do banco (Supabase)
-- Já aplicado no projeto "jujutsu" (gmnjedwhqjapfomuwlgq). Fica aqui como referência.
--
-- Login simples: o app transforma "nome + código da mesa" num e-mail interno
-- (ex.: yuji.tokyo89@jujutsu.local) e usa o PIN de 6 dígitos como senha.
-- Em Authentication > Providers > Email: desligar "Confirm email".

-- ---------- tabelas ----------
create table if not exists mesas (
  id         uuid primary key default gen_random_uuid(),
  codigo     text unique not null,          -- ex.: TOKYO89
  nome       text,
  criado_em  timestamptz default now()
);

create table if not exists perfis (
  id         uuid primary key references auth.users on delete cascade,
  mesa_id    uuid not null references mesas on delete cascade,
  nome       text not null,
  papel      text not null default 'jogador' check (papel in ('jogador','mestre')),
  criado_em  timestamptz default now()
);

create table if not exists personagens (
  id            uuid primary key default gen_random_uuid(),
  dono          uuid not null default auth.uid() references auth.users on delete cascade,
  mesa_id       uuid not null references mesas on delete cascade,
  nome          text,
  dados         jsonb not null default '{}'::jsonb,  -- a ficha inteira
  criado_em     timestamptz default now(),
  atualizado_em timestamptz default now()
);

-- ---------- ajudantes ----------
create or replace function minha_mesa() returns uuid
language sql stable security definer set search_path = public as
$$ select mesa_id from perfis where id = auth.uid() $$;

create or replace function sou_mestre() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select papel = 'mestre' from perfis where id = auth.uid()), false) $$;

create or replace function meu_papel() returns text
language sql stable security definer set search_path = public as
$$ select papel from perfis where id = auth.uid() $$;

create or replace function toca_atualizado() returns trigger language plpgsql set search_path = public as
$$ begin new.atualizado_em = now(); return new; end $$;

drop trigger if exists personagens_atualizado on personagens;
create trigger personagens_atualizado before update on personagens
  for each row execute function toca_atualizado();

-- ---------- segurança por linha ----------
alter table mesas       enable row level security;
alter table perfis      enable row level security;
alter table personagens enable row level security;

-- mesas: dá pra conferir o código antes de logar
drop policy if exists "ver mesas" on mesas;
create policy "ver mesas" on mesas for select to anon, authenticated using (true);

-- perfis: vejo os da minha mesa; crio e edito só o meu
drop policy if exists "ver perfis da mesa" on perfis;
create policy "ver perfis da mesa" on perfis for select to authenticated
  using (id = auth.uid() or mesa_id = minha_mesa());
drop policy if exists "criar meu perfil" on perfis;
create policy "criar meu perfil" on perfis for insert to authenticated
  with check (id = auth.uid() and papel = 'jogador');
drop policy if exists "editar meu perfil" on perfis;
create policy "editar meu perfil" on perfis for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and papel = meu_papel());

-- personagens: a turma toda se vê; cada um mexe no seu; o mestre mexe em todos da mesa
drop policy if exists "ver personagens da mesa" on personagens;
create policy "ver personagens da mesa" on personagens for select to authenticated
  using (mesa_id = minha_mesa());
drop policy if exists "criar meu personagem" on personagens;
create policy "criar meu personagem" on personagens for insert to authenticated
  with check (dono = auth.uid() and mesa_id = minha_mesa());
drop policy if exists "editar personagem" on personagens;
create policy "editar personagem" on personagens for update to authenticated
  using (dono = auth.uid() or (sou_mestre() and mesa_id = minha_mesa()));
drop policy if exists "apagar personagem" on personagens;
create policy "apagar personagem" on personagens for delete to authenticated
  using (dono = auth.uid() or (sou_mestre() and mesa_id = minha_mesa()));

-- funções auxiliares: só quem está logado
revoke execute on function public.minha_mesa() from public, anon;
revoke execute on function public.sou_mestre() from public, anon;
revoke execute on function public.meu_papel() from public, anon;
grant execute on function public.minha_mesa() to authenticated;
grant execute on function public.sou_mestre() to authenticated;
grant execute on function public.meu_papel() to authenticated;

-- ---------- tempo real (ficha atualiza ao vivo pro mestre e pro jogador) ----------
do $$ begin
  alter publication supabase_realtime add table personagens;
exception when duplicate_object then null; end $$;

-- ---------- a mesa da campanha ----------
insert into mesas (codigo, nome) values ('TOKYO89', 'Antes do Gojo') on conflict (codigo) do nothing;

-- Depois de criar a sua conta pelo app, vire mestre com:
-- update perfis set papel = 'mestre' where nome = 'SEU NOME';

-- ---------- cinematics (23/12) ----------
-- cinematicas: foto + frase por personagem e momento, só o mestre lê.
-- eventos: o mestre insere e a turma recebe ao vivo (a foto vai junto só na hora).
-- (ver migração "cinematicas" no Supabase)
