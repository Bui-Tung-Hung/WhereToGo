import { useContext } from 'react';
import { FacetFilterContext, type FacetFilterContextValue } from './facetFilterContext';

/**
 * Đọc lựa chọn của bộ lọc và các thao tác đổi lựa chọn.
 *
 * @throws {Error} Khi gọi bên ngoài `<FacetFilterProvider>`.
 */
export function useFacetFilter(): FacetFilterContextValue {
  const context = useContext(FacetFilterContext);
  if (!context) {
    throw new Error('useFacetFilter phải được dùng bên trong FacetFilterProvider');
  }
  return context;
}
