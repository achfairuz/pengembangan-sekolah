import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { TRUE_FALSE_OPTIONS, colors, radius, type AttemptQuestion } from '@sekolah/shared';
import { AppText } from '@/components/ui/app-text';

interface Props {
  question: AttemptQuestion;
  value: string[];
  onChange: (value: string[]) => void;
}

/** Input jawaban sesuai jenis soal (versi HP). */
export function QuestionAnswer({ question, value, onChange }: Props) {
  if (question.type === 'short_answer' || question.type === 'essay') {
    const essay = question.type === 'essay';
    return (
      <TextInput
        value={value[0] ?? ''}
        onChangeText={(text) => onChange([text])}
        placeholder={essay ? 'Tulis jawaban uraian...' : 'Ketik jawaban singkat...'}
        placeholderTextColor={colors.gray[400]}
        multiline={essay}
        autoCorrect={false}
        autoComplete="off"
        contextMenuHidden
        style={[styles.input, essay && styles.essay]}
      />
    );
  }

  const multiple = question.type === 'multiple_choice';
  const options = question.type === 'true_false' ? TRUE_FALSE_OPTIONS : question.options;

  const toggle = (id: string) => {
    if (!multiple) return onChange([id]);
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  };

  return (
    <View style={styles.options} accessibilityRole={multiple ? undefined : 'radiogroup'}>
      {multiple && <AppText variant="caption">Pilih semua jawaban yang benar.</AppText>}
      {options.map((option, index) => {
        const selected = value.includes(option.id);
        const letter = question.type === 'true_false' ? (option.id === 'TRUE' ? 'B' : 'S') : String.fromCharCode(65 + index);
        return (
          <Pressable
            key={option.id}
            onPress={() => toggle(option.id)}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: selected }}
            style={[styles.option, selected && styles.optionSelected]}
          >
            <View style={[styles.letter, multiple && styles.letterSquare, selected && styles.letterSelected]}>
              <AppText variant="label" color={selected ? colors.white : colors.gray[600]}>
                {letter}
              </AppText>
            </View>
            <AppText variant="body" style={styles.optionText}>
              {option.text}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.white,
  },
  essay: { minHeight: 180, textAlignVertical: 'top' },
  options: { gap: 10 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.gray[200],
    backgroundColor: colors.white,
  },
  optionSelected: { borderColor: colors.primary[600], backgroundColor: colors.primary[50] },
  letter: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.gray[100] },
  letterSquare: { borderRadius: 8 },
  letterSelected: { backgroundColor: colors.primary[700] },
  optionText: { flex: 1, fontSize: 16, color: colors.text },
});
