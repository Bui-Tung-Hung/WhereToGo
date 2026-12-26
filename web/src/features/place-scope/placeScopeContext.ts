import { createContext } from 'react';
import type { LatLng } from '../../shared/geo/distance';
import type { Province } from '../provinces/provinceIndex';
import type {
  GroupPerson,
  ResolvedScope,
  ScopeCenter,
  ScopeChoice,
  ScopeRange,
} from './placeScope';

/** Lý do chưa có vị trí của người dùng; `null` khi đã có, đang chờ, hoặc chưa cần. */
export type LocationProblem = 'off' | 'denied' | 'failed';

export interface PlaceScopeContextValue {
  /** Điều người dùng đang chọn ở thanh khu vực. */
  choice: ScopeChoice;
  /** Khu vực đang áp dụng cho mọi trang. */
  scope: ResolvedScope;
  /** `null` khi dữ liệu tỉnh/thành chưa cần tới hoặc chưa tải xong. */
  provinces: readonly Province[] | null;
  /** Vị trí thật của người dùng, để tính "Cách bạn …" (P26). */
  position: LatLng | null;
  /**
   * `off`: chưa bật vị trí; `denied`: thiết bị từ chối quyền; `failed`: không lấy được hoặc hết
   * giờ (P12, P14).
   */
  locationProblem: LocationProblem | null;
  /** Đổi tâm (P6, P8). */
  chooseCenter: (center: ScopeCenter) => void;
  /** Đổi độ rộng, giữ tâm (P6, P7). */
  chooseRange: (range: ScopeRange) => void;
  /** Đổi sang điểm giữa của nhóm; nhóm rỗng hoặc chỉ có tôi thì về "gần tôi" (P25–P27 PLAN-Y4.md). */
  chooseGroup: (people: readonly GroupPerson[]) => void;
  /** Về "gần tôi" như khi bấm thẻ "Gần tôi" (P20); đang có nhóm thì giữ nhóm (P28 PLAN-Y4.md). */
  chooseNearMe: () => void;
  /** Mở rộng "gần" tới hết lớp `layer` (P5). */
  expandTo: (layer: number) => void;
  /** Lấy lại vị trí khi kéo làm mới (P15). Chưa bật vị trí thì không làm gì, không hỏi quyền. */
  refreshPosition: () => void;
  /**
   * Người dùng bấm bật vị trí: xin quyền; bị từ chối thì chỉ cách bật lại (P12). Trả vị trí vừa lấy,
   * `null` khi không lấy được.
   */
  requestLocation: () => Promise<LatLng | null>;
  /** Mở bảng "Chọn nơi xem" (P27). */
  openPicker: () => void;
}

export const PlaceScopeContext = createContext<PlaceScopeContextValue | undefined>(undefined);
