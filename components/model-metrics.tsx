import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';
import { Surface, Text, useTheme } from 'react-native-paper';

import type { FinetunedModel, ModelMetrics } from '@/data/finetuned-models';

/**
 * High-level quality card for a fine-tuned voice. Three tiles (clear, natural,
 * sounds like the speaker) each with one big number, a plain verdict and a bar
 * with a tick for the real recordings. Built for a phone: one column, big
 * numbers, no tables.
 */

type Tone = 'good' | 'ok' | 'weak';

interface Tile {
  key: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  value: string;
  unit: string;
  verdict: string;
  tone: Tone;
  /** Where this voice sits on the bar, 0..1 (more is better). */
  fill: number;
  /** Where the real recordings sit on the bar, 0..1. */
  real: number | null;
  realLabel: string;
}

const TONE_COLOR: Record<Tone, string> = {
  good: '#2F7D32',
  ok: '#B7791F',
  weak: '#B3402F',
};

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function buildTiles(m: ModelMetrics): Tile[] {
  // Clarity: character error rate, lower is better.
  const clarityGap = m.realCer > 0 ? m.cer / m.realCer - 1 : 0;
  const clarity: Tile = {
    key: 'clarity',
    icon: 'ear-hearing',
    title: 'How clear',
    value: String(Math.round(m.cer * 100)),
    unit: 'errors per 100 letters',
    verdict:
      clarityGap <= 0.25
        ? 'Close to real speech'
        : clarityGap <= 0.6
          ? 'Less clear than real speech'
          : 'Much less clear than real speech',
    tone: clarityGap <= 0.25 ? 'good' : clarityGap <= 0.6 ? 'ok' : 'weak',
    fill: clamp01(1 - m.cer),
    real: clamp01(1 - m.realCer),
    realLabel: `Real speech: ${Math.round(m.realCer * 100)}`,
  };

  // Naturalness: predicted score from 1 to 5.
  const naturalGap = m.realUtmos ? m.utmos / m.realUtmos : null;
  const natural: Tile = {
    key: 'natural',
    icon: 'waveform',
    title: 'How natural',
    value: m.utmos.toFixed(1),
    unit: 'out of 5',
    verdict:
      naturalGap === null
        ? 'No real-speech reference'
        : naturalGap >= 0.95
          ? 'As natural as the recordings'
          : 'Less natural than the recordings',
    tone: naturalGap === null ? 'ok' : naturalGap >= 0.95 ? 'good' : naturalGap >= 0.8 ? 'ok' : 'weak',
    fill: clamp01((m.utmos - 1) / 4),
    real: m.realUtmos ? clamp01((m.realUtmos - 1) / 4) : null,
    realLabel: m.realUtmos ? `Real speech: ${m.realUtmos.toFixed(1)}` : '',
  };

  // Voice match: similarity to the real speaker, 0..1.
  const simGap = m.similarity - m.realSimilarity;
  const match: Tile = {
    key: 'match',
    icon: 'account-voice',
    title: 'Sounds like the speaker',
    value: String(Math.round(m.similarity * 100)),
    unit: 'out of 100',
    verdict: simGap >= -0.03 ? 'Matches the real speaker' : 'Only partly matches the speaker',
    tone: simGap >= -0.03 ? 'good' : simGap >= -0.1 ? 'ok' : 'weak',
    fill: clamp01(m.similarity),
    real: clamp01(m.realSimilarity),
    realLabel: `Real speech: ${Math.round(m.realSimilarity * 100)}`,
  };

  return [clarity, natural, match];
}

function paceText(pace: number): string {
  if (pace >= 0.97 && pace <= 1.03) return 'Speaks at the speaker’s pace';
  if (pace < 1) return `Speaks about ${Math.round((1 - pace) * 100)}% faster than the speaker`;
  return `Speaks about ${Math.round((pace - 1) * 100)}% slower than the speaker`;
}

function MetricTile({ tile }: { tile: Tile }) {
  const theme = useTheme();
  const color = TONE_COLOR[tile.tone];
  return (
    <Surface style={styles.tile} elevation={1}>
      <View style={styles.tileHead}>
        <MaterialCommunityIcons name={tile.icon} size={18} color={theme.colors.primary} />
        <Text style={styles.tileTitle}>{tile.title}</Text>
      </View>

      <View style={styles.valueRow}>
        <Text style={[styles.value, { color }]}>{tile.value}</Text>
        <Text style={styles.unit}>{tile.unit}</Text>
      </View>

      <View style={styles.track} accessibilityRole="progressbar">
        <View style={[styles.fill, { width: `${tile.fill * 100}%`, backgroundColor: color }]} />
        {tile.real !== null && (
          <View style={[styles.realTick, { left: `${tile.real * 100}%` }]} />
        )}
      </View>

      <View style={styles.tileFoot}>
        <Text style={[styles.verdict, { color }]}>{tile.verdict}</Text>
        {!!tile.realLabel && <Text style={styles.realLabel}>{tile.realLabel}</Text>}
      </View>
    </Surface>
  );
}

export function ModelMetricsCard({ model }: { model: FinetunedModel }) {
  const tiles = buildTiles(model.metrics);
  return (
    <View>
      <Text variant="labelLarge" style={styles.sectionLabel}>
        HOW GOOD IS THIS VOICE?
      </Text>

      {tiles.map((t) => (
        <MetricTile key={t.key} tile={t} />
      ))}

      <View style={styles.paceRow}>
        <MaterialCommunityIcons name="speedometer" size={16} color="#547742" />
        <Text style={styles.paceText}>{paceText(model.metrics.pace)}</Text>
      </View>

      <Text style={styles.note}>
        Automatic scores on {model.metrics.evalSet}. The tick on each bar is the real recordings.
        Research prototype, not checked by native speakers.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionLabel: { letterSpacing: 1.2, opacity: 0.6, marginBottom: 10 },
  tile: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tileTitle: { fontSize: 13, fontWeight: '700', opacity: 0.75 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 6 },
  value: { fontSize: 34, fontWeight: '800', lineHeight: 40 },
  unit: { fontSize: 12, opacity: 0.55, flexShrink: 1 },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E8EDDE',
    marginTop: 10,
    overflow: 'visible',
    justifyContent: 'center',
  },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4 },
  realTick: {
    position: 'absolute',
    top: -4,
    width: 3,
    height: 16,
    marginLeft: -1.5,
    borderRadius: 2,
    backgroundColor: '#1A1C16',
  },
  tileFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  verdict: { fontSize: 12, fontWeight: '700', flexShrink: 1 },
  realLabel: { fontSize: 11, opacity: 0.55 },
  paceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  paceText: { fontSize: 12, opacity: 0.7 },
  note: { fontSize: 11, opacity: 0.5, marginTop: 10, lineHeight: 16 },
});
