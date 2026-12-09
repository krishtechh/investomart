import React from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';

const brandLogo = require('../../../assets/InvestorMart Logo Design.png');

interface BrandLogoProps {
  width?: number;
  height?: number;
  style?: StyleProp<ImageStyle>;
}

/**
 * Renders the InvestorMart brand logo with its natural horizontal aspect ratio (~1.95:1).
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  width = 148,
  height,
  style,
}) => {
  const computedHeight = height ?? Math.round(width * (897 / 1752));

  return (
    <Image
      source={brandLogo}
      resizeMode="contain"
      style={[{ width, height: computedHeight }, style]}
      accessibilityLabel="InvestorMart logo"
    />
  );
};
