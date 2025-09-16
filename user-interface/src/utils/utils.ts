export const showErrorNotification = ({ message, description }: { message: string; description: string }) => {
  console.error(`${message}: ${description}`);
  // In a real app, you might show a toast notification here
};