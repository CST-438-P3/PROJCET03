import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { adminStyles } from './adminStyles';
import { ApiError } from './api';
import { color, font } from './theme';
import { PostInput, Sex, Size, Species } from './types';

type TextField = 'name' | 'breed' | 'age' | 'description' | 'photoUrl';
type Field = TextField | 'species';

const SAVE_ERROR = "We couldn't save the post. Please try again.";

type PostFormSheetProps = {
  shelterId: number;
  // Saves the post. Throws ApiError when the API says no.
  onSubmit: (input: PostInput) => Promise<void>;
  onClose: () => void;
};

/**
 * Splits the API's 400 detail ("Name is required; Age must be between 0 and 360") into a message per field,
 * so each one shows under its own box. Anything that fits no field goes under "form".
 */
export function postFieldErrors(detail: string): Partial<Record<Field | 'form', string>> {
  const errors: Partial<Record<Field | 'form', string>> = {};
  for (const message of detail.split('; ')) {
    let field: Field | 'form' = 'form';
    if (message.startsWith('Name')) field = 'name';
    else if (message.startsWith('Species')) field = 'species';
    else if (message.startsWith('Breed')) field = 'breed';
    else if (message.startsWith('Age')) field = 'age';
    else if (message.startsWith('Description')) field = 'description';
    else if (message.startsWith('Photo URL')) field = 'photoUrl';
    errors[field] = errors[field] ? `${errors[field]}. ${message}` : message;
  }
  return errors;
}

/**
 * Turns what was typed into the body of POST /posts. Blank optional boxes are left out, and the age is sent as a
 * number. Nothing else is checked here on purpose: a missing species or an age over 360 is sent as-is, so the API's
 * rules give the one message the user sees, the same as for every other field.
 */
export function toPostInput(shelterId: number, text: Record<TextField, string>, species: Species | null,
  sex: Sex, size: Size | null): PostInput {
  const optional = (value: string) => (value.trim() === '' ? undefined : value.trim());
  const age = text.age.trim();
  return {
    shelterId,
    name: text.name,
    species: species as Species,
    breed: optional(text.breed),
    sex,
    size: size ?? undefined,
    ageMonths: age === '' ? undefined : Number(age),
    description: optional(text.description),
    photoUrl: optional(text.photoUrl),
  };
}

/** A sheet that slides up from the bottom with the new post form, for shelter staff (S7). */
export function PostFormSheet({ shelterId, onSubmit, onClose }: PostFormSheetProps) {
  const [text, setText] = useState<Record<TextField, string>>({ name: '', breed: '', age: '', description: '', photoUrl: '' });
  const [species, setSpecies] = useState<Species | null>(null);
  const [sex, setSex] = useState<Sex>('UNKNOWN');
  const [size, setSize] = useState<Size | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Field | 'form', string>>>({});
  const [focused, setFocused] = useState<TextField | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setErrors({});
    try {
      await onSubmit(toPostInput(shelterId, text, species, sex, size));
    } catch (e) {
      const detail = e instanceof ApiError && e.problem.status === 400 ? e.problem.detail : undefined;
      setErrors(detail ? postFieldErrors(detail) : { form: SAVE_ERROR });
      setSaving(false);
    }
  }

  function box(field: TextField, label: string, placeholder: string, more: { multiline?: boolean; numeric?: boolean } = {}) {
    const error = errors[field];
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          accessibilityLabel={label}
          value={text[field]}
          // The age box keeps digits only, since "two" would turn into no age at all instead of an error.
          onChangeText={(value) => setText({ ...text, [field]: more.numeric ? value.replace(/[^0-9]/g, '') : value })}
          onFocus={() => setFocused(field)}
          onBlur={() => setFocused(null)}
          placeholder={placeholder}
          placeholderTextColor={color.muted}
          keyboardType={more.numeric ? 'number-pad' : field === 'photoUrl' ? 'url' : 'default'}
          autoCapitalize={field === 'name' || field === 'breed' ? 'words' : field === 'photoUrl' ? 'none' : 'sentences'}
          multiline={more.multiline}
          style={[adminStyles.input, more.multiline && styles.multiline, focused === field && adminStyles.inputFocused,
            !!error && adminStyles.inputError]}
        />
        {!!error && <Text style={adminStyles.errorText}>{error}</Text>}
      </View>
    );
  }

  // A row of pill buttons where one is picked, used for species, sex and size.
  function choices<T extends string>(label: string, options: [T, string][], picked: T | null, pick: (value: T) => void,
    error?: string) {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <View role="radiogroup" accessibilityLabel={label} style={styles.choices}>
          {options.map(([value, name]) => (
            <Pressable key={value} role="radio" aria-checked={picked === value} accessibilityLabel={name}
              onPress={() => pick(value)} style={[styles.choice, picked === value && styles.choicePicked]}>
              <Text style={[styles.choiceText, picked === value && styles.choiceTextPicked]}>{name}</Text>
            </Pressable>
          ))}
        </View>
        {!!error && <Text style={adminStyles.errorText}>{error}</Text>}
      </View>
    );
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} aria-label="New post">
      <View style={styles.dim}>
        {/* Tapping the dimmed area also closes. Screen readers use the Close button instead. */}
        <Pressable aria-hidden focusable={false} style={styles.dimTap} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.grab} />
          <View style={styles.header}>
            <Text role="heading" aria-level={2} style={styles.title}>New post</Text>
            <Pressable role="button" accessibilityLabel="Close" onPress={onClose} style={styles.close}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            {box('name', 'Name', 'Mochi')}
            {choices<Species>('Species', [['CAT', 'Cat'], ['DOG', 'Dog']], species, setSpecies, errors.species)}
            {box('breed', 'Breed (optional)', 'Domestic shorthair')}
            {choices<Sex>('Sex', [['FEMALE', 'Female'], ['MALE', 'Male'], ['UNKNOWN', 'Not sure']], sex, setSex)}
            {choices<Size>('Size (optional)', [['SMALL', 'Small'], ['MEDIUM', 'Medium'], ['LARGE', 'Large']], size, setSize)}
            {box('age', 'Age in months (optional)', '24', { numeric: true })}
            {box('description', 'About (optional)', 'Calm, likes laps.', { multiline: true })}
            {box('photoUrl', 'Photo URL (optional)', 'https://example.com/mochi.jpg')}
            {!!errors.form && <Text role="alert" style={styles.formError}>{errors.form}</Text>}
            <Pressable role="button" accessibilityLabel="Create post" disabled={saving} onPress={() => void save()} style={styles.submit}>
              {saving ? <ActivityIndicator color={color.surface} /> : <Text style={styles.submitText}>Create post</Text>}
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(11, 34, 51, 0.35)', justifyContent: 'flex-end' },
  dimTap: { flex: 1 },
  sheet: {
    width: '100%',
    maxWidth: 720,
    maxHeight: '92%',
    alignSelf: 'center',
    backgroundColor: color.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
  },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: color.line, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10 },
  title: { color: color.ink, fontFamily: font.extraBold, fontSize: 24 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: color.muted, fontSize: 20 },
  form: { padding: 20, paddingTop: 8, gap: 14 },
  field: { gap: 6 },
  label: { color: color.muted, fontFamily: font.semiBold, fontSize: 13 },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: color.background, justifyContent: 'center' },
  choicePicked: { backgroundColor: color.ink },
  choiceText: { color: color.ink, fontFamily: font.semiBold, fontSize: 15 },
  choiceTextPicked: { color: color.surface },
  formError: { color: color.danger, fontFamily: font.semiBold, fontSize: 14 },
  submit: { minHeight: 52, borderRadius: 26, backgroundColor: color.ink, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: color.surface, fontFamily: font.semiBold, fontSize: 16 },
});
