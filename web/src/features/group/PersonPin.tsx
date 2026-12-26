import type { GroupPerson } from '../place-scope/placeScope';
import { MapMarker } from '../map/MapMarker';
import type { OpenedMap } from '../map/useMapInstance';
import { personName } from './groupPeople';

export interface PersonPinProps {
  opened: OpenedMap;
  person: GroupPerson;
  /** Thứ tự trong nhóm, từ 0. */
  index: number;
}

/** Chấm tròn ghi "Tôi" hoặc số thứ tự của một người trong nhóm (P24 PLAN-Y4.md); chỉ để nhìn. */
export function PersonPin({ opened, person, index }: PersonPinProps): React.JSX.Element {
  return (
    <MapMarker opened={opened} position={person} anchor="center" isRaised>
      <span className="wtg-map-person" role="img" aria-label={personName(person, index)}>
        {person.isMe ? 'Tôi' : index + 1}
      </span>
    </MapMarker>
  );
}
