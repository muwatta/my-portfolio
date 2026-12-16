export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

const RATE_LIMIT_PATTERN =
  /rate.?limit|too many (requests|attempts)|email.*frequency|429/i;
const NETWORK_PATTERN =
  /failed to fetch|networkerror|network error|fetch.?failed|load failed|connection|timed? ?out|offline/i;

export function friendlyError(
  error,
  fallback = "We couldn't complete that action. Check your connection and try again.",
) {
  const raw = (typeof error === "string" ? error : error?.message) || "";
  const message = String(raw).trim();

  if (!message) return fallback;

  if (/captcha|turnstile/i.test(message)) {
    return "The security check was missing or expired. Reload the page, complete the check, and try again. If it keeps happening, verify the Turnstile site-key configuration.";
  }

  if (RATE_LIMIT_PATTERN.test(message)) {
    return "You have sent too many requests recently. Please wait a few minutes and try again.";
  }

  if (NETWORK_PATTERN.test(message)) {
    return "We couldn't reach the server. Please check your internet connection and try again.";
  }

  if (/invalid login credentials|invalid password|invalid email or password/i.test(message)) {
    return "That email, student number, or staff ID and password do not match. Check both fields and try again.";
  }

  if (/user not found|email not found|no user found|account does not exist/i.test(message)) {
    return "We couldn't find an Academy account for that email, student number, or staff ID. Check it or create an account.";
  }

  if (/email not confirmed|email.*confirm|not confirmed/i.test(message)) {
    return "Your Academy email is not confirmed yet. Check your inbox or use “Resend confirmation email”.";
  }

  if (/unexpected|unknown error|provider failure|internal server error/i.test(message)) {
    return fallback;
  }

  if (message.length > 160) {
    return fallback;
  }

  return message;
}
