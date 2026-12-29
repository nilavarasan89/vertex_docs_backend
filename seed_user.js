const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const requiredVariables = ['DATABASE_URL', 'SEED_USER_EMAIL', 'SEED_USER_PASSWORD', 'SEED_USER_NAME'];
const missingVariables = requiredVariables.filter((name) => !process.env[name]);

if (missingVariables.length > 0) {
  throw new Error(`Missing required environment variables: ${missingVariables.join(', ')}`);
}

const dbUrl = process.env.DATABASE_URL.trim();
if (!dbUrl.startsWith('postgresql://') && !dbUrl.startsWith('postgres://')) {
  throw new Error(
    'DATABASE_URL must start with postgresql:// or postgres:// (do not pass a placeholder like "<your-db-url>"). Remove Env:DATABASE_URL in PowerShell to use backend/.env.'
  );
}

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: dbUrl
    }
  }
});

async function main() {
  const email = process.env.SEED_USER_EMAIL;
  const rawPassword = process.env.SEED_USER_PASSWORD;
  const fullName = process.env.SEED_USER_NAME;

  const passwordHash = await bcrypt.hash(rawPassword, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      fullName,
      passwordHash,
      isActive: true,
    },
    create: {
      email,
      fullName,
      passwordHash,
      role: 'USER',
      isActive: true,
      storagePlan: 'PRO', // grant PRO tier or FREE tier
      subscriptionStatus: 'ACTIVE',
    },
  });

  console.log('SUCCESS: User upserted successfully:');
  console.log(JSON.stringify({ id: user.id, email: user.email, fullName: user.fullName, storagePlan: user.storagePlan }, null, 2));
}

main()
  .catch((e) => {
    console.error('ERROR upserting user:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
