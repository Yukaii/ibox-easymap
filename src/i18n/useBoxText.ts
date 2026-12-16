import type { IBoxBoxLocation } from '../types';
import type { Area } from '../utils/search';
import { areaText, type BoxField, type BoxText, boxText } from './boxTranslations';
import { useI18n } from './index';

type TranslatableBox = Pick<IBoxBoxLocation, 'ADMId' | 'ADMName' | 'ADMLocation' | 'AllAddress' | 'country' | 'city'>;

/** Box fields and area names as the current locale shows them (see boxText in boxTranslations.ts). */
export function useBoxText() {
  const { locale, boxTranslations } = useI18n();
  return {
    box: (box: TranslatableBox, field: BoxField): BoxText => boxText(box, field, locale, boxTranslations),
    area: (area: Area): BoxText => areaText(area, locale, boxTranslations),
  };
}
