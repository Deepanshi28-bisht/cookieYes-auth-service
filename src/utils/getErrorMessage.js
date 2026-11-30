// Pulls the backend's { success: false, message } out of an axios error,
// falling back to something reasonable for network/unexpected failures.
export function getErrorMessage(error) {
  return error?.response?.data?.message || 'Something went wrong. Please try again.';
}
