import type { ResidentRenderData } from '../../contracts/resident-rendering';
import type { ResidentDisplayData } from '../../contracts/world';
import type { Appearance } from '../../contracts/appearance';

/** Projects one display-only resident onto the renderer's minimal input shape. */
export function projectResidentForRenderer(
  resident: ResidentDisplayData,
  appearance: Appearance,
  focused = false,
): ResidentRenderData {
  const renderData: ResidentRenderData = {
    id: resident.id,
    appearanceId: resident.appearanceId,
    appearance,
    position: resident.position,
    badgeLabel: resident.serviceName,
  };

  return focused ? { ...renderData, interactionEffect: 'focused' } : renderData;
}
