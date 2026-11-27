import { AppError } from '../apps/api/src/application/errors.js';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { loadEnvironment, readDatabaseUrl } from '../apps/api/src/config.js';
import { createDatabaseConnection } from '../apps/api/src/database.js';
import { hashPassword } from '../apps/api/src/auth/password.js';
import { userInput } from '../apps/api/src/application/validation.js';

class ProvisionError extends Error {}

function flag(name: string) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}
async function secret(prompt: string): Promise<string> {
  if (!process.stdin.isTTY)
    throw new ProvisionError(
      'Run this command in an interactive terminal. Password arguments are not accepted.',
    );
  process.stdout.write(prompt);
  const output = new Writable({
    write(_chunk, _encoding, done) {
      done();
    },
  });
  const readline = createInterface({ input: process.stdin, output, terminal: true });
  try {
    return await new Promise<string>((resolve, reject) => {
      readline.question('', resolve);
      readline.once('SIGINT', () => reject(new ProvisionError('Cancelled.')));
      readline.once('close', () => reject(new ProvisionError('Password entry closed.')));
    });
  } finally {
    readline.close();
    process.stdout.write('\n');
  }
}
const userId = flag('--user-id'),
  bootstrap = process.argv.includes('--bootstrap');
if (!userId || process.argv.includes('--help')) {
  console.log(
    'First Admin: npm run user:password -- --bootstrap --user-id <id> --name <name> --country <uppercase-code>',
  );
  console.log('Set/reset an existing user password: npm run user:password -- --user-id <id>');
  console.log('Passwords are entered privately at the terminal, never as command arguments.');
  process.exitCode = process.argv.includes('--help') ? 0 : 1;
} else {
  loadEnvironment();
  const databaseUrl = readDatabaseUrl();
  if (!databaseUrl) throw new ProvisionError('DATABASE_URL is required.');
  const connection = createDatabaseConnection(databaseUrl),
    db = connection.client!;
  try {
    const existing = await db.user.findUnique({
      where: { userIdNormalized: userId.toLowerCase() },
    });
    if (!existing && !bootstrap)
      throw new ProvisionError(
        'Create the user through Settings – Users first, or bootstrap the first Administrator.',
      );
    if (bootstrap && (await db.user.count({ where: { userLevel: 'A' } })))
      throw new ProvisionError(
        'An Administrator already exists. Use the existing account or reset its password.',
      );
    if (bootstrap && existing)
      throw new ProvisionError(
        'User ID already exists. Choose a new first-Administrator identifier.',
      );
    const bootstrapData = bootstrap
      ? userInput({
          userId,
          userName: flag('--name') ?? '',
          userLevel: 'A',
          country: flag('--country'),
        })
      : null;
    const password = await secret('Password (12–128 characters): ');
    if (!password.trim()) throw new ProvisionError('Password cannot be blank.');
    if (password.length < 12 || password.length > 128)
      throw new ProvisionError('Password must contain 12–128 characters.');
    if (password !== (await secret('Confirm password: ')))
      throw new ProvisionError('Passwords do not match.');
    const passwordHash = await hashPassword(password);
    await db.$transaction(
      async (tx) => {
        if (bootstrap && (await tx.user.count({ where: { userLevel: 'A' } })))
          throw new ProvisionError('An Administrator already exists.');
        const user =
          existing ??
          (await tx.user.create({
            data: (() => {
              const { representativeIds, ...values } = bootstrapData!;
              void representativeIds;
              return values;
            })(),
          }));
        await tx.credential.upsert({
          where: { userId: user.id },
          create: { userId: user.id, passwordHash },
          update: { passwordHash },
        });
        await tx.session.deleteMany({ where: { userId: user.id } });
      },
      { isolationLevel: 'Serializable' },
    );
    console.log('Password provisioned. Existing sessions for this user were revoked.');
  } catch (error) {
    console.error(
      error instanceof ProvisionError || error instanceof AppError
        ? error.message
        : 'Account provisioning failed. Check the local database configuration.',
    );
    process.exitCode = 1;
  } finally {
    await connection.disconnect();
  }
}
