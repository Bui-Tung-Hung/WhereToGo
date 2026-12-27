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

function wholeWeek(...ranges: TimeRange[]): OpeningHours {
  return Object.fromEntries(WEEKDAYS.map((day) => [day, ranges])) as OpeningHours;
}

const MORNING = { open: '06:00', close: '10:00' };
const LATE_NIGHT = { open: '17:00', close: '01:00' };

/** Bấm nút giờ có tên này. */
async function press(name: string): Promise<void> {
  fireEvent.click(await screen.findByText(new RegExp(`^${name} \\d`)));
}

/** Tên các nút giờ đang chọn. `IonChip` ghi `true` thành chuỗi rỗng, nên chỉ so với `'false'`. */
async function selectedNames(): Promise<string[]> {
  await screen.findByText(/^Sáng \d/);
  return [...screen.getByRole('group', { name: /^Chọn giờ nhanh/ }).querySelectorAll('ion-chip')]
    .filter((chip) => chip.getAttribute('aria-pressed') !== 'false')
    .map((chip) => chip.textContent?.replace(/ \d.*$/, '') ?? '');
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

  it('H7. bấm hai nút thì có hai khung, bấm lại thì bỏ từng nút, bỏ hết thì chưa rõ giờ', async () => {
    const { latest } = renderEditor(null);
    expect(await selectedNames()).toEqual([]);

    await press('Sáng');
    await press('Tối đến khuya');
    expect(latest()).toEqual(wholeWeek(MORNING, LATE_NIGHT));
    expect(await selectedNames()).toEqual(['Sáng', 'Tối đến khuya']);

    await press('Sáng');
    expect(latest()).toEqual(wholeWeek(LATE_NIGHT));
    expect(await selectedNames()).toEqual(['Tối đến khuya']);

    await press('Tối đến khuya');
    expect(latest()).toBeNull();
    expect(await selectedNames()).toEqual([]);
  });

  it('H7. ngày nghỉ giữ nguyên khi thêm nút, kể cả sau khi đã về chưa rõ giờ', async () => {
    const { latest } = renderEditor({ ...wholeWeek(MORNING), sun: [] });

    await press('Tối đến khuya');
    expect(latest()).toEqual({ ...wholeWeek(MORNING, LATE_NIGHT), sun: [] });

    await press('Sáng');
    await press('Tối đến khuya');
    expect(latest()).toBeNull();

    await press('Sáng');
    expect(latest()).toEqual({ ...wholeWeek(MORNING), sun: [] });
  });

  it('H8. giờ không do nút tạo ra: không nút nào có màu, bấm một nút thì thay giờ', async () => {
    const { latest } = renderEditor(createDefaultWeek());
    expect(await selectedNames()).toEqual([]);

    await press('Sáng');

    expect(latest()).toEqual(wholeWeek(MORNING));
  });

  it('H8. mở form của quán có giờ gộp từ hai nút: hai nút đó có màu sẵn', async () => {
    renderEditor(wholeWeek({ open: '10:00', close: '01:00' }));

    expect(await selectedNames()).toEqual(['Trưa và tối', 'Tối đến khuya']);
  });

  it('H8. "Trưa và tối" nằm trong "Cả ngày": giờ không đổi, cả hai nút có màu', async () => {
    const { latest } = renderEditor(null);

    await press('Cả ngày');
    await press('Trưa và tối');

    expect(latest()).toEqual(wholeWeek({ open: '07:00', close: '22:00' }));
    expect(await selectedNames()).toEqual(['Trưa và tối', 'Cả ngày']);
  });
});
