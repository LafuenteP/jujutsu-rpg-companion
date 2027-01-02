-- Jujutsu: Antes do Gojo — esquema do banco (Supabase)
-- Já aplicado no projeto "jujutsu" (gmnjedwhqjapfomuwlgq). Fica aqui como referência.
--
-- Login simples: o jogador digita o CONVITE da mesa (secreto), o nome e um PIN de 6 dígitos.
-- O app transforma "nome + código fixo da mesa" num e-mail interno (ex.: yuji.mesa@jujutsu.local)
-- e usa o PIN como senha. O convite fica só no banco, nunca no repositório.
-- Em Authentication > Providers > Email: desligar "Confirm email".

-- ---------- tabelas ----------
create table if not exists mesas (
  id         uuid primary key default gen_random_uuid(),
  codigo     text unique not null,          -- base do e-mail interno (não é segredo)
  convite    text unique,                   -- o que o jogador digita pra entrar (segredo)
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

-- mesas: ninguém lista; cada um vê só a própria. O convite é conferido pela função abaixo.
drop policy if exists "ver minha mesa" on mesas;
create policy "ver minha mesa" on mesas for select to authenticated using (id = minha_mesa());

create or replace function mesa_pelo_convite(c text)
returns table (id uuid, codigo text)
language sql stable security definer set search_path = public as $$
  select m.id, m.codigo from mesas m where m.convite is not null and upper(m.convite) = upper(trim(c))
$$;
grant execute on function mesa_pelo_convite(text) to anon, authenticated;

-- o perfil só é criado com convite válido (não existe insert direto em perfis)
create or replace function entrar_na_mesa(c text, nome text)
returns void
language plpgsql security definer set search_path = public as $$
declare m uuid;
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  select id into m from mesas where convite is not null and upper(convite) = upper(trim(c));
  if m is null then raise exception 'convite inválido'; end if;
  insert into perfis (id, mesa_id, nome, papel) values (auth.uid(), m, trim(nome), 'jogador')
  on conflict (id) do nothing;
end $$;
grant execute on function entrar_na_mesa(text, text) to authenticated;

-- perfis: vejo os da minha mesa; crio e edito só o meu
drop policy if exists "ver perfis da mesa" on perfis;
create policy "ver perfis da mesa" on perfis for select to authenticated
  using (id = auth.uid() or mesa_id = minha_mesa());
drop policy if exists "criar meu perfil" on perfis;  -- perfil novo só pela função entrar_na_mesa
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
-- Crie a mesa com um convite só seu (troque os valores):
-- insert into mesas (codigo, nome, convite) values ('MESA', 'Minha mesa', 'TROQUE-ISTO');

-- Depois de criar a sua conta pelo app, vire mestre com:
-- update perfis set papel = 'mestre' where nome = 'SEU NOME';

-- ---------- cinematics (23/12) ----------
-- cinematicas: foto + frase por personagem e momento, só o mestre lê.
-- eventos: o mestre insere e a turma recebe ao vivo (a foto vai junto só na hora).
-- (ver migração "cinematicas" no Supabase)

-- handouts: imagens que o mestre mostra pra mesa (arquivo no bucket `tabuleiro`, em <mesa>/handouts/).
-- O jogador só enxerga os que já foram mostrados; "mostrar" também grava um evento `handout`.
create table public.handouts (
  id uuid primary key default gen_random_uuid(),
  mesa_id uuid not null references public.mesas(id) on delete cascade,
  titulo text not null default '',
  url text not null,
  mostrado_em timestamptz,
  criado_em timestamptz not null default now()
);
alter table public.handouts enable row level security;
create policy "mestre cuida dos handouts" on public.handouts for all
  using (sou_mestre() and mesa_id = minha_mesa())
  with check (sou_mestre() and mesa_id = minha_mesa());
create policy "turma ve handouts mostrados" on public.handouts for select
  using (mesa_id = minha_mesa() and mostrado_em is not null);
create policy "mestre apaga artes do tabuleiro" on storage.objects for delete
  using (bucket_id = 'tabuleiro' and sou_mestre() and (storage.foldername(name))[1] = minha_mesa()::text);
