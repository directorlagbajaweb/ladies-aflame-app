import { Image } from 'react-native';

import { LOGO_MARK_SIZE } from '@/constants/brand-assets';
import { BRAND } from '@/constants/theme';

const SOURCE = require('../../assets/images/logo-mark.png');

// Width follows the image's own shape at the fixed height.
const WIDTH = Math.round((BRAND.logoHeight * LOGO_MARK_SIZE.width) / LOGO_MARK_SIZE.height);

/**
 * The ministry's mark, shown beside the "Ladies Aflame" name. Decorative: the
 * name beside it already says it, so screen readers skip it.
 */
export function LogoMark() {
  return (
    <Image
      source={SOURCE}
      style={{ width: WIDTH, height: BRAND.logoHeight }}
      resizeMode="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no"
      aria-hidden
    />
  );
}
