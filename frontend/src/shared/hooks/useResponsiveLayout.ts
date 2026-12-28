import { useWindowDimensions } from 'react-native';

export interface ResponsiveLayout {
  width: number;
  isDesktop: boolean;
  isTablet: boolean;
  numColumns: number;
  maxContentWidth: number;
  maxFormWidth: number;
}

export const useResponsiveLayout = (): ResponsiveLayout => {
  const { width } = useWindowDimensions();

  const isDesktop = width >= 1024;
  const isTablet = width >= 768 && width < 1024;
  const numColumns = isDesktop ? 4 : isTablet ? 3 : 2;

  return {
    width,
    isDesktop,
    isTablet,
    numColumns,
    maxContentWidth: 1024,
    maxFormWidth: 640,
  };
};
