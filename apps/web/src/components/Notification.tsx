export function FormNotification({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div className="notification" role="alert" aria-label="Notification">
      <span aria-hidden="true">ⓘ </span>
      {message}
      <button type="button" aria-label="Dismiss notification" onClick={onDismiss}>
        ×
      </button>
    </div>
  );
}
