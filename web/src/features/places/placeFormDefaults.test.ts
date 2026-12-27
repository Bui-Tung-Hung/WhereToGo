import { describe, expect, it } from 'vitest';
import { createDefaultWeek } from '../opening-hours/openingHours';
import { buildCreateDefaults, buildEditDefaults } from './placeFormDefaults';
import type { PlaceWithRelations } from './types';

describe('placeFormDefaults', () => {
  it('H4. form thêm quán để giờ là "Chưa rõ giờ"', () => {
    expect(buildCreateDefaults().openingHours).toBeNull();
  });

  it('H4. form sửa giữ nguyên giờ của quán', () => {
    const openingHours = createDefaultWeek();
    const place = { openingHours } as PlaceWithRelations;

    expect(buildEditDefaults(place).openingHours).toBe(openingHours);
  });
});
