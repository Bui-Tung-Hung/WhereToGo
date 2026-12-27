import { useCallback } from 'react';
import { InvalidMapsLinkError, toUserMessage } from '../../lib/errors';
import { MAPS_LINK_SERVER_DOWN_TEXT } from '../connection/connectionText';
import { useConnection } from '../connection/useConnection';

/**
 * Trả hàm đổi lỗi đọc link Google Maps thành câu báo (P39 PLAN-Y11.md). Nơi đọc link rút gọn nằm ngoài máy
 * chủ nhưng nhờ máy chủ kiểm đăng nhập, nên máy chủ nghỉ thì nó trả lỗi như thể hết phiên. Vì vậy lỗi không
 * phải do chính link thì kiểm máy chủ trước rồi mới chọn câu. Hàm không bao giờ ném lỗi.
 */
export function useMapsLinkErrorText(): (error: unknown) => Promise<string> {
  const { recheck } = useConnection();
  return useCallback(
    async (error) => {
      if (error instanceof InvalidMapsLinkError) {
        return toUserMessage(error);
      }
      return (await recheck()) === 'server_down'
        ? MAPS_LINK_SERVER_DOWN_TEXT
        : toUserMessage(error);
    },
    [recheck],
  );
}
