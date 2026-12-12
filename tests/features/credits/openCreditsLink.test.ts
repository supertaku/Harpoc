import { describe, expect, it, jest } from '@jest/globals';
import { openCreditsLink } from '../../../src/features/credits/openCreditsLink';

describe('openCreditsLink', () => {
  it('reports an accessible, page-specific message when a link cannot open', async () => {
    const openURL = jest.fn(async (_url: string) => { throw new Error('network unavailable'); });
    const showError = jest.fn();

    await openCreditsLink('https://limezu.itch.io/modernexteriors', 'Modern Exteriors', openURL, showError);

    expect(openURL).toHaveBeenCalledWith('https://limezu.itch.io/modernexteriors');
    expect(showError).toHaveBeenCalledWith('Could not open the Modern Exteriors pack page. Check your connection and try again.');
  });

  it('does not show an error after a successful link open', async () => {
    const openURL = jest.fn(async (_url: string) => undefined);
    const showError = jest.fn();

    await openCreditsLink('https://limezu.itch.io/moderninteriors', 'Modern Interiors', openURL, showError);

    expect(showError).not.toHaveBeenCalled();
  });
});
