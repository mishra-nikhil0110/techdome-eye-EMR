import { ROLES } from '@eye-emr/shared';
import { canOpen, homePathFor, navigationFor } from './navigation';

describe('navigation', () => {
  it.each(ROLES)('lets %s open its own console', (role) => {
    expect(canOpen(role, homePathFor(role))).toBe(true);
  });

  it('shows a role only the queue and its own console', () => {
    expect(navigationFor('OPTOMETRIST').map((item) => item.path)).toEqual([
      '/queue',
      '/optometrist',
    ]);
  });

  it('blocks other consoles, including pages inside them', () => {
    expect(canOpen('OPTOMETRIST', '/billing')).toBe(false);
    expect(canOpen('OPTOMETRIST', '/billing/new')).toBe(false);
  });
});
