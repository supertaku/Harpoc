export async function openCreditsLink(
  url: string,
  pageName: string,
  openURL: (url: string) => Promise<void>,
  showError: (message: string) => void,
): Promise<void> {
  try {
    await openURL(url);
  } catch {
    showError(`Could not open the ${pageName} pack page. Check your connection and try again.`);
  }
}
