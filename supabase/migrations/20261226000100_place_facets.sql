-- WhereToGo — bộ lọc 6 tầng: mỗi nhãn thuộc một tầng và chỉ hiện ở những nhóm được chọn
-- Đợt Y8 (docs/PLAN-Y8.md mục 2.1, 2.2). Web 0.12.1 vẫn chạy được sau migration này.
-- Chạy đúng MỘT lần trong SQL Editor, SAU "PHẦN TRƯỚC" của supabase/checks/20261226000100_verify.sql.
-- Chạy lại sẽ báo lỗi ở bước A (cột đã có) và không đổi gì.
-- "Lựa chọn" trong app là một dòng của bảng tags; "tầng" là cột facet.

begin;

-- A. Tầng và thứ tự trong tầng (P1). Mặc định 'purpose' để bản web cũ còn thêm được nhãn chỉ có tên.
alter table public.tags
  add column facet text not null default 'purpose'
    check (facet in ('purpose', 'people', 'vibe', 'seating', 'amenity', 'dish')),
  add column position smallint not null default 0;

-- B. Lựa chọn nào hiện ở nhóm nào. Chỉ đọc; mọi lần ghi đi qua save_tag và trigger ở bước D.
create table public.tag_categories (
  tag_id uuid not null references public.tags(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (tag_id, category_id)
);

create index tag_categories_category_idx on public.tag_categories (category_id);

alter table public.tag_categories enable row level security;

create policy tag_categories_select on public.tag_categories
  for select
  to authenticated
  using (true);

revoke all on public.tag_categories from anon, authenticated;
grant select on public.tag_categories to authenticated, service_role;

-- C. Dữ liệu ban đầu (P2)
create temporary table facet_seed (
  facet text not null,
  position smallint not null,
  name text not null,
  category_names text[] not null
) on commit drop;

insert into facet_seed (facet, position, name, category_names)
values
  ('purpose', 1, 'Ăn no', array['Quán ăn']),
  ('purpose', 2, 'Ăn vặt', array['Quán ăn']),
  ('purpose', 3, 'Giải khát', array['Quán uống']),
  ('purpose', 4, 'Nhậu', array['Quán ăn', 'Quán uống']),
  ('purpose', 5, 'Tám chuyện', array['Quán ăn', 'Quán uống']),
  ('purpose', 6, 'Hẹn hò', array['Quán ăn', 'Quán uống', 'Chỗ chơi', 'Du lịch']),
  ('purpose', 7, 'Sinh nhật', array['Quán ăn', 'Quán uống', 'Chỗ chơi']),
  ('purpose', 8, 'Học tập', array['Quán uống']),
  ('purpose', 9, 'Sống ảo', array['Quán uống', 'Chỗ chơi', 'Du lịch']),
  ('purpose', 10, 'Vui chơi', array['Chỗ chơi', 'Du lịch']),
  ('purpose', 11, 'Vận động', array['Chỗ chơi', 'Du lịch']),
  ('purpose', 12, 'Tham quan', array['Du lịch']),
  ('purpose', 13, 'Nghỉ dưỡng', array['Du lịch']),
  ('people', 1, 'Một mình', array['Quán ăn', 'Quán uống', 'Chỗ chơi', 'Du lịch']),
  ('people', 2, 'Hai người', array['Quán ăn', 'Quán uống', 'Chỗ chơi', 'Du lịch']),
  ('people', 3, 'Nhóm bạn', array['Quán ăn', 'Quán uống', 'Chỗ chơi', 'Du lịch']),
  ('people', 4, 'Đông đúc', array['Quán ăn', 'Quán uống', 'Chỗ chơi', 'Du lịch']),
  ('vibe', 1, 'Yên tĩnh', array['Quán ăn', 'Quán uống', 'Chỗ chơi', 'Du lịch']),
  ('vibe', 2, 'Chill', array['Quán ăn', 'Quán uống', 'Chỗ chơi', 'Du lịch']),
  ('vibe', 3, 'Náo nhiệt', array['Quán ăn', 'Quán uống', 'Chỗ chơi', 'Du lịch']),
  ('seating', 1, 'Máy lạnh', array['Quán ăn', 'Quán uống', 'Chỗ chơi']),
  ('seating', 2, 'Ngoài trời', array['Quán ăn', 'Quán uống', 'Chỗ chơi']),
  ('seating', 3, 'Vỉa hè', array['Quán ăn', 'Quán uống']),
  ('seating', 4, 'Phòng riêng', array['Quán ăn', 'Quán uống', 'Chỗ chơi']),
  ('amenity', 1, 'Có ổ cắm', array['Quán uống']),
  ('amenity', 2, 'Đậu ô tô', array['Quán ăn', 'Quán uống', 'Chỗ chơi', 'Du lịch']),
  ('dish', 1, 'Cơm', array['Quán ăn']),
  ('dish', 2, 'Món nước', array['Quán ăn']),
  ('dish', 3, 'Lẩu nướng', array['Quán ăn']),
  ('dish', 4, 'Ốc hải sản', array['Quán ăn']),
  ('dish', 5, 'Đồ ngọt', array['Quán ăn']),
  ('dish', 6, 'Món chay', array['Quán ăn']);

-- C.1 Thiếu nhóm nào thì dừng, không gắn nhầm.
do $$
declare
  v_missing text;
begin
  select string_agg(distinct g.category_name, ', ')
  into v_missing
  from facet_seed s
  cross join lateral unnest(s.category_names) as g(category_name)
  where not exists (
    select 1 from public.categories c where lower(c.name) = lower(g.category_name)
  );
  if v_missing is not null then
    raise exception 'Không tìm thấy nhóm: %', v_missing;
  end if;
end;
$$;

-- C.2 Tắt nhật ký trong lúc chèn, để không có 31 dòng "Hệ thống thêm nhãn".
alter table public.tags disable trigger tags_audit;

-- C.3 "Hẹn hò" đã có thì chỉ nhận tầng và thứ tự, các quán đã gắn giữ nguyên.
insert into public.tags (name, facet, position)
select s.name, s.facet, s.position
from facet_seed s
on conflict (lower(name)) do update
set facet = excluded.facet,
    position = excluded.position;

alter table public.tags enable trigger tags_audit;

-- C.4 Lựa chọn – nhóm
insert into public.tag_categories (tag_id, category_id)
select t.id, c.id
from facet_seed s
cross join lateral unnest(s.category_names) as g(category_name)
join public.tags t on lower(t.name) = lower(s.name)
join public.categories c on lower(c.name) = lower(g.category_name);

-- D. Nhóm mới tự có mọi Mục đích, Số người, Không khí (P4); admin bỏ bớt sau.
create function public.link_default_tags()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.tag_categories (tag_id, category_id)
  select t.id, new.id
  from public.tags t
  where t.facet in ('purpose', 'people', 'vibe');
  return new;
end;
$$;

revoke execute on function public.link_default_tags() from public, anon, authenticated;

create trigger categories_link_default_tags
  after insert on public.categories
  for each row
  execute function public.link_default_tags();

-- E. Thêm (p_tag_id trống) hoặc sửa một lựa chọn cùng các nhóm được hiện (P5). Lựa chọn mới, hoặc vừa đổi
-- tầng, đứng cuối tầng của nó. Luôn ghi vào tags để tags_audit có dòng nhật ký kể cả khi chỉ đổi nhóm.
create function public.save_tag(
  p_tag_id uuid,
  p_name text,
  p_facet text,
  p_category_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(coalesce(p_name, ''));
  v_category_ids uuid[] := array(
    select distinct u.category_id from unnest(p_category_ids) as u(category_id)
  );
  v_known_count integer;
  v_tag_id uuid := p_tag_id;
  v_old_facet text;
  v_next_position smallint;
begin
  if auth.uid() is null or not public.has_role('admin') then
    raise exception 'admin_required' using errcode = '42501';
  end if;

  if char_length(v_name) not between 1 and 50 then
    raise exception 'invalid_tag_name' using errcode = '22023';
  end if;
  if p_facet is null
    or p_facet not in ('purpose', 'people', 'vibe', 'seating', 'amenity', 'dish') then
    raise exception 'invalid_tag_facet' using errcode = '22023';
  end if;
  select count(*) into v_known_count
  from public.categories c
  where c.id = any (v_category_ids);
  if cardinality(v_category_ids) not between 1 and 50
    or v_known_count <> cardinality(v_category_ids) then
    raise exception 'invalid_tag_categories' using errcode = '22023';
  end if;

  if p_tag_id is not null then
    select t.facet into v_old_facet
    from public.tags t
    where t.id = p_tag_id
    for update;
    if not found then
      raise exception 'tag_not_found' using errcode = 'P0002';
    end if;
  end if;

  select coalesce(max(t.position), 0) + 1 into v_next_position
  from public.tags t
  where t.facet = p_facet;

  if p_tag_id is null then
    insert into public.tags (name, facet, position)
    values (v_name, p_facet, v_next_position)
    returning id into v_tag_id;
  else
    update public.tags t
    set name = v_name,
        facet = p_facet,
        position = case when v_old_facet = p_facet then t.position else v_next_position end
    where t.id = p_tag_id;
  end if;

  delete from public.tag_categories tc
  where tc.tag_id = v_tag_id
    and tc.category_id <> all (v_category_ids);
  insert into public.tag_categories (tag_id, category_id)
  select v_tag_id, u.category_id
  from unnest(v_category_ids) as u(category_id)
  on conflict do nothing;

  return v_tag_id;
end;
$$;

revoke execute on function public.save_tag(uuid, text, text, uuid[]) from public, anon;
grant execute on function public.save_tag(uuid, text, text, uuid[]) to authenticated;

commit;
