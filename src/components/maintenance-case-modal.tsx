import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  getMaintenanceCaseUrl,
  getMaintenanceCasesCollectionUrl,
  parseDateInput,
  toDateInputValue,
  type MaintenanceCase,
} from '@/lib/maintenance-api';

type MaintenanceCaseModalProps = {
  maintenanceCase: MaintenanceCase | null;
  creating: boolean;
  onClose: () => void;
  onSaved: (updated: MaintenanceCase) => void;
  onDeleted: (id: number) => void;
};

export function MaintenanceCaseModal({
  maintenanceCase,
  creating,
  onClose,
  onSaved,
  onDeleted,
}: MaintenanceCaseModalProps) {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (!maintenanceCase && !creating) {
      setSaving(false);
      setDeleting(false);
      setConfirmingDelete(false);
      return;
    }

    setName(maintenanceCase?.name ?? '');
    setDate(maintenanceCase ? toDateInputValue(maintenanceCase.date) : '');
    setAddress(maintenanceCase?.address ?? '');
    setDescription(maintenanceCase?.description ?? '');
    setFormError(null);
    setSaving(false);
    setDeleting(false);
    setConfirmingDelete(false);
  }, [maintenanceCase, creating]);

  const busy = saving || deleting;

  const isNew = creating && !maintenanceCase;

  async function save() {
    if (!maintenanceCase && !creating) {
      return;
    }

    const parsedDate = parseDateInput(date);
    const trimmedName = name.trim();
    const trimmedAddress = address.trim();
    const trimmedDescription = description.trim();

    if (!trimmedName || !trimmedAddress || !trimmedDescription || !parsedDate) {
      setFormError('Fyll i alla fält. Datum skrivs som 2026-12-18 08:15.');
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      const response = await fetch(
        maintenanceCase
          ? getMaintenanceCaseUrl(maintenanceCase.id)
          : getMaintenanceCasesCollectionUrl(),
        {
          method: maintenanceCase ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: trimmedName,
            date: parsedDate,
            description: trimmedDescription,
            address: trimmedAddress,
          }),
        },
      );

      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }

      const updated = (await response.json()) as MaintenanceCase;
      onSaved(updated);
    } catch {
      setFormError('Kunde inte spara ärendet.');
      setSaving(false);
    }
  }

  async function remove() {
    if (!maintenanceCase) {
      return;
    }

    setDeleting(true);
    setFormError(null);

    try {
      const response = await fetch(getMaintenanceCaseUrl(maintenanceCase.id), {
        method: 'DELETE',
      });

      if (!response.ok && response.status !== 204) {
        throw new Error(`Request failed (${response.status})`);
      }

      onDeleted(maintenanceCase.id);
    } catch {
      setFormError('Kunde inte ta bort ärendet.');
      setDeleting(false);
    }
  }

  return (
    <Modal
      visible={maintenanceCase !== null || creating}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!busy) {
          onClose();
        }
      }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}>
        <Pressable
          style={styles.dismissArea}
          disabled={busy}
          onPress={onClose}
          accessibilityLabel="Stäng"
        />
        <ThemedView style={styles.sheet}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.sheetContent}>
            <ThemedText type="subtitle" style={styles.heading}>
              {isNew ? 'Nytt ärende' : 'Redigera ärende'}
            </ThemedText>

            <Field label="Namn">
              <TextInput
                value={name}
                onChangeText={setName}
                maxLength={200}
                editable={!busy}
                style={[styles.input, inputColors(theme)]}
                placeholderTextColor={theme.textSecondary}
              />
            </Field>

            <Field label="Datum">
              <TextInput
                value={date}
                onChangeText={setDate}
                editable={!busy}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="2026-12-18 08:15"
                style={[styles.input, inputColors(theme)]}
                placeholderTextColor={theme.textSecondary}
              />
            </Field>

            <Field label="Adress">
              <TextInput
                value={address}
                onChangeText={setAddress}
                maxLength={500}
                editable={!busy}
                style={[styles.input, inputColors(theme)]}
                placeholderTextColor={theme.textSecondary}
              />
            </Field>

            <Field label="Beskrivning">
              <TextInput
                value={description}
                onChangeText={setDescription}
                maxLength={2000}
                editable={!busy}
                multiline
                style={[styles.input, styles.description, inputColors(theme)]}
                placeholderTextColor={theme.textSecondary}
              />
            </Field>

            {formError ? <ThemedText style={styles.formError}>{formError}</ThemedText> : null}

            <Pressable
              accessibilityRole="button"
              style={[styles.primaryButton, { backgroundColor: theme.text }, busy && styles.disabled]}
              disabled={busy}
              onPress={() => void save()}>
              {saving ? (
                <ActivityIndicator color={theme.background} />
              ) : (
                <ThemedText type="smallBold" style={{ color: theme.background }}>
                  Spara
                </ThemedText>
              )}
            </Pressable>

            {isNew ? null : confirmingDelete ? (
              <ThemedView type="backgroundElement" style={styles.confirmRow}>
                <ThemedText type="small">Ta bort ärendet?</ThemedText>
                <ThemedView style={styles.confirmActions}>
                  <Pressable
                    accessibilityRole="button"
                    style={styles.secondaryButton}
                    disabled={busy}
                    onPress={() => setConfirmingDelete(false)}>
                    <ThemedText type="smallBold">Avbryt</ThemedText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    style={[styles.deleteButton, busy && styles.disabled]}
                    disabled={busy}
                    onPress={() => void remove()}>
                    {deleting ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <ThemedText type="smallBold" style={styles.deleteLabel}>
                        Ta bort
                      </ThemedText>
                    )}
                  </Pressable>
                </ThemedView>
              </ThemedView>
            ) : (
              <Pressable
                accessibilityRole="button"
                style={[styles.deleteButton, busy && styles.disabled]}
                disabled={busy}
                onPress={() => setConfirmingDelete(true)}>
                <ThemedText type="smallBold" style={styles.deleteLabel}>
                  Ta bort
                </ThemedText>
              </Pressable>
            )}
          </ScrollView>
        </ThemedView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ThemedView style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      {children}
    </ThemedView>
  );
}

function inputColors(theme: { text: string; backgroundSelected: string }) {
  return {
    color: theme.text,
    backgroundColor: theme.backgroundSelected,
  };
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: Spacing.four,
    borderTopRightRadius: Spacing.four,
  },
  sheetContent: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  heading: {
    fontSize: 28,
    lineHeight: 34,
  },
  field: {
    gap: Spacing.one,
  },
  input: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
  },
  description: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  formError: {
    color: '#b42318',
  },
  primaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Spacing.three,
  },
  deleteButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Spacing.three,
    backgroundColor: '#b42318',
  },
  deleteLabel: {
    color: '#ffffff',
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: Spacing.three,
  },
  confirmRow: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  confirmActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  disabled: {
    opacity: 0.6,
  },
});
