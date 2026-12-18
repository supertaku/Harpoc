// Coordinates of closed door sprites in the original 16px building artwork.
// The silhouette and animation stay aligned as the building scales with the map.
type Door = {
  sheet: string;
  x: number;
  y: number;
  width: number;
  height: number;
  frames: number;
  reverse?: boolean;
};

function door(
  sheet: string,
  x: number,
  y: number,
  width: number,
  height: number,
  frames = 14,
  reverse = false,
): Door {
  return { sheet: `environment.${sheet}.sheet`, x, y, width, height, frames, reverse };
}

export const buildingDoors: Readonly<Record<string, readonly Door[]>> = {
  'building.house.small': [door('doorhouse', 128, 160, 32, 48)],
  'building.house.modern': [door('doormodern', 272, 144, 32, 48)],
  'building.town.school': [door('doorschool', 112, 288, 64, 48), door('doorschool', 208, 288, 64, 48)],
  'building.town.sky': [door('doorsky', 32, 144, 16, 32)],
  'building.town.camper': [door('doorcamper', 32, 48, 16, 48)],
  'building.town.foodshop': [door('doormarket', 48, 156, 16, 32)],
  'building.town.bread': [door('doorbread', 64, 48, 48, 32)],
  'building.town.mall': [door('doormall', 128, 144, 32, 48), door('doormall', 224, 144, 32, 48)],
  'building.town.post': [door('doorpost', 29, 176, 32, 32)],
  'building.town.hardware': [door('doorhardware', 16, 96, 32, 48)],
  'building.town.gym': [door('doorgym', 64, 48, 48, 32)],
  'building.town.power': [door('doorpower', 80, 80, 16, 32)],
  'building.town.office': [door('dooroffice', 80, 272, 48, 32)],
  'building.town.terrace': [door('doorterrace', 32, 192, 48, 48)],
  'building.town.loft': [door('doorloft', 32, 192, 48, 37)],
  'building.town.beacon': [door('doorbeacon', 32, 208, 48, 32)],
  'building.town.bait': [door('doorbait', 32, 64, 48, 32)],
  'building.town.parlor': [door('doorparlor', 32, 48, 48, 32)],
  'building.town.treehouse': [door('doortreehouse', 64, 96, 16, 32)],
  'building.town.garage': [door('doorgarage', 32, 80, 48, 32, 20)],
  'building.town.sanctuary': [door('doorsanctuary', 112, 272, 64, 64, 24, true)],
};

export function doorFrame(definition: Door, tick: number, offset: number) {
  const duration = definition.reverse ? definition.frames * 2 - 1 : definition.frames;
  const moment = (tick + offset) % (duration + 48);
  if (moment >= duration) return 0;
  return moment < definition.frames ? moment : duration - 1 - moment;
}
