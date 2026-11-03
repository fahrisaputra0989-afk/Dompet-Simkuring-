import { View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useColors } from '../theme/useColors';
import T from './T';

export type DonutItem = { name: string; total: number; color: string };

type Props = {
  data: DonutItem[];
  centerTop?: string;
  centerBottom?: string;
  size?: number;
  stroke?: number;
};

export default function DonutChart({ data, centerTop, centerBottom, size = 180, stroke = 26 }: Props) {
  const colors = useColors();
  const sum = data.reduce((a, d) => a + d.total, 0);
  const r = (size - stroke) / 2;
  const C = 2 * Math.PI * r;
  const c = size / 2;
  let acc = 0;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${c}, ${c}`}>
          <Circle cx={c} cy={c} r={r} stroke={colors.primarySoft} strokeWidth={stroke} fill="none" />
          {sum > 0 &&
            data.map((d) => {
              const frac = d.total / sum;
              const full = frac * C;
              const len = data.length > 1 && full > 4 ? full - 2 : full;
              const el = (
                <Circle
                  key={d.name}
                  cx={c}
                  cy={c}
                  r={r}
                  stroke={d.color}
                  strokeWidth={stroke}
                  fill="none"
                  strokeDasharray={`${len} ${C - len}`}
                  strokeDashoffset={-acc}
                />
              );
              acc += full;
              return el;
            })}
        </G>
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center', width: size - stroke * 2 - 8 }}>
        {centerTop ? (
          <T v="caption" muted>
            {centerTop}
          </T>
        ) : null}
        {centerBottom ? (
          <T v="label" numberOfLines={1} adjustsFontSizeToFit>
            {centerBottom}
          </T>
        ) : null}
      </View>
    </View>
  );
}
