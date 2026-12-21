export function isoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function isSoundCloudUrl(url: string | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes('placeholder') || trimmed.includes('PASTE_')) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'soundcloud.com' ||
        parsed.hostname.endsWith('.soundcloud.com') ||
        parsed.hostname === 'w.soundcloud.com')
    );
  } catch {
    return false;
  }
}

export function soundCloudEmbedSrc(url: string): string {
  const embed = new URL('https://w.soundcloud.com/player/');
  embed.searchParams.set('url', url);
  embed.searchParams.set('color', '#b31b1b');
  embed.searchParams.set('auto_play', 'false');
  embed.searchParams.set('hide_related', 'true');
  embed.searchParams.set('show_comments', 'false');
  embed.searchParams.set('show_user', 'false');
  embed.searchParams.set('show_reposts', 'false');
  embed.searchParams.set('show_teaser', 'false');
  embed.searchParams.set('visual', 'false');
  return embed.toString();
}
