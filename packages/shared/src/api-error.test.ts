import { apiErrorSchema } from './api-error';

describe('apiErrorSchema', () => {
  it('accepts an error without field details', () => {
    const body = { error: { code: 'NOT_FOUND', message: 'Not found', requestId: 'r1' } };
    expect(apiErrorSchema.parse(body)).toEqual(body);
  });

  it('rejects an unknown error code', () => {
    const body = { error: { code: 'OOPS', message: 'x', requestId: 'r1' } };
    expect(apiErrorSchema.safeParse(body).success).toBe(false);
  });
});
