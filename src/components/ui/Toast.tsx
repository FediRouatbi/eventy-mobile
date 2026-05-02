import { createContext, PropsWithChildren, useCallback, useContext, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "@/lib/theme/provider";

type ToastTone = "loading" | "success" | "error" | "info";

type ToastItem = {
  id: string;
  message: string;
  title?: string;
  tone: ToastTone;
};

type ToastInput = Omit<ToastItem, "id"> & {
  durationMs?: number;
};

type ToastContextValue = {
  showToast: (toast: ToastInput) => string;
  showLoadingToast: (message: string, title?: string) => string;
  updateToast: (id: string, toast: Partial<ToastInput>) => void;
  dismissToast: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

function createToastId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function ToastProvider({ children }: PropsWithChildren) {
  const { colors, radius } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    ({ durationMs = 3200, ...toast }: ToastInput) => {
      const id = createToastId();
      setToasts((current) => [{ id, ...toast }, ...current].slice(0, 3));

      if (toast.tone !== "loading" && durationMs > 0) {
        setTimeout(() => dismissToast(id), durationMs);
      }

      return id;
    },
    [dismissToast]
  );

  const showLoadingToast = useCallback(
    (message: string, title = "Working") => {
      return showToast({
        title,
        message,
        tone: "loading",
        durationMs: 0
      });
    },
    [showToast]
  );

  const updateToast = useCallback(
    (id: string, toast: Partial<ToastInput>) => {
      setToasts((current) =>
        current.map((item) => {
          if (item.id !== id) {
            return item;
          }

          return {
            ...item,
            ...toast,
            tone: toast.tone ?? item.tone,
            message: toast.message ?? item.message
          };
        })
      );

      if (toast.tone && toast.tone !== "loading") {
        setTimeout(() => dismissToast(id), toast.durationMs ?? 3200);
      }
    },
    [dismissToast]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast,
      showLoadingToast,
      updateToast,
      dismissToast
    }),
    [dismissToast, showLoadingToast, showToast, updateToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <View pointerEvents="box-none" style={[styles.host, { bottom: insets.bottom + 92 }]}>
        {toasts.map((toast) => {
          const isError = toast.tone === "error";
          const isSuccess = toast.tone === "success";
          const accentColor = isError ? colors.destructive : isSuccess ? colors.primary : colors.foreground;

          return (
            <Pressable
              key={toast.id}
              onPress={() => dismissToast(toast.id)}
              style={[
                styles.toast,
                {
                  backgroundColor: colors.card,
                  borderColor: isError ? colors.destructive : colors.border,
                  borderRadius: radius.lg
                }
              ]}
            >
              <View style={[styles.indicator, { backgroundColor: accentColor }]} />
              {toast.tone === "loading" ? <ActivityIndicator color={colors.primary} size="small" /> : null}
              <View style={styles.toastCopy}>
                {toast.title ? <Text style={[styles.toastTitle, { color: colors.foreground }]}>{toast.title}</Text> : null}
                <Text style={[styles.toastMessage, { color: colors.mutedForeground }]}>{toast.message}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }

  return context;
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    left: 14,
    right: 14,
    zIndex: 1000,
    gap: 10
  },
  toast: {
    minHeight: 58,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    shadowColor: "#4c392e",
    shadowOffset: {
      width: 0,
      height: 8
    },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 8
  },
  indicator: {
    width: 4,
    alignSelf: "stretch",
    borderRadius: 99
  },
  toastCopy: {
    flex: 1,
    gap: 2
  },
  toastTitle: {
    fontSize: 14,
    fontWeight: "800"
  },
  toastMessage: {
    fontSize: 13,
    lineHeight: 18
  }
});
