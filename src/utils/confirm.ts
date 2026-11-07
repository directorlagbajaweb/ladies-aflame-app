import { Alert, Platform } from 'react-native';

type ConfirmOptions = {
  title: string;
  message?: string;
  cancelText: string;
  confirmText: string;
  destructive?: boolean;
};

/**
 * Asks a yes/no question. Uses the native Alert on iPhone and Android, and the
 * browser's confirm dialog on web, where Alert buttons are not supported.
 * Resolves true only when the person picks `confirmText`.
 */
export function confirmAsync({
  title,
  message,
  cancelText,
  confirmText,
  destructive = false,
}: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === 'web') {
    const text = message ? `${title}\n\n${message}` : title;
    return Promise.resolve(typeof window !== 'undefined' && window.confirm(text));
  }

  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
        {
          text: confirmText,
          style: destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
      // Android: tapping outside the dialog counts as Cancel.
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}
