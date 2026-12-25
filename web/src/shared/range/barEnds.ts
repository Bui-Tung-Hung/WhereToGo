/**
 * Phép tính cho thanh kéo hai đầu (mục 3.1 PLAN-Y1-Y3.md): hàm thuần, không phụ thuộc UI.
 *
 * Thanh chỉ vẽ được các nấc nằm trong giới hạn, còn giá trị thật có thể lẻ nấc, nằm ngoài thanh,
 * hoặc còn trống. Hai hàm ở đây giữ cho việc vẽ không làm đổi giá trị thật.
 */

/** Giới hạn và bước nhảy của thanh. */
export interface BarBounds {
  min: number;
  max: number;
  step: number;
}

/** Hai đầu của khoảng đang chọn; `null` là đầu chưa có giá trị. */
export interface BarEnds<T extends number | null = number> {
  lower: T;
  upper: T;
}

/** Làm tròn về nấc gần nhất tính từ `min`, rồi cắt trong giới hạn. */
function snapToStep(value: number, { min, max, step }: BarBounds): number {
  const snapped = Math.round((value - min) / step) * step + min;
  return Math.min(Math.max(snapped, min), max);
}

/**
 * Giá trị để vẽ lên thanh: mỗi đầu nằm đúng một nấc trong giới hạn. Đầu trống vẽ ở mép thanh.
 *
 * @param ends - Khoảng thật đang có.
 * @param bounds - Giới hạn của thanh.
 */
export function toBarValue(ends: BarEnds<number | null>, bounds: BarBounds): BarEnds {
  return {
    lower: ends.lower === null ? bounds.min : snapToStep(ends.lower, bounds),
    upper: ends.upper === null ? bounds.max : snapToStep(ends.upper, bounds),
  };
}

/**
 * Khoảng mới sau khi người dùng kéo. Thanh luôn trả về cả hai đầu, nên đầu nào còn đúng chỗ đang vẽ
 * là đầu không được kéo: giữ nguyên giá trị thật của nó (số lẻ, số ngoài thanh, hoặc trống).
 *
 * Kéo nút này vượt qua nút kia thì hai nút đổi vai: đầu không kéo sang phía bên kia và vẫn mang theo
 * giá trị thật. Kéo tới chạm nhau thì đầu đang kéo không vượt qua giá trị thật của đầu kia, để khoảng
 * không bị ngược do làm tròn (P32).
 *
 * @param current - Khoảng thật trước khi kéo.
 * @param next - Giá trị thanh trả về.
 * @param bounds - Giới hạn của thanh lúc kéo.
 */
export function keepUntouchedEnds<T extends number | null>(
  current: BarEnds<T>,
  next: BarEnds,
  bounds: BarBounds,
): BarEnds<T | number> {
  const drawn = toBarValue(current, bounds);
  const isLowerKept = next.lower === drawn.lower;
  const isUpperKept = next.upper === drawn.upper;

  let lower: T | number = Math.min(next.lower, current.upper ?? Infinity);
  if (isLowerKept) {
    lower = current.lower;
  } else if (!isUpperKept && next.lower === drawn.upper) {
    lower = current.upper;
  }

  let upper: T | number = Math.max(next.upper, current.lower ?? -Infinity);
  if (isUpperKept) {
    upper = current.upper;
  } else if (!isLowerKept && next.upper === drawn.lower) {
    upper = current.lower;
  }

  return { lower, upper };
}
