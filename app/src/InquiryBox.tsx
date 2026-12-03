import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ApiError } from './api';
import { Inquiry, MESSAGE_MAX_LENGTH, sendInquiry } from './inquiriesApi';
import { color, font } from './theme';

const SEND_ERROR = "We couldn't send your message. Please try again.";

type InquiryBoxProps = {
  postId: number;
  petName: string;
  // Tests pass a fake here. The real app uses the API.
  send?: (postId: number, message: string) => Promise<Inquiry>;
};

/** "Ask about this pet": a message box on the pet's page that sends a question to the shelter (S9). */
export function InquiryBox({ postId, petName, send = sendInquiry }: InquiryBoxProps) {
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [wasSent, setWasSent] = useState(false);

  async function handleSend() {
    // The same check as the API, so the user finds out right away without a round trip
    if (message.trim() === '') {
      setErrorMessage("Message can't be empty");
      return;
    }

    setIsSending(true);
    setErrorMessage(null);
    try {
      await send(postId, message);
      setMessage('');
      setWasSent(true);
    } catch (e) {
      // The API's 400 and 404 messages are written for people, so show them as they are
      setErrorMessage(e instanceof ApiError && e.problem.detail ? e.problem.detail : SEND_ERROR);
    } finally {
      setIsSending(false);
    }
  }

  // After sending, show a thank-you with a way to ask something else
  if (wasSent) {
    return (
      <View style={styles.box}>
        <Text role="heading" aria-level={2} style={styles.title}>Message sent</Text>
        <Text role="status" style={styles.helpText}>
          The shelter will answer you by email.
        </Text>
        <Pressable role="button" onPress={() => setWasSent(false)} style={styles.lightButton}>
          <Text style={styles.lightButtonText}>Ask something else</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.box}>
      <Text role="heading" aria-level={2} style={styles.title}>Ask about {petName}</Text>
      <Text style={styles.helpText}>The shelter will answer you by email.</Text>
      <TextInput
        accessibilityLabel={`Message about ${petName}`}
        placeholder={`Is ${petName} good with kids?`}
        placeholderTextColor={color.onSurfaceDisabled}
        value={message}
        onChangeText={setMessage}
        maxLength={MESSAGE_MAX_LENGTH}
        multiline
        style={styles.input}
      />

      {errorMessage && <Text role="alert" style={styles.error}>{errorMessage}</Text>}

      <Pressable
        role="button"
        accessibilityLabel="Send message"
        accessibilityState={{ disabled: isSending }}
        disabled={isSending}
        onPress={() => void handleSend()}
        style={styles.darkButton}
      >
        {isSending
          ? <ActivityIndicator accessibilityLabel="Sending" color={color.surface} />
          : <Text style={styles.darkButtonText}>Send</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderColor: color.ink, borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  title: { color: color.ink, fontFamily: font.extraBold, fontSize: 22 },
  helpText: { color: color.ink, fontFamily: font.regular, fontSize: 16 },
  input: {
    minHeight: 100,
    borderColor: color.ink,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    color: color.ink,
    fontFamily: font.regular,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  error: { color: color.ink, fontFamily: font.semiBold, fontSize: 16 },
  darkButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: color.ink, paddingHorizontal: 24 },
  darkButtonText: { color: color.surface, fontFamily: font.semiBold, fontSize: 17 },
  lightButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, borderWidth: 1, borderColor: color.ink, paddingHorizontal: 24 },
  lightButtonText: { color: color.ink, fontFamily: font.semiBold, fontSize: 17 },
});