export function getSafeCallbackUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return undefined;
  }
  return value;
}

export function getInvitationAuthRedirect(
  token: string,
  email: string,
  hasAccount: boolean
): string {
  const callbackUrl = `/invite/${encodeURIComponent(token)}`;
  const params = new URLSearchParams({ callbackUrl });
  if (!hasAccount) params.set("email", email);

  return `${hasAccount ? "/login" : "/register"}?${params.toString()}`;
}
