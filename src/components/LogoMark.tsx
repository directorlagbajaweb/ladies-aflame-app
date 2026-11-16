import { Image } from 'react-native';

import { LOGO_MARK_SIZE } from '@/constants/brand-assets';
import { BRAND } from '@/constants/theme';

const SOURCE = require('../../assets/images/logo-mark.png');

/**
 * The ministry's mark. Decorative: the app name or title beside it already
 * says what it is, so screen readers skip it. The width follows the image's own
 * shape at the given height (32px beside the "Ladies Aflame" name by default).
 */
export function LogoMark({ height = BRAND.logoHeight }: { height?: number }) {
  const width = Math.round((height * LOGO_MARK_SIZE.width) / LOGO_MARK_SIZE.height);
  return (
    <Image
      source={SOURCE}
      style={{ width, height }}
      resizeMode="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no"
      aria-hidden
    />
  );
}
