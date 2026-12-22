import { useIonAlert } from '@ionic/react';
import { useCallback } from 'react';

/** Độ dài tối đa của lý do / ghi chú, khớp ràng buộc DB (P17 PLAN-SELFHOST-2C.md). */
export const NOTE_MAX_LENGTH = 1000;

/** Tuỳ chọn của hộp thoại nhập lý do. */
export interface NoteAlertOptions {
  header: string;
  message: string;
  /** Chữ trên nút xác nhận, ví dụ "Từ chối", "Gửi". */
  confirmText: string;
  /** Nút xác nhận có màu nguy hiểm (`role: 'destructive'`). */
  destructive?: boolean;
  /** Chữ mờ trong ô nhập; mặc định "Lý do (không bắt buộc)". */
  placeholder?: string;
  /** Gọi khi bấm nút xác nhận, với lý do đã cắt khoảng trắng; để trống thì `null`. */
  onConfirm: (note: string | null) => void;
}

/**
 * Hộp thoại hỏi một lý do không bắt buộc (P17 PLAN-SELFHOST-2C.md), dùng cho Từ chối quán, Từ
 * chối đề xuất, Đề xuất xoá: ô nhập nhiều dòng tối đa `NOTE_MAX_LENGTH` ký tự, nút "Huỷ" và nút
 * xác nhận.
 *
 * @returns Hàm mở hộp thoại.
 */
export function useNoteAlert(): (options: NoteAlertOptions) => void {
  const [presentAlert] = useIonAlert();

  return useCallback(
    (options: NoteAlertOptions) => {
      void presentAlert({
        header: options.header,
        message: options.message,
        inputs: [
          {
            name: 'note',
            type: 'textarea',
            placeholder: options.placeholder ?? 'Lý do (không bắt buộc)',
            attributes: { maxlength: NOTE_MAX_LENGTH },
          },
        ],
        buttons: [
          { text: 'Huỷ', role: 'cancel' },
          {
            text: options.confirmText,
            role: options.destructive ? 'destructive' : undefined,
            handler: (data: { note?: string }) => {
              const note = (data.note ?? '').trim();
              options.onConfirm(note === '' ? null : note);
            },
          },
        ],
      });
    },
    [presentAlert],
  );
}
