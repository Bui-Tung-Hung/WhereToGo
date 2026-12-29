-- WhereToGo — đếm số lượt thả tim còn tính của từng người với từng quán, cho nút lọc "Cá nhân"
-- Đợt Y7 (docs/PLAN-Y7.md mục 2.1). Web 0.16.2 vẫn chạy được sau migration này.
-- Chạy đúng MỘT lần trong SQL Editor, SAU "PHẦN TRƯỚC" của supabase/checks/20261229000100_verify.sql.
-- Chạy lại sẽ báo lỗi ở bước B (cột đã có) và không đổi gì.

begin;

-- A. Không cho ghi lượt vuốt cho tới khi xong, để không lượt nào lọt giữa lúc đếm và lúc đổi hàm.
--    Vẫn đọc được bình thường.
lock table public.swipe_events in share row exclusive mode;

-- B. Số đếm (P1). Quyền và policy của bảng tự bao cả cột mới: mỗi người chỉ sửa được dòng của mình.
alter table public.place_user_state
  add column like_count integer not null default 0
    check (like_count >= 0);

comment on column public.place_user_state.like_count is
  'Số lượt thả tim còn tính. Lớn hơn 0 là quán nằm trong "Cá nhân"; về 0 khi người dùng gỡ quán khỏi đó.';

-- C. Đếm lại các lượt thả tim đã có (P3).
update public.place_user_state s
set like_count = l.so_luot
from (
  select e.user_id, e.place_id, count(*)::integer as so_luot
  from public.swipe_events e
  where e.delta = 1
  group by e.user_id, e.place_id
) l
where l.user_id = s.user_id
  and l.place_id = s.place_id;

-- D. Mỗi lượt vuốt đổi điểm hứng thú như cũ, và đổi số đếm khi đó là lượt thả tim (P2).
--    Hoàn tác một lượt thả tim cũ sau khi đã gỡ quán thì số đếm vẫn là 0.
create or replace function public.apply_swipe_event_to_score()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.place_user_state (user_id, place_id, interest_score, like_count)
    values (new.user_id, new.place_id, new.delta, case when new.delta = 1 then 1 else 0 end)
    on conflict (user_id, place_id) do update
      set interest_score = public.place_user_state.interest_score + excluded.interest_score,
          like_count = public.place_user_state.like_count + excluded.like_count;
    return new;
  elsif tg_op = 'DELETE' then
    update public.place_user_state
    set interest_score = interest_score - old.delta,
        like_count = case when old.delta = 1 then greatest(like_count - 1, 0) else like_count end
    where user_id = old.user_id and place_id = old.place_id;
    return old;
  end if;
  return null;
end;
$$;

commit;
