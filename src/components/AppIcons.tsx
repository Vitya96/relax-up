import React from 'react';
import Svg, { Path, Rect, Line, Polygon, Polyline } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

interface ToggleIconProps extends IconProps {
  enabled?: boolean;
}

/** Minimalist flowing wind / inhale wave icon for "Вдихнути зараз" */
export const WindWaveIcon: React.FC<IconProps> = ({
  size = 18,
  color = '#8AE3C3',
  strokeWidth = 2,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 8h11.5a2.5 2.5 0 1 0-2.5-2.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M3 12h15.5a2.5 2.5 0 1 1-2.5 2.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M3 16h8.5a2 2 0 1 1-2 2"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/** Clean circular refresh / restart arrow icon */
export const RestartCircleIcon: React.FC<IconProps> = ({
  size = 18,
  color = 'rgba(255, 255, 255, 0.7)',
  strokeWidth = 2,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 12a9 9 0 1 0 3-6.7L3 8"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Polyline
      points="3 3 3 8 8 8"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/** Phone-vibration / pulse wave icon for header haptics toggle */
export const HapticPulseIcon: React.FC<ToggleIconProps> = ({
  size = 16,
  color = '#8AE3C3',
  strokeWidth = 2,
  enabled = true,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="7.5"
      y="4"
      width="9"
      height="16"
      rx="2"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {enabled ? (
      <>
        <Path
          d="M4 9c-.9 1.8-.9 4.2 0 6"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        <Path
          d="M20 9c.9 1.8.9 4.2 0 6"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      </>
    ) : (
      <Line
        x1="4"
        y1="4"
        x2="20"
        y2="20"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    )}
  </Svg>
);

/** Microphone icon for header Voice Guide toggle */
export const MicIcon: React.FC<ToggleIconProps> = ({
  size = 14,
  color = '#8AE3C3',
  strokeWidth = 2,
  enabled = true,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect
      x="9"
      y="3"
      width="6"
      height="11"
      rx="3"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M5 11a7 7 0 0 0 14 0"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Line
      x1="12"
      y1="18"
      x2="12"
      y2="21"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    {!enabled && (
      <Line
        x1="4"
        y1="4"
        x2="20"
        y2="20"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    )}
  </Svg>
);

/** Speaker icon for volume slider mute toggle */
export const VolumeIcon: React.FC<ToggleIconProps> = ({
  size = 17,
  color = '#8AE3C3',
  strokeWidth = 2,
  enabled = true,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon
      points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {enabled ? (
      <>
        <Path
          d="M15.5 8.5a5 5 0 0 1 0 7"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        <Path
          d="M18.5 5.5a9 9 0 0 1 0 13"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      </>
    ) : (
      <>
        <Line
          x1="16"
          y1="9"
          x2="22"
          y2="15"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        <Line
          x1="22"
          y1="9"
          x2="16"
          y2="15"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      </>
    )}
  </Svg>
);

/** Skip forward icon for flank button */
export const SkipForwardIcon: React.FC<IconProps> = ({
  size = 18,
  color = '#E8D5B5',
  strokeWidth = 2,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon
      points="5 4 15 12 5 20 5 4"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Line
      x1="19"
      y1="5"
      x2="19"
      y2="19"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </Svg>
);

/** Stacked layers icon for round count chip */
export const LayersIcon: React.FC<IconProps> = ({
  size = 13,
  color = '#E8D5B5',
  strokeWidth = 2,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polygon
      points="12 2 2 7 12 12 22 7 12 2"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Polyline
      points="2 12 12 17 22 12"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Polyline
      points="2 17 12 22 22 17"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/** Right chevron icon */
export const ChevronRightIcon: React.FC<IconProps> = ({
  size = 11,
  color = 'rgba(255, 255, 255, 0.5)',
  strokeWidth = 2,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Polyline
      points="9 6 15 12 9 18"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/** Sparkle icon for info/safety pill */
export const SparklesIcon: React.FC<IconProps> = ({
  size = 13,
  color = '#FBBF24',
  strokeWidth = 2,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/** Nature leaf icon for ambient sound toggle */
export const LeafIcon: React.FC<IconProps> = ({
  size = 18,
  color = '#8AE3C3',
  strokeWidth = 2,
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M11 20A7 7 0 0 1 4 13c0-6 7-9 16-9 0 9-3 16-9 16z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M4 20c3-3 6-6 11-9"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </Svg>
);
