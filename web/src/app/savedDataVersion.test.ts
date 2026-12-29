import { describe, expect, it } from 'vitest';
import type { AuditLogEntry } from '../features/audit/auditRepository';
import type { Category } from '../features/categories/categoryRepository';
import type { TimeRange, Weekday } from '../features/opening-hours/openingHours';
import type { PlacePayload, PlacePayloadPhoto } from '../features/places/placePayload';
import type { PhotoRef, PlaceWithRelations } from '../features/places/types';
import type { ProposalDetail } from '../features/proposals/types';
import type { DeletedPlaceSummary, PendingPlaceSummary } from '../features/review/reviewRepository';
import type { Tag } from '../features/tags/tagRepository';
import type { AppUser } from '../features/users/types';
import type { PlaceVersionDetail } from '../features/versions/types';
import type { Visit } from '../features/visits/visitRepository';
import { SAVED_DATA_VERSION } from './queryClient';

/** Đủ mọi trường của một kiểu: thêm hay bớt trường ở kiểu thì typecheck đỏ cho tới khi sửa ở đây. */
type Fields<Key extends string> = Record<Key, true>;

const place: Fields<keyof PlaceWithRelations> = {
  id: true,
  userId: true,
  name: true,
  address: true,
  latitude: true,
  longitude: true,
  googleMapsUrl: true,
  googlePlaceRef: true,
  rating: true,
  priceMinVnd: true,
  priceMaxVnd: true,
  notes: true,
  story: true,
  status: true,
  openingHours: true,
  interestScore: true,
  likeCount: true,
  favoritedAt: true,
  reviewStatus: true,
  reviewNote: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
  categoryIds: true,
  tagIds: true,
  photos: true,
  visitDates: true,
};
const photo: Fields<keyof PhotoRef> = {
  id: true,
  storagePath: true,
  position: true,
  createdAt: true,
};
const weekday: Fields<Weekday> = {
  mon: true,
  tue: true,
  wed: true,
  thu: true,
  fri: true,
  sat: true,
  sun: true,
};
const timeRange: Fields<keyof TimeRange> = { open: true, close: true };
const category: Fields<keyof Category> = {
  id: true,
  name: true,
  prompt: true,
  icon: true,
  createdAt: true,
};
const tag: Fields<keyof Tag> = {
  id: true,
  name: true,
  facet: true,
  position: true,
  categoryIds: true,
  createdAt: true,
};
const visit: Fields<keyof Visit> = {
  id: true,
  placeId: true,
  visitedOn: true,
  note: true,
  createdAt: true,
};
const user: Fields<keyof AppUser> = {
  id: true,
  label: true,
  email: true,
  role: true,
  isOwner: true,
  createdAt: true,
  lastSignInAt: true,
  isBlocked: true,
};
const pendingPlace: Fields<keyof PendingPlaceSummary> = {
  id: true,
  name: true,
  userId: true,
  createdAt: true,
};
const deletedPlace: Fields<keyof DeletedPlaceSummary> = {
  id: true,
  name: true,
  deletedAt: true,
  deletedBy: true,
};
const proposal: Fields<keyof ProposalDetail> = {
  id: true,
  placeId: true,
  placeName: true,
  placeDeleted: true,
  kind: true,
  status: true,
  note: true,
  baseVersionNo: true,
  createdBy: true,
  createdAt: true,
  decidedBy: true,
  decidedAt: true,
  decisionNote: true,
  payload: true,
};
const version: Fields<keyof PlaceVersionDetail> = {
  id: true,
  placeId: true,
  versionNo: true,
  reason: true,
  proposalId: true,
  restoredFrom: true,
  createdBy: true,
  createdAt: true,
  snapshot: true,
};
const payload: Fields<keyof PlacePayload> = {
  name: true,
  address: true,
  latitude: true,
  longitude: true,
  google_maps_url: true,
  google_place_ref: true,
  price_min_vnd: true,
  price_max_vnd: true,
  opening_hours: true,
  story: true,
  category_ids: true,
  tag_ids: true,
  photos: true,
};
const payloadPhoto: Fields<keyof PlacePayloadPhoto> = {
  id: true,
  storage_path: true,
  mime_type: true,
  width: true,
  height: true,
  size_bytes: true,
};
const auditEntry: Fields<keyof AuditLogEntry> = {
  id: true,
  createdAt: true,
  actorName: true,
  action: true,
  placeId: true,
  summary: true,
};

/** Mọi kiểu dữ liệu app lưu trên máy. Vai trò và tên người không có trường nên không nằm ở đây. */
const SAVED_TYPES: Record<string, Record<string, true>> = {
  auditEntry,
  category,
  deletedPlace,
  payload,
  payloadPhoto,
  pendingPlace,
  photo,
  place,
  proposal,
  tag,
  timeRange,
  user,
  version,
  visit,
  weekday,
};

/** Tên kiểu kèm các trường, xếp theo thứ tự chữ cái. */
function describeSavedData(): string[] {
  return Object.entries(SAVED_TYPES).map(
    ([name, fields]) => `${name}: ${Object.keys(fields).sort().join(' ')}`,
  );
}

/**
 * Dữ liệu ứng với từng dấu. Đổi trường thì THÊM một khoá mới và đổi `SAVED_DATA_VERSION` cho khớp; không sửa
 * phần của khoá cũ, vì máy đang giữ dữ liệu mang dấu đó.
 */
const FIELDS_BY_VERSION: Record<string, string[]> = {
  '0.16.0': [
    'auditEntry: action actorName createdAt id placeId summary',
    'category: createdAt icon id name prompt',
    'deletedPlace: deletedAt deletedBy id name',
    'payload: address category_ids google_maps_url google_place_ref latitude longitude name opening_hours photos price_max_vnd price_min_vnd story tag_ids',
    'payloadPhoto: height id mime_type size_bytes storage_path width',
    'pendingPlace: createdAt id name userId',
    'photo: createdAt id position storagePath',
    'place: address categoryIds createdAt deletedAt favoritedAt googleMapsUrl googlePlaceRef id interestScore latitude longitude name notes openingHours photos priceMaxVnd priceMinVnd rating reviewNote reviewStatus status story tagIds updatedAt userId visitDates',
    'proposal: baseVersionNo createdAt createdBy decidedAt decidedBy decisionNote id kind note payload placeDeleted placeId placeName status',
    'tag: categoryIds createdAt facet id name position',
    'timeRange: close open',
    'user: createdAt email id isBlocked isOwner label lastSignInAt role',
    'version: createdAt createdBy id placeId proposalId reason restoredFrom snapshot versionNo',
    'visit: createdAt id note placeId visitedOn',
    'weekday: fri mon sat sun thu tue wed',
  ],
  '0.17.0': [
    'auditEntry: action actorName createdAt id placeId summary',
    'category: createdAt icon id name prompt',
    'deletedPlace: deletedAt deletedBy id name',
    'payload: address category_ids google_maps_url google_place_ref latitude longitude name opening_hours photos price_max_vnd price_min_vnd story tag_ids',
    'payloadPhoto: height id mime_type size_bytes storage_path width',
    'pendingPlace: createdAt id name userId',
    'photo: createdAt id position storagePath',
    'place: address categoryIds createdAt deletedAt favoritedAt googleMapsUrl googlePlaceRef id interestScore latitude likeCount longitude name notes openingHours photos priceMaxVnd priceMinVnd rating reviewNote reviewStatus status story tagIds updatedAt userId visitDates',
    'proposal: baseVersionNo createdAt createdBy decidedAt decidedBy decisionNote id kind note payload placeDeleted placeId placeName status',
    'tag: categoryIds createdAt facet id name position',
    'timeRange: close open',
    'user: createdAt email id isBlocked isOwner label lastSignInAt role',
    'version: createdAt createdBy id placeId proposalId reason restoredFrom snapshot versionNo',
    'visit: createdAt id note placeId visitedOn',
    'weekday: fri mon sat sun thu tue wed',
  ],
};

describe('SAVED_DATA_VERSION', () => {
  it('SV1. dữ liệu lưu trên máy đổi trường thì phải đổi dấu', () => {
    expect(
      describeSavedData(),
      'Dữ liệu lưu trên máy đã đổi trường: đổi SAVED_DATA_VERSION và thêm khoá mới vào FIELDS_BY_VERSION, không sửa khoá cũ.',
    ).toEqual(FIELDS_BY_VERSION[SAVED_DATA_VERSION]);
  });
});
