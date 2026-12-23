/** The sound setting lives with the yard's other stores, so it is remembered
 *  between visits. Only "1" means on: a missing, empty or unreadable value
 *  leaves the yard silent until the player asks for sound. */
export const SOUND_KEY = 'switchyard.sound';

export const soundPref = (stored: string | null | undefined): boolean => stored === '1';

export const soundValue = (wants: boolean): string => (wants ? '1' : '0');
