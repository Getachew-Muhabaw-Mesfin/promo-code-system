import readline from 'readline';
import { execSync } from 'child_process';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log('Prisma action:');
console.log('1) Create + apply migration locally');
console.log('2) Deploy existing migrations');

rl.question('Choose 1 or 2: ', (action) => {
  try {
    if (action === '1') {
      rl.question('Migration name: ', (name) => {
        if (!name.trim()) {
          console.error('Migration name is required.');
          process.exit(1);
        }

        execSync(`pnpm dlx prisma migrate dev --name "${name}"`, {
          stdio: 'inherit',
        });
        execSync(`pnpm dlx prisma generate`, { stdio: 'inherit' });

        rl.close();
      });
    } else if (action === '2') {
      execSync(`pnpm dlx prisma migrate deploy`, { stdio: 'inherit' });
      execSync(`pnpm dlx prisma generate`, { stdio: 'inherit' });
      rl.close();
    } else {
      console.error('Invalid choice.');
      process.exit(1);
    }
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
});
