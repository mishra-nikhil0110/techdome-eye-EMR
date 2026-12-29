import { parseEnv } from './env';

const DATABASE_URL = 'postgresql://localhost/eye_emr';

describe('parseEnv', () => {
  it('applies defaults', () => {
    expect(parseEnv({ DATABASE_URL })).toEqual({
      DATABASE_URL,
      NODE_ENV: 'development',
      PORT: 4000,
    });
  });

  it('names the invalid variable without printing its value', () => {
    expect(() => parseEnv({ DATABASE_URL, PORT: 'secret' })).toThrow(
      /^Invalid environment variables: PORT$/,
    );
  });
});
