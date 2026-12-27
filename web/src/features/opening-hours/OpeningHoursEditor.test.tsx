import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDefaultWeek, WEEKDAYS, type OpeningHours, type TimeRange } from './openingHours';
import { OpeningHoursEditor } from './OpeningHoursEditor';

// Trong vitest, `@ionic/react` dùng bản dành cho Node nên không gắn sự kiện `ionChange`: thay công tắc
// bằng một ô chọn thường có cùng tên và cùng dữ liệu sự kiện.
vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ionic/react')>()),
  IonToggle: ({
    checked,
    onIonChange,
    'aria-label': label,
  }: {
    checked: boolean;
    onIonChange: (event: { detail: { checked: boolean } }) => void;
    'aria-label': string;
  }) => (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={(event) => onIonChange({ detail: { checked: event.target.checked } })}
    />
  ),
}));

afterEach(cleanup);

/** Khung sửa giờ gắn với một ô nhớ, như trong form thật. */
function renderEditor(initial: OpeningHours | null): { latest: () => OpeningHours | null } {
  const onChange = vi.fn<(value: OpeningHours | null) => void>();
  function Harness(): React.JSX.Element {
    const [value, setValue] = useState(initial);
    onChange.mockImplementation(setValue);
    return <OpeningHoursEditor value={value} onChange={onChange} />;
  }
  render(<Harness />);
  return { latest: () => onChange.mock.lastCall?.[0] ?? null };
}

function wholeWeek(range: TimeRange): OpeningHours {
  return Object.fromEntries(WEEKDAYS.map((day) => [day, [range]])) as OpeningHours;
}

describe('OpeningHoursEditor', () => {
  it('H3. đang chưa rõ giờ, bấm "Sáng" thì cả tuần 06:00–10:00', async () => {
    const { latest } = renderEditor(null);

    fireEvent.click(await screen.findByText('Sáng 06:00–10:00'));

    expect(latest()).toEqual(wholeWeek({ open: '06:00', close: '10:00' }));
  });

  it('H3. bấm nút giờ thì ngày nghỉ giữ nguyên', async () => {
    const { latest } = renderEditor({ ...createDefaultWeek(), sun: [] });

    fireEvent.click(await screen.findByText('Tối đến khuya 17:00–01:00'));

    expect(latest()).toEqual({ ...wholeWeek({ open: '17:00', close: '01:00' }), sun: [] });
  });

  it('H3. tự tắt "Chưa rõ giờ" mà không bấm nút nào thì cả tuần 08:00–22:00', () => {
    const { latest } = renderEditor(null);

    fireEvent.click(screen.getByLabelText('Chưa rõ giờ mở cửa'));

    expect(latest()).toEqual(createDefaultWeek());
  });
});
