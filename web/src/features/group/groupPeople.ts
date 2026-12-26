import { averagePoint, haversineMeters, type LatLng } from '../../shared/geo/distance';
import { locationOf, type GroupPerson, type ScopeChoice } from '../place-scope/placeScope';
import type { Place } from '../places/types';

/** Số người nhiều nhất trong một nhóm (P24 PLAN-Y4.md). */
export const MAX_PEOPLE = 10;

/** Có người cách điểm giữa quá mức này thì nhắc là điểm giữa có thể không tiện (P30). */
const FAR_APART_METERS = 50_000;

/** Khoảng cách từ một người trong nhóm tới quán. */
export interface PersonDistance {
  name: string;
  meters: number;
}

/** "Tôi" trong nhóm, đứng tại chỗ lúc thêm: vị trí này không chạy theo khi người dùng di chuyển (P21). */
export function createMe({ latitude, longitude }: LatLng): GroupPerson {
  return { id: 'me', isMe: true, label: 'Vị trí lúc thêm', latitude, longitude };
}

/** Một người đi cùng; `label` là dòng phụ nói vị trí lấy từ đâu (P22). */
export function createCompanion({ latitude, longitude }: LatLng, label: string): GroupPerson {
  return { id: crypto.randomUUID(), isMe: false, label, latitude, longitude };
}

/** Danh sách lúc mở bảng "Ai cùng đi?": nhóm đang có, không thì chỉ có "Tôi" nếu đã biết vị trí (P21). */
export function startingPeople(
  { center }: ScopeChoice,
  position: LatLng | null,
): readonly GroupPerson[] {
  if (center.kind === 'group') {
    return center.people;
  }
  return position ? [createMe(position)] : [];
}

/** Tên theo thứ tự trong nhóm: "Tôi", "Người 2", "Người 3"… (P24). `index` tính từ 0. */
export function personName(person: GroupPerson, index: number): string {
  return person.isMe ? 'Tôi' : `Người ${index + 1}`;
}

/** Thêm một người: "Tôi" vào đầu, người khác vào cuối; đã đủ người thì giữ nguyên (P22, P24). */
export function addPerson(
  people: readonly GroupPerson[],
  person: GroupPerson,
): readonly GroupPerson[] {
  if (people.length >= MAX_PEOPLE) {
    return people;
  }
  return person.isMe ? [person, ...people] : [...people, person];
}

/** Có ai ở quá xa điểm giữa không (P30). */
export function isFarApart(people: readonly GroupPerson[]): boolean {
  if (people.length === 0) {
    return false;
  }
  const middle = averagePoint(people);
  return people.some((person) => haversineMeters(person, middle) > FAR_APART_METERS);
}

/**
 * Mỗi người phải đi bao xa tới quán (P29). Bỏ "Tôi" vì khoảng cách của bạn đã có ở dòng "cách bạn …",
 * tính từ chỗ bạn đang đứng. Quán chưa có vị trí thì rỗng.
 */
export function groupDistances(
  people: readonly GroupPerson[],
  place: Pick<Place, 'latitude' | 'longitude'>,
): PersonDistance[] {
  const location = locationOf(place);
  if (location === null) {
    return [];
  }
  return people.flatMap((person, index) =>
    person.isMe
      ? []
      : [{ name: personName(person, index), meters: haversineMeters(person, location) }],
  );
}
