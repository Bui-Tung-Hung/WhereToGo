import { useMutation } from '@tanstack/react-query';
import { AppError } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { searchAddress } from './photonClient';
import type { AddressResult } from './photonResponse';

export interface AddressSearch {
  /** Chữ của lần tìm gần nhất; `undefined` khi chưa tìm lần nào. */
  searchedQuery: string | undefined;
  /** Kết quả của lần tìm gần nhất; `undefined` khi chưa có. */
  results: AddressResult[] | undefined;
  isSearching: boolean;
  hasFailed: boolean;
  /** Gửi chữ đi tìm. Chữ trống, hoặc đang tìm hay đã tìm được đúng chữ đó, thì không làm gì. */
  search: (query: string) => void;
}

/**
 * Một lượt tìm địa chỉ do người dùng bấm (P28 PLAN-Y2.md). Kết quả chỉ ở trong bộ nhớ, không lưu
 * xuống máy như dữ liệu quán.
 */
export function useAddressSearch(): AddressSearch {
  const { mutate, variables, data, isPending, isError } = useMutation({
    mutationFn: (query: string) => searchAddress(query),
    // Mất mạng thì báo lỗi ngay, không nằm chờ có mạng.
    networkMode: 'always',
    onError: (error) =>
      logger.warn('address_search_failed', {
        code: error instanceof AppError ? error.code : 'unknown',
      }),
  });

  function search(query: string): void {
    const text = query.trim();
    if (text !== '' && (text !== variables || isError)) {
      mutate(text);
    }
  }

  return {
    searchedQuery: variables,
    results: data,
    isSearching: isPending,
    hasFailed: isError,
    search,
  };
}
