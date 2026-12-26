import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { locateOutline, mapOutline, searchOutline, trashOutline } from 'ionicons/icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  averagePoint,
  formatDistance,
  haversineMeters,
  type LatLng,
} from '../../shared/geo/distance';
import { AddressSearchModal } from '../address-search/AddressSearchModal';
import type { GroupPerson } from '../place-scope/placeScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import {
  addPerson,
  createCompanion,
  createMe,
  isFarApart,
  MAX_PEOPLE,
  personName,
} from './groupPeople';
import './groupSheet.css';

export interface GroupSheetProps {
  isOpen: boolean;
  people: readonly GroupPerson[];
  onChange: (people: readonly GroupPerson[]) => void;
  /** Bản đồ đang dùng được, nên có nút "Chấm trên bản đồ". */
  canPickOnMap: boolean;
  /** Gọi khi bảng đã đóng hẳn vì người dùng chọn "Chấm trên bản đồ". */
  onPickOnMap: () => void;
  /** Gọi khi bảng đã đóng hẳn vì lý do khác. */
  onClose: () => void;
}

/** Đánh dấu bảng đóng để đi chấm trên bản đồ, chứ không phải để kết thúc. */
const PICK_ROLE = 'pick-on-map';

/**
 * Bảng "Ai cùng đi?" (P20–P24, P30 PLAN-Y4.md): danh sách người và ba cách thêm. Mỗi thay đổi báo ngay
 * qua `onChange`, không có bước lưu.
 */
export function GroupSheet({
  isOpen,
  people,
  onChange,
  canPickOnMap,
  onPickOnMap,
  onClose,
}: GroupSheetProps): React.JSX.Element {
  const modalRef = useRef<HTMLIonModalElement>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  function handleAddress(location: LatLng, addressLabel: string | null): void {
    onChange(addPerson(people, createCompanion(location, addressLabel ?? 'Toạ độ đã dán')));
  }

  return (
    <>
      <IonModal
        ref={modalRef}
        isOpen={isOpen}
        onDidDismiss={(event) => (event.detail.role === PICK_ROLE ? onPickOnMap() : onClose())}
        breakpoints={[0, 0.6, 1]}
        initialBreakpoint={0.6}
        handle
      >
        <IonHeader>
          <IonToolbar>
            <IonTitle>Ai cùng đi?</IonTitle>
            <IonButtons slot="end">
              <IonButton
                className="wtg-tap-target"
                onClick={() => void modalRef.current?.dismiss()}
              >
                Xong
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonContent>
          <PeopleList people={people} onChange={onChange} />
          {people.length >= MAX_PEOPLE ? (
            <p className="wtg-group-note">Tối đa {MAX_PEOPLE} người.</p>
          ) : (
            <IonList inset>
              <IonItem
                button
                detail={false}
                className="wtg-tap-target"
                onClick={() => setIsSearchOpen(true)}
              >
                <IonIcon slot="start" icon={searchOutline} aria-hidden="true" />
                <IonLabel>Tìm theo địa chỉ</IonLabel>
              </IonItem>
              {canPickOnMap && (
                <IonItem
                  button
                  detail={false}
                  className="wtg-tap-target"
                  onClick={() => void modalRef.current?.dismiss(undefined, PICK_ROLE)}
                >
                  <IonIcon slot="start" icon={mapOutline} aria-hidden="true" />
                  <IonLabel>Chấm trên bản đồ</IonLabel>
                </IonItem>
              )}
              {!people.some((person) => person.isMe) && (
                <AddMeItem people={people} onChange={onChange} />
              )}
            </IonList>
          )}
        </IonContent>
      </IonModal>
      <AddressSearchModal
        isOpen={isSearchOpen}
        initialQuery=""
        onClose={() => setIsSearchOpen(false)}
        onPick={handleAddress}
      />
    </>
  );
}

type PeopleProps = Pick<GroupSheetProps, 'people' | 'onChange'>;

/** Mỗi người một dòng: tên, vị trí lấy từ đâu, cách điểm giữa bao xa, và nút xoá. */
function PeopleList({ people, onChange }: PeopleProps): React.JSX.Element | null {
  const middle = useMemo(() => (people.length > 1 ? averagePoint(people) : null), [people]);
  if (people.length === 0) {
    return null;
  }
  return (
    <>
      <IonList inset>
        {people.map((person, index) => {
          const name = personName(person, index);
          return (
            <IonItem key={person.id}>
              <IonLabel className="ion-text-wrap">
                {name}
                <p className="wtg-group-detail">{person.label}</p>
                {middle && (
                  <p className="wtg-group-detail">
                    Cách điểm giữa {formatDistance(haversineMeters(person, middle))}
                  </p>
                )}
              </IonLabel>
              <IonButton
                slot="end"
                fill="clear"
                color="danger"
                className="wtg-tap-target"
                aria-label={`Xoá ${name}`}
                onClick={() => onChange(people.filter(({ id }) => id !== person.id))}
              >
                <IonIcon slot="icon-only" icon={trashOutline} aria-hidden="true" />
              </IonButton>
            </IonItem>
          );
        })}
      </IonList>
      {isFarApart(people) && (
        <p className="wtg-group-note" role="status">
          Mọi người ở khá xa nhau, điểm giữa có thể không tiện.
        </p>
      )}
    </>
  );
}

/** Dòng "Vị trí của tôi": dùng vị trí đang có, chưa có thì xin thiết bị (P22). */
function AddMeItem({ people, onChange }: PeopleProps): React.JSX.Element {
  const { position, requestLocation } = usePlaceScope();
  const [isLocating, setIsLocating] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  // Danh sách mới nhất trong lúc chờ thiết bị; `null` khi dòng này không còn hiện (bảng đã đóng).
  const latestPeopleRef = useRef<readonly GroupPerson[] | null>(null);
  useEffect(() => {
    latestPeopleRef.current = people;
    return () => {
      latestPeopleRef.current = null;
    };
  }, [people]);

  async function handleAddMe(): Promise<void> {
    setHasFailed(false);
    setIsLocating(true);
    const location = position ?? (await requestLocation());
    const latestPeople = latestPeopleRef.current;
    if (latestPeople === null) {
      return;
    }
    setIsLocating(false);
    if (location === null) {
      setHasFailed(true);
    } else {
      onChange(addPerson(latestPeople, createMe(location)));
    }
  }

  return (
    <IonItem
      button
      detail={false}
      disabled={isLocating}
      className="wtg-tap-target"
      onClick={() => void handleAddMe()}
    >
      <IonIcon slot="start" icon={locateOutline} aria-hidden="true" />
      <IonLabel className="ion-text-wrap">
        Vị trí của tôi
        {hasFailed && (
          <p className="wtg-group-detail" role="alert">
            Không lấy được vị trí hiện tại. Thử lại, hoặc nhập địa chỉ.
          </p>
        )}
      </IonLabel>
      {isLocating && <IonSpinner slot="end" aria-label="Đang tìm vị trí" />}
    </IonItem>
  );
}
